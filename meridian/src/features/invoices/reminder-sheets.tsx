"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { Mail, MessageSquare, Plus, Trash2 } from "lucide-react"
import * as React from "react"
import { useFieldArray, useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox } from "@/components/kit/combobox"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { NumberInput } from "@/components/kit/number-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Button } from "@/components/ui/button"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useWorkspace } from "@/hooks/use-workspace"
import { entityById } from "@/lib/data/entities"
import { today } from "@/lib/data/clock"
import { addDays, workspaceDay } from "@/lib/data/dates"
import type { InvoiceView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney } from "@/lib/format"
import { cn } from "@/lib/utils"
import type { Client, Reminder, ReminderRule, ReminderRuleConfig } from "@/types/finance"

import { invoiceLabel } from "./invoice-parts"

const rules: ReminderRule[] = ["7 days before", "3 days before", "On due date", "3 days after (overdue)", "Custom date"]
const ruleOffset: Record<Exclude<ReminderRule, "Custom date">, number> = { "7 days before": -7, "3 days before": -3, "On due date": 0, "3 days after (overdue)": 3 }

/** The day a rule sends on for an invoice due on `dueOn`. */
export const remindOnFor = (rule: ReminderRule, dueOn: string, custom: string | null) => (rule === "Custom date" ? (custom ?? dueOn) : addDays(dueOn, ruleOffset[rule]))

export function ChannelLabel({ channel, className }: { channel: Reminder["channel"]; className?: string }) {
  const Icon = channel === "email" ? Mail : MessageSquare
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap", className)}>
      <Icon aria-hidden strokeWidth={1.75} className="size-4 text-muted-foreground" />
      {channel === "email" ? "Email" : "SMS"}
    </span>
  )
}

const reminderSchema = z
  .object({
    invoiceId: z.string().min(1, "Choose an invoice"),
    rule: z.enum(rules as [ReminderRule, ...ReminderRule[]]),
    custom: z.string().nullable(),
    channel: z.enum(["email", "sms"]),
  })
  .refine((values) => values.rule !== "Custom date" || Boolean(values.custom), { path: ["custom"], message: "Pick the day it goes out" })

type ReminderValues = z.infer<typeof reminderSchema>

/** New / edit reminder (§12.21): which invoice, when (a rule or a custom date), and the channel. */
export function ReminderSheet({
  open,
  onOpenChange,
  reminder,
  invoices,
  clients,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  reminder: Reminder | null
  /** Sent invoices still owed. */
  invoices: InvoiceView[]
  clients: Map<string, Client>
}) {
  const { entityId } = useWorkspace()
  const day = workspaceDay(today())
  const defaults = (): ReminderValues => ({
    invoiceId: reminder?.invoiceId ?? "",
    rule: reminder?.rule ?? "3 days before",
    custom: reminder?.rule === "Custom date" ? reminder.remindOn : day,
    channel: reminder?.channel ?? "email",
  })
  const form = useForm<ReminderValues>({ resolver: zodResolver(reminderSchema), defaultValues: defaults() })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  const [invoiceId, rule, custom] = useWatch({ control: form.control, name: ["invoiceId", "rule", "custom"] })
  const chosen = invoices.find((view) => view.invoice.id === invoiceId)
  const sendsOn = chosen ? remindOnFor(rule, chosen.invoice.dueOn, custom) : null

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={reminder ? `Edit ${reminder.id}` : "New reminder"}
      description="A payment reminder to the client's billing contact."
      formId="reminder-form"
      submitLabel={reminder ? "Save reminder" : "Schedule reminder"}
    >
      <Form {...form}>
        <form
          id="reminder-form"
          noValidate
          className="flex flex-col gap-5"
          onSubmit={form.handleSubmit((values) => {
            const view = invoices.find((candidate) => candidate.invoice.id === values.invoiceId)!
            const remindOn = remindOnFor(values.rule, view.invoice.dueOn, values.custom)
            if (reminder) {
              dataActions.updateReminder(entityId, reminder.id, { invoiceId: values.invoiceId, rule: values.rule, channel: values.channel, remindOn })
              toast(`${reminder.id} saved`, { description: `${formatDate(remindOn, "medium")} · ${values.channel === "email" ? "Email" : "SMS"}` })
            } else {
              const created = dataActions.addReminder(entityId, { invoiceId: values.invoiceId, rule: values.rule, channel: values.channel, remindOn })
              toast(`${created.id} scheduled`, {
                description: `${invoiceLabel(view.invoice.number)} · ${formatDate(remindOn, "medium")}`,
                action: { label: "Undo", onClick: () => void dataActions.deleteReminders(entityId, [created.id]) },
              })
            }
            onOpenChange(false)
          })}
        >
          <FormField
            control={form.control}
            name="invoiceId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Invoice</FormLabel>
                <FormControl>
                  <Combobox
                    options={invoices.map((view) => ({ value: view.invoice.id, label: `${invoiceLabel(view.invoice.number)} · ${clients.get(view.invoice.clientId)?.name ?? ""}`, description: `Due ${formatDate(view.invoice.dueOn, "medium")}`, keywords: [String(view.invoice.number)] }))}
                    value={field.value || null}
                    onChange={field.onChange}
                    placeholder="Choose an open invoice"
                    searchPlaceholder="Search number or client"
                    invalid={Boolean(fieldState.error)}
                  />
                </FormControl>
                <FormDescription>Only sent invoices with a balance.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="rule"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Remind</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {rules.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option === "Custom date" ? "On a custom date" : option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          {rule === "Custom date" && (
            <FormField
              control={form.control}
              name="custom"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Send on</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} min={day} invalid={Boolean(fieldState.error)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <FormField
            control={form.control}
            name="channel"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Channel</FormLabel>
                <FormControl>
                  <SegmentedControl
                    ariaLabel="Channel"
                    fullWidth
                    value={field.value}
                    onChange={field.onChange}
                    options={[
                      { value: "email", label: <><Mail aria-hidden strokeWidth={1.75} />Email</> },
                      { value: "sms", label: <><MessageSquare aria-hidden strokeWidth={1.75} />SMS</> },
                    ]}
                  />
                </FormControl>
              </FormItem>
            )}
          />
          <p className="rounded-lg border bg-muted/40 px-4 py-3 text-small">
            {chosen && sendsOn ? (
              <>
                Goes out <span className="text-body-strong">{formatDate(sendsOn, "medium")}</span> ({formatDate(sendsOn, "relative").toLowerCase()}) for <Money value={chosen.balance} /> owed
                {sendsOn < day && <span className="text-warning-text"> — that day has passed, so it goes out with the next run today</span>}.
              </>
            ) : (
              <span className="text-muted-foreground">Choose an invoice to see when it goes out.</span>
            )}
          </p>
        </form>
      </Form>
    </FormSheet>
  )
}

const templateText: Record<ReminderRuleConfig["template"], { label: string; subject: string; body: string }> = {
  friendly: { label: "Friendly", subject: "A reminder: invoice {number} is due {due}", body: "Hi {contact},\n\nJust a reminder that invoice {number} for {amount} is due {due}. If it's already on its way, thank you.\n\n— {entity}" },
  firm: { label: "Firm", subject: "Invoice {number} is due today", body: "Hi {contact},\n\nInvoice {number} for {amount} is due today. Please arrange payment to the account on the invoice.\n\n— {entity}" },
  final: { label: "Final notice", subject: "Overdue: invoice {number}", body: "Hi {contact},\n\nInvoice {number} for {amount} is now overdue. Please pay it this week or tell us when we can expect it.\n\n— {entity}" },
}

const ruleSchema = z.object({
  rules: z.array(
    z.object({
      id: z.string(),
      days: z.number().nullable().refine((value) => value !== null && value >= 0 && value <= 90, "0 to 90 days"),
      when: z.enum(["before", "on", "after"]),
      channel: z.enum(["email", "sms"]),
      template: z.enum(["friendly", "firm", "final"]),
      enabled: z.boolean(),
    }),
  ),
})

type RuleValues = z.infer<typeof ruleSchema>

const toForm = (list: ReminderRuleConfig[]): RuleValues => ({
  rules: list.map((rule) => ({ id: rule.id, days: Math.abs(rule.offset), when: rule.offset < 0 ? "before" : rule.offset > 0 ? "after" : "on", channel: rule.channel, template: rule.template, enabled: rule.enabled })),
})

/** Reminder rules (§12.21) [new]: when (days before / on / after the due date), channel and template, each switchable, with a preview. */
export function ReminderRulesSheet({ open, onOpenChange, rules: current, sample }: { open: boolean; onOpenChange: (open: boolean) => void; rules: ReminderRuleConfig[]; sample?: { number: number; contact: string; balance: number; dueOn: string } }) {
  const { entityId } = useWorkspace()
  const form = useForm<RuleValues>({ resolver: zodResolver(ruleSchema), defaultValues: toForm(current) })
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "rules", keyName: "fieldKey" })
  const [wasOpen, setWasOpen] = React.useState(open)
  const [previewIndex, setPreviewIndex] = React.useState(0)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      form.reset(toForm(current))
      setPreviewIndex(0)
    }
  }
  const values = useWatch({ control: form.control, name: "rules" }) ?? []
  const shown = values[Math.min(previewIndex, values.length - 1)]
  const fill = (text: string) =>
    text
      .replaceAll("{number}", sample ? invoiceLabel(sample.number) : "#5099")
      .replaceAll("{contact}", sample?.contact.split(" ")[0] ?? "there")
      .replaceAll("{amount}", sample ? formatMoney(sample.balance, { currency: entityById(entityId).currency }) : "the amount")
      .replaceAll("{due}", sample ? formatDate(sample.dueOn, "medium") : "soon")
      .replaceAll("{entity}", entityById(entityId).name)

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Reminder rules"
      description="New invoices get these reminders automatically. Turn a rule off to skip it."
      formId="reminder-rules"
      submitLabel="Save rules"
      className="sm:max-w-140"
    >
      <Form {...form}>
        <form
          id="reminder-rules"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((submitted) => {
            const next: ReminderRuleConfig[] = submitted.rules.map((rule) => ({ id: rule.id, offset: rule.when === "on" ? 0 : (rule.when === "before" ? -1 : 1) * (rule.days ?? 0), channel: rule.channel, template: rule.template, enabled: rule.enabled }))
            const undo = dataActions.setReminderRules(entityId, next)
            toast("Reminder rules saved", { description: `${next.filter((rule) => rule.enabled).length} of ${next.length} on`, action: { label: "Undo", onClick: undo } })
            onOpenChange(false)
          })}
        >
          <ol className="flex flex-col gap-3">
            {fields.map((field, index) => {
              const rule = values[index]
              return (
                <li key={field.fieldKey} className={cn("flex flex-col gap-3 rounded-lg border p-3 transition-opacity duration-(--dur-fast)", rule && !rule.enabled && "opacity-70")} data-slot="reminder-rule">
                  <div className="flex items-center justify-between gap-3">
                    <button type="button" onClick={() => setPreviewIndex(index)} className={cn("text-body-strong underline-offset-4 hover:underline", previewIndex === index && "text-primary dark:text-primary-soft-foreground")}>
                      Rule {index + 1}
                      <span className="sr-only"> — show its preview</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <FormField
                        control={form.control}
                        name={`rules.${index}.enabled`}
                        render={({ field: input }) => (
                          <FormItem className="flex flex-row items-center gap-2">
                            <FormLabel className="text-small font-normal text-muted-foreground">{input.value ? "On" : "Off"}</FormLabel>
                            <FormControl>
                              <Switch checked={input.value} onCheckedChange={input.onChange} />
                            </FormControl>
                          </FormItem>
                        )}
                      />
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove rule ${index + 1}`} onClick={() => remove(index)} className="text-muted-foreground hover:text-negative-text">
                        <Trash2 strokeWidth={1.75} />
                      </Button>
                    </div>
                  </div>
                  <div className="grid gap-2 sm:grid-cols-[6.5rem_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
                    <FormField
                      control={form.control}
                      name={`rules.${index}.days`}
                      render={({ field: input, fieldState }) => (
                        <FormItem className="gap-1">
                          <FormLabel className="text-caption text-muted-foreground">Days</FormLabel>
                          <FormControl>
                            <NumberInput value={rule?.when === "on" ? 0 : input.value} onChange={input.onChange} onBlur={input.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit="days" disabled={rule?.when === "on"} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <RuleSelect control={form.control} name={`rules.${index}.when`} label="When" options={[["before", "Before due"], ["on", "On the due date"], ["after", "After due"]]} />
                    <RuleSelect control={form.control} name={`rules.${index}.channel`} label="Channel" options={[["email", "Email"], ["sms", "SMS"]]} />
                    <RuleSelect control={form.control} name={`rules.${index}.template`} label="Template" options={Object.entries(templateText).map(([key, value]) => [key, value.label])} />
                  </div>
                </li>
              )
            })}
          </ol>
          <Button type="button" variant="secondary" size="sm" className="self-start" onClick={() => append({ id: `${entityId}-rule-${Date.now().toString(36)}`, days: 1, when: "after", channel: "email", template: "final", enabled: true })}>
            <Plus strokeWidth={1.75} />
            Add rule
          </Button>
          {shown && (
            <section aria-label="E-mail preview" className="flex flex-col gap-2 rounded-lg border bg-muted/40 p-4" data-slot="rule-preview">
              <span className="text-caption text-muted-foreground">
                Preview · rule {Math.min(previewIndex, values.length - 1) + 1} · {shown.channel === "email" ? "Email" : "SMS"}
              </span>
              {shown.channel === "email" && <span className="text-body-strong">{fill(templateText[shown.template].subject)}</span>}
              <p className="text-small whitespace-pre-line text-foreground">{fill(shown.channel === "sms" ? templateText[shown.template].body.split("\n\n")[1] : templateText[shown.template].body)}</p>
            </section>
          )}
        </form>
      </Form>
    </FormSheet>
  )
}

function RuleSelect({ control, name, label, options }: { control: ReturnType<typeof useForm<RuleValues>>["control"]; name: `rules.${number}.${"when" | "channel" | "template"}`; label: string; options: string[][] }) {
  return (
    <FormField
      control={control}
      name={name}
      render={({ field }) => (
        <FormItem className="gap-1">
          <FormLabel className="text-caption text-muted-foreground">{label}</FormLabel>
          <Select value={field.value as string} onValueChange={field.onChange}>
            <FormControl>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
            </FormControl>
            <SelectContent>
              {options.map(([value, text]) => (
                <SelectItem key={value} value={value}>
                  {text}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </FormItem>
      )}
    />
  )
}

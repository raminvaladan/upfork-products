"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox } from "@/components/kit/combobox"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { useFormatMoney } from "@/components/kit/currency-context"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { NumberInput } from "@/components/kit/number-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { frequencyLabel, intervalOf, invoiceView, monthlyAmount, runDates } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate } from "@/lib/format"
import type { Client, Invoice, RecurringFrequency, RecurringInvoice } from "@/types/finance"

import { invoiceLabel } from "./invoice-parts"

/**
 * New / edit recurring invoice (§12.20, upgraded): client, template (an existing invoice's lines, or one line for the
 * amount), frequency (a preset or every N days / weeks / months), start date, the end (never / after N runs / on a
 * date), auto-send and payment terms — with the next three run dates.
 */

const frequencies: RecurringFrequency[] = ["Weekly", "Every 10 days", "Monthly", "Quarterly", "Yearly", "Custom"]

const schema = z
  .object({
    clientId: z.string().min(1, "Choose a client"),
    template: z.string(),
    amount: z.number().nullable(),
    frequency: z.enum(frequencies as [RecurringFrequency, ...RecurringFrequency[]]),
    every: z.number().nullable(),
    unit: z.enum(["day", "week", "month"]),
    start: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
    end: z.enum(["never", "after", "on"]),
    after: z.number().nullable(),
    endOn: z.string().nullable(),
    autoSend: z.boolean(),
    terms: z.enum(["15", "30", "60"]),
  })
  .superRefine((values, ctx) => {
    if (values.template === "line" && !(values.amount && values.amount > 0)) ctx.addIssue({ code: "custom", path: ["amount"], message: "Enter an amount above zero" })
    if (values.frequency === "Custom" && !(values.every && values.every >= 1)) ctx.addIssue({ code: "custom", path: ["every"], message: "Every 1 or more" })
    if (values.end === "after" && !(values.after && values.after >= 1)) ctx.addIssue({ code: "custom", path: ["after"], message: "At least one run" })
    if (values.end === "on" && (!values.endOn || values.endOn < values.start)) ctx.addIssue({ code: "custom", path: ["endOn"], message: "Pick an end on or after the start" })
  })

type Values = z.infer<typeof schema>

function defaultsFor(schedule: RecurringInvoice | null, day: string): Values {
  return {
    clientId: schedule?.clientId ?? "",
    template: schedule?.templateNumber ? String(schedule.templateNumber) : "line",
    amount: schedule?.amount ?? null,
    frequency: schedule?.frequency ?? "Monthly",
    every: schedule?.interval?.count ?? 2,
    unit: schedule?.interval?.unit ?? "week",
    start: schedule?.nextRun ?? day,
    end: schedule?.end?.after ? "after" : schedule?.end?.on ? "on" : "never",
    after: schedule?.end?.after ?? 12,
    endOn: schedule?.end?.on ?? null,
    autoSend: schedule?.autoSend ?? true,
    terms: String(schedule?.terms ?? 30) as Values["terms"],
  }
}

export function RecurringSheet({
  open,
  onOpenChange,
  schedule,
  clients,
  invoices,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Edit this schedule; a new one when null. */
  schedule: RecurringInvoice | null
  clients: Client[]
  invoices: Invoice[]
}) {
  const money = useFormatMoney()
  const { entityId } = useWorkspace()
  const day = workspaceDay(today())
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaultsFor(schedule, day) })
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaultsFor(schedule, day))
  }
  const values = useWatch({ control: form.control }) as Values
  const templates = invoices.filter((invoice) => !values.clientId || invoice.clientId === values.clientId).slice(0, 12)
  const template = invoices.find((invoice) => String(invoice.number) === values.template)
  const amount = template ? invoiceView(template, day).total : (values.amount ?? 0)
  const shape = { frequency: values.frequency, interval: values.frequency === "Custom" ? { count: values.every ?? 1, unit: values.unit } : undefined }
  const end = values.end === "after" ? { after: values.after ?? undefined } : values.end === "on" ? { on: values.endOn ?? undefined } : undefined
  const preview = values.start ? runDates(values.start, intervalOf(shape), 3, end) : []

  function submit(submitted: Values) {
    const chosen = invoices.find((invoice) => String(invoice.number) === submitted.template)
    const input = {
      clientId: submitted.clientId,
      frequency: submitted.frequency,
      interval: submitted.frequency === "Custom" ? { count: submitted.every!, unit: submitted.unit } : undefined,
      amount: chosen ? invoiceView(chosen, day).total : submitted.amount!,
      templateNumber: chosen?.number,
      nextRun: submitted.start,
      autoSend: submitted.autoSend,
      terms: Number(submitted.terms),
      end: submitted.end === "after" ? { after: submitted.after! } : submitted.end === "on" ? { on: submitted.endOn! } : undefined,
    }
    const client = clients.find((candidate) => candidate.id === submitted.clientId)
    if (schedule) {
      const undo = dataActions.updateRecurring(entityId, schedule.id, input)
      toast(`${schedule.id} saved`, { description: `${frequencyLabel(input)} · next run ${formatDate(input.nextRun, "medium")}`, action: { label: "Undo", onClick: undo } })
    } else {
      const created = dataActions.addRecurring(entityId, input)
      toast(`${created.id} scheduled`, {
        description: `${client?.name ?? "Client"} · ${money(input.amount)} ${frequencyLabel(input).toLowerCase()}, first run ${formatDate(input.nextRun, "medium")}`,
        action: { label: "Undo", onClick: () => void dataActions.deleteRecurring(entityId, [created.id]) },
      })
    }
    onOpenChange(false)
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={schedule ? `Edit ${schedule.id}` : "New recurring invoice"}
      description="Each run issues an invoice from the template and, with auto-send on, e-mails it."
      formId="recurring-form"
      submitLabel={schedule ? "Save schedule" : "Create schedule"}
    >
      <Form {...form}>
        <form id="recurring-form" noValidate onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-5">
          <FormField
            control={form.control}
            name="clientId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Client</FormLabel>
                <FormControl>
                  <Combobox
                    options={clients.map((client) => ({ value: client.id, label: client.name, description: client.email }))}
                    value={field.value || null}
                    onChange={(id) => {
                      field.onChange(id)
                      form.setValue("template", "line")
                    }}
                    placeholder="Choose a client"
                    searchPlaceholder="Search clients"
                    invalid={Boolean(fieldState.error)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="template"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Template</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="line">One line for the amount</SelectItem>
                    {templates.map((invoice) => (
                      <SelectItem key={invoice.id} value={String(invoice.number)}>
                        Lines of {invoiceLabel(invoice.number)} · {invoice.items[0]?.name ?? "items"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormDescription>{template ? `Each run copies ${template.items.length} ${template.items.length === 1 ? "line" : "lines"} of ${invoiceLabel(template.number)}.` : "Each run bills the amount as one line, tax-free."}</FormDescription>
              </FormItem>
            )}
          />
          {values.template === "line" ? (
            <FormField
              control={form.control}
              name="amount"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Amount per run</FormLabel>
                  <FormControl>
                    <MoneyInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : (
            <p className="flex items-baseline justify-between rounded-lg border px-4 py-3 text-small">
              <span className="text-muted-foreground">Amount per run</span>
              <Money value={amount} className="text-body-strong" />
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="frequency"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Frequency</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {frequencies.map((frequency) => (
                        <SelectItem key={frequency} value={frequency}>
                          {frequency === "Custom" ? "Every N days, weeks or months" : frequency}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="start"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>{schedule ? "Next run" : "First run"}</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} min={day} invalid={Boolean(fieldState.error)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          {values.frequency === "Custom" && (
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="every"
                render={({ field, fieldState }) => (
                  <FormItem>
                    <FormLabel>Every</FormLabel>
                    <FormControl>
                      <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit={values.unit === "day" ? "days" : values.unit === "week" ? "weeks" : "months"} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unit</FormLabel>
                    <FormControl>
                      <SegmentedControl ariaLabel="Unit" fullWidth size="sm" value={field.value} onChange={field.onChange} options={[{ value: "day", label: "Days" }, { value: "week", label: "Weeks" }, { value: "month", label: "Months" }]} />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>
          )}
          <FormField
            control={form.control}
            name="end"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Ends</FormLabel>
                <FormControl>
                  <SegmentedControl ariaLabel="Ends" fullWidth value={field.value} onChange={field.onChange} options={[{ value: "never", label: "Never" }, { value: "after", label: "After N runs" }, { value: "on", label: "On a date" }]} />
                </FormControl>
              </FormItem>
            )}
          />
          {values.end === "after" && (
            <FormField
              control={form.control}
              name="after"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Number of runs</FormLabel>
                  <FormControl>
                    <NumberInput value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} decimals={0} unit="runs" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          {values.end === "on" && (
            <FormField
              control={form.control}
              name="endOn"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Last run on or before</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} min={values.start} invalid={Boolean(fieldState.error)} presets={[]} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="terms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Payment terms</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="15">Net 15</SelectItem>
                      <SelectItem value="30">Net 30</SelectItem>
                      <SelectItem value="60">Net 60</SelectItem>
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="autoSend"
              render={({ field }) => (
                <FormItem className="justify-end">
                  <div className="flex h-9 items-center justify-between gap-3 rounded-md border px-3">
                    <FormLabel className="font-normal">Auto-send</FormLabel>
                    <FormControl>
                      <Switch checked={field.value} onCheckedChange={field.onChange} />
                    </FormControl>
                  </div>
                </FormItem>
              )}
            />
          </div>
          <div className="flex flex-col gap-2 rounded-lg border bg-muted/40 px-4 py-3" data-slot="next-runs">
            <span className="text-small text-muted-foreground">Next {preview.length === 1 ? "run" : `${preview.length} runs`}</span>
            {preview.length ? (
              <ol className="flex flex-col gap-1 text-small">
                {preview.map((run) => (
                  <li key={run} className="flex items-baseline justify-between gap-3">
                    <span className="tabular-nums">{formatDate(run, "medium")}</span>
                    <span className="text-caption text-muted-foreground">{formatDate(run, "relative", { within: 400 })}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <span className="text-small">No runs before the end date.</span>
            )}
            <p className="border-t pt-2 text-caption text-muted-foreground">
              {amount > 0 ? (
                <>
                  <Money value={amount} /> a run · <Money value={monthlyAmount({ amount, ...shape })} /> a month
                </>
              ) : (
                "Set an amount to see the monthly figure"
              )}
            </p>
          </div>
        </form>
      </Form>
    </FormSheet>
  )
}

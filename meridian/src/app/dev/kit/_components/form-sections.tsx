"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowDownLeft, ArrowUpRight, Plus, Trash2 } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox, type ComboboxOption } from "@/components/kit/combobox"
import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { DatePicker, datePresets } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { MoneyInput } from "@/components/kit/money-input"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { dataActions } from "@/lib/data/store"
import { maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import { useAddTransaction } from "@/lib/queries/cash"
import type { CategoryId, PaymentMethod } from "@/types/finance"

import { KitSection } from "./kit-showcase"

const methods: PaymentMethod[] = ["Bank transfer", "Card", "Auto pay", "Wallet", "Cash"]

const schema = z.object({
  direction: z.enum(["in", "out"]),
  amount: z
    .number()
    .nullable()
    .refine((value) => value !== null && value > 0, "Enter an amount above zero"),
  categoryId: z.string().min(1, "Choose a category"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  merchant: z.string().trim().min(1, "Say who it was with"),
  accountId: z.string().min(1, "Choose an account"),
  method: z.enum(["Bank transfer", "Wallet", "Auto pay", "Card", "Cash"]),
  note: z.string().max(240, "Keep the note under 240 characters").optional(),
})

type Values = z.infer<typeof schema>

/**
 * The create-sheet pattern every page uses (§11.5), shown with the add-transaction form of §12.4: react-hook-form + zod,
 * inline errors in the negative text token, a toast with Undo after saving.
 */
function AddTransactionSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const add = useAddTransaction()
  const [merchants, setMerchants] = React.useState<ComboboxOption[]>([
    { value: "Harborline Properties", label: "Harborline Properties" },
    { value: "Halvorsen Supply", label: "Halvorsen Supply" },
    { value: "Kestrel Robotics", label: "Kestrel Robotics" },
    { value: "Nimbusline Cloud", label: "Nimbusline Cloud" },
  ])
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { direction: "out", amount: null, categoryId: "", date: workspaceDay(today()), merchant: "", accountId: "", method: "Bank transfer", note: "" },
  })
  const direction = useWatch({ control: form.control, name: "direction" })
  const categoryOptions: ComboboxOption[] = categories
    .filter((category) => category.group === (direction === "in" ? "income" : "expense"))
    .map((category) => ({ value: category.id, label: category.name, icon: category.icon, description: category.kind }))

  async function onSubmit(values: Values) {
    const row = await add.mutateAsync({
      date: values.date,
      merchant: values.merchant,
      categoryId: values.categoryId as CategoryId,
      amount: values.direction === "in" ? values.amount! : -values.amount!,
      accountId: values.accountId,
      method: values.method,
      note: values.note || undefined,
    })
    onOpenChange(false)
    form.reset()
    toast("Transaction added", {
      description: `${row.merchant} · ${row.description}`,
      action: { label: "Undo", onClick: () => dataActions.removeTransactions(entityId, [row.id]) },
    })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Add transaction" description="Book a payment or receipt in this entity." formId="add-transaction" submitLabel="Add transaction" submitting={add.isPending}>
      <Form {...form}>
        <form id="add-transaction" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          <FormField
            control={form.control}
            name="direction"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="sr-only">Direction</FormLabel>
                <SegmentedControl
                  ariaLabel="Direction"
                  fullWidth
                  value={field.value}
                  onChange={(value) => {
                    field.onChange(value)
                    form.setValue("categoryId", "")
                  }}
                  options={[
                    { value: "in", label: <><ArrowDownLeft strokeWidth={1.75} />Money in</> },
                    { value: "out", label: <><ArrowUpRight strokeWidth={1.75} />Money out</> },
                  ]}
                />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Amount</FormLabel>
                <FormControl>
                  <MoneyInput size="lg" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} placeholder="0.00" />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="categoryId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Category</FormLabel>
                <FormControl>
                  <Combobox options={categoryOptions} value={field.value || null} onChange={field.onChange} placeholder="Choose a category" searchPlaceholder="Search categories" invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="date"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Date</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} invalid={Boolean(fieldState.error)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Method</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {methods.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="merchant"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Counterparty</FormLabel>
                <FormControl>
                  <Combobox
                    options={merchants}
                    value={field.value || null}
                    onChange={field.onChange}
                    placeholder="Who was it with?"
                    searchPlaceholder="Search or type a new name"
                    onCreate={(name) => {
                      setMerchants((current) => [...current, { value: name, label: name }])
                      field.onChange(name)
                    }}
                    invalid={Boolean(fieldState.error)}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="accountId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>Account</FormLabel>
                <Select value={field.value} onValueChange={field.onChange}>
                  <FormControl>
                    <SelectTrigger className="w-full" aria-invalid={Boolean(fieldState.error) || undefined}>
                      <SelectValue placeholder="Choose an account" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {accounts.data?.accounts.map((account) => (
                      <SelectItem key={account.id} value={account.id}>
                        <span className="flex w-full items-center justify-between gap-4">
                          <span>
                            {account.name} <span className="font-mono text-caption text-muted-foreground">{account.group === "bank" ? maskAccount(account.number) : ""}</span>
                          </span>
                          <Money value={account.balance} compact className="text-muted-foreground" />
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="note"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Note</FormLabel>
                <FormControl>
                  <Textarea placeholder="What was it for?" rows={3} {...field} />
                </FormControl>
                <FormDescription>Optional. Visible to everyone in this entity.</FormDescription>
                <FormMessage />
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormSheet>
  )
}

function FieldGallery() {
  const [amount, setAmount] = React.useState<number | null>(12500)
  const [category, setCategory] = React.useState<string | null>("vendor-purchases")
  const [due, setDue] = React.useState<string | null>(null)
  const [frequency, setFrequency] = React.useState("monthly")
  const [autoSend, setAutoSend] = React.useState(true)
  const [agree, setAgree] = React.useState(false)
  const [plan, setPlan] = React.useState("net-30")
  const options: ComboboxOption[] = categories.filter((category) => category.group === "expense").map((category) => ({ value: category.id, label: category.name, icon: category.icon }))
  return (
    <SectionCard title="Fields" description="Themed controls only — never a native <select>; menus close on choice, Escape and an outside click.">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-input">Invoice reference</Label>
          <Input id="kit-input" placeholder="e.g. your PO number" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-money">Amount</Label>
          <MoneyInput id="kit-money" value={amount} onChange={setAmount} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-combobox">Category</Label>
          <Combobox id="kit-combobox" options={options} value={category} onChange={setCategory} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-date">Due date</Label>
          <DatePicker id="kit-date" value={due} onChange={setDue} presets={datePresets.terms} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-select">Frequency</Label>
          <Select value={frequency} onValueChange={setFrequency}>
            <SelectTrigger id="kit-select" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["weekly", "monthly", "quarterly", "yearly"].map((value) => (
                <SelectItem key={value} value={value}>
                  {value[0].toUpperCase() + value.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="kit-invalid">With an error</Label>
          <Input id="kit-invalid" aria-invalid defaultValue="GB00 0000" aria-describedby="kit-invalid-error" className="font-mono" />
          <p id="kit-invalid-error" className="text-caption text-negative-text">
            This IBAN&apos;s check digits don&apos;t match.
          </p>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2.5">
          <Label htmlFor="kit-switch" className="flex flex-col items-start gap-0.5">
            Send automatically
            <span className="text-caption font-normal text-muted-foreground">On each run date</span>
          </Label>
          <Switch id="kit-switch" checked={autoSend} onCheckedChange={setAutoSend} />
        </div>
        <div className="flex items-start gap-2.5 rounded-lg border bg-card px-3 py-2.5">
          <Checkbox id="kit-checkbox" checked={agree} onCheckedChange={(value) => setAgree(Boolean(value))} className="mt-0.5" />
          <Label htmlFor="kit-checkbox" className="font-normal">
            Mark as business expense
          </Label>
        </div>
        <RadioGroup value={plan} onValueChange={setPlan} aria-label="Payment terms" className="flex flex-wrap gap-4 rounded-lg border bg-card px-3 py-2.5">
          {["net-15", "net-30", "net-60"].map((value) => (
            <div key={value} className="flex items-center gap-2">
              <RadioGroupItem id={`kit-${value}`} value={value} />
              <Label htmlFor={`kit-${value}`} className="font-normal">
                {value.replace("net-", "Net ")}
              </Label>
            </div>
          ))}
        </RadioGroup>
      </div>
    </SectionCard>
  )
}

export function FormSections() {
  const [sheet, setSheet] = React.useState(false)
  const [confirm, setConfirm] = React.useState(false)
  return (
    <KitSection id="forms" title="Forms & overlays" description="FormSheet (480px sheet, drawer on phones, sticky footer) with react-hook-form + zod; MoneyInput, Combobox with create, DatePicker with presets; ConfirmDialog with type-to-confirm.">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => setSheet(true)}>
          <Plus strokeWidth={1.75} />
          Add transaction
        </Button>
        <Button variant="destructive" onClick={() => setConfirm(true)}>
          <Trash2 strokeWidth={1.75} />
          Clear transaction history
        </Button>
      </div>
      <FieldGallery />
      <AddTransactionSheet open={sheet} onOpenChange={setSheet} />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title="Clear transaction history?"
        description="Every transaction in this entity will be removed. This can't be undone."
        confirmText="DELETE"
        confirmLabel="Clear history"
        onConfirm={() => toast("Nothing was deleted", { description: "This is the kit page — the action is a demo." })}
      />
    </KitSection>
  )
}

"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import { ArrowDownLeft, ArrowUpRight } from "lucide-react"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { toast } from "sonner"
import { z } from "zod"

import { Combobox, type ComboboxOption } from "@/components/kit/combobox"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
export function AddTransactionSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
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


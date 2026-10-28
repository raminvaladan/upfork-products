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
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectSeparator, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { ReceiptDropzone } from "@/features/transactions/receipt-dropzone"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { dataActions } from "@/lib/data/store"
import { maskAccount } from "@/lib/format"
import { useAccounts, useCards } from "@/lib/queries/accounts"
import { useAddTransaction, useMerchants } from "@/lib/queries/cash"
import type { CategoryId, PaymentMethod, Transaction } from "@/types/finance"

const methods: PaymentMethod[] = ["Bank transfer", "Card", "Auto pay", "Wallet", "Cash"]

const makeSchema = (latest: string) =>
  z.object({
    direction: z.enum(["in", "out"]),
    amount: z
      .number()
      .nullable()
      .refine((value) => value !== null && value > 0, "Enter an amount above zero"),
    categoryId: z.string().min(1, "Choose a category"),
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date")
      .refine((value) => value <= latest, "Pick today or an earlier day"),
    merchant: z.string().trim().min(1, "Say who it was with"),
    accountId: z.string().min(1, "Choose an account"),
    method: z.enum(["Bank transfer", "Wallet", "Auto pay", "Card", "Cash"]),
    note: z.string().max(240, "Keep the note under 240 characters").optional(),
    receipt: z.object({ name: z.string(), size: z.number(), type: z.string() }).nullable(),
  })

type Values = z.infer<ReturnType<typeof makeSchema>>

/**
 * The add-transaction sheet (§12.4, the create-sheet pattern of §11.5): direction, amount, category filtered by
 * direction, date (today by default, never later), counterparty (or a new one), the account or card with its
 * balance, method, note and receipt — react-hook-form + zod, inline errors, a toast with Undo after saving.
 * `scope="team"` is the Budget page's "Add spend": money out in a budgeted category, on the default card.
 */
export function AddTransactionSheet({
  open,
  onOpenChange,
  onAdded,
  scope = "all",
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The new row, e.g. to highlight it in a table. */
  onAdded?: (row: Transaction) => void
  scope?: "all" | "team"
}) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const cards = useCards()
  const known = useMerchants()
  const add = useAddTransaction()
  const team = scope === "team"
  const latest = workspaceDay(today())
  const [created, setCreated] = React.useState<string[]>([])
  const defaultCard = cards.data?.cards.find((card) => card.isDefault && card.status === "active")
  const defaults = React.useCallback(
    (): Values => ({
      direction: "out",
      amount: null,
      categoryId: "",
      date: workspaceDay(today()),
      merchant: "",
      accountId: team && defaultCard ? defaultCard.id : "",
      method: team ? "Card" : "Bank transfer",
      note: "",
      receipt: null,
    }),
    [team, defaultCard],
  )
  const schema = React.useMemo(() => makeSchema(latest), [latest])
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() })
  const direction = useWatch({ control: form.control, name: "direction" })

  // each opening starts from a clean form (with the default card once cards have loaded, for "Add spend")
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }

  const merchants: ComboboxOption[] = [...new Set([...created, ...(known.data ?? [])])].map((name) => ({ value: name, label: name }))
  const categoryOptions: ComboboxOption[] = categories
    .filter((category) => (team ? category.budget : category.group === (direction === "in" ? "income" : "expense")))
    .map((category) => ({ value: category.id, label: category.name, icon: category.icon, description: category.kind }))
  const activeCards = (cards.data?.cards ?? []).filter((card) => card.status === "active")

  async function onSubmit(values: Values) {
    const row = await add.mutateAsync({
      date: values.date,
      merchant: values.merchant.trim(),
      categoryId: values.categoryId as CategoryId,
      amount: values.direction === "in" ? values.amount! : -values.amount!,
      accountId: values.accountId,
      method: values.method,
      note: values.note?.trim() || undefined,
      receipt: values.receipt ?? undefined,
    })
    onOpenChange(false)
    onAdded?.(row)
    toast(team ? "Spend added" : "Transaction added", {
      description: `${row.merchant} · ${row.description}`,
      action: { label: "Undo", onClick: () => dataActions.removeTransactions(entityId, [row.id]) },
    })
  }

  return (
    <FormSheet
      open={open}
      onOpenChange={onOpenChange}
      title={team ? "Add spend" : "Add transaction"}
      description={team ? "Record a team purchase against this month's budget." : "Book a payment or receipt in this entity."}
      formId="add-transaction"
      submitLabel={team ? "Add spend" : "Add transaction"}
      submitting={add.isPending}
    >
      <Form {...form}>
        <form id="add-transaction" onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
          {!team && (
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
          )}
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
                    <DatePicker value={field.value} onChange={field.onChange} max={latest} invalid={Boolean(fieldState.error)} />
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
                      setCreated((current) => [name, ...current])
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
                <Select
                  value={field.value}
                  onValueChange={(value) => {
                    field.onChange(value)
                    // the method follows the source: a card pays by card, a wallet by wallet
                    if (value.startsWith("card-")) form.setValue("method", "Card")
                    else if (accounts.data?.accounts.find((account) => account.id === value)?.group === "wallet") form.setValue("method", "Wallet")
                    else if (form.getValues("method") === "Card" || form.getValues("method") === "Wallet") form.setValue("method", "Bank transfer")
                  }}
                >
                  <FormControl>
                    <SelectTrigger className="w-full" aria-invalid={Boolean(fieldState.error) || undefined}>
                      <SelectValue placeholder="Choose an account or card" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Accounts</SelectLabel>
                      {accounts.data?.accounts
                        .filter((account) => account.status === "active")
                        .map((account) => (
                          <SelectItem key={account.id} value={account.id}>
                            <span className="flex w-full items-center justify-between gap-4">
                              <span>
                                {account.name} <span className="font-mono text-caption text-muted-foreground">{account.group === "bank" ? maskAccount(account.number) : ""}</span>
                              </span>
                              <Money value={account.balance} compact className="text-muted-foreground" />
                            </span>
                          </SelectItem>
                        ))}
                    </SelectGroup>
                    {activeCards.length > 0 && (
                      <>
                        <SelectSeparator />
                        <SelectGroup>
                          <SelectLabel>Cards</SelectLabel>
                          {activeCards.map((card) => (
                            <SelectItem key={card.id} value={card.id}>
                              <span className="flex w-full items-center justify-between gap-4">
                                <span>
                                  {card.nickname} <span className="font-mono text-caption text-muted-foreground">•••• {card.last4}</span>
                                </span>
                                {card.type === "credit" ? (
                                  <span className="text-caption text-muted-foreground">
                                    <Money value={(card.limit ?? 0) - (card.balance ?? 0)} compact /> free
                                  </span>
                                ) : (
                                  <span className="text-caption text-muted-foreground">Debit</span>
                                )}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </>
                    )}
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
          <FormField
            control={form.control}
            name="receipt"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Receipt</FormLabel>
                <ReceiptDropzone value={field.value} onChange={field.onChange} />
                <FormDescription>Optional. Attach it now or later from the transaction.</FormDescription>
              </FormItem>
            )}
          />
        </form>
      </Form>
    </FormSheet>
  )
}

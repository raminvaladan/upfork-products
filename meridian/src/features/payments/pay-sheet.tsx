"use client"

import { zodResolver } from "@hookform/resolvers/zod"
import * as React from "react"
import { useForm, useWatch } from "react-hook-form"
import { z } from "zod"

import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { useFormatMoney } from "@/components/kit/currency-context"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { today } from "@/lib/data/clock"
import { workspaceDay, type ISODay } from "@/lib/data/dates"
import { maskAccount, maskEmail } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import type { Account, PaymentMethod } from "@/types/finance"

/**
 * One sheet for every payment that moves money (§12.15 Pay premium, §12.16 Pay EMI and prepayment, §12.18 Record
 * payment) — the trade sheet's "Pay from" select and total line (phase 6), on react-hook-form + zod. The page books the
 * payment through dataActions (which go through `addTransaction`), so the account, Accounts, Transactions and Net worth
 * move with it.
 */

export type PaySheetValues = { amount: number; accountId: string; date: ISODay; method: PaymentMethod }

const methods: PaymentMethod[] = ["Bank transfer", "Card", "Wallet", "Cash"]

const schema = z.object({
  amount: z.number().nullable().refine((value) => value !== null && value > 0, "Enter an amount above zero"),
  accountId: z.string().min(1, "Choose an account"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  method: z.enum(methods),
})

type Values = z.infer<typeof schema>

/** The account select of a payment: active accounts with their masked number and balance (frozen ones can't pay). */
export function AccountSelect({
  accounts,
  value,
  onChange,
  invalid,
  placeholder = "Choose an account",
  ...props
}: { accounts: Account[]; value: string; onChange: (value: string) => void; invalid?: boolean; placeholder?: string } & Pick<React.ComponentProps<"button">, "id" | "aria-describedby">) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full" aria-invalid={invalid || undefined} {...props}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {accounts.map((account) => (
          <SelectItem key={account.id} value={account.id}>
            <span className="flex w-full items-center justify-between gap-4">
              <span className="truncate">
                {account.name} <span className="font-mono text-caption text-muted-foreground">{account.group === "bank" ? maskAccount(account.number) : maskEmail(account.number)}</span>
              </span>
              <Money value={account.balance} compact className="text-muted-foreground" />
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/** Accounts that can move money, the primary first. */
export function usePayingAccounts() {
  const query = useAccounts()
  const active = (query.data?.accounts ?? []).filter((account) => account.status === "active")
  const primary = active.find((account) => account.primary) ?? active[0]
  return { accounts: active, primaryId: primary?.id ?? "", loading: query.isPending }
}

export function PaySheet({
  open,
  onOpenChange,
  title,
  description,
  direction = "out",
  amount,
  amountLabel = "Amount",
  amountHint,
  editableAmount = false,
  maxAmount,
  maxMessage,
  details,
  withDate = false,
  withMethod = false,
  defaultAccountId,
  submitLabel,
  note,
  formId,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: React.ReactNode
  description?: React.ReactNode
  /** "out" pays from an account (premium, EMI); "in" receives into one (a client payment). */
  direction?: "out" | "in"
  amount: number
  amountLabel?: string
  /** A line under the amount ("The instalment due on Oct 26"). */
  amountHint?: string
  editableAmount?: boolean
  /** The most the amount can be (the loan's balance for a prepayment). */
  maxAmount?: number
  maxMessage?: string
  /** What is being paid (payee, due date), above the fields. */
  details?: React.ReactNode
  withDate?: boolean
  withMethod?: boolean
  defaultAccountId?: string
  submitLabel: (amount: number) => string
  /** A line under the total for this amount ("Leaves a credit of $78.00"). */
  note?: (amount: number) => React.ReactNode
  formId: string
  onSubmit: (values: PaySheetValues) => void
}) {
  const money = useFormatMoney()
  const { accounts, primaryId } = usePayingAccounts()
  const initialAccount = defaultAccountId && accounts.some((account) => account.id === defaultAccountId) ? defaultAccountId : primaryId
  const defaults = (): Values => ({ amount, accountId: initialAccount, date: workspaceDay(today()), method: "Bank transfer" })
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: defaults() })
  const [value, accountId] = useWatch({ control: form.control, name: ["amount", "accountId"] })

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) form.reset(defaults())
  }
  // opened before the accounts arrived: the default account fills in once they do
  React.useEffect(() => {
    if (open && initialAccount && !form.getValues("accountId")) form.setValue("accountId", initialAccount)
  }, [open, initialAccount, form])

  const account = accounts.find((candidate) => candidate.id === accountId)
  const total = value ?? 0
  const outgoing = direction === "out"

  function submit(values: Values) {
    const chosen = accounts.find((candidate) => candidate.id === values.accountId)
    if (maxAmount !== undefined && values.amount! > maxAmount + 0.004) return form.setError("amount", { message: maxMessage ?? `At most ${money(maxAmount)}` })
    if (outgoing && chosen && values.amount! > chosen.balance) return form.setError("accountId", { message: `${chosen.name} has ${money(chosen.balance)} available` })
    onSubmit({ amount: values.amount!, accountId: values.accountId, date: values.date, method: values.method })
    onOpenChange(false)
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title={title} description={description} formId={formId} submitLabel={submitLabel(total)}>
      <Form {...form}>
        <form id={formId} onSubmit={form.handleSubmit(submit)} className="flex flex-col gap-5" noValidate>
          {details && <dl className="flex flex-col gap-2 rounded-lg border px-4 py-3 text-small">{details}</dl>}

          <FormField
            control={form.control}
            name="amount"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{amountLabel}</FormLabel>
                <FormControl>
                  <MoneyInput size="lg" value={field.value} onChange={field.onChange} onBlur={field.onBlur} invalid={Boolean(fieldState.error)} readOnly={!editableAmount} placeholder="0.00" />
                </FormControl>
                {amountHint && <FormDescription>{amountHint}</FormDescription>}
                <FormMessage />
              </FormItem>
            )}
          />

          {withDate && (
            <FormField
              control={form.control}
              name="date"
              render={({ field, fieldState }) => (
                <FormItem>
                  <FormLabel>Payment date</FormLabel>
                  <FormControl>
                    <DatePicker value={field.value} onChange={field.onChange} max={workspaceDay(today())} invalid={Boolean(fieldState.error)} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          )}

          {withMethod && (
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
          )}

          <FormField
            control={form.control}
            name="accountId"
            render={({ field, fieldState }) => (
              <FormItem>
                <FormLabel>{outgoing ? "Pay from" : "Pay into"}</FormLabel>
                <FormControl>
                  <AccountSelect accounts={accounts} value={field.value} onChange={field.onChange} invalid={Boolean(fieldState.error)} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          <div className="flex flex-col gap-1 rounded-lg border bg-muted/40 px-4 py-3" data-slot="pay-total">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-small text-muted-foreground">{outgoing ? "You pay" : "You receive"}</span>
              <Money value={total} className="text-h2" />
            </div>
            <p className="text-caption text-muted-foreground">
              {account && total > 0 ? (
                <>
                  {account.name} {outgoing ? "falls" : "rises"} to <Money value={account.balance + (outgoing ? -total : total)} />
                </>
              ) : (
                "Choose an account"
              )}
              {note && total > 0 && <> · {note(total)}</>}
            </p>
          </div>
        </form>
      </Form>
    </FormSheet>
  )
}

/** A row of the details box: label left, value right. */
export function PayDetail({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right text-foreground tabular-nums">{children}</dd>
    </div>
  )
}

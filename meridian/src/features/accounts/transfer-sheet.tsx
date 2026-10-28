"use client"

import * as React from "react"
import { toast } from "sonner"

import { useCurrency } from "@/components/kit/currency-context"
import { DatePicker } from "@/components/kit/date-picker"
import { FormSheet } from "@/components/kit/form-sheet"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { dataActions } from "@/lib/data/store"
import { formatMoney, maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import type { Account } from "@/types/finance"

type Errors = Partial<Record<"from" | "to" | "amount" | "date", string>>

function AccountOption({ account }: { account: Account }) {
  return (
    <span className="flex w-full items-center justify-between gap-4">
      <span>
        {account.name} <span className="font-mono text-caption text-muted-foreground">{account.group === "bank" ? maskAccount(account.number) : ""}</span>
      </span>
      <Money value={account.balance} compact className="text-muted-foreground" />
    </span>
  )
}

/**
 * Transfer (§12.7 header action and the account menu): between two of the entity's active accounts, never more than
 * the source holds, today or earlier. Books a transfer out and a transfer in, with Undo.
 */
export function TransferSheet({ open, onOpenChange, fromId }: { open: boolean; onOpenChange: (open: boolean) => void; fromId?: string | null }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const accounts = useAccounts()
  const latest = workspaceDay(today())
  const active = (accounts.data?.accounts ?? []).filter((account) => account.status === "active")
  const [from, setFrom] = React.useState("")
  const [to, setTo] = React.useState("")
  const [amount, setAmount] = React.useState<number | null>(null)
  const [date, setDate] = React.useState(latest)
  const [note, setNote] = React.useState("")
  const [errors, setErrors] = React.useState<Errors>({})

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setFrom(fromId ?? active.find((account) => account.primary)?.id ?? "")
      setTo("")
      setAmount(null)
      setDate(latest)
      setNote("")
      setErrors({})
    }
  }

  const source = active.find((account) => account.id === from)

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    if (!from) next.from = "Choose where the money comes from"
    if (!to) next.to = "Choose where it goes"
    else if (to === from) next.to = "Choose a different account"
    if (!amount || amount <= 0) next.amount = "Enter an amount above zero"
    else if (source && amount > source.balance) next.amount = `${source.name} holds ${formatMoney(source.balance, { currency })}`
    if (!date || date > latest) next.date = "Pick today or an earlier day"
    setErrors(next)
    if (Object.keys(next).length) return
    const undo = dataActions.transfer(entityId, { fromId: from, toId: to, amount: amount!, date, note: note.trim() || undefined })
    const target = active.find((account) => account.id === to)
    onOpenChange(false)
    toast(`${formatMoney(amount!, { currency })} moved`, { description: `${source?.name} → ${target?.name}`, action: { label: "Undo", onClick: undo } })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Transfer" description="Move money between this entity's accounts." formId="transfer" submitLabel="Transfer">
      <form id="transfer" onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-from">From</Label>
          <Select value={from} onValueChange={setFrom}>
            <SelectTrigger id="transfer-from" className="w-full" aria-invalid={Boolean(errors.from) || undefined}>
              <SelectValue placeholder="Choose an account" />
            </SelectTrigger>
            <SelectContent>
              {active.map((account) => (
                <SelectItem key={account.id} value={account.id}>
                  <AccountOption account={account} />
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.from && <p className="text-caption text-negative-text">{errors.from}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-to">To</Label>
          <Select value={to} onValueChange={setTo}>
            <SelectTrigger id="transfer-to" className="w-full" aria-invalid={Boolean(errors.to) || undefined}>
              <SelectValue placeholder="Choose an account" />
            </SelectTrigger>
            <SelectContent>
              {active
                .filter((account) => account.id !== from)
                .map((account) => (
                  <SelectItem key={account.id} value={account.id}>
                    <AccountOption account={account} />
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
          {errors.to && <p className="text-caption text-negative-text">{errors.to}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-amount">Amount</Label>
          <MoneyInput id="transfer-amount" size="lg" value={amount} onChange={setAmount} invalid={Boolean(errors.amount)} placeholder="0.00" />
          {errors.amount ? (
            <p className="text-caption text-negative-text">{errors.amount}</p>
          ) : (
            source && (
              <p className="text-caption text-muted-foreground">
                Available <Money value={source.balance} />
              </p>
            )
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-date">Date</Label>
          <DatePicker id="transfer-date" value={date} onChange={setDate} max={latest} invalid={Boolean(errors.date)} />
          {errors.date && <p className="text-caption text-negative-text">{errors.date}</p>}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="transfer-note">Note</Label>
          <Textarea id="transfer-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="What is it for?" rows={2} maxLength={240} />
        </div>
      </form>
    </FormSheet>
  )
}

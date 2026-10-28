"use client"

import * as React from "react"
import { toast } from "sonner"

import { FormSheet } from "@/components/kit/form-sheet"
import { MoneyInput } from "@/components/kit/money-input"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { CardArt } from "@/features/cards/card-art"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { dataActions } from "@/lib/data/store"
import { maskAccount } from "@/lib/format"
import { useAccounts } from "@/lib/queries/accounts"
import { cn } from "@/lib/utils"
import type { Card, CardNetwork, CardTier } from "@/types/finance"

const networks: CardNetwork[] = ["Arcus", "Corda", "Lumio", "Tessera"]
const tiers: { value: CardTier; label: string }[] = [
  { value: "sapphire", label: "Sapphire" },
  { value: "graphite", label: "Graphite" },
  { value: "aurum", label: "Aurum" },
  { value: "pearl", label: "Pearl" },
]

type Errors = Partial<Record<"nickname" | "last4" | "expiry" | "limit" | "account", string>>

/** "08/28" → still valid this month or later? */
function expiryOk(value: string, now: string) {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value)
  if (!match) return false
  const key = `20${match[2]}-${match[1]}`
  return key >= now.slice(0, 7)
}

/**
 * Add card (§12.8 header action, the palette's "Add card"): nickname, credit or debit, network, the card's look, its
 * last four digits and expiry, the limit (credit) and the account it draws on or that pays it. A live preview of the
 * art above the form.
 */
export function AddCardSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const { entityId } = useWorkspace()
  const accounts = useAccounts()
  const active = (accounts.data?.accounts ?? []).filter((account) => account.status === "active" && account.group === "bank")
  const [type, setType] = React.useState<Card["type"]>("credit")
  const [nickname, setNickname] = React.useState("")
  const [network, setNetwork] = React.useState<CardNetwork>("Arcus")
  const [tier, setTier] = React.useState<CardTier>("graphite")
  const [last4, setLast4] = React.useState("")
  const [expiry, setExpiry] = React.useState("")
  const [limit, setLimit] = React.useState<number | null>(null)
  const [account, setAccount] = React.useState("")
  const [errors, setErrors] = React.useState<Errors>({})

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setType("credit")
      setNickname("")
      setNetwork("Arcus")
      setTier("graphite")
      setLast4("")
      setExpiry("")
      setLimit(null)
      setAccount(active.find((candidate) => candidate.primary)?.id ?? "")
      setErrors({})
    }
  }

  const preview: Card = {
    id: "preview",
    entityId,
    nickname: nickname || "New card",
    type,
    network,
    tier,
    last4: last4.padEnd(4, "•"),
    holder: "AVERY LUND",
    expiry: expiry || "MM/YY",
    status: "active",
    isDefault: false,
    currency: "USD",
    linkedAccountId: account,
  }

  function submit(event: React.FormEvent) {
    event.preventDefault()
    const next: Errors = {}
    if (nickname.trim().length < 2) next.nickname = "Give the card a name of at least 2 characters"
    if (!/^\d{4}$/.test(last4)) next.last4 = "Enter the last 4 digits"
    if (!expiryOk(expiry, workspaceDay(today()))) next.expiry = "Use MM/YY, this month or later"
    if (type === "credit" && (!limit || limit <= 0)) next.limit = "Enter a limit above zero"
    if (!account) next.account = type === "credit" ? "Choose the account that pays it" : "Choose the account it draws on"
    setErrors(next)
    if (Object.keys(next).length) return
    const { card, undo } = dataActions.addCard(entityId, { nickname: nickname.trim(), type, network, tier, last4, expiry, linkedAccountId: account, limit: type === "credit" ? limit! : undefined })
    onOpenChange(false)
    toast(`${card.nickname} added`, { description: `${card.network} ${card.type} •••• ${card.last4}`, action: { label: "Undo", onClick: undo } })
  }

  return (
    <FormSheet open={open} onOpenChange={onOpenChange} title="Add card" description="Issue or link a company card." formId="add-card" submitLabel="Add card">
      <form id="add-card" onSubmit={submit} className="flex flex-col gap-5" noValidate>
        <CardArt card={preview} className="mx-auto w-full max-w-72" />
        <SegmentedControl ariaLabel="Card type" fullWidth value={type} onChange={setType} options={[{ value: "credit", label: "Credit" }, { value: "debit", label: "Debit" }]} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="card-nickname">Nickname</Label>
          <Input id="card-nickname" value={nickname} onChange={(event) => setNickname(event.target.value)} placeholder="Card nickname" aria-invalid={Boolean(errors.nickname) || undefined} />
          {errors.nickname && <p className="text-caption text-negative-text">{errors.nickname}</p>}
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="card-network">Network</Label>
            <Select value={network} onValueChange={(value) => setNetwork(value as CardNetwork)}>
              <SelectTrigger id="card-network" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {networks.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-small font-medium" id="card-tier-label">
              Look
            </span>
            <div role="radiogroup" aria-labelledby="card-tier-label" className="flex gap-2">
              {tiers.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={tier === option.value}
                  aria-label={option.label}
                  title={option.label}
                  onClick={() => setTier(option.value)}
                  className={cn("h-9 flex-1 rounded-lg border focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-popover focus-visible:outline-none", tier === option.value && "ring-2 ring-primary ring-offset-2 ring-offset-popover")}
                  style={{ background: `linear-gradient(135deg, var(--card-art-${option.value}-from), var(--card-art-${option.value}-to))` }}
                />
              ))}
            </div>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="card-last4">Last 4 digits</Label>
            <Input id="card-last4" inputMode="numeric" maxLength={4} value={last4} onChange={(event) => setLast4(event.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="0000" className="font-mono" aria-invalid={Boolean(errors.last4) || undefined} />
            {errors.last4 && <p className="text-caption text-negative-text">{errors.last4}</p>}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="card-expiry">Expiry</Label>
            <Input
              id="card-expiry"
              inputMode="numeric"
              maxLength={5}
              value={expiry}
              onChange={(event) => {
                const digits = event.target.value.replace(/\D/g, "").slice(0, 4)
                setExpiry(digits.length > 2 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits)
              }}
              placeholder="MM/YY"
              className="font-mono"
              aria-invalid={Boolean(errors.expiry) || undefined}
            />
            {errors.expiry && <p className="text-caption text-negative-text">{errors.expiry}</p>}
          </div>
        </div>
        {type === "credit" && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="card-limit">Credit limit</Label>
            <MoneyInput id="card-limit" value={limit} onChange={setLimit} invalid={Boolean(errors.limit)} placeholder="0.00" />
            {errors.limit && <p className="text-caption text-negative-text">{errors.limit}</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="card-account">{type === "credit" ? "Paid from" : "Draws on"}</Label>
          <Select value={account} onValueChange={setAccount}>
            <SelectTrigger id="card-account" className="w-full" aria-invalid={Boolean(errors.account) || undefined}>
              <SelectValue placeholder="Choose an account" />
            </SelectTrigger>
            <SelectContent>
              {active.map((candidate) => (
                <SelectItem key={candidate.id} value={candidate.id}>
                  {candidate.name} <span className="font-mono text-caption text-muted-foreground">{maskAccount(candidate.number)}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {errors.account && <p className="text-caption text-negative-text">{errors.account}</p>}
        </div>
      </form>
    </FormSheet>
  )
}

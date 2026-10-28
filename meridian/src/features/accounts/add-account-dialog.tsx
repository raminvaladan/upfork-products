"use client"

import { ArrowLeft, CircleCheck, Search } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { EntityLogo } from "@/components/kit/entity-logo"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { useWorkspace } from "@/hooks/use-workspace"
import { entityById } from "@/lib/data/entities"
import { dataActions } from "@/lib/data/store"
import { cn } from "@/lib/utils"
import { currencies, type Currency } from "@/types/entity"
import type { Account } from "@/types/finance"

type Provider = { name: string; kind: "bank" | "wallet"; note: string }

/** Institutions a workspace can connect (all invented; the entity's own ones come first). */
const providers: Provider[] = [
  { name: "Larkspur Bank", kind: "bank", note: "Business banking" },
  { name: "Corvane Bank", kind: "bank", note: "Payroll & treasury" },
  { name: "Northgate Bank", kind: "bank", note: "Reserves & deposits" },
  { name: "Altmark Bank", kind: "bank", note: "Euro accounts" },
  { name: "Brenner Bank", kind: "bank", note: "Euro accounts" },
  { name: "Harbor & Vale", kind: "bank", note: "Private banking" },
  { name: "Ironleaf Credit Union", kind: "bank", note: "Member-owned" },
  { name: "Sablecrest Bank", kind: "bank", note: "Commercial lending" },
  { name: "Quillpay", kind: "wallet", note: "Digital wallet" },
  { name: "Cartwise", kind: "wallet", note: "Checkout wallet" },
  { name: "Pennant Pay", kind: "wallet", note: "Payouts" },
]

const bankKinds: { value: Account["kind"]; label: string }[] = [
  { value: "checking", label: "Checking" },
  { value: "savings", label: "Savings" },
  { value: "payroll", label: "Payroll" },
  { value: "reserve", label: "Reserve" },
]

/**
 * Add account (§12.7 [new]): step 1 finds the institution (search + logo grid), step 2 sets the account type, nickname,
 * currency and whether it becomes the primary account, then a success state. The account starts at a zero balance
 * until its first sync.
 */
export function AddAccountDialog({ open, onOpenChange, onAdded }: { open: boolean; onOpenChange: (open: boolean) => void; onAdded?: (account: Account) => void }) {
  const { entityId } = useWorkspace()
  const entityCurrency = entityById(entityId).currency
  const [step, setStep] = React.useState<"institution" | "details" | "done">("institution")
  const [query, setQuery] = React.useState("")
  const [provider, setProvider] = React.useState<Provider | null>(null)
  const [kind, setKind] = React.useState<Account["kind"]>("checking")
  const [name, setName] = React.useState("")
  const [currency, setCurrency] = React.useState<Currency>(entityCurrency)
  const [primary, setPrimary] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [added, setAdded] = React.useState<{ account: Account; undo: () => void } | null>(null)

  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setStep("institution")
      setQuery("")
      setProvider(null)
      setError(null)
      setAdded(null)
    }
  }

  const matches = providers.filter((candidate) => candidate.name.toLowerCase().includes(query.trim().toLowerCase()))

  function choose(next: Provider) {
    setProvider(next)
    setKind(next.kind === "wallet" ? "wallet" : "checking")
    setName("")
    setCurrency(entityCurrency)
    setPrimary(false)
    setError(null)
    setStep("details")
  }

  function connect(event: React.FormEvent) {
    event.preventDefault()
    if (!provider) return
    const nickname = name.trim()
    if (nickname.length < 2) return setError("Give the account a name of at least 2 characters")
    const result = dataActions.addAccount(entityId, { name: nickname, institution: provider.name, kind, currency, primary })
    setAdded(result)
    setStep("done")
    onAdded?.(result.account)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 p-0 sm:max-w-lg" data-slot="add-account-dialog">
        {step === "institution" && (
          <>
            <DialogHeader className="border-b p-5 text-left">
              <DialogTitle className="text-h2">Add account</DialogTitle>
              <DialogDescription>Step 1 of 2 · Find the bank or wallet that holds it.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-4 p-5">
              <div className="relative">
                <Search aria-hidden strokeWidth={1.75} className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search institutions" aria-label="Search institutions" className="pl-8" autoFocus />
              </div>
              {matches.length === 0 ? (
                <p className="py-6 text-center text-small text-muted-foreground">No institution matches “{query.trim()}”.</p>
              ) : (
                <ul className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3" aria-label="Institutions">
                  {matches.map((candidate) => (
                    <li key={candidate.name}>
                      <button
                        type="button"
                        onClick={() => choose(candidate)}
                        className="flex w-full flex-col items-start gap-2 rounded-lg border bg-card p-3 text-left transition-[background-color,translate] duration-(--dur-fast) hover:-translate-y-px hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:hover:translate-y-0"
                      >
                        <EntityLogo name={candidate.name} size="md" />
                        <span className="flex min-w-0 flex-col">
                          <span className="text-body-strong">{candidate.name}</span>
                          <span className="text-caption text-muted-foreground">{candidate.note}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}

        {step === "details" && provider && (
          <form onSubmit={connect} noValidate>
            <DialogHeader className="border-b p-5 text-left">
              <div className="flex items-center gap-2">
                <Button type="button" variant="ghost" size="icon-xs" aria-label="Back to institutions" onClick={() => setStep("institution")}>
                  <ArrowLeft strokeWidth={1.75} />
                </Button>
                <DialogTitle className="text-h2">Add account</DialogTitle>
              </div>
              <DialogDescription>Step 2 of 2 · The account at {provider.name}.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-5 p-5">
              <div className="flex items-center gap-3 rounded-lg border bg-card p-3">
                <EntityLogo name={provider.name} size="md" />
                <span className="flex flex-col">
                  <span className="text-body-strong">{provider.name}</span>
                  <span className="text-caption text-muted-foreground">{provider.note}</span>
                </span>
              </div>
              {provider.kind === "bank" && (
                <div className="flex flex-col gap-2">
                  <Label>Account type</Label>
                  <SegmentedControl ariaLabel="Account type" fullWidth value={kind} onChange={setKind} options={bankKinds} />
                </div>
              )}
              <div className="flex flex-col gap-2">
                <Label htmlFor="account-name">Nickname</Label>
                <Input id="account-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Account nickname" aria-invalid={Boolean(error) || undefined} aria-describedby={error ? "account-name-error" : undefined} />
                {error && (
                  <p id="account-name-error" className="text-caption text-negative-text">
                    {error}
                  </p>
                )}
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="account-currency">Currency</Label>
                  <Select value={currency} onValueChange={(value) => setCurrency(value as Currency)}>
                    <SelectTrigger id="account-currency" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-end justify-between gap-3 pb-2">
                  <Label htmlFor="account-primary" className="flex flex-col items-start gap-0.5">
                    Primary account
                    <span className="text-caption font-normal text-muted-foreground">Used first for payments</span>
                  </Label>
                  <Switch id="account-primary" checked={primary} onCheckedChange={setPrimary} />
                </div>
              </div>
            </div>
            <DialogFooter className="border-t p-5">
              <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit">Connect account</Button>
            </DialogFooter>
          </form>
        )}

        {step === "done" && added && (
          <>
            <DialogHeader className="sr-only">
              <DialogTitle>Account added</DialogTitle>
              <DialogDescription>{added.account.name} is connected.</DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center gap-3 px-5 pt-8 pb-6 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-positive-soft text-positive-text">
                <CircleCheck strokeWidth={1.75} className="size-6" />
              </span>
              <p className="text-h2">{added.account.name} is connected</p>
              <p className="max-w-sm text-small text-pretty text-muted-foreground">
                {added.account.institution} · {added.account.currency}
                {primary ? " · now your primary account" : ""}. The balance appears after the first sync, usually within a few minutes.
              </p>
            </div>
            <DialogFooter className={cn("border-t p-5")}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  added.undo()
                  onOpenChange(false)
                  toast(`${added.account.name} removed`)
                }}
              >
                Undo
              </Button>
              <Button type="button" variant="secondary" onClick={() => setStep("institution")}>
                Add another
              </Button>
              <Button type="button" onClick={() => onOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

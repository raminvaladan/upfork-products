"use client"

import { Check, CircleX, Clock, Flag, X } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { Combobox } from "@/components/kit/combobox"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Textarea } from "@/components/ui/textarea"
import { ReceiptDropzone } from "@/features/transactions/receipt-dropzone"
import { useWorkspace } from "@/hooks/use-workspace"
import { categories, categoryById } from "@/lib/data/categories"
import { today } from "@/lib/data/clock"
import { addDays, diffDays, workspaceDay } from "@/lib/data/dates"
import { sumBy } from "@/lib/data/seed"
import { dataActions } from "@/lib/data/store"
import { formatDate, maskAccount } from "@/lib/format"
import { useAccounts, useCards } from "@/lib/queries/accounts"
import { useTransactions } from "@/lib/queries/cash"
import { cn } from "@/lib/utils"
import type { Transaction } from "@/types/finance"

/**
 * Transaction pieces shared by every page that lists ledger rows (Cash flow, Transactions, the kit): account names,
 * the signed amount, and the detail sheet a row opens.
 */

/** "Business Checking •• 1234" / "Corporate card •••• 4418". */
export function useAccountNames() {
  const accounts = useAccounts()
  const cards = useCards()
  return React.useMemo(() => {
    const names = new Map<string, { name: string; masked: string }>()
    for (const account of accounts.data?.accounts ?? []) {
      names.set(account.id, { name: account.name, masked: account.group === "bank" ? maskAccount(account.number) : "" })
    }
    for (const card of cards.data?.cards ?? []) names.set(card.id, { name: card.nickname, masked: `•••• ${card.last4}` })
    return names
  }, [accounts.data, cards.data])
}

export function TransactionAmount({ row }: { row: Transaction }) {
  // §7.2: inflows positive with "+", ordinary outflows foreground with "−" (an expense is not a loss).
  return <Money value={row.amount} sign tone={row.amount > 0 ? "positive" : "default"} className={cn(row.status === "failed" && "text-muted-foreground line-through")} />
}

type Step = { label: string; detail: string; state: "done" | "waiting" | "failed" }

const stamp = (day: string, time?: string) => `${formatDate(day, "short")}${time ? ` · ${time}` : ""}`

const addMinutes = (time: string, minutes: number) => {
  const [hours, mins] = time.split(":").map(Number)
  const total = Math.min(23 * 60 + 59, hours * 60 + mins + minutes)
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`
}

/**
 * Created → Authorized → Settled (§12.4). Card payments settle the next day, everything else the same day; a pending
 * row waits for its settlement, a failed one stops at "Declined".
 */
export function transactionSteps(row: Transaction): Step[] {
  const created: Step = { label: "Created", detail: stamp(row.date, row.time), state: "done" }
  if (row.status === "failed") {
    return [created, { label: "Declined", detail: row.method === "Card" ? "The card was declined" : "The payment was returned", state: "failed" }]
  }
  const authorized: Step = { label: "Authorized", detail: stamp(row.date, addMinutes(row.time, row.method === "Card" ? 1 : 0)), state: "done" }
  const settleDay = row.method === "Card" ? addDays(row.date, 1) : row.date
  const todayDay = workspaceDay(today())
  if (row.status === "pending") {
    return [created, authorized, { label: "Settled", detail: `Expected ${formatDate(settleDay < todayDay ? addDays(todayDay, 1) : settleDay, "short")}`, state: "waiting" }]
  }
  return [created, authorized, { label: "Settled", detail: stamp(settleDay > todayDay ? todayDay : settleDay), state: "done" }]
}

function StatusTimeline({ row }: { row: Transaction }) {
  const steps = transactionSteps(row)
  return (
    <ol aria-label="Status" className="grid gap-2" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
      {steps.map((step, index) => {
        const Icon = step.state === "done" ? Check : step.state === "failed" ? CircleX : Clock
        return (
          <li key={step.label} className="flex min-w-0 flex-col gap-1.5">
            <span className="flex items-center gap-1.5">
              <span
                aria-hidden
                className={cn(
                  "flex size-5 shrink-0 items-center justify-center rounded-full",
                  step.state === "done" && "bg-positive-soft text-positive-text",
                  step.state === "waiting" && "bg-warning-soft text-warning-text",
                  step.state === "failed" && "bg-negative-soft text-negative-text",
                )}
              >
                <Icon strokeWidth={2} className="size-3" />
              </span>
              {index < steps.length - 1 && <span aria-hidden className={cn("h-px flex-1", step.state === "done" ? "bg-positive/40" : "bg-border")} />}
            </span>
            <span className="text-caption font-medium text-foreground">
              {step.label}
              <span className="sr-only"> — {step.state === "done" ? "done" : step.state === "waiting" ? "waiting" : "stopped"}</span>
            </span>
            <span className="truncate text-caption text-muted-foreground">{step.detail}</span>
          </li>
        )
      })}
    </ol>
  )
}

/**
 * The transaction detail sheet (§12.4): the amount large, the status timeline, the counterparty with its recent
 * activity, account and method, an editable category, tags, a note, a receipt, and similar transactions (which open in
 * the same sheet). Edits land in the ledger at once, a category change with Undo.
 */
export function TransactionSheet({ row, onOpenChange, accountName }: { row: Transaction | null; onOpenChange: (open: boolean) => void; accountName: (id: string) => string }) {
  // a similar transaction opens in place of the one the sheet was opened with
  const [current, setCurrent] = React.useState<Transaction | null>(row)
  const [lastRow, setLastRow] = React.useState(row)
  if (row !== lastRow) {
    setLastRow(row)
    setCurrent(row)
  }
  const shown = current ?? row
  return (
    <Sheet open={Boolean(row)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="transaction-sheet">
        {shown && <TransactionDetail key={shown.id} row={shown} accountName={accountName} onOpenRow={setCurrent} />}
      </SheetContent>
    </Sheet>
  )
}

function TransactionDetail({ row, accountName, onOpenRow }: { row: Transaction; accountName: (id: string) => string; onOpenRow: (row: Transaction) => void }) {
  const { entityId } = useWorkspace()
  const ledger = useTransactions({ range: "all" })
  // edits show at once; the ledger refreshes behind them
  const [categoryId, setCategoryId] = React.useState(row.categoryId)
  const [tags, setTags] = React.useState(row.tags ?? [])
  const [tagDraft, setTagDraft] = React.useState("")
  const [note, setNote] = React.useState(row.note ?? "")
  const [receipt, setReceipt] = React.useState(row.receipt ?? null)
  const [flagged, setFlagged] = React.useState(Boolean(row.flagged))
  const category = categoryById(categoryId)
  const ids = React.useId()

  const categoryOptions = categories
    .filter((candidate) => candidate.group === row.group)
    .map((candidate) => ({ value: candidate.id, label: candidate.name, icon: candidate.icon, description: candidate.kind }))

  const counterparty = React.useMemo(() => {
    const rows = ledger.data ?? []
    const since = addDays(row.date, -90)
    const same = rows.filter((candidate) => candidate.merchant === row.merchant && candidate.date >= since && candidate.status !== "failed")
    const similar = rows.filter((candidate) => candidate.id !== row.id && candidate.merchant === row.merchant)
    const fallback = rows.filter((candidate) => candidate.id !== row.id && candidate.merchant !== row.merchant && candidate.categoryId === row.categoryId)
    return {
      count: same.length,
      total: sumBy(same, (candidate) => candidate.amount),
      similar: (similar.length >= 2 ? similar : [...similar, ...fallback]).slice(0, 4),
      byMerchant: similar.length >= 2,
    }
  }, [ledger.data, row])

  function changeCategory(next: string) {
    const before = categoryId
    if (next === before) return
    setCategoryId(next as Transaction["categoryId"])
    dataActions.updateTransactions(entityId, [row.id], { categoryId: next as Transaction["categoryId"] })
    toast(`Moved to ${categoryById(next as Transaction["categoryId"]).name}`, {
      action: {
        label: "Undo",
        onClick: () => {
          setCategoryId(before)
          dataActions.updateTransactions(entityId, [row.id], { categoryId: before })
        },
      },
    })
  }

  function saveTags(next: string[]) {
    setTags(next)
    dataActions.updateTransactions(entityId, [row.id], { tags: next })
  }

  function addTag() {
    const tag = tagDraft.trim().replace(/^#/, "")
    setTagDraft("")
    if (!tag || tags.some((existing) => existing.toLowerCase() === tag.toLowerCase())) return
    saveTags([...tags, tag])
  }

  return (
    <>
      <SheetHeader className="gap-4 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <EntityLogo name={row.merchant} size="md" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate text-h2">{row.merchant}</SheetTitle>
            <SheetDescription className="truncate">{row.description}</SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <Money value={row.amount} sign size="display" tone={row.amount > 0 ? "positive" : "default"} className={cn(row.status === "failed" && "text-muted-foreground line-through")} />
          <span className="flex items-center gap-1.5 pb-1.5">
            {flagged && <StatusBadge status="needs-review" label="Flagged" />}
            <StatusBadge status={row.status} />
          </span>
        </div>
        <StatusTimeline row={row} />
      </SheetHeader>

      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <section aria-label="Counterparty" className="flex items-center gap-3 rounded-lg border bg-card p-3">
          <EntityLogo name={row.merchant} size="sm" />
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate text-body-strong">{row.merchant}</span>
            <span className="truncate text-caption text-muted-foreground">
              {ledger.isPending ? "…" : `${counterparty.count} ${counterparty.count === 1 ? "transaction" : "transactions"} in 90 days`} · {categoryById(row.categoryId).kind}
            </span>
          </div>
          {!ledger.isPending && <Money value={counterparty.total} sign compact tone={counterparty.total > 0 ? "positive" : "default"} className="text-body-strong" />}
        </section>

        <dl className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-3 text-small">
          <dt className="text-muted-foreground">Date</dt>
          <dd>
            {formatDate(row.date, "medium")} · {row.time}
          </dd>
          <dt className="text-muted-foreground">Account</dt>
          <dd className="truncate">{accountName(row.accountId)}</dd>
          <dt className="text-muted-foreground">Method</dt>
          <dd>{row.method}</dd>
          <dt className="text-muted-foreground">
            <Label htmlFor={`${ids}-category`} className="text-small font-normal text-muted-foreground">
              Category
            </Label>
          </dt>
          <dd>
            <Combobox id={`${ids}-category`} options={categoryOptions} value={categoryId} onChange={changeCategory} searchPlaceholder="Search categories" />
          </dd>
          <dt className="text-muted-foreground">Kind</dt>
          <dd className="text-muted-foreground">{category.kind}</dd>
          <dt className="text-muted-foreground">Reference</dt>
          <dd className="truncate font-mono text-caption text-muted-foreground">{row.id}</dd>
        </dl>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${ids}-tag`}>Tags</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            {tags.map((tag) => (
              <span key={tag} className="inline-flex h-6 items-center gap-1 rounded-full bg-muted pr-1 pl-2.5 text-caption text-foreground">
                {tag}
                <button type="button" onClick={() => saveTags(tags.filter((existing) => existing !== tag))} aria-label={`Remove tag ${tag}`} className="flex size-4 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none">
                  <X strokeWidth={2} className="size-3" />
                </button>
              </span>
            ))}
            <Input
              id={`${ids}-tag`}
              value={tagDraft}
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault()
                  addTag()
                }
              }}
              onBlur={addTag}
              placeholder={tags.length ? "Add another" : "Add a tag, then Enter"}
              className="h-7 w-40 flex-1 text-small"
            />
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${ids}-note`}>Note</Label>
          <Textarea
            id={`${ids}-note`}
            value={note}
            onChange={(event) => setNote(event.target.value)}
            onBlur={() => {
              if (note.trim() === (row.note ?? "")) return
              dataActions.updateTransactions(entityId, [row.id], { note: note.trim() || undefined })
              toast("Note saved")
            }}
            placeholder="What was it for?"
            rows={2}
            maxLength={240}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor={`${ids}-receipt`}>Receipt</Label>
          <ReceiptDropzone
            id={`${ids}-receipt`}
            value={receipt}
            onChange={(next) => {
              setReceipt(next)
              dataActions.updateTransactions(entityId, [row.id], { receipt: next ?? undefined })
              if (next) toast("Receipt attached", { description: next.name })
            }}
          />
        </div>

        <section aria-labelledby={`${ids}-similar`} className="flex flex-col gap-1">
          <h3 id={`${ids}-similar`} className="text-body-strong">
            Similar transactions
            <span className="ml-1.5 text-caption font-normal text-muted-foreground">{counterparty.byMerchant ? `with ${row.merchant}` : `in ${categoryById(row.categoryId).name}`}</span>
          </h3>
          {ledger.isPending ? (
            <SkeletonLines lines={4} className="pt-2" />
          ) : counterparty.similar.length === 0 ? (
            <p className="py-2 text-small text-muted-foreground">Nothing like it yet.</p>
          ) : (
            <ul className="flex flex-col">
              {counterparty.similar.map((similar) => (
                <li key={similar.id}>
                  <button
                    type="button"
                    onClick={() => onOpenRow(similar)}
                    className="-mx-2 flex w-[calc(100%+1rem)] items-center gap-3 rounded-lg p-2 text-left transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    <span className="w-14 shrink-0 text-caption text-muted-foreground tabular-nums">{formatDate(similar.date, "short")}</span>
                    <span className="min-w-0 flex-1 truncate text-small">{similar.description}</span>
                    <TransactionAmount row={similar} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="flex items-center justify-between gap-2 border-t bg-popover px-5 py-4">
        <span className="text-caption text-muted-foreground">{diffDays(workspaceDay(today()), row.date) <= 0 ? "Booked today" : `Booked ${formatDate(row.date, "relative")}`}</span>
        <Button
          variant="secondary"
          onClick={() => {
            const next = !flagged
            setFlagged(next)
            dataActions.updateTransactions(entityId, [row.id], { flagged: next })
            toast(next ? "Flagged for review" : "Flag removed")
          }}
        >
          <Flag strokeWidth={1.75} />
          {flagged ? "Remove flag" : "Flag for review"}
        </Button>
      </div>
    </>
  )
}

/** "Business Checking •• 1234" for an account or card id. */
export function useAccountName() {
  const names = useAccountNames()
  return React.useCallback(
    (id: string) => {
      const entry = names.get(id)
      return entry ? `${entry.name}${entry.masked ? ` ${entry.masked}` : ""}` : "—"
    },
    [names],
  )
}

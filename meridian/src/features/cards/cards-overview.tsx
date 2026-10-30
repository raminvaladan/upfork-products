"use client"

import { CalendarClock, CreditCard, Eye, EyeOff, Gauge, Plus, ReceiptText, Wallet } from "lucide-react"
import Link from "@/components/kit/intent-link"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { ConfirmDialog } from "@/components/kit/confirm-dialog"
import { useCurrency } from "@/components/kit/currency-context"
import { ExportMenu } from "@/components/kit/export-menu"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { MoneyInput } from "@/components/kit/money-input"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, Skeleton } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import { AddCardSheet } from "@/features/cards/add-card-sheet"
import { CardArt } from "@/features/cards/card-art"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { chartSlots } from "@/lib/colors"
import { share } from "@/lib/data/seed"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatMoney, formatNumber, formatPercent, maskAccount } from "@/lib/format"
import { useAccounts, useCards } from "@/lib/queries/accounts"

import type { Card } from "@/types/finance"

const pageParsers = { sheet: parseAsStringLiteral(["new"] as const) }
const REVEAL_SECONDS = 30

/** Cards (§12.8): every credit and debit card of the entity — utilisation, statements due, and each card's controls. */
export function CardsOverview() {
  const { entityId } = useWorkspace()
  const [state, setState] = useQueryStates(pageParsers)
  const query = useCards()
  const accounts = useAccounts()
  const [confirm, setConfirm] = React.useState<Card | null>(null)
  const [revealed, setRevealed] = React.useState<{ id: string; until: number } | null>(null)
  const [now, setNow] = React.useState(0)
  const adding = state.sheet === "new"
  const setAdding = (next: boolean) => void setState({ sheet: next ? "new" : null })
  const data = query.data
  const due = new Set((data?.due ?? []).map((card) => card.id))
  const accountNames = new Map((accounts.data?.accounts ?? []).map((account) => [account.id, `${account.name} ${maskAccount(account.number)}`]))

  // "Reveal details" shows the full number for 30 s, then hides it again by itself
  React.useEffect(() => {
    if (!revealed) return
    const tick = () => {
      const current = Date.now()
      setNow(current)
      if (current >= revealed.until) setRevealed(null)
    }
    tick()
    const timer = window.setInterval(tick, 1000)
    return () => window.clearInterval(timer)
  }, [revealed])

  function toggleFreeze(card: Card, frozen: boolean) {
    dataActions.setCardStatus(entityId, card.id, frozen ? "frozen" : "active")
    if (frozen && revealed?.id === card.id) setRevealed(null)
    toast(frozen ? `${card.nickname} is frozen` : `${card.nickname} is active again`, {
      description: frozen ? "New purchases are declined until you unfreeze it." : undefined,
      action: { label: "Undo", onClick: () => dataActions.setCardStatus(entityId, card.id, frozen ? "active" : "frozen") },
    })
  }

  const cards = [...(data?.cards ?? [])].sort((a, b) => Number(b.isDefault) - Number(a.isDefault) || (a.type === b.type ? 0 : a.type === "credit" ? -1 : 1))

  const csv = () =>
    data && {
      title: "Cards",
      header: ["Card", "Network", "Type", "Last 4", "Expiry", "Status", "Balance", "Limit", "Statement due", "Minimum due"],
      rows: data.cards.map((card) => [card.nickname, card.network, card.type, card.last4, card.expiry, card.status, card.balance ?? "", card.limit ?? "", card.statementDue ?? "", card.minimumDue ?? ""]),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Cards"
        description="Credit and debit cards across all accounts."
        meta={<UpdatedMeta />}
        actions={
          <>
            <ExportMenu csv={() => csv() ?? null} />
            <Button onClick={() => setAdding(true)}>
              <Plus strokeWidth={1.75} />
              Add card
            </Button>
          </>
        }
        className="mb-1"
      />

      <KpiStrip>
        <StatCard label="Total cards" icon={CreditCard} loading={query.isPending} value={data && formatNumber(data.summary.total)} footnote={data && `${data.cards.filter((card) => card.status === "frozen").length} frozen`} />
        <StatCard label="Credit cards" icon={Wallet} loading={query.isPending} value={data && formatNumber(data.summary.credit)} footnote={data && <><Money value={data.utilization.limit} compact /> in limits</>} />
        <StatCard label="Debit cards" icon={CreditCard} loading={query.isPending} value={data && formatNumber(data.summary.debit)} footnote="Draw on their accounts" />
        <StatCard
          variant={data?.summary.dueSoon ? "alert" : "default"}
          tone="warning"
          label="Due soon"
          icon={CalendarClock}
          loading={query.isPending}
          value={data && formatNumber(data.summary.dueSoon)}
          footnote={
            data &&
            (data.due.length ? (
              <>
                <Money value={data.due.reduce((sum, card) => sum + (card.statementBalance ?? 0), 0)} /> in statements · next {formatDate(data.due[0].statementDue!, "short")}
              </>
            ) : (
              "Nothing due this week"
            ))
          }
        />
      </KpiStrip>

      <CreditUtilization query={query} />

      {query.error ? (
        <div className="rounded-xl border bg-card">
          <ErrorState onRetry={() => void query.refetch()} />
        </div>
      ) : query.isPending ? (
        <div className="grid gap-4 xl:grid-cols-2 xl:gap-5" aria-hidden>
          {[0, 1].map((index) => (
            <Skeleton key={index} className="h-60 rounded-xl" />
          ))}
        </div>
      ) : !cards.length ? (
        <div className="rounded-xl border bg-card">
          <EmptyState title="No cards yet" action={<Button variant="secondary" size="sm" onClick={() => setAdding(true)}>Add card</Button>} />
        </div>
      ) : (
        <ul className="grid gap-4 xl:grid-cols-2 xl:gap-5" aria-label="Cards">
          {cards.map((card) => (
            <li key={card.id}>
              <CardPanel
                card={card}
                dueSoon={due.has(card.id)}
                spent={data?.monthSpend[card.id] ?? 0}
                linkedName={accountNames.get(card.linkedAccountId) ?? "—"}
                revealedFor={revealed?.id === card.id ? Math.max(0, Math.ceil((revealed.until - now) / 1000)) : 0}
                onReveal={() => setConfirm(card)}
                onHide={() => setRevealed(null)}
                onFreeze={(frozen) => toggleFreeze(card, frozen)}
              />
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={Boolean(confirm)}
        onOpenChange={(next) => !next && setConfirm(null)}
        title="Reveal card details?"
        description={`The full number and security code of ${confirm?.nickname ?? "this card"} show for ${REVEAL_SECONDS} seconds. Make sure nobody else can see your screen.`}
        confirmLabel="Reveal"
        onConfirm={() => {
          if (confirm) setRevealed({ id: confirm.id, until: Date.now() + REVEAL_SECONDS * 1000 })
          setConfirm(null)
        }}
      />
      <AddCardSheet open={adding} onOpenChange={setAdding} />
    </div>
  )
}

function CreditUtilization({ query }: { query: ReturnType<typeof useCards> }) {
  const data = query.data?.utilization
  const target = 30
  return (
    <SectionCard title="Credit utilization" description="Owed across credit cards against their limits" className="surface-hero">
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
            <p className="flex flex-wrap items-baseline gap-x-2">
              <Money value={data.used} size="kpi" compact={data.used >= 10_000} />
              <span className="text-body text-muted-foreground">
                of <Money value={data.limit} compact /> · <span className="font-semibold text-foreground">{formatPercent(data.share)}</span>
              </span>
            </p>
            <StatusBadge status={data.share < target ? "on-track" : "watch"} label={data.share < target ? `Healthy · under ${target}%` : `Above ${target}%`} />
          </div>
          <Meter
            size="lg"
            value={data.used}
            max={data.limit}
            segments={data.cards.map((card, index) => ({ value: card.used, color: chartSlots[index] ?? chartSlots[5], label: `${card.label}: ${formatMoney(card.used)}` }))}
            ticks={[{ at: (data.limit * target) / 100, label: `Healthy < ${target}%` }]}
            ariaLabel={`Credit utilization ${formatPercent(data.share)}`}
          />
          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-small" aria-label="Utilization by card">
              {data.cards.map((card, index) => (
                <li key={card.id} className="flex items-center gap-2">
                  <span aria-hidden className="size-2 rounded-sm" style={{ background: chartSlots[index] ?? chartSlots[5] }} />
                  <span className="text-foreground">{card.label}</span>
                  <span className="text-muted-foreground tabular-nums">
                    <Money value={card.used} compact={card.used >= 10_000} /> · {formatPercent(share(card.used, card.limit), { decimals: 0 })}
                  </span>
                </li>
              ))}
            </ul>
            <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <span aria-hidden className="h-3 w-0.5 rounded-full bg-foreground/40" />
              Healthy &lt; {target}%
            </span>
          </div>
        </div>
      )}
    </SectionCard>
  )
}

function LimitPopover({ card }: { card: Card }) {
  const { entityId } = useWorkspace()
  const currency = useCurrency()
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState<number | null>(card.limit ?? null)
  const [error, setError] = React.useState<string | null>(null)
  const owed = card.balance ?? 0
  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next) {
          setValue(card.limit ?? null)
          setError(null)
        }
      }}
    >
      <PopoverTrigger asChild>
        <Button variant="secondary" size="sm" disabled={card.status === "frozen"}>
          <Gauge strokeWidth={1.75} />
          Set limit
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-72 p-4">
        <form
          className="flex flex-col gap-3"
          noValidate
          onSubmit={(event) => {
            event.preventDefault()
            if (!value || value <= 0) return setError("Enter a limit above zero")
            if (value < owed) return setError(`It can't be below what's owed (${formatMoney(owed, { currency })})`)
            const undo = dataActions.setCardLimit(entityId, card.id, value)
            setOpen(false)
            toast(`${card.nickname} limit is now ${formatMoney(value, { currency })}`, { action: { label: "Undo", onClick: undo } })
          }}
        >
          <Label htmlFor={`card-limit-${card.id}`}>Credit limit</Label>
          <MoneyInput id={`card-limit-${card.id}`} value={value} onChange={setValue} invalid={Boolean(error)} placeholder="0.00" autoFocus />
          {error ? <p className="text-caption text-negative-text">{error}</p> : <p className="text-caption text-muted-foreground">Owed today <Money value={owed} /></p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Save
            </Button>
          </div>
        </form>
      </PopoverContent>
    </Popover>
  )
}

function CardPanel({
  card,
  dueSoon,
  spent,
  linkedName,
  revealedFor,
  onReveal,
  onHide,
  onFreeze,
}: {
  card: Card
  dueSoon: boolean
  spent: number
  linkedName: string
  revealedFor: number
  onReveal: () => void
  onHide: () => void
  onFreeze: (frozen: boolean) => void
}) {
  const href = useWorkspaceHref()
  const credit = card.type === "credit"
  const frozen = card.status === "frozen"
  const used = credit && card.limit ? share(card.balance ?? 0, card.limit) : 0
  const switchId = React.useId()
  return (
    <article className="group flex h-full flex-col gap-4 rounded-xl border bg-card p-card shadow-xs inset-shadow-highlight" aria-labelledby={`${switchId}-title`}>
      <div className="flex flex-1 flex-col gap-5 sm:flex-row">
      <div className="flex w-full shrink-0 flex-col gap-2 sm:w-[min(48%,19rem)]">
        <CardArt card={card} revealed={revealedFor > 0} />
        {revealedFor > 0 && (
          <p className="flex items-center justify-between gap-2 text-caption text-muted-foreground" aria-live="polite">
            Hidden again in {revealedFor} s
            <button type="button" onClick={onHide} className="rounded-sm font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none dark:text-primary-soft-foreground">
              Hide now
            </button>
          </p>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-start justify-between gap-2">
            <h3 id={`${switchId}-title`} className="truncate text-card-title">
              {card.nickname}
            </h3>
            <span className="shrink-0 text-caption text-muted-foreground">
              {credit ? "Credit" : "Debit"} · {card.network}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {card.isDefault && <StatusBadge status="default" className="h-5" />}
            {dueSoon && <StatusBadge status="due-soon" className="h-5" />}
            <StatusBadge status={card.status} className="h-5" />
          </div>
        </div>

        {credit ? (
          <div className="flex flex-col gap-2">
            <Meter
              value={used}
              label={<span className="text-muted-foreground">Owed</span>}
              valueLabel={
                <span className="tabular-nums">
                  <Money value={card.balance ?? 0} className="text-foreground" /> of <Money value={card.limit ?? 0} compact={(card.limit ?? 0) >= 10_000} />
                </span>
              }
              ariaLabel={`${card.nickname}: ${formatPercent(used)} of the limit used`}
            />
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-small">
              <dt className="text-muted-foreground">Statement</dt>
              <dd className="text-right tabular-nums">
                {card.statementBalance ? (
                  <>
                    <Money value={card.statementBalance} /> due {card.statementDue ? formatDate(card.statementDue, "short") : "—"}
                  </>
                ) : (
                  <span className="text-muted-foreground">Nothing due</span>
                )}
              </dd>
              <dt className="text-muted-foreground">Minimum</dt>
              <dd className="text-right tabular-nums">{card.minimumDue ? <Money value={card.minimumDue} /> : <span className="text-muted-foreground">—</span>}</dd>
              <dt className="text-muted-foreground">This month</dt>
              <dd className="text-right tabular-nums">
                <Money value={spent} /> spent
              </dd>
            </dl>
          </div>
        ) : (
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-small">
            <dt className="text-muted-foreground">Draws on</dt>
            <dd className="truncate text-right">{linkedName}</dd>
            <dt className="text-muted-foreground">This month</dt>
            <dd className="text-right tabular-nums">
              <Money value={spent} /> spent
            </dd>
            <dt className="text-muted-foreground">Expires</dt>
            <dd className="text-right tabular-nums">{card.expiry}</dd>
          </dl>
        )}

      </div>
      </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-3">
          <span className="mr-auto flex items-center gap-2">
            <Switch id={switchId} checked={frozen} onCheckedChange={onFreeze} />
            <Label htmlFor={switchId} className="text-small font-normal">
              Freeze
            </Label>
          </span>
          {credit && <LimitPopover card={card} />}
          <Button variant="ghost" size="sm" asChild>
            <Link href={href(`/transactions?account=${card.id}`)}>
              <ReceiptText strokeWidth={1.75} />
              Transactions
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={revealedFor > 0 ? onHide : onReveal} disabled={frozen} aria-label={revealedFor > 0 ? `Hide ${card.nickname} details` : `Reveal ${card.nickname} details`}>
            {revealedFor > 0 ? <EyeOff strokeWidth={1.75} /> : <Eye strokeWidth={1.75} />}
            {revealedFor > 0 ? "Hide" : "Reveal"}
          </Button>
        </div>
    </article>
  )
}

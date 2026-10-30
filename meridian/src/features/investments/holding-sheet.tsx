"use client"

import { ArrowDownToLine, ArrowUpFromLine, BellRing, Coins, Plus } from "lucide-react"
import * as React from "react"

import { TimeSeriesArea, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { Delta } from "@/components/kit/delta"
import { EntityLogo } from "@/components/kit/entity-logo"
import { Money } from "@/components/kit/money"
import { SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { LiveFlash, useLiveBook } from "@/features/investments/live"
import { chartSlots } from "@/lib/colors"
import { tradesOf, type CryptoPosition, type EquityPosition, type FundPosition } from "@/lib/data/selectors"
import type { HoldingBook } from "@/lib/data/store"
import { formatDate, formatPercent, formatPrice, formatQuantity } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { useIsMobile } from "@/hooks/use-mobile"
import { useBookPath, useHoldingActivity } from "@/lib/queries/investments"
import { cn } from "@/lib/utils"

export type BookPosition = EquityPosition | CryptoPosition | FundPosition
export type HoldingAction = "buy" | "sell" | "alert" | "edit"

const identity = <T,>(positions: T[]) => positions

/** What a holding is, in one line: "PYLP · Technology · United States", "Alt coins", "Ferngrove · Equity". */
function about(position: BookPosition) {
  const holding = position.holding
  if ("ticker" in holding) return [holding.ticker, holding.sector, holding.country].join(" · ")
  if ("amc" in holding) return [holding.amc, holding.category, holding.sector].join(" · ")
  return [holding.symbol, holding.category].join(" · ")
}

/**
 * The holding detail sheet (§12.9: a row opens it): the live value with the day's move and total return, the price
 * over a year (the same path the portfolio chart is built from), the position's figures, its buys, sells and
 * dividends, and Buy more · Sell · Set alert.
 */
export function HoldingSheet({
  book,
  id,
  positions,
  live = true,
  onOpenChange,
  onAction,
}: {
  book: HoldingBook
  /** The open holding, or null when closed. */
  id: string | null
  /** The book's snapshot positions (the sheet reprices them like the page does). */
  positions: BookPosition[] | undefined
  live?: boolean
  onOpenChange: (open: boolean) => void
  onAction: (action: HoldingAction, position: BookPosition) => void
}) {
  const repriced = useLiveBook(book, positions, identity, live)
  const position = id ? repriced?.find((candidate) => candidate.id === id) : undefined
  // keep the last one on screen while the sheet slides out
  const [shown, setShown] = React.useState<BookPosition | undefined>(position)
  if (position && position !== shown) setShown(position)
  const current = position ?? shown
  return (
    <Sheet open={Boolean(id && position)} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 bg-popover p-0 sm:max-w-120" data-slot="holding-sheet">
        {current && <HoldingDetail key={current.id} book={book} position={current} live={live} onAction={onAction} />}
      </SheetContent>
    </Sheet>
  )
}

function HoldingDetail({ book, position, live, onAction }: { book: HoldingBook; position: BookPosition; live: boolean; onAction: (action: HoldingAction, position: BookPosition) => void }) {
  const path = useBookPath(book)
  const activity = useHoldingActivity(position.id)
  const mobile = useIsMobile()
  const funds = book === "funds"
  const holding = position.holding
  const alert = "alert" in holding ? holding.alert : undefined
  const points = React.useMemo(() => {
    const closes = path.data?.prices[position.id]
    if (!path.data || !closes) return [] as ChartRow[]
    const last = closes.length - 1
    const rows: ChartRow[] = []
    for (let index = Math.max(0, last - 364); index <= last; index += index >= last - 3 ? 1 : 3) {
      if (!Number.isFinite(closes[index]) && index !== last) continue
      rows.push({ label: index === last ? "Today" : formatDate(path.data.dates[index], "medium"), price: index === last ? position.price : closes[index] })
    }
    return rows
  }, [path.data, position.id, position.price])
  const trades = tradesOf({ quantity: position.quantity, avgPrice: position.avgPrice, purchasedOn: position.purchasedOn, trades: holding.trades })
  const dividends = (activity.data ?? []).filter((row) => row.categoryId === "dividends")
  const unit = funds ? "units" : book === "crypto" ? "coins" : "shares"

  const stats: { label: string; value: React.ReactNode }[] = [
    { label: "Quantity", value: `${formatQuantity(position.quantity)} ${unit}` },
    { label: funds ? "Average NAV" : "Average cost", value: <Money value={position.avgPrice} precision="auto" /> },
    { label: "Invested", value: <Money value={position.invested} /> },
    { label: funds ? "NAV" : "Last price", value: live ? <LiveFlash id={position.id}><Money value={position.price} precision="auto" /></LiveFlash> : <Money value={position.price} precision="auto" /> },
    { label: "Overall P&L", value: <Money value={position.pnl} sign tone={position.pnl < 0 ? "negative" : "positive"} /> },
    { label: book === "crypto" ? "24h P&L" : "Day's P&L", value: <Money value={position.dayPnl} sign tone={position.dayPnl < 0 ? "negative" : "positive"} /> },
    { label: "Weight", value: formatPercent(position.weight) },
    { label: "First bought", value: formatDate(trades[0]?.date ?? position.purchasedOn, "medium") },
  ]

  return (
    <>
      <SheetHeader className="gap-3 border-b p-5">
        <div className="flex items-center gap-3 pr-8">
          <EntityLogo name={position.name} size="md" />
          <div className="flex min-w-0 flex-col">
            <SheetTitle className="truncate text-h2">{position.name}</SheetTitle>
            <SheetDescription className="truncate">{about(position)}</SheetDescription>
          </div>
        </div>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="text-caption text-muted-foreground">Current value</span>
            <Money value={position.value} size="display" />
          </div>
          <span className="flex flex-wrap items-center gap-1.5 pb-1.5">
            <Delta value={position.dayShare} intent={intentOf("pnl")} decimals={2} suffix={book === "crypto" ? "24h" : "today"} />
            <Delta value={position.pnlShare} intent={intentOf("pnl")} suffix="overall" />
          </span>
        </div>
        {alert && (
          <p className="flex items-center gap-1.5 text-small text-muted-foreground">
            <BellRing aria-hidden strokeWidth={1.75} className="size-4" />
            Alert when the price goes {alert.direction} <span className="font-medium text-foreground">{formatPrice(alert.price)}</span>
          </p>
        )}
      </SheetHeader>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">
        <ChartCard
          title={funds ? "NAV · 1 year" : "Price · 1 year"}
          loading={path.isPending}
          error={path.error}
          onRetry={() => void path.refetch()}
          skeleton="line"
          height={180}
          empty={!path.isPending && points.length < 2}
          emptyTitle="Bought today: no history yet"
          table={{ columns: [{ key: "label", label: "Date", kind: "text" }, { key: "price", label: funds ? "NAV" : "Price", kind: "price" }], rows: points.map((row) => ({ label: row.label, price: Number(row.price) })) }}
        >
          <TimeSeriesArea data={points} series={{ key: "price", label: funds ? "NAV" : "Price", color: chartSlots[0], kind: "price" }} kind="price" maxXTicks={mobile ? 3 : 4} label={`${position.name} price over a year`} />
        </ChartCard>

        <section aria-labelledby="holding-position" className="flex flex-col gap-3">
          <h3 id="holding-position" className="text-card-title">
            Position
          </h3>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
            {stats.map((stat) => (
              <div key={stat.label} className="flex min-w-0 flex-col gap-0.5">
                <dt className="text-caption text-muted-foreground">{stat.label}</dt>
                <dd className="truncate text-body-strong tabular-nums">{stat.value}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section aria-labelledby="holding-activity" className="flex flex-col gap-2">
          <h3 id="holding-activity" className="text-card-title">
            Transactions
          </h3>
          {activity.isPending ? (
            <SkeletonLines lines={3} />
          ) : (
            <ul className="flex flex-col divide-y">
              {[
                ...trades.map((trade, index) => ({ key: `trade-${index}`, date: trade.date, title: trade.quantity >= 0 ? (index === 0 ? "Bought" : "Bought more") : funds ? "Redeemed" : "Sold", detail: `${formatQuantity(Math.abs(trade.quantity))} ${unit} at ${formatPrice(trade.price)}`, amount: -trade.quantity * trade.price, icon: trade.quantity >= 0 ? ArrowDownToLine : ArrowUpFromLine })),
                ...dividends.map((row) => ({ key: row.id, date: row.date, title: "Dividend", detail: row.description, amount: row.amount, icon: Coins })),
              ]
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((entry) => (
                  <li key={entry.key} className="flex items-center gap-3 py-2.5">
                    <span aria-hidden className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <entry.icon strokeWidth={1.75} className="size-4" />
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col">
                      <span className="text-body-strong">{entry.title}</span>
                      <span className="truncate text-small text-muted-foreground">
                        {formatDate(entry.date, "medium")} · {entry.detail}
                      </span>
                    </div>
                    <Money value={entry.amount} sign tone={entry.amount > 0 ? "positive" : "default"} className="text-body-strong" />
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2 border-t bg-popover px-5 py-4">
        {!funds && (
          <Button variant="ghost" onClick={() => onAction("alert", position)} className="mr-auto">
            <BellRing strokeWidth={1.75} />
            {alert ? "Edit alert" : "Set alert"}
          </Button>
        )}
        <Button variant="secondary" onClick={() => onAction("sell", position)}>
          {funds ? "Redeem" : "Sell"}
        </Button>
        <Button onClick={() => onAction("buy", position)} className={cn(funds && "ml-auto sm:ml-0")}>
          <Plus strokeWidth={1.75} />
          {funds ? "Invest more" : "Buy more"}
        </Button>
      </div>
    </>
  )
}

/** The alert's status chip for the holdings table. */
export function AlertChip({ direction, price }: { direction: "above" | "below"; price: number }) {
  return <StatusBadge status="scheduled" label={`Alert ${direction === "above" ? "≥" : "≤"} ${formatPrice(price)}`} className="h-5" />
}

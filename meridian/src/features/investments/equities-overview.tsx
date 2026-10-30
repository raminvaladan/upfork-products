"use client"

import { BellRing, CalendarClock, Plus } from "lucide-react"
import * as React from "react"

import { StackedBars, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { SplitBar } from "@/components/charts/part-to-whole"
import { ExportMenu } from "@/components/kit/export-menu"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { ErrorState, Skeleton } from "@/components/kit/states"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { useHoldingControls } from "@/features/investments/holding-controls"
import { HoldingsTable } from "@/features/investments/holdings-table"
import { LiveIndicator, useLiveBook } from "@/features/investments/live"
import { BookKpis, Concentration, DistributionCard, MoversCard, PerformanceCard, WatchlistCard, partsOf } from "@/features/investments/sections"
import { livePrice } from "@/hooks/use-live-quotes"
import { chartChrome, chartSlots } from "@/lib/colors"
import { countryNames, equityBook, type EquityPosition } from "@/lib/data/selectors"
import { formatDate, formatNumber, formatPercent } from "@/lib/format"
import { useEquities } from "@/lib/queries/investments"
import { cn } from "@/lib/utils"

/**
 * Equities (§12.10): listed shares and ETFs at live (15-minute delayed) prices — KPIs, performance against two
 * benchmarks, sectors (ranked bars or a donut, never a radar — D30), geography, dividends, watchlist, movers and the
 * holdings, every figure from the same repriced positions (D19).
 */
export function EquitiesOverview() {
  const query = useEquities()
  const positions = query.data?.positions
  const controls = useHoldingControls("equities", positions)

  const csv = () =>
    positions && {
      title: "Equity holdings",
      header: ["Name", "Ticker", "Sector", "Country", "Quantity", "Avg. buy price", "Invested", "Price", "Current value", "Weight %", "Total return"],
      rows: positions.map((item) => {
        const price = livePrice(item.id, item.price)
        return [item.name, item.symbol, item.holding.sector, item.holding.country, item.quantity, item.avgPrice, item.invested, price, Math.round(price * item.quantity * 100) / 100, Number(item.weight.toFixed(2)), Math.round((price * item.quantity - item.invested) * 100) / 100]
      }),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Equities"
        description="Listed shares and ETFs."
        meta={
          <>
            <LiveIndicator />
            <span aria-hidden className="max-sm:hidden">
              ·
            </span>
            <UpdatedMeta />
          </>
        }
        actions={
          <>
            <Button variant="secondary" className="max-sm:hidden" onClick={controls.openAlert} disabled={!positions}>
              <BellRing strokeWidth={1.75} />
              Set alert
            </Button>
            <ExportMenu csv={() => csv() ?? null} more={[{ label: "Set alert", icon: BellRing, onSelect: controls.openAlert }]} />
            <Button onClick={controls.openAdd}>
              <Plus strokeWidth={1.75} />
              Add investment
            </Button>
          </>
        }
        className="mb-1"
      />

      <EquityKpis positions={positions} loading={query.isPending} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:gap-5">
        <EquityPerformance positions={positions} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} className="md:col-span-2 xl:col-span-8" />
        <Sectors positions={positions} loading={query.isPending} error={query.error} className="md:col-span-2 xl:col-span-4" />
        <Geography positions={positions} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} className="xl:col-span-4" />
        <Dividends className="xl:col-span-8" />
        <WatchlistCard kind="equity" onBuy={controls.buyWatched} className="md:col-span-2 xl:col-span-4" />
        <Movers kind="gainers" positions={positions} loading={query.isPending} onOpen={controls.openDetail} className="xl:col-span-4" />
        <Movers kind="losers" positions={positions} loading={query.isPending} onOpen={controls.openDetail} className="xl:col-span-4" />
      </div>

      <HoldingsTable
        book="equities"
        positions={positions}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        onOpen={controls.openDetail}
        onAction={controls.onRowAction}
        onAdd={controls.openAdd}
        highlightId={controls.highlight}
      />
      {controls.overlays}
    </div>
  )
}

type SectionProps = { positions: EquityPosition[] | undefined; loading: boolean; error?: unknown; onRetry?: () => void; className?: string }

function EquityKpis({ positions, loading }: SectionProps) {
  const book = useLiveBook("equities", positions, equityBook)
  return <BookKpis book="equities" summary={book} loading={loading} unit="holdings" />
}

function EquityPerformance({ positions, loading, error, onRetry, className }: SectionProps) {
  const book = useLiveBook("equities", positions, equityBook)
  return <PerformanceCard book="equities" summary={book} loading={loading} error={error} onRetry={onRetry} comparison className={className} />
}

function Sectors({ positions, loading, error, className }: SectionProps) {
  const book = useLiveBook("equities", positions, equityBook)
  return (
    <DistributionCard
      title="Sectorial distribution"
      description="Holdings by sector, by current value"
      parts={partsOf(book?.sectors ?? [])}
      loading={loading}
      error={error}
      centerLabel="Equities"
      className={className}
      footer={book && <Concentration positions={book.positions} />}
    />
  )
}

/** Geography (§12.10): a 100% bar in slots 1–4 + Other and the countries as a list with their ISO code. */
function Geography({ positions, loading, error, onRetry, className }: SectionProps) {
  const book = useLiveBook("equities", positions, equityBook)
  const parts = partsOf(book?.geography ?? [], { label: (code) => (code === "Other" ? "Other" : (countryNames[code] ?? code)) })
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  return (
    <SectionCard title="Geographical distribution" description="Where the companies are listed" className={className} data-slot="geography">
      {error ? (
        <ErrorState onRetry={onRetry} className="py-0" />
      ) : loading || !book ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-3 w-full rounded-full" />
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <SplitBar parts={parts} size="lg" legend={false} label="Geographical distribution" />
          <ul className="flex flex-col gap-1">
            {(book.geography ?? []).map((entry, index) => (
              <li key={entry.name} className="flex items-center gap-3 rounded-lg py-1.5">
                <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: parts[index].color }} />
                <span className={cn("inline-flex h-6 w-9 shrink-0 items-center justify-center rounded-md bg-muted font-mono text-caption text-muted-foreground", entry.name === "Other" && "font-sans")}>
                  {entry.name === "Other" ? "··" : entry.name}
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-body-strong">{parts[index].label}</span>
                  <span className="text-caption text-muted-foreground">
                    {formatNumber(entry.count)} {entry.count === 1 ? "holding" : "holdings"}
                  </span>
                </span>
                <span className="flex flex-col items-end">
                  <Money value={entry.value} compact className="text-body-strong" />
                  <span className="text-caption text-muted-foreground tabular-nums">{formatPercent(total ? (entry.value / total) * 100 : 0)}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionCard>
  )
}

/** Dividends (§12.10): the last 12 months stacked by payer (top 3 + Other), in money, with TTM, yield and the next one. */
function Dividends({ className }: { className?: string }) {
  const query = useEquities()
  const book = useLiveBook("equities", query.data?.positions, equityBook)
  const dividends = query.data?.dividends
  const [hidden, setHidden] = React.useState<string[]>([])
  const series = (dividends?.payers ?? []).map((payer, index) => ({ key: payer.key, label: payer.name, color: payer.key === "other" ? chartChrome.other : chartSlots[index] }))
  const rows = (dividends?.chart ?? []) as ChartRow[]
  const totals = series.map((item) => ({ ...item, total: rows.reduce((sum, row) => sum + Number(row[item.key] ?? 0), 0) }))
  return (
    <ChartCard
      title="Dividends"
      description="Received in the last 12 months, by payer"
      className={className}
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      empty={Boolean(dividends) && dividends!.ttm === 0}
      emptyTitle="No dividends in the last 12 months"
      height={208}
      headline={
        dividends &&
        book && (
          <div className="flex flex-wrap items-end justify-between gap-3">
            <dl className="flex gap-6">
              <div className="flex flex-col gap-0.5">
                <dt className="text-caption text-muted-foreground">TTM dividends</dt>
                <dd>
                  <Money value={dividends.ttm} className="text-h2" />
                </dd>
              </div>
              <div className="flex flex-col gap-0.5">
                <dt className="text-caption text-muted-foreground">Yield</dt>
                <dd className="text-h2 tabular-nums">{formatPercent(book.value ? (dividends.ttm / book.value) * 100 : 0, { decimals: 2 })}</dd>
              </div>
            </dl>
            {dividends.next && (
              <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-primary-soft px-3 text-caption text-primary-soft-foreground">
                <CalendarClock aria-hidden strokeWidth={1.75} className="size-3.5" />
                Next: {dividends.next.name} · about {formatDate(dividends.next.date, "short")} · <Money value={dividends.next.amount} />
              </span>
            )}
          </div>
        )
      }
      legend={
        <ChartLegend
          items={totals.map((item) => ({ key: item.key, label: item.label, color: item.color, hidden: hidden.includes(item.key), value: <Money value={item.total} /> }))}
          onToggle={(key) => setHidden((current) => (current.includes(key) ? current.filter((entry) => entry !== key) : [...current, key]))}
        />
      }
      table={{ columns: [{ key: "label", label: "Month", kind: "text" }, ...series.map((item) => ({ key: item.key, label: item.label, kind: "money" as const }))], rows: rows.map((row) => Object.fromEntries(Object.entries(row).filter(([key]) => key !== "key"))) as Record<string, string | number>[] }}
    >
      <StackedBars data={rows} series={series} hidden={hidden} label="Dividends by payer, last 12 months" />
    </ChartCard>
  )
}

function Movers({ kind, positions, loading, onOpen, className }: SectionProps & { kind: "gainers" | "losers"; onOpen: (position: EquityPosition) => void }) {
  const book = useLiveBook("equities", positions, equityBook)
  return (
    <MoversCard
      title={kind === "gainers" ? "Top gainers" : "Top losers"}
      kind={kind}
      rows={book?.[kind]}
      loading={loading}
      onOpen={(position) => onOpen(position as EquityPosition)}
      className={className}
    />
  )
}

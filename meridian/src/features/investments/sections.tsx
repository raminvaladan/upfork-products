"use client"

import { Activity, ChartLine, Plus, TrendingUp, Wallet } from "lucide-react"
import * as React from "react"
import { toast } from "sonner"

import { MultiLine, TimeSeriesArea, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { Donut, RankedBars, type Part } from "@/components/charts/part-to-whole"
import { Sparkline } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { ListRow, RankedBarRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { LiveFlash } from "@/features/investments/live"
import { useLiveQuotes } from "@/hooks/use-live-quotes"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspace } from "@/hooks/use-workspace"
import { benchmarkColors, chartChrome, chartSlots } from "@/lib/colors"
import { watchlists } from "@/lib/data/build/investments"
import { today } from "@/lib/data/clock"
import { previousRange } from "@/lib/data/dates"
import { benchmarkLevels, benchmarks, intradayPath, periodGain, type BookPath, type BookSummary, type Position } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { formatDate, formatPercent, formatPrice } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { useComparisonLabel, usePeriodRange } from "@/lib/queries/client"
import { useBookPath, useWatchlist, type PathBook } from "@/lib/queries/investments"
import { cn } from "@/lib/utils"

/** Sections shared by the investment pages (§12.9): KPI strip, performance chart, distributions, movers, watchlist. */

type LiveSummary = BookSummary & { positions: Position[] }

/** The gain over the global period and over the same days before (`useComparisonLabel`), from the book's path. */
export function usePeriodGain(book: PathBook, summary: { value: number; invested: number } | undefined) {
  const path = useBookPath(book)
  const range = usePeriodRange()
  const value = summary?.value
  const invested = summary?.invested
  return React.useMemo(() => {
    if (!path.data || value === undefined || invested === undefined) return null
    return { current: periodGain(path.data, range, { value, invested }), before: periodGain(path.data, previousRange(range), { value, invested }) }
  }, [path.data, range, value, invested])
}

/**
 * The KPI strip (§12.9): Invested · Current value (the page's hero, its gain over the global period) · Day's P&L ·
 * Overall P&L, the P&L tiles in semantic tones with the percentage beside the amount. All of it from `summary`, the
 * live book, so it moves with the table.
 */
export function BookKpis({
  book,
  summary,
  loading,
  unit,
  dayLabel = "Day's P&L",
  dayVersus = "vs yesterday's close",
  overallFootnote,
}: {
  book: PathBook
  summary: LiveSummary | undefined
  loading: boolean
  /** "holdings", "coins", "funds" */
  unit: string
  dayLabel?: string
  dayVersus?: string
  overallFootnote?: React.ReactNode
}) {
  const { period, range } = useWorkspace()
  const gain = usePeriodGain(book, summary)
  const path = useBookPath(book)
  const spark = React.useMemo(() => {
    if (!path.data || !summary) return undefined
    return [...path.data.value.slice(-31, -1), summary.value]
  }, [path.data, summary])
  return (
    <KpiStrip>
      <StatCard
        label="Invested"
        icon={Wallet}
        loading={loading}
        value={summary && <Money value={summary.invested} compact size="kpi" />}
        footnote={summary && `${summary.positions.length} ${unit} · at average cost`}
      />
      <StatCard
        variant="hero"
        label="Current value"
        icon={ChartLine}
        loading={loading}
        value={summary && <Money value={summary.value} compact size="display" className="max-sm:text-kpi" />}
        delta={gain?.current && <Delta value={gain.current.percent} intent={intentOf("holdingsValue")} suffix={periodPhrase(period, range)} />}
        chart={spark && <Sparkline values={spark} label="Value over the last 30 days" />}
      />
      <StatCard
        label={dayLabel}
        icon={Activity}
        loading={loading}
        value={summary && <Money value={summary.dayPnl} compact sign size="kpi" tone={summary.dayPnl < 0 ? "negative" : "positive"} />}
        delta={summary && <Delta value={summary.dayShare} intent={intentOf("pnl")} decimals={2} suffix={dayVersus} />}
      />
      <StatCard
        label="Overall P&L"
        icon={TrendingUp}
        loading={loading}
        value={summary && <Money value={summary.pnl} compact sign size="kpi" tone={summary.pnl < 0 ? "negative" : "positive"} />}
        delta={summary && <Delta value={summary.pnlShare} intent={intentOf("pnl")} suffix="on invested" />}
        footnote={overallFootnote}
      />
    </KpiStrip>
  )
}

// ---------------------------------------------------------------------------------------------------------------

export type PerformanceRange = "1d" | "1w" | "1m" | "6m" | "1y" | "all"
const rangeLabels: Record<PerformanceRange, string> = { "1d": "1D", "1w": "1W", "1m": "1M", "6m": "6M", "1y": "1Y", all: "All" }
const spans: Record<Exclude<PerformanceRange, "1d" | "all">, [days: number, step: number]> = { "1w": [7, 1], "1m": [30, 1], "6m": [182, 3], "1y": [364, 7] }

/** Indices of the path to plot for a range, ending today. */
function pick(length: number, range: Exclude<PerformanceRange, "1d">) {
  const last = length - 1
  const [days, step] = range === "all" ? [last, Math.max(7, Math.ceil(length / 160))] : spans[range]
  const indices: number[] = []
  for (let index = last; index >= Math.max(0, last - days); index -= step) indices.push(index)
  return indices.reverse()
}

/** "9:30" … for a session, or hours of the last day for 24/7 markets. */
function intradayLabels(points: number, session: boolean) {
  if (session) return Array.from({ length: points }, (_, index) => (index === points - 1 ? "Now" : `${9 + Math.floor((30 + index * 15) / 60)}:${String((30 + index * 15) % 60).padStart(2, "0")}`))
  const hour = today().getHours()
  return Array.from({ length: points }, (_, index) => (index === points - 1 ? "Now" : `${String((hour + index + 1) % 24).padStart(2, "0")}:00`))
}

function rowsFor(path: BookPath, range: PerformanceRange, live: LiveSummary, mode: "performance" | "comparison", options: { session: boolean; seed: string }) {
  const prices = new Map(live.positions.map((item) => [item.id, item]))
  if (range === "1d") {
    const points = options.session ? 27 : 25
    const labels = intradayLabels(points, options.session)
    const from = live.value - live.dayPnl
    const values = intradayPath(options.seed, from, live.value, points)
    if (mode === "performance") return labels.map((label, index) => ({ label, value: values[index], invested: live.invested }) as ChartRow)
    const levels = benchmarks.map((benchmark) => intradayPath(`${options.seed}-${benchmark.key}`, 100, 100 * (1 + benchmark.drift * 2 + (benchmark.key === "ns500" ? -0.002 : 0.001)), points, 0.0009))
    return labels.map((label, index) => ({ label, portfolio: (values[index] / from) * 100, ns500: levels[0][index], nstech: levels[1][index] }) as ChartRow)
  }
  const indices = pick(path.dates.length, range)
  const last = path.dates.length - 1
  const label = (index: number) => (index === last ? "Today" : formatDate(path.dates[index], range === "1y" || range === "all" ? "medium" : "short"))
  if (mode === "performance") {
    return indices.map((index) => ({ label: label(index), value: index === last ? live.value : path.value[index], invested: index === last ? live.invested : path.invested[index] }) as ChartRow)
  }
  // indexed to 100 at the range's start: the holdings held then, at today's quantities (a price return), and the benchmarks
  const start = indices[0]
  const held = live.positions.filter((item) => Number.isFinite(path.prices[item.id]?.[start]))
  const level = (index: number) => held.reduce((sum, item) => sum + item.quantity * (index === last ? (prices.get(item.id)?.price ?? item.price) : path.prices[item.id][index]), 0)
  const base = level(start) || 1
  const levels = benchmarks.map((benchmark) => benchmarkLevels(benchmark.key, path.dates, benchmark.drift, benchmark.volatility))
  return indices.map((index) => ({ label: label(index), portfolio: (level(index) / base) * 100, ns500: (levels[0][index] / levels[0][start]) * 100, nstech: (levels[1][index] / levels[1][start]) * 100 }) as ChartRow)
}

/**
 * Performance (§12.10 / §12.12, fixes D19): the book's value over a range as an area with the money put in as a dashed
 * step line on the same axis, and — for Equities — a comparison indexed to 100 against two benchmarks. The mini-stats
 * above it are the KPI strip's figures (the same live book), plus the gain over the global period.
 */
export function PerformanceCard({
  book,
  summary,
  loading,
  error,
  onRetry,
  ranges = ["1d", "1w", "1m", "1y", "all"],
  comparison = false,
  session = true,
  title = "Portfolio performance",
  className,
}: {
  book: PathBook
  summary: LiveSummary | undefined
  loading: boolean
  error?: unknown
  onRetry?: () => void
  ranges?: PerformanceRange[]
  comparison?: boolean
  /** A market with a trading session (9:30–16:00) rather than 24/7. */
  session?: boolean
  title?: string
  className?: string
}) {
  const path = useBookPath(book)
  const { period, range: dates } = useWorkspace()
  const versus = useComparisonLabel()
  // six dates fit a desktop card; a phone's ~300px plot fits three without them touching
  const ticks = useIsMobile() ? 3 : 6
  const gain = usePeriodGain(book, summary)
  const [range, setRange] = React.useState<PerformanceRange>("1y")
  const [mode, setMode] = React.useState<"performance" | "comparison">("performance")
  const [hidden, setHidden] = React.useState<string[]>([])
  const rows = React.useMemo(() => (path.data && summary ? rowsFor(path.data, range, summary, mode, { session, seed: `${book}-${summary.positions.length}` }) : []), [path.data, summary, range, mode, session, book])
  const busy = loading || path.isPending
  const performance = mode === "performance"
  const valueSeries = { key: "value", label: "Current value", color: chartSlots[0] }
  const investedSeries = { key: "invested", label: "Invested", color: chartChrome.axis, dashed: true }
  const lines = [
    { key: "portfolio", label: "Portfolio", color: benchmarkColors.portfolio },
    { key: "ns500", label: benchmarks[0].name, color: benchmarkColors.benchmarks[0] },
    { key: "nstech", label: benchmarks[1].name, color: benchmarkColors.benchmarks[1] },
  ]
  const lastRow = rows.at(-1)
  const ret = (key: string) => (lastRow ? Number(lastRow[key]) - 100 : 0)

  return (
    <ChartCard
      title={comparison ? "Performance & benchmarks" : title}
      description={performance ? "Value of the holdings and the money put in" : "Indexed to 100 at the start of the range"}
      className={className}
      loading={busy}
      empty={!busy && Boolean(summary) && rows.length === 0}
      emptyTitle="No holdings to chart"
      error={error ?? path.error}
      onRetry={onRetry ?? (() => void path.refetch())}
      skeleton="line"
      height={248}
      actions={
        <div className="flex flex-wrap items-center gap-1.5">
          {comparison && (
            <SegmentedControl size="sm" ariaLabel="Chart" value={mode} onChange={setMode} options={[{ value: "performance", label: "Performance" }, { value: "comparison", label: "Comparison" }]} />
          )}
          <SegmentedControl size="sm" ariaLabel="Range" value={range} onChange={setRange} options={ranges.map((value) => ({ value, label: rangeLabels[value] }))} />
        </div>
      }
      headline={
        summary && (
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-[auto_auto_1fr]" data-slot="performance-stats">
            <div className="flex flex-col gap-0.5">
              <dt className="text-caption text-muted-foreground">Invested</dt>
              <dd data-stat="invested">
                <Money value={summary.invested} compact className="text-h2" />
              </dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-caption text-muted-foreground">Current value</dt>
              <dd data-stat="value">
                <Money value={summary.value} compact className="text-h2" />
              </dd>
            </div>
            <div className="col-span-2 flex flex-col gap-0.5 sm:col-span-1">
              <dt className="text-caption text-muted-foreground">Gain · {periodPhrase(period, dates)}</dt>
              <dd className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                {gain?.current ? (
                  <>
                    <Money value={gain.current.amount} compact sign tone={gain.current.amount < 0 ? "negative" : "positive"} className="text-h2" />
                    <span className={cn("text-small tabular-nums", gain.current.amount < 0 ? "text-negative-text" : "text-positive-text")}>{formatPercent(gain.current.percent, { sign: true })}</span>
                    {gain.before && (
                      <span className="text-caption text-muted-foreground">
                        {formatPercent(gain.before.percent, { sign: true })} {versus}
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-small text-muted-foreground">Not held yet</span>
                )}
              </dd>
            </div>
          </dl>
        )
      }
      legend={
        performance ? (
          <ChartLegend items={[{ ...valueSeries }, { ...investedSeries }]} />
        ) : (
          <ChartLegend
            items={lines.map((line) => ({ ...line, hidden: hidden.includes(line.key), value: formatPercent(ret(line.key), { sign: true }) }))}
            onToggle={(key) => setHidden((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))}
          />
        )
      }
      table={{
        columns: performance
          ? [{ key: "label", label: "Date", kind: "text" }, { key: "value", label: "Current value", kind: "money" }, { key: "invested", label: "Invested", kind: "money" }]
          : [{ key: "label", label: "Date", kind: "text" }, ...lines.map((line) => ({ key: line.key, label: line.label, kind: "number" as const }))],
        rows: rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => [key, typeof value === "number" ? Number(value.toFixed(2)) : String(value ?? "")]))),
      }}
    >
      {performance ? (
        <TimeSeriesArea data={rows} series={valueSeries} step={investedSeries} label={`${title}, ${rangeLabels[range]}`} maxXTicks={ticks} />
      ) : (
        <MultiLine data={rows} series={lines} kind="number" hidden={hidden} label={`Performance against benchmarks, ${rangeLabels[range]}`} maxXTicks={ticks} />
      )}
    </ChartCard>
  )
}

// ---------------------------------------------------------------------------------------------------------------

/** Parts from a distribution, slots in order and "Other" neutral and last (§8.2). */
export function partsOf(entries: { name: string; value: number; count: number }[], options: { label?: (name: string) => string; unit?: [string, string] } = {}): Part[] {
  const { label = (name: string) => name, unit = ["holding", "holdings"] } = options
  let slot = 0
  return entries.map((entry) => ({
    key: entry.name === "Other" ? "other" : entry.name,
    label: label(entry.name),
    value: entry.value,
    sublabel: `${entry.count} ${entry.count === 1 ? unit[0] : unit[1]}`,
    color: entry.name === "Other" ? chartChrome.other : chartSlots[Math.min(slot++, chartSlots.length - 1)],
  }))
}

/** A part-to-whole card (§8.1, fixes D30): ranked bars or a donut, never a radar; "Bars | Donut" when both make sense. */
export function DistributionCard({
  title,
  description,
  parts,
  loading,
  error,
  onRetry,
  centerLabel,
  forms = ["bars", "donut"],
  legend = "below",
  footer,
  height,
  className,
}: {
  title: string
  description?: string
  footer?: React.ReactNode
  /** The plot's height (defaults: 200 for a donut, 240 for bars). */
  height?: number
  parts: Part[]
  loading: boolean
  error?: unknown
  onRetry?: () => void
  centerLabel: string
  forms?: ("bars" | "donut")[]
  legend?: "side" | "below"
  className?: string
}) {
  const [form, setForm] = React.useState(forms[0])
  return (
    <ChartCard
      title={title}
      description={description}
      loading={loading}
      error={error}
      onRetry={onRetry}
      empty={!loading && !error && parts.length === 0}
      emptyTitle="Nothing held here yet"
      skeleton={form === "donut" ? "donut" : "list"}
      png={form === "donut"}
      height={height ?? (form === "donut" ? 200 : 240)}
      className={className}
      footer={footer}
      actions={forms.length > 1 && <SegmentedControl size="sm" ariaLabel={`${title}: chart form`} value={form} onChange={setForm} options={forms.map((value) => ({ value, label: value === "bars" ? "Bars" : "Donut" }))} />}
      table={{ columns: [{ key: "label", label: title, kind: "text" }, { key: "value", label: "Value", kind: "money" }, { key: "count", label: "Count", kind: "text" }], rows: parts.map((part) => ({ label: part.label, value: part.value, count: part.sublabel ?? "" })) }}
    >
      {form === "bars" ? <RankedBars parts={parts} /> : <Donut parts={parts} centerLabel={centerLabel} centerDetail={(part) => part.sublabel} legend={legend} label={title} />}
    </ChartCard>
  )
}

/** How concentrated the book is: the five largest positions' share of its value (a distribution card's footer). */
export function Concentration({ positions, count = 5 }: { positions: Position[]; count?: number }) {
  const top = [...positions].sort((a, b) => b.weight - a.weight).slice(0, count)
  const share = top.reduce((sum, item) => sum + item.weight, 0)
  return (
    <div className="flex w-full min-w-0 flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-small">
        <span className="text-muted-foreground">
          Top {top.length} of {positions.length} positions
        </span>
        <span className="text-body-strong tabular-nums">{formatPercent(share)} of the book</span>
      </div>
      <Meter value={share} tone="primary" ariaLabel={`Top ${top.length} positions: ${formatPercent(share)} of the book`} />
    </div>
  )
}

// ---------------------------------------------------------------------------------------------------------------

/**
 * Top gainers or losers by total return (§12.10): sorted, the return in semantic text, the value beside it, and a meter
 * of each return against the largest in the list.
 */
export function MoversCard({
  title,
  kind,
  rows,
  loading,
  error,
  onRetry,
  onOpen,
  subtitle,
  className,
}: {
  title: string
  kind: "gainers" | "losers"
  rows: Position[] | undefined
  loading: boolean
  error?: unknown
  onRetry?: () => void
  onOpen?: (position: Position) => void
  subtitle?: (position: Position) => React.ReactNode
  className?: string
}) {
  return (
    <SectionCard title={title} description={kind === "gainers" ? "Best total return" : "Weakest total return"} className={className} data-slot={`movers-${kind}`}>
      {error ? (
        <ErrorState onRetry={onRetry} className="py-0" />
      ) : loading || !rows ? (
        <SkeletonLines lines={6} />
      ) : rows.length === 0 ? (
        <EmptyState title={kind === "gainers" ? "No holding is up yet" : "No holding is down"} className="py-6" />
      ) : (
        <ul className="flex flex-col">
          {rows.map((position) => (
            <li key={position.id}>
              <RankedBarRow
                share={(Math.abs(position.pnlShare) / Math.max(...rows.map((row) => Math.abs(row.pnlShare)), 1)) * 100}
                meterTone={kind === "gainers" ? "positive" : "negative"}
                meterLabel={`${position.name}: ${formatPercent(position.pnlShare, { sign: true })}`}
                onClick={onOpen && (() => onOpen(position))}
                logoName={position.name}
                title={position.name}
                subtitle={subtitle ? subtitle(position) : <span className="font-mono">{position.symbol}</span>}
                value={<span className={kind === "gainers" ? "text-positive-text" : "text-negative-text"}>{formatPercent(position.pnlShare, { sign: true, decimals: 2 })}</span>}
                secondary={<Money value={position.value} compact />}
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

// ---------------------------------------------------------------------------------------------------------------

type WatchKind = keyof typeof watchlists

/**
 * Watchlist (§12.10 / §12.12 / §12.13): symbols not held, each with its 1D sparkline (64×24), the live price and the
 * day's change as a pill; "+ Add symbol" in the footer. A row opens the add sheet for that symbol.
 */
export function WatchlistCard({
  kind,
  live = true,
  dayLabel = "1D",
  onBuy,
  sparkline = true,
  className,
}: {
  kind: WatchKind
  /** The 1D sparkline (off for funds, priced once a day). */
  sparkline?: boolean
  live?: boolean
  dayLabel?: string
  onBuy?: (item: { symbol: string; name: string; price: number }) => void
  className?: string
}) {
  const query = useWatchlist(kind)
  const [adding, setAdding] = React.useState(false)
  const items = React.useMemo(() => (live ? query.data?.map((item) => ({ id: `watch-${kind}-${item.symbol}`, symbol: item.symbol, price: item.price })) : undefined), [query.data, kind, live])
  const prices = useLiveQuotes(items)
  return (
    <SectionCard
      title="Watchlist"
      description={kind === "fund" ? "Funds you follow · NAV and day change" : `Symbols you follow · ${dayLabel} change`}
      className={className}
      data-slot="watchlist"
      footer={<CardFooterLink onClick={() => setAdding(true)}>Add symbol</CardFooterLink>}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={6} />
      ) : (
        <ul className="flex flex-col">
          {query.data?.map((item) => {
            const id = `watch-${kind}-${item.symbol}`
            const price = prices.get(id) ?? item.price
            const day = ((price - item.prevClose) / item.prevClose) * 100
            return (
              <li key={item.symbol}>
                <ListRow
                  onClick={onBuy && (() => onBuy({ symbol: item.symbol, name: item.name, price }))}
                  logoName={item.name}
                  title={item.name}
                  subtitle={<span className="font-mono">{item.symbol}</span>}
                  value={
                    <span className="flex items-center gap-3">
                      {sparkline && (
                        <span className="h-6 w-16 max-sm:hidden">
                          <Sparkline values={[...item.intraday.slice(0, -1), price]} area={false} color={day >= 0 ? "var(--positive)" : "var(--negative)"} />
                        </span>
                      )}
                      <LiveFlash id={id}>{formatPrice(price)}</LiveFlash>
                    </span>
                  }
                  secondary={<Delta value={day} intent="higher-is-better" decimals={2} />}
                />
              </li>
            )
          })}
        </ul>
      )}
      <AddSymbolDialog kind={kind} open={adding} onOpenChange={setAdding} />
    </SectionCard>
  )
}

function AddSymbolDialog({ kind, open, onOpenChange }: { kind: WatchKind; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [symbol, setSymbol] = React.useState("")
  const [name, setName] = React.useState("")
  const [error, setError] = React.useState<string | null>(null)
  const [wasOpen, setWasOpen] = React.useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) {
      setSymbol("")
      setName("")
      setError(null)
    }
  }
  function submit(event: React.FormEvent) {
    event.preventDefault()
    const code = symbol.trim().toUpperCase()
    if (!/^[A-Z0-9.]{2,10}$/.test(code)) return setError("Use 2–10 letters or digits")
    if (watchlists[kind].some((item) => item.symbol === code)) return setError(`${code} is already on the watchlist`)
    if (name.trim().length < 2) return setError("Give it a name")
    const undo = dataActions.addWatch(kind, { symbol: code, name: name.trim() })
    onOpenChange(false)
    toast(`${code} added to the watchlist`, { action: { label: "Undo", onClick: undo } })
  }
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add symbol</DialogTitle>
          <DialogDescription>Follow a {kind === "fund" ? "fund" : kind === "crypto" ? "coin" : "listed company"} without holding it.</DialogDescription>
        </DialogHeader>
        <form id={`add-symbol-${kind}`} onSubmit={submit} className="flex flex-col gap-4" noValidate>
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`watch-symbol-${kind}`}>Symbol</Label>
              <Input id={`watch-symbol-${kind}`} value={symbol} onChange={(event) => setSymbol(event.target.value.toUpperCase())} placeholder="Ticker" className="font-mono uppercase" autoComplete="off" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`watch-name-${kind}`}>Name</Label>
              <Input id={`watch-name-${kind}`} value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" autoComplete="off" />
            </div>
          </div>
          {error && <p className="text-caption text-negative-text">{error}</p>}
        </form>
        <DialogFooter>
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form={`add-symbol-${kind}`}>
            <Plus strokeWidth={1.75} />
            Add symbol
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

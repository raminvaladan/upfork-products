"use client"

import { Plus, Repeat } from "lucide-react"

import { ExportMenu } from "@/components/kit/export-menu"
import { TimelineRow } from "@/components/kit/list-row"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { useHoldingControls } from "@/features/investments/holding-controls"
import { HoldingsTable } from "@/features/investments/holdings-table"
import { useLiveBook } from "@/features/investments/live"
import { BookKpis, DistributionCard, MoversCard, PerformanceCard, WatchlistCard, partsOf } from "@/features/investments/sections"
import { today } from "@/lib/data/clock"
import { addDays, workspaceDay } from "@/lib/data/dates"
import { fundBook, type FundPosition } from "@/lib/data/selectors"
import { formatDate, formatNumber, formatPercent, formatPrice } from "@/lib/format"
import { useFunds } from "@/lib/queries/investments"

/** NAVs are published once a business day, after the close: the last one is the previous working day's. */
function navDay() {
  let day = addDays(workspaceDay(today()), -1)
  while ([0, 6].includes(new Date(`${day}T12:00:00Z`).getUTCDay())) day = addDays(day, -1)
  return day
}

/**
 * Mutual funds (§12.13): funds priced at their NAV (once a day — they don't tick), the KPIs with XIRR, the value over
 * time, allocation by category and by sector, upcoming SIP instalments, movers, the watchlist and the holdings with
 * their recurring amounts. "Start SIP" and the row menu manage the SIPs.
 */
export function FundsOverview() {
  const query = useFunds()
  const positions = query.data?.positions
  const controls = useHoldingControls("funds", positions, { live: false })
  const nav = navDay()

  const csv = () =>
    positions && {
      title: "Fund holdings",
      header: ["Fund", "Fund house", "Category", "Units", "Avg. NAV", "Invested", "NAV", "Current value", "SIP per month", "Weight %", "Total return"],
      rows: positions.map((item) => [item.name, item.symbol, item.holding.category, item.quantity, item.avgPrice, item.invested, item.price, item.value, item.holding.sip?.amount ?? "", Number(item.weight.toFixed(2)), item.pnl]),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Mutual funds"
        description="Funds and their monthly instalments."
        meta={
          <>
            <span>NAV as of {formatDate(nav, "medium")}</span>
            <span aria-hidden className="max-sm:hidden">
              ·
            </span>
            <UpdatedMeta />
          </>
        }
        actions={
          <>
            <Button variant="secondary" className="max-sm:hidden" onClick={controls.openSip} disabled={!positions}>
              <Repeat strokeWidth={1.75} />
              Start SIP
            </Button>
            <ExportMenu csv={() => csv() ?? null} more={[{ label: "Start SIP", icon: Repeat, onSelect: controls.openSip }]} />
            <Button onClick={controls.openAdd}>
              <Plus strokeWidth={1.75} />
              Add new fund
            </Button>
          </>
        }
        className="mb-1"
      />

      <FundKpis positions={positions} loading={query.isPending} xirr={query.data?.xirr} />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:gap-5">
        <FundPerformance positions={positions} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} className="md:col-span-2 xl:col-span-8" />
        <Sips className="md:col-span-2 xl:col-span-4" onOpen={(fund) => controls.onRowAction("sip", fund)} onStart={controls.openSip} />
        <Sectors positions={positions} loading={query.isPending} error={query.error} className="md:col-span-2 xl:col-span-6" />
        <Categories positions={positions} loading={query.isPending} error={query.error} className="md:col-span-2 xl:col-span-6" />
        <Movers kind="gainers" positions={positions} loading={query.isPending} onOpen={controls.openDetail} className="xl:col-span-4" />
        <Movers kind="losers" positions={positions} loading={query.isPending} onOpen={controls.openDetail} className="xl:col-span-4" />
        <WatchlistCard kind="fund" live={false} sparkline={false} onBuy={controls.buyWatched} className="md:col-span-2 xl:col-span-4" />
      </div>

      <HoldingsTable
        book="funds"
        positions={positions}
        loading={query.isPending}
        error={query.error}
        onRetry={() => void query.refetch()}
        live={false}
        onOpen={controls.openDetail}
        onAction={controls.onRowAction}
        onAdd={controls.openAdd}
        highlightId={controls.highlight}
      />
      {controls.overlays}
    </div>
  )
}

type SectionProps = { positions: FundPosition[] | undefined; loading: boolean; error?: unknown; onRetry?: () => void; className?: string }

function FundKpis({ positions, loading, xirr }: SectionProps & { xirr?: number }) {
  const book = useLiveBook("funds", positions, fundBook, false)
  return (
    <BookKpis
      book="funds"
      summary={book}
      loading={loading}
      unit="funds"
      dayVersus="vs the NAV before"
      overallFootnote={xirr !== undefined && `XIRR ${formatPercent(xirr)} a year`}
    />
  )
}

function FundPerformance({ positions, loading, error, onRetry, className }: SectionProps) {
  const book = useLiveBook("funds", positions, fundBook, false)
  return <PerformanceCard book="funds" summary={book} loading={loading} error={error} onRetry={onRetry} ranges={["1m", "6m", "1y", "all"]} className={className} />
}

function Categories({ positions, loading, error, className }: SectionProps) {
  const book = useLiveBook("funds", positions, fundBook, false)
  return (
    <DistributionCard
      title="Investment allocation"
      description="By fund category, by current value"
      parts={partsOf(book?.categories ?? [], { unit: ["fund", "funds"] })}
      forms={["donut", "bars"]}
      legend="side"
      loading={loading}
      error={error}
      centerLabel="Funds"
      className={className}
    />
  )
}

/** Sector allocation (§12.13): the donut beside its table; "Other" is last even when it is the largest. */
function Sectors({ positions, loading, error, className }: SectionProps) {
  const book = useLiveBook("funds", positions, fundBook, false)
  return (
    <DistributionCard
      title="Sector allocation"
      description="Where the funds invest, by current value"
      parts={partsOf(book?.sectors ?? [], { unit: ["fund", "funds"] })}
      forms={["donut", "bars"]}
      legend="side"
      loading={loading}
      error={error}
      centerLabel="Funds"
      className={className}
    />
  )
}

/** Upcoming recurring investments (§12.13): the SIP instalments by date, each with its amount and NAV, and the month's total. */
function Sips({ className, onOpen, onStart }: { className?: string; onOpen: (fund: FundPosition) => void; onStart: () => void }) {
  const query = useFunds()
  const data = query.data
  const sips = data?.sips ?? []
  return (
    <SectionCard
      title="Upcoming recurring investments"
      description="Monthly SIP instalments, soonest first"
      className={className}
      data-slot="sips"
      footer={
        data && (
          <span className="text-small text-muted-foreground">
            <Money value={data.sipNext30} className="font-semibold text-foreground" /> due in the next 30 days · {formatNumber(sips.length)} {sips.length === 1 ? "SIP" : "SIPs"}
            {data.pausedSips > 0 && ` · ${data.pausedSips} paused`}
          </span>
        )
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={6} />
      ) : sips.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="No SIPs running"
          description="Invest a fixed amount every month."
          action={
            <Button variant="secondary" size="sm" onClick={onStart}>
              Start SIP
            </Button>
          }
          className="py-6"
        />
      ) : (
        <ul className="flex flex-col">
          {sips.map((fund) => (
            <li key={fund.id}>
              <TimelineRow
                onClick={() => onOpen(fund)}
                date={fund.holding.sip!.nextDate}
                title={fund.name}
                subtitle={`${formatDate(fund.holding.sip!.nextDate, "relative", { within: 60 })} · NAV ${formatPrice(fund.price)}`}
                value={<Money value={fund.holding.sip!.amount} />}
                chip={<StatusBadge status="recurring" label="Monthly" className="h-5" />}
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

function Movers({ kind, positions, loading, onOpen, className }: SectionProps & { kind: "gainers" | "losers"; onOpen: (position: FundPosition) => void }) {
  const book = useLiveBook("funds", positions, fundBook, false)
  return (
    <MoversCard
      title={kind === "gainers" ? "Top gainers" : "Top losers"}
      kind={kind}
      rows={book?.[kind]}
      loading={loading}
      onOpen={(position) => onOpen(position as FundPosition)}
      subtitle={(position) => position.symbol}
      className={className}
    />
  )
}

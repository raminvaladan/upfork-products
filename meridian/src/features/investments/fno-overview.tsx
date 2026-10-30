"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { Activity, Clock, Layers, Plus, TrendingUp, Wallet } from "lucide-react"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { toast } from "sonner"

import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { Delta } from "@/components/kit/delta"
import { EntityLogo } from "@/components/kit/entity-logo"
import { ExportMenu } from "@/components/kit/export-menu"
import { ListRow, TimelineRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { AddPositionSheet, EditPositionSheet, PositionSheet, SquareOffDialog, StopLossDialog, type PositionAction } from "@/features/investments/fno-sheets"
import { LiveFlash, LiveIndicator, useLiveFno } from "@/features/investments/live"
import { livePrice } from "@/hooks/use-live-quotes"
import { useWorkspace } from "@/hooks/use-workspace"
import { today } from "@/lib/data/clock"
import { inRange, workspaceDay } from "@/lib/data/dates"
import { share } from "@/lib/data/seed"
import { fnoView, type FnoView } from "@/lib/data/selectors"
import { dataActions } from "@/lib/data/store"
import { daysFromNow, formatDate, formatNumber, formatPercent } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { usePeriodRange } from "@/lib/queries/client"
import { useFno } from "@/lib/queries/investments"
import { cn } from "@/lib/utils"

const pageParsers = { sheet: parseAsStringLiteral(["new"] as const) }

/** Expiry reads as a warning only when it is two days away or less (D21); otherwise it stays neutral. */
const expiringSoon = (view: FnoView) => view.expiresIn <= 2

/** A signed P&L in semantic text (D21: no neon green, the positive/negative tokens). */
function Pnl({ value, className }: { value: number; className?: string }) {
  return <Money value={value} sign compact={Math.abs(value) >= 100_000} tone={value < 0 ? "negative" : "positive"} className={className} />
}

/**
 * Futures & options (§12.11): open positions at live last traded prices. Calls and puts, OI movers, commodities and
 * what expires soon as compact list rows in half-width cards (no inner scrollbars, D20); expiry in warning only within
 * two days and P&L in semantic tokens (D21); the positions table with saved views. Add position from the header or
 * `?sheet=new` (the palette's "Add position").
 */
export function FnoOverview() {
  const { entityId } = useWorkspace()
  const query = useFno()
  const views = query.data?.positions
  const [state, setState] = useQueryStates(pageParsers)
  const [detail, setDetail] = React.useState<string | null>(null)
  const [squaring, setSquaring] = React.useState<FnoView | null>(null)
  const [stopFor, setStopFor] = React.useState<FnoView | null>(null)
  const [editing, setEditing] = React.useState<FnoView | null>(null)
  const [highlight, setHighlight] = React.useState<string | null>(null)

  function onAction(action: PositionAction, view: FnoView) {
    setDetail(null)
    if (action === "square-off") setSquaring(view)
    else if (action === "stop-loss") setStopFor(view)
    else if (action === "edit") setEditing(view)
    else {
      const undo = dataActions.rollOver(entityId, view.id)
      toast(`${view.position.contract} rolled over`, { description: "Into next month's contract, same strike and lots.", action: { label: "Undo", onClick: undo } })
    }
  }

  // the export reads the quotes once, at the moment it is asked for (the page itself doesn't re-render on ticks)
  const csv = () =>
    views && {
      title: "F&O positions",
      header: ["Contract", "Underlying", "Segment", "Direction", "Lots", "Lot size", "Avg. price", "LTP", "Expiry", "Invested", "Day's P&L", "Overall P&L"],
      rows: views
        .map((view) => fnoView(view.position, workspaceDay(today()), livePrice(view.id, view.ltp)))
        .map((view) => [view.position.contract, view.position.underlying, view.position.segment, view.position.direction, view.position.lots, view.position.lotSize, view.position.avgPrice, view.ltp, view.position.expiry, view.invested, view.dayPnl, view.pnl]),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Futures & options"
        description="Open derivatives positions."
        meta={
          <>
            <LiveIndicator />
            <span aria-hidden className="max-sm:hidden">
              ·
            </span>
            <NextExpiry next={query.data?.nextExpiry ?? null} />
            <span aria-hidden className="max-sm:hidden">
              ·
            </span>
            <UpdatedMeta />
          </>
        }
        actions={
          <>
            <ExportMenu csv={() => csv() ?? null} />
            <Button onClick={() => void setState({ sheet: "new" })}>
              <Plus strokeWidth={1.75} />
              Add position
            </Button>
          </>
        }
        className="mb-1"
      />

      <FnoKpis views={views} loading={query.isPending} />

      <div className="grid gap-4 md:grid-cols-2 xl:gap-5">
        <PositionList title="Top call positions" description="Options to buy at the strike" pick="calls" views={views} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={setDetail} />
        <PositionList title="Top put positions" description="Options to sell at the strike" pick="puts" views={views} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={setDetail} />
        <OiMovers kind="gainers" loading={query.isPending} error={query.error} views={views} onOpen={setDetail} />
        <OiMovers kind="losers" loading={query.isPending} error={query.error} views={views} onOpen={setDetail} />
        <Commodities views={views} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={setDetail} />
        <Expiring views={views} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={setDetail} />
      </div>

      <PositionsTable views={views} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={(view) => setDetail(view.id)} onAction={onAction} onAdd={() => void setState({ sheet: "new" })} highlightId={highlight} />

      <AddPositionSheet open={state.sheet === "new"} onOpenChange={(next) => !next && void setState({ sheet: null })} positions={views ?? []} onDone={setHighlight} />
      <PositionSheet id={detail} views={views} onOpenChange={(next) => !next && setDetail(null)} onAction={onAction} />
      <SquareOffDialog view={squaring} onOpenChange={(next) => !next && setSquaring(null)} />
      <StopLossDialog view={stopFor} onOpenChange={(next) => !next && setStopFor(null)} />
      <EditPositionSheet view={editing} onOpenChange={(next) => !next && setEditing(null)} />
    </div>
  )
}

/** "Next expiry: Oct 31, 2026 (tomorrow)" — a warning chip within two days, plain text otherwise. */
function NextExpiry({ next }: { next: string | null }) {
  if (!next) return null
  const soon = daysFromNow(next) <= 2
  const text = `Next expiry: ${formatDate(next, "medium")} (${formatDate(next, "relative").toLowerCase()})`
  return soon ? (
    <span className="inline-flex h-6 items-center gap-1 rounded-full bg-warning-soft px-2.5 text-caption whitespace-nowrap text-warning-text" data-slot="next-expiry" data-soon="">
      <Clock aria-hidden strokeWidth={1.75} className="size-3.5" />
      {text}
    </span>
  ) : (
    <span className="whitespace-nowrap" data-slot="next-expiry">
      {text}
    </span>
  )
}

type SectionProps = { views: FnoView[] | undefined; loading: boolean; error?: unknown; onRetry?: () => void; onOpen?: (id: string) => void; className?: string }

function FnoKpis({ views, loading }: SectionProps) {
  const live = useLiveFno(views)
  const range = usePeriodRange()
  const { period, range: dates } = useWorkspace()
  const opened = live?.positions.filter((view) => inRange(view.position.openedOn, range)).length ?? 0
  const premium = live?.positions.filter((view) => view.position.instrument === "option").reduce((sum, view) => sum + view.invested, 0) ?? 0
  return (
    <KpiStrip>
      <StatCard
        label="Open positions"
        icon={Layers}
        loading={loading}
        value={live && formatNumber(live.open)}
        footnote={live && `${opened} opened ${periodPhrase(period, dates)}`}
      />
      <StatCard
        label="Total invested"
        icon={Wallet}
        loading={loading}
        value={live && <Money value={live.invested} compact size="kpi" />}
        footnote={live && (
          <>
            Premium <Money value={premium} compact /> · margin <Money value={live.invested - premium} compact />
          </>
        )}
      />
      <StatCard
        label="Day's P&L"
        icon={Activity}
        loading={loading}
        value={live && <Money value={live.dayPnl} compact sign size="kpi" tone={live.dayPnl < 0 ? "negative" : "positive"} />}
        delta={live && <Delta value={share(live.dayPnl, live.invested)} intent={intentOf("pnl")} decimals={2} suffix="of invested" />}
      />
      <StatCard
        variant="hero"
        label="Overall P&L"
        icon={TrendingUp}
        loading={loading}
        value={live && <Money value={live.pnl} compact sign size="display" tone={live.pnl < 0 ? "negative" : "positive"} className="max-sm:text-kpi" />}
        delta={live && <Delta value={share(live.pnl, live.invested)} intent={intentOf("pnl")} suffix="on invested" />}
      />
    </KpiStrip>
  )
}

/** Calls or puts (§12.11, fixes D20): compact rows — contract and underlying, lots and invested, P&L — no inner table. */
function PositionList({ title, description, pick, views, loading, error, onRetry, onOpen }: SectionProps & { title: string; description: string; pick: "calls" | "puts" }) {
  const live = useLiveFno(views)
  const rows = live?.[pick] ?? []
  return (
    <SectionCard title={title} description={description} data-slot={`fno-${pick}`}>
      {error ? (
        <ErrorState onRetry={onRetry} className="py-0" />
      ) : loading || !live ? (
        <SkeletonLines lines={4} />
      ) : rows.length === 0 ? (
        <EmptyState title={`No open ${pick}`} className="py-6" />
      ) : (
        <ul className="flex flex-col">
          {rows.map((view) => (
            <li key={view.id}>
              <PositionRow view={view} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

function PositionRow({ view, onOpen, subtitle }: { view: FnoView; onOpen?: (id: string) => void; subtitle?: React.ReactNode }) {
  return (
    <ListRow
      onClick={onOpen && (() => onOpen(view.id))}
      logoName={view.position.underlying}
      title={<span className="font-mono">{view.position.contract}</span>}
      subtitle={
        subtitle ?? (
          <>
            {view.position.direction === "long" ? "Long" : "Short"} · {formatNumber(view.position.lots)} {view.position.lots === 1 ? "lot" : "lots"} · <Money value={view.invested} compact /> in
          </>
        )
      }
      value={<Pnl value={view.pnl} />}
      secondary={<span className={view.pnl < 0 ? "text-negative-text" : "text-positive-text"}>{formatPercent(view.pnlShare, { sign: true })}</span>}
    />
  )
}

/** Open-interest movers (§12.11): market data; meters in the semantic tone at 70%, a row opens a held contract. */
function OiMovers({ kind, views, loading, error, onOpen }: SectionProps & { kind: "gainers" | "losers" }) {
  const query = useFno()
  const rows = (query.data?.oi ?? []).filter((entry) => (kind === "gainers" ? entry.change > 0 : entry.change < 0)).sort((a, b) => (kind === "gainers" ? b.change - a.change : a.change - b.change))
  const largest = Math.max(...rows.map((entry) => Math.abs(entry.change)), 1)
  return (
    <SectionCard title={kind === "gainers" ? "Top OI gainers" : "Top OI losers"} description="Change in open interest today" data-slot={`oi-${kind}`}>
      {error ? (
        <ErrorState className="py-0" />
      ) : loading ? (
        <SkeletonLines lines={6} />
      ) : (
        <ul className="flex flex-col">
          {rows.map((entry) => {
            const held = views?.find((view) => view.position.contract === entry.contract)
            return (
              <li key={entry.contract}>
                <ListRow
                  onClick={held && onOpen ? () => onOpen(held.id) : undefined}
                  logoName={entry.instrument}
                  title={entry.instrument}
                  subtitle={<span className="font-mono">{entry.contract}</span>}
                  value={<span className={kind === "gainers" ? "text-positive-text" : "text-negative-text"}>{formatPercent(entry.change, { sign: true, decimals: 2 })}</span>}
                  secondary={held ? "Held" : undefined}
                  below={<Meter value={Math.abs(entry.change)} max={largest} tone={kind === "gainers" ? "positive" : "negative"} className="mt-1.5 opacity-70" ariaLabel={`${entry.instrument} open interest ${formatPercent(entry.change, { sign: true })}`} />}
                />
              </li>
            )
          })}
        </ul>
      )}
    </SectionCard>
  )
}

function Commodities({ views, loading, error, onRetry, onOpen }: SectionProps) {
  const live = useLiveFno(views)
  const rows = live?.commodities ?? []
  return (
    <SectionCard title="Commodities positions" description="Futures on metals and energy" data-slot="fno-commodities">
      {error ? (
        <ErrorState onRetry={onRetry} className="py-0" />
      ) : loading || !live ? (
        <SkeletonLines lines={6} />
      ) : rows.length === 0 ? (
        <EmptyState title="No commodity positions" className="py-6" />
      ) : (
        <ul className="flex flex-col">
          {rows.map((view) => (
            <li key={view.id}>
              <PositionRow
                view={view}
                onOpen={onOpen}
                subtitle={
                  <>
                    {view.position.direction === "long" ? "Long" : "Short"} · {formatNumber(view.position.lots)} {view.position.lots === 1 ? "lot" : "lots"} · LTP <LiveFlash id={view.id}><Money value={view.ltp} precision="auto" /></LiveFlash>
                  </>
                }
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

/** Positions expiring soon (§12.11, fixes D21): by expiry; the chip turns warning only within two days. */
function Expiring({ views, loading, error, onRetry, onOpen }: SectionProps) {
  const live = useLiveFno(views)
  const rows = (live?.expiring ?? []).slice(0, 6)
  return (
    <SectionCard title="Positions expiring soon" description="By expiry date" data-slot="fno-expiring">
      {error ? (
        <ErrorState onRetry={onRetry} className="py-0" />
      ) : loading || !live ? (
        <SkeletonLines lines={6} />
      ) : (
        <ul className="flex flex-col">
          {rows.map((view) => (
            <li key={view.id}>
              <TimelineRow
                onClick={onOpen && (() => onOpen(view.id))}
                date={view.position.expiry}
                soonDays={2}
                title={<span className="font-mono">{view.position.contract}</span>}
                subtitle={`${view.position.direction === "long" ? "Long" : "Short"} · ${formatNumber(view.position.lots)} ${view.position.lots === 1 ? "lot" : "lots"}`}
                value={<Pnl value={view.pnl} />}
              />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}

function ExpiryCell({ view }: { view: FnoView }) {
  const relative = formatDate(view.position.expiry, "relative")
  return (
    <span className="flex flex-col items-start gap-0.5 whitespace-nowrap">
      {expiringSoon(view) ? <StatusBadge status="expiring" label={relative} className="h-5" /> : <span>{relative}</span>}
      <span className="text-caption text-muted-foreground">{formatDate(view.position.expiry, "medium")}</span>
    </span>
  )
}

/** Current positions (§12.11): every open contract, with saved views All · Options · Futures · Expiring this week. */
function PositionsTable({ views, loading, error, onRetry, onOpen, onAction, onAdd, highlightId }: Omit<SectionProps, "onOpen"> & { onOpen: (view: FnoView) => void; onAction: (action: PositionAction, view: FnoView) => void; onAdd: () => void; highlightId: string | null }) {
  const live = useLiveFno(views)
  const order = React.useMemo(() => new Map((views ?? []).map((view, index) => [view.id, index + 1])), [views])
  const columns = React.useMemo<ColumnDef<FnoView, unknown>[]>(
    () => [
      {
        id: "index",
        accessorFn: (row) => order.get(row.id) ?? 0,
        header: ({ column }) => <ColumnHeader column={column} title="#" />,
        cell: ({ row }) => <span className="text-muted-foreground tabular-nums">{order.get(row.original.id)}</span>,
        meta: { label: "#", className: "w-10" },
        enableHiding: false,
      },
      {
        id: "contract",
        accessorFn: (row) => row.position.contract,
        header: ({ column }) => <ColumnHeader column={column} title="Contract" />,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <EntityLogo name={row.original.position.underlying} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-mono text-body-strong">{row.original.position.contract}</span>
              <span className="truncate text-caption text-muted-foreground">
                {row.original.position.underlying} · {row.original.position.segment}
                {row.original.position.stopLoss ? " · stop set" : ""}
              </span>
            </span>
          </span>
        ),
        meta: { label: "Contract" },
        enableHiding: false,
      },
      {
        id: "direction",
        accessorFn: (row) => row.position.direction,
        header: ({ column }) => <ColumnHeader column={column} title="Direction" />,
        cell: ({ row }) => <StatusBadge status={row.original.position.direction} className="h-5" />,
        meta: { label: "Direction" },
      },
      {
        id: "avg",
        accessorFn: (row) => row.position.avgPrice,
        header: ({ column }) => <ColumnHeader column={column} title="Avg. price" />,
        cell: ({ row }) => <Money value={row.original.position.avgPrice} precision="auto" />,
        meta: { label: "Avg. price", align: "right" },
      },
      {
        id: "lots",
        accessorFn: (row) => row.position.lots,
        header: ({ column }) => <ColumnHeader column={column} title="Qty (lots)" />,
        cell: ({ row }) => (
          <span className="flex flex-col items-end leading-tight">
            <span className="tabular-nums">{formatNumber(row.original.position.lots)}</span>
            <span className="text-caption text-muted-foreground tabular-nums">× {formatNumber(row.original.position.lotSize)}</span>
          </span>
        ),
        meta: { label: "Lots", align: "right" },
      },
      {
        id: "ltp",
        accessorFn: (row) => row.ltp,
        header: ({ column }) => <ColumnHeader column={column} title="LTP" />,
        cell: ({ row }) => (
          <LiveFlash id={row.original.id}>
            <Money value={row.original.ltp} precision="auto" />
          </LiveFlash>
        ),
        meta: { label: "LTP", align: "right" },
      },
      {
        id: "expiry",
        accessorFn: (row) => row.position.expiry,
        header: ({ column }) => <ColumnHeader column={column} title="Expiry" />,
        cell: ({ row }) => <ExpiryCell view={row.original} />,
        meta: { label: "Expiry" },
      },
      {
        id: "day",
        accessorFn: (row) => row.dayShare,
        header: ({ column }) => <ColumnHeader column={column} title="Day return" />,
        cell: ({ row }) => <Delta value={row.original.dayShare} intent={intentOf("pnl")} decimals={2} />,
        meta: { label: "Day return", align: "right", csv: (row) => Number(row.dayShare.toFixed(2)) },
      },
      {
        id: "total",
        accessorFn: (row) => row.pnl,
        header: ({ column }) => <ColumnHeader column={column} title="Total return" />,
        cell: ({ row }) => (
          <span className={cn("flex flex-col items-end leading-tight", row.original.pnl < 0 ? "text-negative-text" : "text-positive-text")}>
            <Money value={row.original.pnl} sign />
            <span className="text-caption tabular-nums">{formatPercent(row.original.pnlShare, { sign: true })}</span>
          </span>
        ),
        meta: { label: "Total return", align: "right", csv: (row) => row.pnl },
      },
      {
        id: "segment",
        accessorFn: (row) => row.position.segment,
        header: ({ column }) => <ColumnHeader column={column} title="Segment" />,
        cell: ({ row }) => row.original.position.segment,
        meta: { label: "Segment" },
      },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <DropdownMenu>
            <RowActionsTrigger label={`Actions for ${row.original.position.contract}`} />
            <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onAction("edit", row.original)}>Edit</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onAction("roll", row.original)}>Roll over</DropdownMenuItem>
              <DropdownMenuItem onSelect={() => onAction("stop-loss", row.original)}>Set stop-loss</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onAction("square-off", row.original)}>Square off</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [onAction, order],
  )
  return (
    <SectionCard title="Current positions" description={`${live?.open ?? 0} open · prices live, delayed 15 min`} data-slot="positions">
      <DataTable
        title="F&O positions"
        data={live?.positions}
        loading={loading}
        error={error}
        onRetry={onRetry}
        columns={columns}
        getRowId={(row) => row.id}
        views={[
          { id: "all", label: "All" },
          { id: "options", label: "Options", filter: (row) => row.position.instrument === "option" },
          { id: "futures", label: "Futures", filter: (row) => row.position.instrument === "future" },
          { id: "week", label: "Expiring this week", filter: (row) => row.expiresIn <= 7 },
        ]}
        facets={[{ columnId: "segment", title: "Segment", options: ["Index", "Stock", "Commodity", "Currency"].map((value) => ({ value, label: value })) }]}
        initialHidden={["segment"]}
        initialSorting={[{ id: "index", desc: false }]}
        initialPageSize={10}
        searchPlaceholder="Search contract, underlying"
        searchText={(row) => `${row.position.contract} ${row.position.underlying} ${row.position.segment}`}
        onRowClick={onOpen}
        highlightRowId={highlightId}
        toolbarActions={
          <Button size="sm" variant="secondary" onClick={onAdd}>
            <Plus strokeWidth={1.75} />
            Add position
          </Button>
        }
        emptyTitle="No positions match"
      />
    </SectionCard>
  )
}

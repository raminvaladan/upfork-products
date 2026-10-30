"use client"

import type { ColumnDef } from "@tanstack/react-table"
import { CalendarClock, Hash, Hourglass, Landmark, Percent, Plus } from "lucide-react"
import { parseAsStringLiteral, useQueryStates } from "nuqs"
import * as React from "react"
import { Bar, BarChart, CartesianGrid, Tooltip, XAxis, YAxis } from "recharts"

import { ChartCard, useChartHeight } from "@/components/charts/chart-card"
import { ChartValue } from "@/components/charts/chart-parts"
import { axisTick, axisWidth, gridProps, useFirstDrawAnimation, useValueFormatter } from "@/components/charts/chart-utils"
import { Donut, SplitBar, type Part } from "@/components/charts/part-to-whole"
import { DataTable } from "@/components/data-table/data-table"
import { ColumnHeader, RowActionsTrigger } from "@/components/data-table/parts"
import { EntityLogo } from "@/components/kit/entity-logo"
import { ExportMenu } from "@/components/kit/export-menu"
import { TimelineRow } from "@/components/kit/list-row"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { StatusBadge } from "@/components/kit/status-badge"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { ChartContainer } from "@/components/ui/chart"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from "@/components/ui/dropdown-menu"
import { AddBondSheet, BondSheet, PayoutChip, RatingChip, SellBondDialog, ratingColor } from "@/features/investments/bond-sheets"
import { useWorkspace } from "@/hooks/use-workspace"
import { chartChrome, chartSlots } from "@/lib/colors"
import { today } from "@/lib/data/clock"
import { workspaceDay } from "@/lib/data/dates"
import { investmentGrade } from "@/lib/data/selectors"
import { daysFromNow, formatDate, formatNumber, formatPercent } from "@/lib/format"
import { periodPhrase } from "@/lib/period"
import { useBondIncome, useBonds } from "@/lib/queries/investments"
import { cn } from "@/lib/utils"
import type { BondHolding } from "@/types/finance"

const pageParsers = { sheet: parseAsStringLiteral(["new"] as const) }

/**
 * Bonds & treasury bills (§12.14): fixed income at clean prices (no live ticking — bonds are marked once a day). The
 * KPIs, money by security, by rating — AAA → AA → A → BBB → BB on the ordinal ramp, strongest = best (D22) — and by
 * type, the maturity ladder, upcoming payouts and the holdings.
 */
export function BondsOverview() {
  const query = useBonds()
  const [state, setState] = useQueryStates(pageParsers)
  const [detail, setDetail] = React.useState<string | null>(null)
  const [selling, setSelling] = React.useState<BondHolding | null>(null)
  const [highlight, setHighlight] = React.useState<string | null>(null)
  const data = query.data
  const bonds = React.useMemo(() => data?.payouts.map((payout) => payout.bond).sort((a, b) => b.invested - a.invested), [data])
  const open = detail ? (bonds?.find((bond) => bond.id === detail) ?? null) : null

  const csv = () =>
    bonds && {
      title: "Bonds and T-Bills",
      header: ["Security", "Issuer", "Type", "Rating", "Face value", "Invested", "Market value", "Coupon %", "Yield %", "Payout", "Units", "Next payout", "Maturity"],
      rows: bonds.map((bond) => [bond.name, bond.issuer, bond.type, bond.rating, bond.face, bond.invested, bond.value, bond.coupon, bond.yield, bond.payout, bond.units, bond.nextPayout, bond.maturity]),
    }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Bonds & T-Bills"
        description="Fixed-income holdings and upcoming cash flows."
        meta={
          <>
            <span>Marked at clean prices · {formatDate(workspaceDay(today()), "medium")}</span>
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
              Add investment
            </Button>
          </>
        }
        className="mb-1"
      />

      <BondKpis />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-12 xl:gap-5">
        <InvestmentWeight className="xl:col-span-4" />
        <ByRating className="xl:col-span-4" />
        <ByType className="md:col-span-2 xl:col-span-4" />
        <MaturityLadder className="md:col-span-2 xl:col-span-7" />
        <Payouts onOpen={setDetail} className="md:col-span-2 xl:col-span-5" />
      </div>

      <BondsTable bonds={bonds} loading={query.isPending} error={query.error} onRetry={() => void query.refetch()} onOpen={(bond) => setDetail(bond.id)} onSell={setSelling} onAdd={() => void setState({ sheet: "new" })} highlightId={highlight} />

      <AddBondSheet open={state.sheet === "new"} onOpenChange={(next) => !next && void setState({ sheet: null })} onDone={setHighlight} />
      <BondSheet
        bond={open}
        onOpenChange={(next) => !next && setDetail(null)}
        onSell={(bond) => {
          setDetail(null)
          setSelling(bond)
        }}
      />
      <SellBondDialog bond={selling} onOpenChange={(next) => !next && setSelling(null)} />
    </div>
  )
}

function BondKpis() {
  const query = useBonds()
  const income = useBondIncome()
  const { period, range } = useWorkspace()
  const data = query.data
  const loading = query.isPending
  const longest = data?.payouts.map((payout) => payout.bond).sort((a, b) => b.maturity.localeCompare(a.maturity))[0]
  return (
    <KpiStrip>
      <StatCard
        variant="hero"
        label="Invested"
        icon={Landmark}
        loading={loading}
        value={data && <Money value={data.invested} compact size="display" className="max-sm:text-kpi" />}
        footnote={
          data && (
            <>
              Market value <Money value={data.value} compact /> · <Money value={data.pnl} compact sign tone={data.pnl < 0 ? "negative" : "positive"} /> unrealised
            </>
          )
        }
      />
      <StatCard label="Avg. maturity" icon={Hourglass} loading={loading} value={data && `${formatNumber(data.avgMaturity, { decimals: 1 })} yrs`} footnote={longest && `Longest ${formatDate(longest.maturity, "medium")}`} />
      <StatCard label="No. of securities" icon={Hash} loading={loading} value={data && formatNumber(data.count)} footnote={data && `${new Set(data.payouts.map((payout) => payout.bond.issuer)).size} issuers · ${data.byRating.map((entry) => `${entry.count} ${entry.rating}`).join(" · ")}`} />
      <StatCard
        label="Weighted avg. yield"
        icon={Percent}
        loading={loading}
        value={data && formatPercent(data.weightedYield, { decimals: 2 })}
        footnote={
          income.data &&
          (income.data.amount > 0 ? (
            <>
              <Money value={income.data.amount} /> in coupons {periodPhrase(period, range)}
            </>
          ) : (
            `No coupons received ${periodPhrase(period, range)}`
          ))
        }
      />
    </KpiStrip>
  )
}

/** Investment weight (§12.14): the four largest by money in and Other, legend names truncated with the full name on hover. */
function InvestmentWeight({ className }: { className?: string }) {
  const query = useBonds()
  let slot = 0
  const parts: Part[] = (query.data?.weights ?? []).map((entry) => ({ key: entry.key, label: entry.name, value: entry.amount, color: entry.key === "other" ? chartChrome.other : chartSlots[slot++] }))
  return (
    <ChartCard
      title="Investment weight"
      description="Money in, by security"
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton="donut"
      height={176}
      className={className}
      table={{ columns: [{ key: "label", label: "Security", kind: "text" }, { key: "value", label: "Invested", kind: "money" }], rows: parts.map((part) => ({ label: part.label, value: part.value })) }}
    >
      <Donut parts={parts} centerLabel="Invested" legend="below" label="Investment weight" />
    </ChartCard>
  )
}

/**
 * By rating (§12.14, fixes D22): an ordinal 100% bar and the whole scale in order, AAA → AA → A → BBB → BB, each on its
 * fixed step of the sapphire ramp (strongest = best); investment grade and high yield bracketed.
 */
function ByRating({ className }: { className?: string }) {
  const query = useBonds()
  const data = query.data
  const parts: Part[] = (data?.byRating ?? []).map((entry) => ({ key: entry.rating, label: entry.rating, value: entry.amount, color: ratingColor(entry.rating) }))
  const highYield = data ? 100 - data.investmentGradeShare : 0
  return (
    <SectionCard title="Investment by rating" description="Credit quality, best first" className={className} data-slot="ratings">
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className="h-3 w-full rounded-full" />
          <SkeletonLines lines={5} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <SplitBar parts={parts} size="lg" legend={false} label="Investment by rating" />
          <div className="flex flex-wrap items-center gap-2 text-caption">
            <span className="inline-flex h-6 items-center rounded-full bg-primary-soft px-2.5 text-primary-soft-foreground">Investment grade {formatPercent(data.investmentGradeShare)}</span>
            {highYield > 0 && <StatusBadge status="due-soon" label={`High yield ${formatPercent(highYield)}`} className="h-6" />}
          </div>
          <ol className="flex flex-col" aria-label="Ratings, best first">
            {data.ratingScale.map((entry) => (
              <li key={entry.rating} data-rating={entry.rating} className={cn("flex items-center gap-3 border-b py-2 last:border-b-0", entry.count === 0 && "text-muted-foreground")}>
                <span aria-hidden className="size-2.5 shrink-0 rounded-sm" style={{ background: entry.count ? ratingColor(entry.rating) : "var(--muted)" }} />
                <span className="w-10 text-body-strong">{entry.rating}</span>
                <span className="min-w-0 flex-1 truncate text-small text-muted-foreground">
                  {entry.count === 0 ? "None held" : `${entry.count} ${entry.count === 1 ? "security" : "securities"}${investmentGrade(entry.rating) ? "" : " · high yield"}`}
                </span>
                {entry.count > 0 && (
                  <span className="flex items-baseline gap-2">
                    <Money value={entry.amount} compact className="text-body-strong" />
                    <span className="w-12 text-right text-caption text-muted-foreground tabular-nums">{formatPercent(entry.share)}</span>
                  </span>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </SectionCard>
  )
}

function ByType({ className }: { className?: string }) {
  const query = useBonds()
  let slot = 0
  const parts: Part[] = (query.data?.byType ?? []).map((entry) => ({ key: entry.name, label: entry.name, value: entry.amount, color: entry.name === "Other" ? chartChrome.other : chartSlots[slot++] }))
  return (
    <ChartCard
      title="Investment by security type"
      description="Money in, by kind of security"
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton="donut"
      height={176}
      className={className}
      table={{ columns: [{ key: "label", label: "Type", kind: "text" }, { key: "value", label: "Invested", kind: "money" }], rows: parts.map((part) => ({ label: part.label, value: part.value })) }}
    >
      <Donut parts={parts} centerLabel="Invested" legend="below" label="Investment by security type" />
    </ChartCard>
  )
}

type Rung = { label: string; amount: number; names: string[] }

/** Maturity ladder (§12.14): principal coming back each year, the securities in the tooltip. */
function MaturityLadder({ className }: { className?: string }) {
  const query = useBonds()
  const rows: Rung[] = (query.data?.ladder ?? []).map((rung) => ({ label: String(rung.year), amount: rung.amount, names: rung.names }))
  const next = rows.find((rung) => rung.amount > 0)
  return (
    <ChartCard
      title="Maturity ladder"
      description="Principal maturing each year"
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      height={322}
      className={className}
      headline={
        next && (
          <p className="text-small text-muted-foreground">
            <Money value={next.amount} className="font-semibold text-foreground" /> comes back in {next.label} · {next.names.length} {next.names.length === 1 ? "security" : "securities"}
          </p>
        )
      }
      table={{ columns: [{ key: "label", label: "Year", kind: "text" }, { key: "amount", label: "Principal", kind: "money" }, { key: "names", label: "Securities", kind: "text" }], rows: rows.map((rung) => ({ label: rung.label, amount: rung.amount, names: rung.names.join(", ") || "—" })) }}
    >
      <LadderBars rows={rows} />
    </ChartCard>
  )
}

function LadderBars({ rows }: { rows: Rung[] }) {
  const height = useChartHeight()
  const format = useValueFormatter("money")
  const animate = useFirstDrawAnimation()
  const width = axisWidth(rows.map((row) => row.amount), format)
  return (
    <ChartContainer
      config={{ amount: { label: "Principal", color: chartSlots[0] } }}
      role="figure"
      aria-label="Maturity ladder"
      className="aspect-auto w-full [&_.recharts-surface]:overflow-visible"
      style={{ height }}
      initialDimension={{ width: 640, height }}
    >
      <BarChart data={rows} barCategoryGap="32%" margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
        <CartesianGrid {...gridProps} />
        <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} interval={0} />
        <YAxis tick={axisTick} tickLine={false} axisLine={false} width={width} tickCount={5} tickFormatter={format} domain={[0, "auto"]} />
        <Tooltip
          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
          content={(props) => {
            const rung = props.active ? (props.payload?.[0]?.payload as Rung | undefined) : undefined
            if (!rung) return null
            return (
              <div className="flex min-w-48 flex-col gap-1.5 rounded-lg border bg-popover p-3 shadow-md">
                <span className="text-caption text-muted-foreground">Maturing in {rung.label}</span>
                <span className="flex items-baseline justify-between gap-4 text-small">
                  <span className="flex items-center gap-1.5">
                    <span aria-hidden className="size-2 rounded-sm" style={{ background: chartSlots[0] }} />
                    Principal
                  </span>
                  <ChartValue value={rung.amount} kind="money" className="font-medium text-foreground" />
                </span>
                {rung.names.length > 0 ? (
                  <ul className="flex flex-col gap-0.5 border-t pt-1.5 text-caption text-muted-foreground">
                    {rung.names.map((name) => (
                      <li key={name}>{name}</li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-caption text-muted-foreground">Nothing matures this year</span>
                )}
              </div>
            )
          }}
        />
        <Bar dataKey="amount" name="Principal" fill={chartSlots[0]} radius={[4, 4, 0, 0]} maxBarSize={28} minPointSize={0} isAnimationActive={animate} animationDuration={500} />
      </BarChart>
    </ChartContainer>
  )
}

/** Upcoming payouts (§12.14): coupons and redemptions by date; today's in a primary-soft chip. */
function Payouts({ onOpen, className }: { onOpen: (id: string) => void; className?: string }) {
  const query = useBonds()
  const income = useBondIncome()
  const { period, range } = useWorkspace()
  const rows = (query.data?.payouts ?? []).slice(0, 6)
  const next90 = (query.data?.payouts ?? []).filter((payout) => daysFromNow(payout.date) <= 90).reduce((sum, payout) => sum + payout.amount, 0)
  return (
    <SectionCard
      title="Upcoming payouts"
      description="Coupons and redemptions, soonest first"
      className={className}
      data-slot="payouts"
      footer={
        query.data && (
          <span className="text-small text-muted-foreground">
            <Money value={next90} className="font-semibold text-foreground" /> in the next 90 days
            {income.data && (
              <>
                {" "}
                · <Money value={income.data.amount} /> received {periodPhrase(period, range)}
              </>
            )}
          </span>
        )
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={6} />
      ) : (
        <ul className="flex flex-col">
          {rows.map((payout) => {
            const days = daysFromNow(payout.date)
            return (
              <li key={payout.bond.id}>
                <TimelineRow
                  onClick={() => onOpen(payout.bond.id)}
                  date={payout.date}
                  title={payout.bond.name}
                  subtitle={payout.redemption ? (payout.bond.coupon ? "Final coupon and redemption" : "Maturity redemption") : `Coupon · ${payout.bond.payout.toLowerCase()}`}
                  value={<Money value={payout.amount} />}
                  chip={
                    days === 0 ? (
                      <span className="inline-flex h-5 shrink-0 items-center gap-1 rounded-full bg-primary-soft px-2 text-caption text-primary-soft-foreground">
                        <CalendarClock aria-hidden strokeWidth={1.75} className="size-3" />
                        Today
                      </span>
                    ) : (
                      <span className="shrink-0 text-caption whitespace-nowrap text-muted-foreground">{formatDate(payout.date, "relative", { within: 400 })}</span>
                    )
                  }
                />
              </li>
            )
          })}
        </ul>
      )}
    </SectionCard>
  )
}

function BondsTable({
  bonds,
  loading,
  error,
  onRetry,
  onOpen,
  onSell,
  onAdd,
  highlightId,
}: {
  bonds: BondHolding[] | undefined
  loading: boolean
  error?: unknown
  onRetry: () => void
  onOpen: (bond: BondHolding) => void
  onSell: (bond: BondHolding) => void
  onAdd: () => void
  highlightId: string | null
}) {
  const order = React.useMemo(() => new Map((bonds ?? []).map((bond, index) => [bond.id, index + 1])), [bonds])
  const columns = React.useMemo<ColumnDef<BondHolding, unknown>[]>(
    () => [
      { id: "index", accessorFn: (row) => order.get(row.id) ?? 0, header: ({ column }) => <ColumnHeader column={column} title="#" />, cell: ({ row }) => <span className="text-muted-foreground tabular-nums">{order.get(row.original.id)}</span>, meta: { label: "#", className: "w-10" }, enableHiding: false },
      {
        id: "security",
        accessorKey: "name",
        header: ({ column }) => <ColumnHeader column={column} title="Security" />,
        cell: ({ row }) => (
          <span className="flex min-w-0 items-center gap-2.5">
            <EntityLogo name={row.original.issuer} size="sm" />
            <span className="flex min-w-0 flex-col">
              <span className="max-w-64 truncate text-body-strong" title={row.original.name}>
                {row.original.name}
              </span>
              <span className="max-w-64 truncate text-caption text-muted-foreground">{row.original.issuer}</span>
            </span>
          </span>
        ),
        meta: { label: "Security", csv: (row) => `${row.name} (${row.issuer})` },
        enableHiding: false,
      },
      { id: "invested", accessorKey: "invested", header: ({ column }) => <ColumnHeader column={column} title="Invested" />, cell: ({ row }) => <Money value={row.original.invested} />, meta: { label: "Invested", align: "right" } },
      { id: "value", accessorKey: "value", header: ({ column }) => <ColumnHeader column={column} title="Market value" />, cell: ({ row }) => <Money value={row.original.value} />, meta: { label: "Market value", align: "right" } },
      {
        id: "yield",
        accessorKey: "yield",
        header: ({ column }) => <ColumnHeader column={column} title="Yield" />,
        cell: ({ row }) => (
          <span className="whitespace-nowrap tabular-nums">
            {formatPercent(row.original.yield, { decimals: 2 })}
            {row.original.coupon === 0 && <span className="ml-1 text-caption text-muted-foreground">implied</span>}
          </span>
        ),
        meta: { label: "Yield %", align: "right" },
      },
      { id: "units", accessorKey: "units", header: ({ column }) => <ColumnHeader column={column} title="Units" />, cell: ({ row }) => <span className="tabular-nums">{formatNumber(row.original.units)}</span>, meta: { label: "Units", align: "right" } },
      { id: "payout", accessorKey: "payout", header: ({ column }) => <ColumnHeader column={column} title="Payout" />, cell: ({ row }) => <PayoutChip payout={row.original.payout} />, meta: { label: "Payout" } },
      { id: "type", accessorKey: "type", header: ({ column }) => <ColumnHeader column={column} title="Type" />, cell: ({ row }) => <span className="whitespace-nowrap">{row.original.type}</span>, meta: { label: "Type" } },
      { id: "rating", accessorKey: "rating", sortingFn: (a, b) => ["AAA", "AA", "A", "BBB", "BB"].indexOf(a.original.rating) - ["AAA", "AA", "A", "BBB", "BB"].indexOf(b.original.rating), header: ({ column }) => <ColumnHeader column={column} title="Rating" />, cell: ({ row }) => <RatingChip rating={row.original.rating} />, meta: { label: "Rating" } },
      { id: "maturity", accessorKey: "maturity", header: ({ column }) => <ColumnHeader column={column} title="Maturity" />, cell: ({ row }) => <span className="whitespace-nowrap">{formatDate(row.original.maturity, "medium")}</span>, meta: { label: "Maturity" } },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        cell: ({ row }) => (
          <DropdownMenu>
            <RowActionsTrigger label={`Actions for ${row.original.name}`} />
            <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()}>
              <DropdownMenuItem onSelect={() => onOpen(row.original)}>View details</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => onSell(row.original)}>Sell</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        enableSorting: false,
        enableHiding: false,
        meta: { className: "w-12 text-right" },
      },
    ],
    [onOpen, onSell, order],
  )
  return (
    <SectionCard title="Holdings" description={`${bonds?.length ?? 0} securities · next coupon per payment in the detail`} data-slot="bond-holdings">
      <DataTable
        title="Bond holdings"
        data={bonds}
        loading={loading}
        error={error}
        onRetry={onRetry}
        columns={columns}
        getRowId={(row) => row.id}
        searchPlaceholder="Search security, issuer"
        searchText={(row) => `${row.name} ${row.issuer} ${row.type} ${row.rating}`}
        facets={[
          { columnId: "type", title: "Type", options: ["Treasury bill", "Government bond", "Municipal bond", "Corporate bond", "Inflation-linked", "Zero-coupon"].map((value) => ({ value, label: value })) },
          { columnId: "rating", title: "Rating", options: ["AAA", "AA", "A", "BBB", "BB"].map((value) => ({ value, label: value })) },
        ]}
        initialPageSize={10}
        onRowClick={onOpen}
        highlightRowId={highlightId}
        toolbarActions={
          <Button size="sm" variant="secondary" onClick={onAdd}>
            <Plus strokeWidth={1.75} />
            Add investment
          </Button>
        }
        emptyTitle="No securities match"
      />
    </SectionCard>
  )
}


"use client"

import { ArrowDownLeft, ArrowUpRight, Hourglass, Scale } from "lucide-react"
import * as React from "react"

import { GroupedBars, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { Sparkline } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { Money } from "@/components/kit/money"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { chartSlots, flowColors } from "@/lib/colors"
import { today } from "@/lib/data/clock"
import { comparisonLabel, startOfMonth, workspaceDay, type DayRange } from "@/lib/data/dates"
import { sumBy } from "@/lib/data/seed"
import { formatNumber } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { useCashFlow, useCashTotals, useProfitSummary } from "@/lib/queries/cash"
import { useComparisonLabel } from "@/lib/queries/client"

/**
 * §12.2 rows 1–2: the KPI strip for the global period (inflow, outflow, net — the page's headline — and runway), the
 * cash-flow chart with its own Weekly | Monthly | Yearly buckets, and "this month" income and expense beside it.
 */

export function CashFlowKpis() {
  const versus = useComparisonLabel()
  const href = useWorkspaceHref()
  const cash = useCashTotals()
  const profit = useProfitSummary()
  const data = cash.data
  const runway = profit.data?.runway
  const netDelta = data ? data.current.net - data.previous.net : 0
  return (
    <KpiStrip>
      <StatCard
        label="Total inflow"
        icon={ArrowDownLeft}
        href={href("/transactions?group=income")}
        loading={cash.isPending}
        value={data && <Money value={data.current.income} compact size="kpi" />}
        delta={data && data.change.income != null && <Delta value={data.change.income} intent={intentOf("income")} suffix={versus} />}
      />
      <StatCard
        label="Total outflow"
        icon={ArrowUpRight}
        href={href("/transactions?group=expense")}
        loading={cash.isPending}
        value={data && <Money value={data.current.expense} compact size="kpi" />}
        delta={data && data.change.expense != null && <Delta value={data.change.expense} intent={intentOf("expenses")} suffix={versus} />}
      />
      <StatCard
        className="surface-hero"
        label="Net cash flow"
        icon={Scale}
        loading={cash.isPending}
        value={data && <Money value={data.current.net} compact sign size="kpi" tone={data.current.net < 0 ? "negative" : "positive"} />}
        delta={data && <Delta value={netDelta} format="money" intent={intentOf("profit")} suffix={versus} />}
      />
      <StatCard
        label="Runway"
        icon={Hourglass}
        loading={profit.isPending}
        value={
          runway &&
          (runway.months === null ? (
            "No spend"
          ) : (
            <>
              {formatNumber(runway.months, { decimals: 1 })}
              <span className="text-body text-muted-foreground"> months</span>
            </>
          ))
        }
        footnote={
          runway && (
            <>
              At current spend · <Money value={runway.burn} compact />/mo
            </>
          )
        }
      />
    </KpiStrip>
  )
}

type Bucket = "week" | "month" | "year"

export function CashFlowChart({ className }: { className?: string }) {
  const [bucket, setBucket] = React.useState<Bucket>("month")
  const query = useCashFlow(bucket, bucket === "year" ? 2 : 12)
  const [hidden, setHidden] = React.useState<string[]>([])
  const series = [
    { key: "inflow", label: "Inflow", color: flowColors.inflow },
    { key: "outflow", label: "Outflow", color: flowColors.outflow },
  ]
  const net = { key: "net", label: "Net", color: chartSlots[2] }
  const rows = (query.data ?? []) as unknown as ChartRow[]
  const description = bucket === "week" ? "Last 12 weeks" : bucket === "month" ? "Last 12 months, this month so far" : "This year so far vs last year"
  return (
    <ChartCard
      title="Cash flow"
      description={description}
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      empty={query.data?.every((row) => row.inflow === 0 && row.outflow === 0)}
      height={264}
      className={className}
      actions={
        <SegmentedControl
          size="sm"
          ariaLabel="Buckets"
          value={bucket}
          onChange={setBucket}
          options={[
            { value: "week", label: "Weekly" },
            { value: "month", label: "Monthly" },
            { value: "year", label: "Yearly" },
          ]}
        />
      }
      legend={
        <ChartLegend
          onToggle={(key) => setHidden((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))}
          items={[...series, net].map((item) => ({
            ...item,
            hidden: hidden.includes(item.key),
            value: <Money value={sumBy(query.data ?? [], (row) => row[item.key as "inflow"])} compact sign={item.key === "net"} />,
          }))}
        />
      }
      table={{
        columns: [
          { key: "label", label: bucket === "week" ? "Week" : bucket === "month" ? "Month" : "Year", kind: "text" },
          { key: "inflow", label: "Inflow", kind: "money" },
          { key: "outflow", label: "Outflow", kind: "money" },
          { key: "net", label: "Net", kind: "money" },
        ],
        rows: (query.data ?? []).map((row) => ({ label: row.label, inflow: row.inflow, outflow: row.outflow, net: row.net })),
      }}
    >
      <GroupedBars data={rows} series={series} line={net} hidden={hidden} label={`Cash flow, ${description.toLowerCase()}`} />
    </ChartCard>
  )
}

/** "This month" is the calendar month to date, whatever the global period: the brief's income vs expense card. */
function useThisMonth(): DayRange {
  return React.useMemo(() => {
    const day = workspaceDay(today())
    return { from: startOfMonth(day), to: day }
  }, [])
}

export function ThisMonthCard({ className }: { className?: string }) {
  const month = useThisMonth()
  const versus = comparisonLabel(month)
  const cash = useCashTotals(month)
  const trend = useCashFlow("month", 12)
  const data = cash.data
  const beforeLabel = versus.replace(/^vs /, "")
  return (
    <div className={className ?? "flex flex-col gap-4 xl:gap-5"}>
      <StatCard
        className="flex-1 justify-between"
        label="Income this month"
        icon={ArrowDownLeft}
        loading={cash.isPending}
        value={data && <Money value={data.current.income} size="kpi" />}
        delta={data && data.change.income != null && <Delta value={data.change.income} intent={intentOf("income")} suffix={versus} />}
        footnote={data && <>{beforeLabel}: <Money value={data.previous.income} compact /></>}
        chart={trend.data && <Sparkline values={trend.data.map((point) => point.inflow)} color="var(--positive)" label="Income, last 12 months" />}
      />
      <StatCard
        className="flex-1 justify-between"
        label="Expense this month"
        icon={ArrowUpRight}
        loading={cash.isPending}
        value={data && <Money value={data.current.expense} size="kpi" />}
        delta={data && data.change.expense != null && <Delta value={data.change.expense} intent={intentOf("expenses")} suffix={versus} />}
        footnote={data && <>{beforeLabel}: <Money value={data.previous.expense} compact /></>}
        chart={trend.data && <Sparkline values={trend.data.map((point) => point.outflow)} color={flowColors.outflow} label="Expenses, last 12 months" />}
      />
    </div>
  )
}

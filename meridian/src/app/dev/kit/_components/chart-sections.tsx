"use client"

import * as React from "react"

import { DivergingBars, GroupedBars, MultiLine, StackedBars, TimeSeriesArea, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend, ChartValue } from "@/components/charts/chart-parts"
import { useChartColors } from "@/components/charts/chart-utils"
import { DivergingList, Donut, RankedBars, SplitBar, type Part } from "@/components/charts/part-to-whole"
import { CalendarHeatmap, Sparkline } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { StatusBadge } from "@/components/kit/status-badge"
import { benchmarkColors, chartChrome, chartSlots, flowColors, ordinalColors, polarityColors } from "@/lib/colors"
import { categoryById, revenueStreams } from "@/lib/data/categories"
import { valuePath } from "@/lib/data/selectors"
import { sumBy } from "@/lib/data/seed"
import { formatPercent } from "@/lib/format"
import { useCashFlow, useProcessing, useRevenueStreams, useTopFlowSources } from "@/lib/queries/cash"
import { useBonds, useEquities, useWatchlist } from "@/lib/queries/investments"
import { useInvoices } from "@/lib/queries/invoicing"
import { useNetWorth } from "@/lib/queries/obligations"
import { useBudgets, useTeamSpend } from "@/lib/queries/spending"

import { KitSection } from "./kit-showcase"

/** Hidden series of a chart, toggled from its legend (colours stay with their series, §8.2). */
function useHidden() {
  const [hidden, setHidden] = React.useState<string[]>([])
  const toggle = (key: string) => setHidden((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]))
  return [hidden, toggle] as const
}

function RevenueByStream() {
  const [span, setSpan] = React.useState<"ytd" | "12m">("ytd")
  const query = useRevenueStreams(span)
  const [hidden, toggle] = useHidden()
  const colors = useChartColors(revenueStreams.map((stream) => stream.id))
  const series = revenueStreams.map((stream) => ({ key: stream.id, label: stream.name, color: colors[stream.id] }))
  const rows = (query.data ?? []) as unknown as ChartRow[]
  return (
    <ChartCard
      title="Revenue by stream"
      description={span === "ytd" ? "Monthly, year to date" : "Monthly, last 12 months"}
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      actions={<SegmentedControl size="sm" ariaLabel="Range" value={span} onChange={setSpan} options={[{ value: "ytd", label: "YTD" }, { value: "12m", label: "12M" }]} />}
      legend={
        <ChartLegend
          onToggle={toggle}
          items={series.map((item) => ({ ...item, hidden: hidden.includes(item.key), value: <Money value={sumBy(query.data ?? [], (row) => row[item.key as "products"])} compact /> }))}
        />
      }
      table={{
        columns: [{ key: "label", label: "Month", kind: "text" }, ...series.map((item) => ({ key: item.key, label: item.label, kind: "money" as const })), { key: "total", label: "Total", kind: "money" }],
        rows: (query.data ?? []).map((row) => ({ label: row.label, products: row.products, services: row.services, interest: row.interest, total: row.total })),
      }}
      className="lg:col-span-2"
    >
      <StackedBars data={rows} series={series} hidden={hidden} label="Revenue by stream" />
    </ChartCard>
  )
}

function CashFlow() {
  const [bucket, setBucket] = React.useState<"week" | "month" | "year">("month")
  const query = useCashFlow(bucket, bucket === "week" ? 12 : bucket === "month" ? 12 : 2)
  const [hidden, toggle] = useHidden()
  const series = [
    { key: "inflow", label: "Inflow", color: flowColors.inflow },
    { key: "outflow", label: "Outflow", color: flowColors.outflow },
  ]
  const net = { key: "net", label: "Net", color: chartSlots[2] }
  const rows = (query.data ?? []) as unknown as ChartRow[]
  return (
    <ChartCard
      title="Cash flow"
      description="Inflow vs outflow, with net"
      loading={query.isPending}
      actions={<SegmentedControl size="sm" ariaLabel="Bucket" value={bucket} onChange={setBucket} options={[{ value: "week", label: "Weekly" }, { value: "month", label: "Monthly" }, { value: "year", label: "Yearly" }]} />}
      legend={
        <ChartLegend
          onToggle={toggle}
          items={[...series, net].map((item) => ({ ...item, hidden: hidden.includes(item.key), value: <Money value={sumBy(query.data ?? [], (row) => row[item.key as "inflow"])} compact sign={item.key === "net"} /> }))}
        />
      }
      table={{
        columns: [{ key: "label", label: "Period", kind: "text" }, { key: "inflow", label: "Inflow", kind: "money" }, { key: "outflow", label: "Outflow", kind: "money" }, { key: "net", label: "Net", kind: "money" }],
        rows: (query.data ?? []).map((row) => ({ label: row.label, inflow: row.inflow, outflow: row.outflow, net: row.net })),
      }}
    >
      <GroupedBars data={rows} series={series} line={net} hidden={hidden} label="Cash flow" />
    </ChartCard>
  )
}

function NetWorthWeeks() {
  const query = useNetWorth()
  const rows = (query.data?.weeks ?? []).map((point) => ({ label: point.label, value: point.value })) as ChartRow[]
  const first = query.data?.weeks[0]?.value ?? 0
  const last = query.data?.weeks.at(-1)?.value ?? 0
  return (
    <ChartCard
      title="Net worth"
      description="12 weeks, W1 → W12"
      loading={query.isPending}
      skeleton="line"
      footer={
        query.data && (
          <p className="text-small text-muted-foreground">
            Your net worth {last >= first ? "grew" : "fell"} <Money value={last - first} sign compact tone={last >= first ? "positive" : "negative"} className="font-semibold" /> over the last 12 weeks.
          </p>
        )
      }
      table={{ columns: [{ key: "label", label: "Week", kind: "text" }, { key: "value", label: "Net worth", kind: "money" }], rows: rows.map((row) => ({ label: row.label, value: Number(row.value) })) }}
    >
      <TimeSeriesArea data={rows} series={{ key: "value", label: "Net worth", color: chartSlots[0] }} markers={{ low: "12-week low", high: "12-week high" }} label="Net worth, 12 weeks" />
    </ChartCard>
  )
}

function Benchmarks() {
  const [hidden, toggle] = useHidden()
  const rows = React.useMemo(() => {
    const portfolio = valuePath("kit-portfolio", 112.2, 26, { drift: 0.0045, volatility: 0.011 })
    const broad = valuePath("kit-broad", 107.4, 26, { drift: 0.0028, volatility: 0.008 })
    const tech = valuePath("kit-tech", 115.9, 26, { drift: 0.0058, volatility: 0.014 })
    // Indexed to 0% at the start of the range.
    return portfolio.map((_, index) => ({
      label: `W${index + 1}`,
      portfolio: (portfolio[index] / portfolio[0] - 1) * 100,
      broad: (broad[index] / broad[0] - 1) * 100,
      tech: (tech[index] / tech[0] - 1) * 100,
    }))
  }, [])
  const series = [
    { key: "portfolio", label: "Portfolio", color: benchmarkColors.portfolio },
    { key: "broad", label: "Broad Market Index", color: benchmarkColors.benchmarks[0] },
    { key: "tech", label: "Tech 100 Index", color: benchmarkColors.benchmarks[1] },
  ]
  return (
    <ChartCard
      title="Performance vs benchmarks"
      description="Return since the start of the range"
      skeleton="line"
      legend={<ChartLegend onToggle={toggle} items={series.map((item) => ({ ...item, hidden: hidden.includes(item.key) }))} />}
      table={{ columns: [{ key: "label", label: "Week", kind: "text" }, ...series.map((item) => ({ key: item.key, label: item.label, kind: "percent" as const }))], rows }}
    >
      <MultiLine data={rows} series={series} hidden={hidden} kind="percent" label="Portfolio vs benchmarks" />
    </ChartCard>
  )
}

function Growth() {
  const query = useNetWorth()
  const rows = (query.data?.growth ?? []) as unknown as ChartRow[]
  return (
    <ChartCard
      title="Net worth growth rate"
      description="Month over month"
      loading={query.isPending}
      table={{ columns: [{ key: "label", label: "Month", kind: "text" }, { key: "value", label: "Change", kind: "percent" }], rows: (query.data?.growth ?? []).map((row) => ({ label: row.label, value: row.value })) }}
      legend={<ChartLegend items={[{ key: "up", label: "Growth", color: polarityColors.positive }, { key: "down", label: "Decline", color: polarityColors.negative }]} />}
    >
      <DivergingBars data={rows} label="Net worth growth rate" />
    </ChartCard>
  )
}

function BudgetCharts() {
  const query = useBudgets()
  const rows = (query.data?.rows ?? []).map((row) => ({ label: row.name, budget: row.limit, actual: row.spent })) as ChartRow[]
  const history = (query.data?.history ?? []).map((month) => ({
    label: new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${month.month}T00:00:00Z`)),
    spent: month.spent,
    budget: month.budget,
  })) as ChartRow[]
  return (
    <>
      <ChartCard
        title="Budgeted vs actual"
        description="This month, by category"
        loading={query.isPending}
        legend={<ChartLegend items={[{ key: "budget", label: "Budget", color: chartChrome.other, dashed: true }, { key: "actual", label: "Actual", color: chartSlots[0] }]} />}
        table={{ columns: [{ key: "label", label: "Category", kind: "text" }, { key: "budget", label: "Budget", kind: "money" }, { key: "actual", label: "Actual", kind: "money" }], rows: rows.map((row) => ({ label: row.label, budget: Number(row.budget), actual: Number(row.actual) })) }}
      >
        <GroupedBars
          data={rows}
          series={[{ key: "budget", label: "Budget", color: chartChrome.other }, { key: "actual", label: "Actual", color: chartSlots[0] }]}
          ghost="budget"
          layout="horizontal-bars"
          label="Budgeted vs actual"
        />
      </ChartCard>
      <ChartCard
        title="Budget adherence history"
        description="Spend vs budget, last 6 months"
        loading={query.isPending}
        legend={<ChartLegend items={[{ key: "spent", label: "Spent", color: chartSlots[0] }, { key: "budget", label: "Budget", color: chartChrome.other, dashed: true }]} />}
        table={{ columns: [{ key: "label", label: "Month", kind: "text" }, { key: "spent", label: "Spent", kind: "money" }, { key: "budget", label: "Budget", kind: "money" }], rows: history.map((row) => ({ label: row.label, spent: Number(row.spent), budget: Number(row.budget) })) }}
      >
        <GroupedBars data={history} series={[{ key: "spent", label: "Spent", color: chartSlots[0] }]} line={{ key: "budget", label: "Budget", color: chartChrome.other, dashed: true }} label="Budget adherence history" />
      </ChartCard>
    </>
  )
}

function Allocation() {
  const worth = useNetWorth()
  const equities = useEquities()
  const [form, setForm] = React.useState<"bars" | "donut">("bars")
  const assetParts: Part[] = (worth.data?.assets ?? []).map((slice, index) => ({ key: slice.key, label: slice.name, value: slice.value, color: chartSlots[index] }))
  const sectors = equities.data?.sectors ?? []
  const sectorParts: Part[] = sectors.map((sector, index) => ({
    key: sector.name === "Other" ? "other" : sector.name,
    label: sector.name,
    value: sector.value,
    sublabel: `${sector.count} holdings`,
    color: sector.name === "Other" ? chartChrome.other : chartSlots[index],
  }))
  return (
    <>
      <ChartCard
        title="Asset allocation"
        description="Total assets by class"
        loading={worth.isPending}
        skeleton="donut"
        table={{ columns: [{ key: "label", label: "Asset class", kind: "text" }, { key: "value", label: "Value", kind: "money" }], rows: assetParts.map((part) => ({ label: part.label, value: part.value })) }}
      >
        <Donut parts={assetParts} centerLabel="Total assets" label="Asset allocation" />
      </ChartCard>
      <ChartCard
        title="Sector distribution"
        description="Equities by value"
        loading={equities.isPending}
        skeleton="list"
        png={form === "donut"}
        actions={<SegmentedControl size="sm" ariaLabel="Chart form" value={form} onChange={setForm} options={[{ value: "bars", label: "Bars" }, { value: "donut", label: "Donut" }]} />}
        table={{ columns: [{ key: "label", label: "Sector", kind: "text" }, { key: "value", label: "Value", kind: "money" }], rows: sectorParts.map((part) => ({ label: part.label, value: part.value })) }}
      >
        {form === "bars" ? <RankedBars parts={sectorParts} /> : <Donut parts={sectorParts} centerLabel="Equities" label="Sector distribution" legend="below" />}
      </ChartCard>
    </>
  )
}

function Splits() {
  const processing = useProcessing()
  const bonds = useBonds()
  const invoices = useInvoices()
  const channelNames = { card: "Card", bank: "Bank transfer", wallet: "Digital wallet" }
  const channels: Part[] = (processing.data?.channels ?? []).map((channel, index) => ({ key: channel.key, label: channelNames[channel.key], value: channel.count, color: chartSlots[index] }))
  const ratingColors = ordinalColors(bonds.data?.byRating.length ?? 4)
  const ratings: Part[] = (bonds.data?.byRating ?? []).map((entry, index) => ({ key: entry.rating, label: `${entry.rating} · ${entry.count}`, value: entry.amount, color: ratingColors[index] }))
  const agingColors = [...ordinalColors(4)].reverse()
  const aging: Part[] = (invoices.data?.aging ?? []).map((bucket, index) => ({ key: bucket.name, label: `${bucket.name} · ${bucket.count}`, value: bucket.amount, color: agingColors[index] }))
  return (
    <SectionCard title="100% split bars" description="Payment channels (categorical), credit ratings and receivables aging (ordinal ramp, strongest = best / newest)" className="lg:col-span-2">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="flex flex-col gap-2">
          <p className="text-caption text-muted-foreground">
            Payments this month · <ChartValue value={processing.data?.total ?? 0} kind="number" compact className="text-foreground" />
          </p>
          {processing.data && <SplitBar parts={channels} kind="number" label="Payment channels" />}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-caption text-muted-foreground">
            By rating · investment grade {formatPercent(bonds.data?.investmentGradeShare ?? 0)} <StatusBadge status="due-soon" label="High yield" className="h-5" />
          </p>
          {bonds.data && <SplitBar parts={ratings} label="Investment by rating" />}
        </div>
        <div className="flex flex-col gap-2">
          <p className="text-caption text-muted-foreground">Receivables aging</p>
          {invoices.data && <SplitBar parts={aging} label="Receivables aging" />}
        </div>
      </div>
    </SectionCard>
  )
}

function FlowSources() {
  const query = useTopFlowSources()
  return (
    <ChartCard title="Top cash flow sources" description="This month · inflows right, outflows left" loading={query.isPending} skeleton="list" png={false}
      table={{ columns: [{ key: "label", label: "Category", kind: "text" }, { key: "value", label: "Amount", kind: "money" }], rows: (query.data ?? []).map((entry) => ({ label: entry.name, value: entry.signed })) }}
    >
      <DivergingList
        items={(query.data ?? []).map((entry) => ({ key: entry.id, label: entry.name, value: entry.amount, signed: entry.signed, sublabel: categoryById(entry.id).kind, color: "" }))}
        positiveColor={flowColors.inflow}
        negativeColor={flowColors.outflow}
      />
    </ChartCard>
  )
}

function Heatmap() {
  const query = useTeamSpend()
  return (
    <ChartCard title="Daily spend" description="Team spend, last 180 days" loading={query.isPending} skeleton="heatmap" png={false} height={200} className="lg:col-span-2"
      table={{ columns: [{ key: "date", label: "Day", kind: "text" }, { key: "amount", label: "Spent", kind: "money" }, { key: "count", label: "Transactions", kind: "number" }], rows: (query.data?.daily ?? []).map((day) => ({ date: day.date, amount: day.amount, count: day.count })) }}
    >
      {query.data && <CalendarHeatmap days={query.data.daily} label="Daily spend" />}
    </ChartCard>
  )
}

function Watchlist() {
  const query = useWatchlist("equity")
  return (
    <SectionCard title="Sparklines" description="Watchlist rows: 1D path and day-change pill">
      <ul className="flex flex-col divide-y">
        {(query.data ?? []).map((item) => (
          <li key={item.symbol} className="flex items-center gap-3 py-2">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-strong">{item.name}</span>
              <span className="font-mono text-caption text-muted-foreground">{item.symbol}</span>
            </div>
            <div className="h-6 w-16">
              <Sparkline values={item.intraday} area={false} color={item.day >= 0 ? "var(--positive)" : "var(--negative)"} />
            </div>
            <div className="flex w-24 flex-col items-end gap-1">
              <Money value={item.price} className="text-body-strong" />
              <Delta value={item.day} intent="higher-is-better" decimals={2} />
            </div>
          </li>
        ))}
      </ul>
    </SectionCard>
  )
}

function ChartStates() {
  return (
    <KitSection id="chart-states" title="Chart states" description="Loading silhouettes (bars, line, donut), the empty state with “Adjust filters” at the same height, and an error with retry (§8.6).">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        <ChartCard title="Loading bars" loading skeleton="bars" height={180}>
          {null}
        </ChartCard>
        <ChartCard title="Loading line" loading skeleton="line" height={180}>
          {null}
        </ChartCard>
        <ChartCard title="Loading donut" loading skeleton="donut" height={180}>
          {null}
        </ChartCard>
        <ChartCard title="Empty" empty onAdjustFilters={() => undefined} height={180}>
          {null}
        </ChartCard>
        <ChartCard title="Error" error={new Error("demo")} onRetry={() => undefined} height={180}>
          {null}
        </ChartCard>
        <ChartCard title="Loading list" loading skeleton="list" height={180}>
          {null}
        </ChartCard>
      </div>
    </KitSection>
  )
}

export function ChartSections() {
  return (
    <>
      <KitSection id="charts" title="Charts" description="The §8.7 presets on Recharts 3 through shadcn's ChartContainer, on the workspace's data. Every card's … menu has View as table, Download CSV, Download PNG and Full screen. Privacy mode masks axis amounts and blurs every figure.">
        <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
          <RevenueByStream />
          <CashFlow />
          <NetWorthWeeks />
          <Benchmarks />
          <Growth />
          <BudgetCharts />
          <Allocation />
          <Splits />
          <FlowSources />
          <Watchlist />
          <Heatmap />
        </div>
      </KitSection>
      <ChartStates />
    </>
  )
}

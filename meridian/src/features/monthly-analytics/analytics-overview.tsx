"use client"

import { CalendarDays, CalendarX2, Flame, Gauge, PiggyBank, Sparkles, Trophy, Wallet } from "lucide-react"
import * as React from "react"

import { ChartCard } from "@/components/charts/chart-card"
import { ChartLegend } from "@/components/charts/chart-parts"
import { TrendBars, type ChartRow } from "@/components/charts/cartesian"
import { Donut } from "@/components/charts/part-to-whole"
import { CalendarHeatmap } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { ExportMenu } from "@/components/kit/export-menu"
import { IconChip } from "@/components/kit/icon-chip"
import { InsightCard, InsightCardSkeleton } from "@/components/kit/insight-card"
import { ListRow, RankedBarRow } from "@/components/kit/list-row"
import { Ring } from "@/components/kit/meter"
import { MonthPicker } from "@/components/kit/month-picker"
import { Money } from "@/components/kit/money"
import { PageHeader } from "@/components/kit/page-header"
import { CardFooterLink, SectionCard } from "@/components/kit/section-card"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { EmptyState, ErrorState, SkeletonLines } from "@/components/kit/states"
import { UpdatedMeta } from "@/components/kit/updated-meta"
import { Button } from "@/components/ui/button"
import { SubscriptionsCard } from "@/features/monthly-analytics/subscriptions"
import { TransactionAmount, TransactionSheet, useAccountName } from "@/features/transactions/transaction-parts"
import { usePageMonth } from "@/hooks/use-page-month"
import { chartChrome, chartSlots, flowColors, heatColor } from "@/lib/colors"
import { budgetCategoryIds, categoryById } from "@/lib/data/categories"
import { addDays, comparisonLabel, daysInMonth, parts, type ISODay } from "@/lib/data/dates"
import { share, sumBy } from "@/lib/data/seed"
import { formatDate, formatNumber, formatPercent } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { useInsights } from "@/lib/queries/cash"
import { useMonthlyAnalytics } from "@/lib/queries/spending"
import { cn } from "@/lib/utils"
import type { BudgetCategoryId, Transaction } from "@/types/finance"

/**
 * Monthly analytics (§12.5): team spend (the budgeted categories, §12.6) for one month — its trend, categories, newest
 * purchases, streaks and every day of the last 180 — beside the entity's income vs expense and savings rate, and the
 * team's subscriptions. The month picker (or the global period's month) chooses the month.
 */

/** Each category keeps its colour wherever it is drawn (§8.2: by identity, in the brief's order); Miscellaneous takes the neutral "Other" colour. */
export const categoryColors: Record<BudgetCategoryId, string> = {
  food: chartSlots[0],
  bills: chartSlots[1],
  shopping: chartSlots[2],
  transport: chartSlots[3],
  entertainment: chartSlots[4],
  miscellaneous: chartChrome.other,
}
const donutOrder: BudgetCategoryId[] = ["food", "bills", "shopping", "transport", "entertainment", "miscellaneous"]

export const monthName = (month: ISODay, style: "long" | "short" = "long") =>
  new Intl.DateTimeFormat("en-US", { month: style, ...(style === "long" ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(`${month}T00:00:00Z`))

const teamCategories = budgetCategoryIds.join(",")

type Analytics = NonNullable<ReturnType<typeof useMonthlyAnalytics>["data"]>

export function MonthlyAnalyticsOverview() {
  const { month, latest, current, setMonth } = usePageMonth()
  const query = useMonthlyAnalytics(month)
  const [open, setOpen] = React.useState<Transaction | null>(null)
  const accountName = useAccountName()
  const data = query.data

  const csv = () => {
    if (!data) return null
    return {
      title: `Monthly analytics ${month.slice(0, 7)}`,
      header: ["Section", "Item", "Amount", "Share or count"],
      rows: [
        ["Team spend", monthName(month), data.total, ""],
        ["Average day", `${data.days} days`, data.avgDaily, ""],
        ["Income", "Whole entity", data.income, ""],
        ["Expense", "Whole entity", data.expense, ""],
        ["Savings rate", "Net ÷ income", "", data.savingsRate ?? ""],
        ...data.byCategory.map((entry) => ["Category", entry.name, entry.amount, entry.share]),
        ...data.trend.map((entry) => ["Trend", entry.label, entry.amount, ""]),
        ...data.daily.map((day) => ["Day", day.date, day.amount, day.count]),
      ],
    }
  }

  return (
    <div className="flex flex-col gap-4 xl:gap-5">
      <PageHeader
        title="Monthly analytics"
        description={`Spending, income and subscriptions for ${monthName(month)}${current ? " so far" : ""}.`}
        meta={<UpdatedMeta />}
        actions={
          <>
            <MonthPicker value={month} latest={latest} onChange={setMonth} />
            <ExportMenu csv={csv} />
          </>
        }
        className="mb-1"
      />
      <AnalyticsKpis query={query} />
      {current ? (
        <AnalyticsInsights />
      ) : (
        // insights are written for the month in progress only (they read its pace); say so instead of a silent gap
        <p data-slot="insights-note" className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-dashed px-4 py-3 text-small text-muted-foreground">
          <Sparkles aria-hidden strokeWidth={1.75} className="size-4 shrink-0" />
          Insights cover the month in progress only.
          <Button variant="link" size="sm" className="h-auto p-0 dark:text-primary-soft-foreground" onClick={() => setMonth(latest)}>
            Back to {monthName(latest)}
          </Button>
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
        <SpendTrend query={query} />
        <SpendByCategory query={query} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2 xl:gap-5">
        <TopCategories query={query} />
        <RecentExpenses query={query} month={month} onOpen={setOpen} />
      </div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 xl:gap-5">
        <SpendingStreaks query={query} />
        <IncomeVsExpense query={query} />
        <SubscriptionsCard className="md:col-span-2 xl:col-span-1" />
      </div>
      <DailySpend query={query} />
      <TransactionSheet row={open} onOpenChange={(next) => !next && setOpen(null)} accountName={accountName} />
    </div>
  )
}

type QueryProps = { query: ReturnType<typeof useMonthlyAnalytics>; className?: string }

function AnalyticsKpis({ query }: QueryProps) {
  const { transactionsHref } = usePageMonth()
  const data = query.data
  const versus = data ? comparisonLabel(data.range) : ""
  const top = data?.top
  return (
    <KpiStrip>
      <StatCard
        className="surface-hero"
        label="Team spend"
        icon={Wallet}
        href={transactionsHref(`view=expenses&category=${teamCategories}`)}
        loading={query.isPending}
        value={data && <Money value={data.total} compact={data.total >= 10_000} size="kpi" />}
        delta={data && data.totalChange != null && <Delta value={data.totalChange} intent={intentOf("spend")} suffix={versus} />}
      />
      <StatCard
        label="Average day"
        icon={CalendarDays}
        loading={query.isPending}
        value={data && <Money value={data.avgDaily} size="kpi" />}
        delta={data && data.avgDailyChange != null && <Delta value={data.avgDailyChange} intent={intentOf("spend")} suffix={versus} />}
      />
      <StatCard
        label="Savings rate"
        icon={PiggyBank}
        loading={query.isPending}
        value={data && (data.savingsRate === null ? "—" : formatPercent(data.savingsRate))}
        delta={data && data.savingsRateChange != null && <Delta value={data.savingsRateChange} format="number" decimals={1} intent={intentOf("savings")} suffix={`pts ${versus}`} />}
        footnote={data && data.savingsRateChange == null ? "Net ÷ income" : undefined}
      />
      <StatCard
        label="Top category"
        icon={top ? categoryById(top.categoryId).icon : Gauge}
        href={top ? transactionsHref(`view=expenses&category=${top.categoryId}`) : undefined}
        loading={query.isPending}
        value={data && (top ? top.name : "None")}
        footnote={
          top && (
            <>
              <Money value={top.amount} /> · {formatPercent(top.share)} of spend
            </>
          )
        }
      />
    </KpiStrip>
  )
}

function AnalyticsInsights() {
  const insights = useInsights("monthly-analytics")
  return (
    <div className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-2 md:gap-4 md:overflow-visible md:px-0 md:pb-0 xl:gap-5 [&::-webkit-scrollbar]:hidden">
      {insights.isPending
        ? [0, 1].map((index) => (
            <div key={index} className="w-[85%] shrink-0 snap-start md:w-auto">
              <InsightCardSkeleton />
            </div>
          ))
        : insights.data?.map((insight) => <InsightCard key={insight.id} insight={insight} className="w-[85%] shrink-0 snap-start md:w-auto" />)}
    </div>
  )
}

function SpendTrend({ query, className }: QueryProps) {
  const trend = query.data?.trend ?? []
  const average = trend.length ? sumBy(trend, (entry) => entry.amount) / trend.length : 0
  const rows = trend.map((entry) => ({ label: entry.label, value: entry.amount, current: entry.current ? 1 : 0 })) as ChartRow[]
  return (
    <ChartCard
      title="Spend trend"
      description="Team spend, the last 6 months"
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      empty={query.data && trend.every((entry) => entry.amount === 0)}
      height={232}
      className={className}
      legend={
        query.data && (
          <ChartLegend
            items={[
              { key: "spend", label: "Team spend", color: chartSlots[0] },
              { key: "average", label: "6-month average", color: chartChrome.axis, dashed: true, value: <Money value={average} /> },
            ]}
          />
        )
      }
      table={{ columns: [{ key: "label", label: "Month", kind: "text" }, { key: "value", label: "Team spend", kind: "money" }], rows: rows.map((row) => ({ label: row.label, value: Number(row.value) })) }}
    >
      <TrendBars data={rows} color={chartSlots[0]} reference={{ value: average, label: "6-month avg" }} label="Spend trend" />
    </ChartCard>
  )
}

function SpendByCategory({ query, className }: QueryProps) {
  const byCategory = query.data?.byCategory ?? []
  const partsList = donutOrder
    .map((categoryId) => byCategory.find((entry) => entry.categoryId === categoryId))
    .filter((entry): entry is NonNullable<typeof entry> => Boolean(entry && entry.amount > 0))
    .map((entry) => ({ key: entry.categoryId, label: entry.name, value: entry.amount, color: categoryColors[entry.categoryId], sublabel: `${entry.count} purchases` }))
  return (
    <ChartCard
      title="Spend by category"
      description="Share of team spend"
      loading={query.isPending}
      error={query.error}
      onRetry={() => void query.refetch()}
      empty={query.data && partsList.length === 0}
      emptyTitle="No team spend this month"
      skeleton="donut"
      png={false}
      height={232}
      className={className}
      table={{ columns: [{ key: "label", label: "Category", kind: "text" }, { key: "value", label: "Spend", kind: "money" }], rows: partsList.map((part) => ({ label: part.label, value: part.value })) }}
    >
      <Donut parts={partsList} centerLabel="Team spend" centerDetail={(part) => part.sublabel} label="Spend by category" />
    </ChartCard>
  )
}

function TopCategories({ query, className }: QueryProps) {
  const { transactionsHref } = usePageMonth()
  const data = query.data
  const ranked = (data?.byCategory ?? []).filter((entry) => entry.amount > 0)
  return (
    <SectionCard title="Top categories" description="Ranked by spend, share of the month's total" className={className}>
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !ranked.length ? (
        <EmptyState compact title="No team spend this month" />
      ) : (
        <div className="flex flex-col gap-1">
          {ranked.map((entry) => (
            <RankedBarRow
              key={entry.categoryId}
              leading={<IconChip icon={entry.icon} />}
              title={entry.name}
              subtitle={`${formatNumber(entry.count)} ${entry.count === 1 ? "purchase" : "purchases"}`}
              value={<Money value={entry.amount} />}
              secondary={formatPercent(entry.share)}
              share={entry.share}
              meterLabel={`${entry.name}: ${formatPercent(entry.share)} of team spend`}
              href={transactionsHref(`view=expenses&category=${entry.categoryId}`)}
            />
          ))}
        </div>
      )}
    </SectionCard>
  )
}

function RecentExpenses({ query, month, onOpen, className }: QueryProps & { month: ISODay; onOpen: (row: Transaction) => void }) {
  const { transactionsHref } = usePageMonth()
  const recent = query.data?.recent ?? []
  return (
    <SectionCard
      title="Recent expenses"
      description="The newest team purchases"
      className={className}
      footer={<CardFooterLink href={transactionsHref(`view=expenses&category=${teamCategories}`)}>All team spend in {monthName(month, "short")}</CardFooterLink>}
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending ? (
        <SkeletonLines lines={8} />
      ) : !recent.length ? (
        <EmptyState compact title="No purchases this month" />
      ) : (
        <div className="flex flex-col gap-1">
          {recent.map((row) => {
            const category = categoryById(row.categoryId)
            return (
              <ListRow
                key={row.id}
                leading={<IconChip icon={category.icon} size="lg" />}
                title={row.merchant}
                subtitle={`${category.name} · ${row.description === category.name ? row.method : row.description}`}
                value={<TransactionAmount row={row} />}
                secondary={formatDate(row.date, "short")}
                onClick={() => onOpen(row)}
              />
            )
          })}
        </div>
      )}
    </SectionCard>
  )
}

function StreakRow({ icon, tone, label, value, detail }: { icon: typeof Trophy; tone?: "gold"; label: string; value: React.ReactNode; detail?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-2.5">
      <IconChip icon={icon} tone={tone} />
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="text-small text-muted-foreground">{label}</span>
        {detail && <span className="truncate text-caption text-muted-foreground">{detail}</span>}
      </div>
      <span className="shrink-0 text-body-strong tabular-nums">{value}</span>
    </div>
  )
}

const days = (count: number) => `${formatNumber(count)} ${count === 1 ? "day" : "days"}`
const weekdays = ["S", "M", "T", "W", "T", "F", "S"]

function SpendingStreaks({ query, className }: QueryProps) {
  const data = query.data
  // the whole month on a weekday grid: days so far by spend (the heatmap's ramp), days still to come hollow
  const month = data ? data.daily.filter((day) => day.date >= data.range.from) : []
  const max = Math.max(0, ...month.map((day) => day.amount))
  const spendDays = month.filter((day) => day.amount > 0).length
  const length = data ? daysInMonth(parts(data.range.from).year, parts(data.range.from).month) : 0
  const ahead = data ? Array.from({ length: length - month.length }, (_, index) => addDays(data.range.to, index + 1)) : []
  const lead = data ? parts(data.range.from).weekday : 0
  const weeks = Math.ceil((lead + length) / 7)
  return (
    <SectionCard title="Spending streaks" description={data ? `${monthName(data.range.from, "short")} ${parts(data.range.from).day}–${parts(data.range.to).day}` : "This month"} className={className}>
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <SkeletonLines lines={8} />
      ) : (
        <div className="flex flex-1 flex-col gap-3">
          <div className="flex flex-col divide-y">
            <StreakRow icon={CalendarX2} label="Current no-spend streak" value={days(data.streaks.current)} />
            <StreakRow icon={Trophy} tone="gold" label="Longest no-spend streak" value={days(data.streaks.longest)} />
            <StreakRow
              icon={Flame}
              label="Highest spend day"
              value={<Money value={data.streaks.highest.amount} />}
              detail={`${formatDate(data.streaks.highest.date, "medium")} · ${data.streaks.highest.count} ${data.streaks.highest.count === 1 ? "purchase" : "purchases"}`}
            />
          </div>
          {/* the month grid takes the card's spare height (the row is as tall as Subscriptions): taller day cells, no
              empty band above them */}
          <div className="flex flex-1 flex-col gap-2 border-t pt-3">
            <span className="flex items-baseline justify-between text-caption text-muted-foreground">
              <span>Days with spend</span>
              <span className="tabular-nums">
                <span className="font-semibold text-foreground">{spendDays}</span> of {month.length}
              </span>
            </span>
            <div
              className="grid flex-1 grid-cols-7 gap-1"
              style={{ gridTemplateRows: `auto repeat(${weeks}, minmax(1.25rem, 1fr))` }}
              role="img"
              aria-label={`${spendDays} of ${month.length} days so far had team spend`}
            >
              {weekdays.map((weekday, index) => (
                <span key={index} aria-hidden className="text-center text-[0.625rem] leading-3 font-medium text-muted-foreground">
                  {weekday}
                </span>
              ))}
              {Array.from({ length: lead }, (_, index) => (
                <span key={`lead-${index}`} aria-hidden />
              ))}
              {month.map((day) => (
                <span
                  key={day.date}
                  title={`${formatDate(day.date, "short")} · ${day.amount ? `${formatNumber(day.count)} ${day.count === 1 ? "purchase" : "purchases"}` : "no spend"}`}
                  className={cn("min-h-5 rounded-[4px]", day.amount === 0 && "bg-muted")}
                  style={day.amount ? { backgroundColor: heatColor(max ? day.amount / max : 0) } : undefined}
                />
              ))}
              {ahead.map((day) => (
                <span key={day} title={`${formatDate(day, "short")} · to come`} className="min-h-5 rounded-[4px] border border-dashed" />
              ))}
            </div>
          </div>
        </div>
      )}
    </SectionCard>
  )
}

function IncomeVsExpense({ query, className }: QueryProps) {
  const data = query.data as Analytics | undefined
  const versus = data ? comparisonLabel(data.range) : ""
  const widest = data ? Math.max(data.income, data.expense, 1) : 1
  const rows = data
    ? [
        { key: "income", label: "Income", value: <Money value={data.income} tone="positive" sign className="text-body-strong" />, delta: data.incomeChange, intent: intentOf("income") },
        { key: "expense", label: "Expense", value: <Money value={-data.expense} sign className="text-body-strong" />, delta: data.expenseChange, intent: intentOf("expenses") },
        { key: "net", label: "Net", value: <Money value={data.net} sign tone={data.net < 0 ? "negative" : "positive"} className="text-body-strong" />, delta: null, intent: intentOf("profit") },
      ]
    : []
  return (
    <SectionCard
      title="Income vs expense"
      description={data ? `The whole entity · deltas ${versus}` : "The whole entity"}
      className={className}
      actions={
        data && (
          <Ring value={Math.max(0, data.savingsRate ?? 0)} size={56} stroke={6} tone="positive" ariaLabel={`Savings rate ${data.savingsRate === null ? "not available" : formatPercent(data.savingsRate)}`}>
            <span className="text-caption font-semibold tabular-nums">{data.savingsRate === null ? "—" : formatPercent(data.savingsRate, { decimals: 0 })}</span>
          </Ring>
        )
      }
    >
      {query.error ? (
        <ErrorState onRetry={() => void query.refetch()} className="py-0" />
      ) : query.isPending || !data ? (
        <SkeletonLines lines={8} />
      ) : (
        <div className="flex flex-1 flex-col gap-4">
          <dl className="flex flex-col divide-y text-small">
            {rows.map((row) => (
              <div key={row.key} className="flex items-center justify-between gap-3 py-2 first:pt-0">
                <dt className="flex items-center gap-2 text-muted-foreground">
                  {row.label}
                  {row.delta != null && <Delta value={row.delta} intent={row.intent} />}
                </dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
          <div className="flex flex-col gap-2" role="img" aria-label={`Income ${formatNumber(data.income)} against expense ${formatNumber(data.expense)}`}>
            {[
              { key: "income", label: "Income", value: data.income, color: flowColors.inflow },
              { key: "expense", label: "Expense", value: data.expense, color: flowColors.outflow },
            ].map((bar) => (
              <div key={bar.key} className="flex items-center gap-2">
                <span className="w-14 shrink-0 text-caption text-muted-foreground">{bar.label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                  <span className="block h-full rounded-full" style={{ width: `${(bar.value / widest) * 100}%`, backgroundColor: bar.color }} />
                </span>
              </div>
            ))}
          </div>
          <div className="mt-auto flex flex-col gap-1.5 border-t pt-3 text-small">
            <span className="text-caption text-muted-foreground">Where the expenses went</span>
            {data.expenseBreakdown.map((entry) => (
              <span key={entry.id} className="flex items-baseline justify-between gap-3">
                <span className={cn("truncate", entry.id === "team-spend" ? "font-medium text-foreground" : "text-muted-foreground")}>{entry.name}</span>
                <span className="shrink-0 tabular-nums">
                  <Money value={entry.amount} /> <span className="inline-block w-12 text-right text-muted-foreground">{formatPercent(share(entry.amount, data.expense), { decimals: entry.amount < data.expense * 0.1 ? 1 : 0 })}</span>
                </span>
              </span>
            ))}
          </div>
        </div>
      )}
    </SectionCard>
  )
}

function DailySpend({ query, className }: QueryProps) {
  const daily = query.data?.daily ?? []
  const to = query.data?.range.to
  return (
    <ChartCard
      title="Daily spend"
      description={to ? `Team spend, the 180 days to ${formatDate(to, "medium")}` : "Team spend, the last 180 days"}
      loading={query.isPending}
      empty={query.data && daily.every((day) => day.amount === 0)}
      emptyTitle="No team spend in these 180 days"
      error={query.error}
      onRetry={() => void query.refetch()}
      skeleton="heatmap"
      png={false}
      height={200}
      className={className}
      table={{ columns: [{ key: "label", label: "Day", kind: "text" }, { key: "value", label: "Spend", kind: "money" }, { key: "count", label: "Purchases", kind: "number" }], rows: daily.map((day) => ({ label: formatDate(day.date, "medium"), value: day.amount, count: day.count })) }}
    >
      {daily.length > 0 && <CalendarHeatmap days={daily} label="Daily spend" />}
    </ChartCard>
  )
}

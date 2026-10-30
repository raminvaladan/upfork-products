"use client"

import { Activity, BadgeDollarSign, CircleDollarSign, Landmark } from "lucide-react"

import { MiniBars, Sparkline } from "@/components/charts/small"
import { Delta } from "@/components/kit/delta"
import { InsightCard, InsightCardSkeleton } from "@/components/kit/insight-card"
import { Money } from "@/components/kit/money"
import { KpiStrip, StatCard } from "@/components/kit/stat-card"
import { useWorkspace, useWorkspaceHref } from "@/hooks/use-workspace"
import { flowColors } from "@/lib/colors"
import { formatDate, formatNumber } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { periodPhrase } from "@/lib/period"
import { useCashTotals, useInsights, useProcessing, useProfitSummary, useRevenueYearOverYear } from "@/lib/queries/cash"
import { useComparisonLabel } from "@/lib/queries/client"

/**
 * §12.1 rows 1–2: three insights from the records, and the KPI strip — revenue for the period (with this year vs last
 * year mini bars), net profit over 12 months, payments processed in 4 months, and payment volume for the period.
 */

export function FinanceInsights() {
  const insights = useInsights("finance")
  return (
    // phones: a snapping rail (one card and the edge of the next) instead of three tall cards in a column
    // relative: the rail is the containing block of the cards' sr-only text, so off-screen cards can't widen the page
    <div className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 scrollbar-none gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-3 md:gap-4 md:overflow-visible md:px-0 md:pb-0 xl:gap-5 [&::-webkit-scrollbar]:hidden">
      {insights.isPending
        ? [0, 1, 2].map((index) => (
            <div key={index} className="w-[85%] shrink-0 snap-start md:w-auto">
              <InsightCardSkeleton />
            </div>
          ))
        : insights.data?.map((insight) => <InsightCard key={insight.id} insight={insight} className="w-[85%] shrink-0 snap-start md:w-auto" />)}
    </div>
  )
}

export function FinanceKpis() {
  const { period, range } = useWorkspace()
  const href = useWorkspaceHref()
  const versus = useComparisonLabel()
  const cash = useCashTotals()
  const profit = useProfitSummary()
  const processing = useProcessing()
  const yoy = useRevenueYearOverYear(6)
  const phrase = periodPhrase(period, range)
  const twelve = profit.data?.twelveMonths

  return (
    <KpiStrip>
      <StatCard
        className="surface-hero"
        label={period === "custom" ? "Revenue in this period" : `Revenue ${phrase.replace(/^the /, "")}`}
        icon={BadgeDollarSign}
        href={href("/transactions?group=income")}
        loading={cash.isPending}
        value={cash.data && <Money value={cash.data.current.income} compact size="kpi" />}
        delta={cash.data && cash.data.change.income != null && <Delta value={cash.data.change.income} intent={intentOf("revenue")} suffix={versus} />}
        chart={yoy.data && <MiniBars pairs={yoy.data.map((month) => [month.current, month.previous])} label="Revenue by month, last six months, this year against last year" />}
      />
      <StatCard
        label="Net profit (12M)"
        icon={Landmark}
        loading={profit.isPending}
        value={twelve && <Money value={twelve.current} compact size="kpi" tone={twelve.current < 0 ? "negative" : "default"} />}
        delta={twelve && twelve.change != null && <Delta value={twelve.change} intent={intentOf("profit")} suffix="vs prior 12 months" />}
      />
      <StatCard
        label="Transactions processed"
        icon={Activity}
        loading={processing.isPending}
        value={processing.data && formatNumber(processing.data.processed, { compact: true })}
        delta={processing.data && processing.data.processedChange != null && <Delta value={processing.data.processedChange} intent="higher-is-better" suffix="vs 4 months before" />}
        footnote={processing.data && <>Last 4 months · since {formatDate(processing.data.since, "medium")}</>}
      />
      <StatCard
        label="Payment volume"
        icon={CircleDollarSign}
        loading={processing.isPending}
        value={processing.data && <Money value={processing.data.volume} compact size="kpi" />}
        delta={
          processing.data &&
          (processing.data.volumeChange != null ? <Delta value={processing.data.volumeChange} intent="higher-is-better" suffix={versus} /> : <span className="text-caption text-muted-foreground">No earlier data to compare</span>)
        }
        chart={processing.data && <Sparkline values={processing.data.volumeDays.map((day) => day.value)} color={flowColors.inflow} label="Daily payment volume over the period" />}
      />
    </KpiStrip>
  )
}

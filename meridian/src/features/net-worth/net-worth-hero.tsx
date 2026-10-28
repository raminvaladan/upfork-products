"use client"

import { ArrowRight, Landmark, Scale, Wallet } from "lucide-react"
import * as React from "react"

import { TimeSeriesArea, type ChartRow } from "@/components/charts/cartesian"
import { ChartCard } from "@/components/charts/chart-card"
import { SplitBar, type Part } from "@/components/charts/part-to-whole"
import { Delta } from "@/components/kit/delta"
import { IconChip } from "@/components/kit/icon-chip"
import { ListRow } from "@/components/kit/list-row"
import { Meter } from "@/components/kit/meter"
import { Money } from "@/components/kit/money"
import { SectionCard } from "@/components/kit/section-card"
import { SegmentedControl } from "@/components/kit/segmented-control"
import { ErrorState, Skeleton, SkeletonLines } from "@/components/kit/states"
import { useCountUp } from "@/hooks/use-count-up"
import { useIsMobile } from "@/hooks/use-mobile"
import { useWorkspaceHref } from "@/hooks/use-workspace"
import { chartChrome, chartSlots } from "@/lib/colors"
import type { NetWorthSpan } from "@/lib/data/selectors"
import { formatPercent } from "@/lib/format"
import { intentOf } from "@/lib/intent"
import { useNetWorth, useNetWorthSeries } from "@/lib/queries/obligations"

/**
 * §12.3 row 1: the page's signature card (surface-hero) — total net worth counting up once, its change vs last month,
 * and the path over 12W (W1 → W12, complete: fixes D9) · 6M · 1Y · All — with the breakdown, assets vs liabilities and
 * liquidity stacked beside it.
 */

const spanWords: Record<NetWorthSpan, { markers: { low: string; high: string }; over: string; table: string }> = {
  "12w": { markers: { low: "12-week low", high: "12-week high" }, over: "over the last 12 weeks", table: "Week" },
  "6m": { markers: { low: "6-month low", high: "6-month high" }, over: "over the last 6 months", table: "Week ending" },
  "1y": { markers: { low: "1-year low", high: "1-year high" }, over: "over the last year", table: "Week ending" },
  all: { markers: { low: "Low", high: "High" }, over: "over the last two years", table: "Month end" },
}

export function NetWorthHero({ className }: { className?: string }) {
  const [span, setSpan] = React.useState<NetWorthSpan>("12w")
  // tall beside the stack on desktop; a phone gets a plot that leaves room for the figure above it
  const mobile = useIsMobile()
  const worth = useNetWorth()
  const series = useNetWorthSeries(span)
  const shown = useCountUp(worth.data?.value)
  const words = spanWords[span]
  const rows = (series.data?.points ?? []).map((point) => ({ label: point.label, value: point.value })) as ChartRow[]
  const change = series.data?.change
  const vsLastMonth = worth.data?.vsLastMonth.change

  return (
    <ChartCard
      variant="hero"
      title="Total net worth"
      className={className}
      loading={worth.isPending || series.isPending}
      error={worth.error ?? series.error}
      onRetry={() => {
        void worth.refetch()
        void series.refetch()
      }}
      skeleton="line"
      height={mobile ? 260 : 430}
      headline={
        shown !== undefined && (
          <div className="-mt-2 flex flex-wrap items-end gap-x-3 gap-y-2">
            <Money value={shown} size="display" showCents={false} className="leading-none" />
            {vsLastMonth != null && <Delta value={vsLastMonth} intent={intentOf("netWorth")} suffix="vs last month" className="mb-1" />}
          </div>
        )
      }
      actions={
        <SegmentedControl
          size="sm"
          ariaLabel="Range"
          value={span}
          onChange={setSpan}
          options={[
            { value: "12w", label: "12W", ariaLabel: "12 weeks" },
            { value: "6m", label: "6M", ariaLabel: "6 months" },
            { value: "1y", label: "1Y", ariaLabel: "1 year" },
            { value: "all", label: "All", ariaLabel: "All time" },
          ]}
        />
      }
      footer={
        change && (
          <p className="text-small text-muted-foreground">
            Your net worth {change.amount >= 0 ? "grew" : "fell"}{" "}
            <Money value={change.amount} sign compact tone={change.amount >= 0 ? "positive" : "negative"} className="font-semibold" /> {words.over}
            {change.percent != null && <> ({formatPercent(change.percent, { sign: true })})</>}.
          </p>
        )
      }
      table={{ columns: [{ key: "label", label: words.table, kind: "text" }, { key: "value", label: "Net worth", kind: "money" }], rows: rows.map((row) => ({ label: row.label, value: Number(row.value) })) }}
    >
      <TimeSeriesArea data={rows} series={{ key: "value", label: "Net worth", color: chartSlots[0] }} markers={words.markers} label={`Net worth ${words.over}`} />
    </ChartCard>
  )
}

/** The three small cards beside the hero; `onShowRegister` opens the register on a view (assets / liabilities). */
export function NetWorthBreakdown({ className, onShowRegister }: { className?: string; onShowRegister: (view: "assets" | "liabilities") => void }) {
  const href = useWorkspaceHref()
  const query = useNetWorth()
  const data = query.data
  const loading = query.isPending
  const parts: Part[] = data
    ? [
        { key: "assets", label: "Assets", value: data.totalAssets, color: chartSlots[0] },
        { key: "liabilities", label: "Liabilities", value: data.totalLiabilities, color: chartChrome.other },
      ]
    : []

  return (
    <div className={className}>
      <SectionCard title="Breakdown" className="flex-1">
        {query.error ? (
          <ErrorState onRetry={() => void query.refetch()} className="py-0" />
        ) : !data ? (
          <SkeletonLines lines={5} />
        ) : (
          <div className="-my-1 flex flex-col">
            <ListRow
              onClick={() => onShowRegister("assets")}
              leading={<IconChip icon={Landmark} />}
              title="Total assets"
              value={<Money value={data.totalAssets} compact />}
              secondary={<ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />}
              subtitle={`${data.assets.length} classes`}
            />
            <ListRow
              onClick={() => onShowRegister("liabilities")}
              leading={<IconChip icon={Scale} />}
              title="Total liabilities"
              value={<Money value={data.totalLiabilities} compact />}
              secondary={<ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />}
              subtitle={`${data.liabilities.length} lines`}
            />
            <ListRow
              href={href("/accounts")}
              leading={<IconChip icon={Wallet} />}
              title="Liquid cash"
              value={<Money value={data.liquid} compact />}
              secondary={<ArrowRight aria-hidden strokeWidth={1.75} className="size-4" />}
              subtitle="Accounts not frozen"
            />
          </div>
        )}
      </SectionCard>
      <SectionCard title="Assets vs liabilities">
        {loading || !data ? (
          <Skeleton className="h-14" />
        ) : (
          <div className="flex flex-col gap-3">
            <SplitBar parts={parts} label="Assets against liabilities" />
            <p className="text-small text-muted-foreground">
              Debt-to-asset ratio <span className="text-body-strong text-foreground tabular-nums">{formatPercent(data.debtToAssets)}</span>
            </p>
          </div>
        )}
      </SectionCard>
      <SectionCard title="Liquidity snapshot">
        {loading || !data ? (
          <Skeleton className="h-12" />
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-small text-muted-foreground">
              <span className="text-body-strong text-foreground tabular-nums">{formatPercent(data.liquidShare, { decimals: 0 })}</span> of net worth is liquid (
              <Money value={data.liquid} compact className="text-foreground" />)
              {data.liquidShare < 20 && <span className="text-warning-text"> — below the policy minimum</span>}
            </p>
            <Meter
              value={Math.min(100, data.liquidShare)}
              tone={data.liquidShare < 20 ? "warning" : "primary"}
              ticks={[{ at: 20, label: "Policy minimum 20%" }]}
              ariaLabel={`Liquid share of net worth, policy minimum 20%`}
            />
            <div aria-hidden className="relative h-4 text-caption text-muted-foreground">
              <span className="absolute left-[20%] -translate-x-1/2 whitespace-nowrap">Policy minimum</span>
            </div>
          </div>
        )}
      </SectionCard>
    </div>
  )
}

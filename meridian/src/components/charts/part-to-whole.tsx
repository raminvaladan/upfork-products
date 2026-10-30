"use client"

import Link from "@/components/kit/intent-link"
import * as React from "react"
import dynamic from "next/dynamic"

import { useChartHeight } from "@/components/charts/chart-card"
import { ChartValue } from "@/components/charts/chart-parts"
import type { ValueKind } from "@/components/charts/chart-utils"
import { Skeleton } from "@/components/kit/states"
import { formatPercent } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Part-to-whole presets (§8.1, §8.6): the donut (inner radius 68%, 2° padding, 4px corners, the total or the hovered
 * slice in the middle, a legend list with value and share), and the HTML bars — ranked bars, the 100% split bar and the
 * diverging list — which read better than a chart inside lists and small cards.
 */

export type Part = { key: string; label: string; value: number; color: string; sublabel?: string }

const shareOf = (value: number, total: number) => (total === 0 ? 0 : (value / total) * 100)

// The ring itself is Recharts, loaded on its own (see cartesian.tsx): the centre, the legend and the layout render at
// once, and a ring-shaped placeholder of the same size holds the place until the chunk is in.
const loadRing = () => import("@/components/charts/donut-ring")
if (typeof window !== "undefined") void loadRing()
const DonutRing = dynamic(() => loadRing().then((module) => module.DonutRing), {
  loading: () => <Skeleton className="size-full rounded-full" />,
})

export function Donut({
  parts,
  kind = "money",
  centerLabel = "Total",
  centerDetail,
  legend = "side",
  label,
}: {
  parts: Part[]
  kind?: ValueKind
  centerLabel?: string
  /** A second line under a hovered slice ("9 coins"), from the part. */
  centerDetail?: (part: Part) => string | undefined
  legend?: "side" | "below" | "none"
  label: string
}) {
  const height = useChartHeight()
  const [active, setActive] = React.useState<number | null>(null)
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const focus = active === null ? null : parts[active]
  const size = Math.min(height, 220)

  return (
    <div className={cn("flex min-w-0 gap-5", legend === "side" ? "flex-col items-center sm:flex-row" : "flex-col items-center")}>
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <DonutRing parts={parts} size={size} label={label} active={active} onActive={setActive} />
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-center" aria-live="polite">
          <span className="max-w-full truncate text-caption text-muted-foreground">{focus ? focus.label : centerLabel}</span>
          {/* compact only from 10K: "$1K" would hide what a $1,023.64 total is */}
          <ChartValue value={focus ? focus.value : total} kind={kind} compact={Math.abs(focus ? focus.value : total) >= 10_000} className="text-h2 text-foreground" />
          {focus && (
            <span className="text-caption text-muted-foreground">
              {formatPercent(shareOf(focus.value, total))}
              {centerDetail?.(focus) ? ` · ${centerDetail(focus)}` : ""}
            </span>
          )}
        </div>
      </div>
      {legend !== "none" && (
        <ul className="flex w-full min-w-0 flex-1 flex-col gap-1" aria-label={`${label}: values`}>
          {parts.map((part, index) => (
            <li
              key={part.key}
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              className={cn("flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 text-small transition-colors duration-(--dur-fast)", active === index && "bg-accent/60")}
            >
              <span aria-hidden className="size-2 shrink-0 rounded-sm" style={{ background: part.color }} />
              <span className="min-w-0 flex-1 truncate text-foreground" title={part.label}>
                {part.label}
              </span>
              <ChartValue value={part.value} kind={kind} compact className="text-foreground" />
              <span className="w-12 shrink-0 text-right text-muted-foreground tabular-nums">{formatPercent(shareOf(part.value, total))}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Categories compared (§8.1, replaces radar charts, D30): sorted bars as HTML, label and value over a 6px bar showing
 * each one's share of the largest. "Other" stays last and neutral.
 */
export function RankedBars({ parts, kind = "money", showShare = true, dense = false }: { parts: Part[]; kind?: ValueKind; showShare?: boolean; dense?: boolean }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  const sorted = [...parts].sort((a, b) => (a.key === "other" ? 1 : b.key === "other" ? -1 : b.value - a.value))
  const max = Math.max(...sorted.map((part) => part.value), 0)
  if (dense) {
    // tighter rows (a 4px bar right under the name), for ten or so parts in a third-width card
    return (
      <ul className="flex flex-col gap-2">
        {sorted.map((part) => (
          <li key={part.key} className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-3 text-small">
              <span className="min-w-0 truncate text-foreground" title={part.label}>
                {part.label}
              </span>
              <span className="flex shrink-0 items-baseline gap-2">
                <ChartValue value={part.value} kind={kind} compact className="text-body-strong text-foreground" />
                {showShare && <span className="w-11 text-right text-caption text-muted-foreground tabular-nums">{formatPercent(shareOf(part.value, total))}</span>}
              </span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className="h-full rounded-full transition-transform duration-(--dur-slow) ease-out"
                style={{ transform: `translateX(${(max ? (part.value / max) * 100 : 0) - 100}%)`, background: part.color }}
              />
            </div>
          </li>
        ))}
      </ul>
    )
  }
  return (
    <ul className="flex flex-col gap-3">
      {sorted.map((part) => (
        <li key={part.key} className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-3 text-small">
            <span className="min-w-0 truncate text-foreground" title={part.label}>
              {part.label}
              {part.sublabel && <span className="text-muted-foreground"> · {part.sublabel}</span>}
            </span>
            <span className="flex shrink-0 items-baseline gap-2">
              <ChartValue value={part.value} kind={kind} compact className="text-body-strong text-foreground" />
              {showShare && <span className="w-12 text-right text-caption text-muted-foreground tabular-nums">{formatPercent(shareOf(part.value, total))}</span>}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
            {/* slid by transform, not sized by width: compositor-only when the values move (see Meter) */}
            <div
              className="h-full rounded-full transition-transform duration-(--dur-slow) ease-out"
              style={{ transform: `translateX(${(max ? (part.value / max) * 100 : 0) - 100}%)`, background: part.color }}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

/**
 * A 100% stacked bar with its legend (§8.1: part-to-whole ≤ 6 parts): payment channels, assets vs liabilities, credit
 * ratings (pass ordinal colours). 2px card-coloured gaps between segments.
 */
export function SplitBar({ parts, kind = "money", size = "md", legend = true, label }: { parts: Part[]; kind?: ValueKind; size?: "md" | "lg"; legend?: boolean; label: string }) {
  const total = parts.reduce((sum, part) => sum + part.value, 0)
  return (
    <div className="flex flex-col gap-3">
      <div role="img" aria-label={`${label}: ${parts.map((part) => `${part.label} ${formatPercent(shareOf(part.value, total))}`).join(", ")}`} className={cn("flex w-full gap-0.5 overflow-hidden rounded-full", size === "lg" ? "h-3" : "h-2")}>
        {parts.map((part) => (
          <span key={part.key} title={part.label} className="h-full first:rounded-l-full last:rounded-r-full" style={{ width: `${shareOf(part.value, total)}%`, background: part.color }} />
        ))}
      </div>
      {legend && (
        <ul className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-x-4 gap-y-2">
          {parts.map((part) => (
            <li key={part.key} className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-1.5 text-caption text-muted-foreground">
                <span aria-hidden className="size-2 shrink-0 rounded-sm" style={{ background: part.color }} />
                <span className="truncate">{part.label}</span>
              </span>
              <span className="flex items-baseline gap-1.5">
                {/* a sliver under 10% keeps a decimal: "0.4%", never "0%" for money that is there */}
                <span className="text-body-strong text-foreground tabular-nums">{formatPercent(shareOf(part.value, total), { decimals: shareOf(part.value, total) < 10 ? 1 : 0 })}</span>
                <ChartValue value={part.value} kind={kind} compact className="text-caption text-muted-foreground" />
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Sources around a centre line (§12.2 "Top cash flow sources"): inflows extend right, outflows left, each in its flow
 * colour, with the category under the name. An item with an `href` is a link (its transactions).
 */
export function DivergingList({ items, positiveColor, negativeColor }: { items: (Part & { signed: number; href?: string })[]; positiveColor: string; negativeColor: string }) {
  const max = Math.max(...items.map((item) => Math.abs(item.signed)), 0)
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const width = max ? (Math.abs(item.signed) / max) * 50 : 0
        const inflow = item.signed >= 0
        const body = (
          <>
            <div className="flex items-baseline justify-between gap-3 text-small">
              <span className="min-w-0 truncate">
                <span className="text-foreground">{item.label}</span>
                {item.sublabel && <span className="text-muted-foreground"> · {item.sublabel}</span>}
              </span>
              <ChartValue value={item.signed} kind="money" sign className={cn("shrink-0 text-body-strong", inflow ? "text-positive-text" : "text-foreground")} />
            </div>
            <div className="relative h-1.5 w-full rounded-full bg-muted" aria-hidden>
              <span className="absolute inset-y-[-3px] left-1/2 w-px bg-chart-axis" />
              <span
                className={cn("absolute inset-y-0 rounded-full", inflow ? "left-1/2" : "right-1/2")}
                style={{ width: `${width}%`, background: inflow ? positiveColor : negativeColor }}
              />
            </div>
          </>
        )
        return (
          <li key={item.key}>
            {item.href ? (
              <Link
                href={item.href}
                className="-mx-2 flex flex-col gap-1.5 rounded-lg p-2 transition-colors duration-(--dur-fast) hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {body}
              </Link>
            ) : (
              <div className="flex flex-col gap-1.5 py-2">{body}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}

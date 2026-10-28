"use client"

import * as React from "react"

import { ChartValue } from "@/components/charts/chart-parts"
import { heatColor, sequentialSteps } from "@/lib/colors"
import { addDays, parts, type ISODay } from "@/lib/data/dates"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"

/**
 * Small charts (§8.7): the sparkline (no axes, for KPI tiles and rows), mini grouped bars, and the calendar heatmap — a
 * fluid CSS grid that fits its card without scrolling (D14).
 */

const useGradientId = () => React.useId().replace(/:/g, "")

/** A line (and optional area) through `values`, stretched to its box. */
export function Sparkline({
  values,
  color = "var(--chart-1)",
  area = true,
  className,
  label,
}: {
  values: number[]
  color?: string
  area?: boolean
  className?: string
  /** Read by screen readers ("30-day balance, rising"). */
  label?: string
}) {
  const id = useGradientId()
  if (values.length < 2) return null
  const width = 120
  const height = 40
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((value, index) => [(index / (values.length - 1)) * width, height - 3 - ((value - min) / span) * (height - 6)] as const)
  const line = points.map(([x, y], index) => `${index ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ")
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("block size-full overflow-visible", className)}
    >
      {area && (
        <>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={color} stopOpacity={0.22} />
              <stop offset="100%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <path d={`${line} L${width},${height} L0,${height} Z`} fill={`url(#${id})`} />
        </>
      )}
      <path d={line} fill="none" stroke={color} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Mini grouped bars for a KPI tile (this year vs last year, six months): no axes, the current bars in slot 1. */
export function MiniBars({
  pairs,
  color = "var(--chart-1)",
  muted = "var(--chart-other)",
  label,
}: {
  pairs: [current: number, previous: number][]
  color?: string
  muted?: string
  label?: string
}) {
  const max = Math.max(...pairs.flat(), 1)
  const group = 120 / pairs.length
  const bar = Math.min(7, group / 2.6)
  return (
    <svg viewBox="0 0 120 40" preserveAspectRatio="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className="block size-full">
      {pairs.map(([current, previous], index) => {
        const x = index * group + (group - bar * 2 - 1.5) / 2
        const h1 = Math.max(2, (previous / max) * 38)
        const h2 = Math.max(2, (current / max) * 38)
        return (
          <g key={index}>
            <rect x={x} y={40 - h1} width={bar} height={h1} rx={1.5} fill={muted} />
            <rect x={x + bar + 1.5} y={40 - h2} width={bar} height={h2} rx={1.5} fill={color} />
          </g>
        )
      })}
    </svg>
  )
}

export type HeatDay = { date: ISODay; amount: number; count: number }

const weekdayShort = ["S", "M", "T", "W", "T", "F", "S"]
const dayLabel = (day: ISODay) =>
  new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))
const monthShort = (day: ISODay) => new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" }).format(new Date(`${day}T00:00:00Z`))

/**
 * Daily intensity over months (§12.5): one CSS grid — weekday labels in the first column, month labels in the first
 * row, 7 rows (S–S) × week columns of square cells sized by the card (fluid, no scrolling at ≥ 1024px, D14) — the
 * sequential ramp with `muted` for zero, a tooltip per day and a "Less … More" legend.
 */
export function CalendarHeatmap({ days, label }: { days: HeatDay[]; label: string }) {
  const [hover, setHover] = React.useState<{ day: HeatDay; x: number; y: number } | null>(null)
  const frame = React.useRef<HTMLDivElement>(null)
  if (!days.length) return null
  const max = Math.max(...days.map((day) => day.amount), 0)
  const firstWeekday = parts(days[0].date).weekday
  const weeks = Math.ceil((firstWeekday + days.length) / 7)
  // A month label over the first week column that starts in that month (the first column takes the first day's).
  // The first real day of each week column (the first column may start mid-week).
  const firstDay = (week: number) => (week === 0 ? days[0].date : addDays(days[0].date, week * 7 - firstWeekday))
  const monthLabels = Array.from({ length: weeks }, (_, week) =>
    week === 0 || firstDay(week).slice(0, 7) !== firstDay(week - 1).slice(0, 7) ? monthShort(firstDay(week)) : "",
  )
  const total = days.reduce((sum, day) => sum + day.amount, 0)

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={frame}
        className="relative grid gap-0.75"
        style={{ gridTemplateColumns: `auto repeat(${weeks}, minmax(0, 1fr))` }}
        onMouseLeave={() => setHover(null)}
      >
        {monthLabels.map((month, week) => (
          <span
            key={`m-${week}`}
            aria-hidden
            className="h-4 overflow-visible text-[0.625rem] leading-4 whitespace-nowrap text-muted-foreground"
            style={{ gridRow: 1, gridColumn: week + 2 }}
          >
            {month}
          </span>
        ))}
        {weekdayShort.map((day, index) => (
          <span
            key={`d-${index}`}
            aria-hidden
            className={cn("flex items-center pr-1.5 text-[0.625rem] leading-none text-muted-foreground", index % 2 === 0 && "invisible")}
            style={{ gridRow: index + 2, gridColumn: 1 }}
          >
            {day}
          </span>
        ))}
        <span className="sr-only">
          {label}: {days.length} days, busiest {formatNumber(max, { decimals: 2 })}. The table view lists every day.
        </span>
        {days.map((day, index) => {
          const slot = firstWeekday + index
          return (
            <span
              key={day.date}
              aria-hidden
              data-date={day.date}
              className="aspect-square rounded-[3px] transition-[outline] duration-(--dur-fast) hover:outline-2 hover:outline-offset-1 hover:outline-ring"
              style={{ gridRow: (slot % 7) + 2, gridColumn: Math.floor(slot / 7) + 2, background: heatColor(max ? day.amount / max : 0) }}
              onMouseEnter={(event) => {
                const box = frame.current?.getBoundingClientRect()
                const cell = event.currentTarget.getBoundingClientRect()
                if (box) setHover({ day, x: cell.left - box.left + cell.width / 2, y: cell.top - box.top })
              }}
            />
          )
        })}
        {hover && (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-10 -translate-x-1/2 -translate-y-full rounded-lg border bg-popover px-2.5 py-1.5 text-caption whitespace-nowrap text-popover-foreground shadow-md"
            style={{ left: hover.x, top: hover.y - 6 }}
          >
            <span className="text-muted-foreground">{dayLabel(hover.day.date)} · </span>
            <ChartValue value={hover.day.amount} kind="money" className="font-semibold text-foreground" />
            <span className="text-muted-foreground">
              {" "}
              · {hover.day.count} {hover.day.count === 1 ? "transaction" : "transactions"}
            </span>
          </div>
        )}
      </div>
      <div className="flex items-center justify-between gap-3 text-caption text-muted-foreground">
        <span>
          <ChartValue value={total} kind="money" compact className="text-foreground" /> over {days.length} days
        </span>
        <span className="flex items-center gap-1" aria-hidden>
          Less
          <span className="size-2.5 rounded-[3px] bg-muted ring-1 ring-border ring-inset" />
          {sequentialSteps.map((step) => (
            <span key={step} className="size-2.5 rounded-[3px]" style={{ background: step }} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}

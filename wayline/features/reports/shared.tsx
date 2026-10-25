"use client"

import { Info } from "lucide-react"
import { DAY } from "@/lib/data/time"
import type { ReportPeriod } from "@/lib/data/selectors/reports"
import type { Formatter } from "@/lib/format"
import type { ResolvedPeriod } from "./period"
import { cn } from "@/lib/utils"

export interface TabProps {
  rp: ResolvedPeriod
}

/** Index of a day inside a period (0 = first day), robust to DST hours. */
export const dayIndex = (day: number, from: number) => Math.round((day - from) / DAY)

/** Pairs each current-period day with the same day of the previous period. */
export function withPrevious<T extends { day: number }>(cur: T[], prev: T[], p: ReportPeriod) {
  const byIdx = new Map(prev.map((r) => [dayIndex(r.day, p.prevFrom), r]))
  return cur.map((r) => ({ cur: r, prev: byIdx.get(dayIndex(r.day, p.from)) ?? null }))
}

/** KPI delta props: relative change for counts (hidden when the previous period is outside the history). */
export function relDelta(cur: number, prev: number, rp: ResolvedPeriod, f: Formatter, goodWhen: "up" | "down" = "up") {
  if (rp.p.partialPrev || !prev) return undefined
  return { value: (cur - prev) / prev, format: (v: number) => f.percent0(v), goodWhen, title: `vs previous period (${rp.prevLabel})` }
}

/** KPI delta props in percentage points, for rates. */
export function ptDelta(cur: number, prev: number, rp: ResolvedPeriod, goodWhen: "up" | "down" = "up", hasPrev = true) {
  if (!hasPrev) return undefined
  return { value: cur - prev, format: (v: number) => `${(v * 100).toFixed(1)} pt`, goodWhen, title: `vs previous period (${rp.prevLabel})` }
}

/** Two charts side by side from lg up, one column below. */
export function ReportGrid({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid gap-[var(--gutter)] lg:grid-cols-2", className)}>{children}</div>
}

export function Note({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-[10px] bg-surface-sunken px-3 py-2 text-[12.5px] text-muted-foreground">
      <Info className="mt-0.5 size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  )
}

/** Shared x-axis label for days. */
export const dayLabel = (f: Formatter) => (x: number) => f.date(x, false)

import * as React from "react"

import { cn } from "@/lib/utils"

/**
 * Progress against a limit or a goal (§11.4, §7.2). `limit` meters change colour with use: primary, then warning from
 * 75%, negative from 90%, and over 100% negative with a stripe overlay. `goal` meters (paid off, saved) fill
 * positive. `ticks` mark a target, today's pace or milestones (2px foreground at 40%).
 */

export type MeterTone = "limit" | "goal" | "primary" | "positive" | "negative" | "warning" | "sequential" | "muted"

const fillClass: Record<Exclude<MeterTone, "limit">, string> = {
  goal: "bg-positive",
  primary: "bg-primary",
  positive: "bg-positive",
  negative: "bg-negative",
  warning: "bg-warning",
  sequential: "bg-seq-4",
  muted: "bg-chart-other",
}

export function limitFill(share: number) {
  if (share > 100) return "bg-negative meter-stripes"
  if (share >= 90) return "bg-negative"
  if (share >= 75) return "bg-warning"
  return "bg-primary"
}

export type MeterSegment = { value: number; color: string; label: string }

export function Meter({
  value,
  max = 100,
  tone = "limit",
  size = "md",
  ticks = [],
  segments,
  label,
  valueLabel,
  ariaLabel,
  className,
}: {
  value: number
  max?: number
  tone?: MeterTone
  /** 6px (md) or 8px (lg, hero cards). */
  size?: "sm" | "md" | "lg"
  /** Positions in the same unit as `value` (a 30% target, today's pace, 25/50/75%). */
  ticks?: { at: number; label: string }[]
  /** Several parts in one track (credit utilisation per card); colours are chart slots. */
  segments?: MeterSegment[]
  /** Name left of the row above the bar. */
  label?: React.ReactNode
  /** "$260.60 of $650.00" right of the row above the bar. */
  valueLabel?: React.ReactNode
  ariaLabel?: string
  className?: string
}) {
  const share = max > 0 ? (value / max) * 100 : 0
  const width = Math.min(100, Math.max(0, share))
  const height = size === "lg" ? "h-2" : size === "sm" ? "h-1" : "h-1.5"
  const fill = tone === "limit" ? limitFill(share) : fillClass[tone]

  return (
    <div className={cn("flex min-w-0 flex-col gap-1.5", className)}>
      {(label || valueLabel) && (
        <div className="flex items-baseline justify-between gap-3 text-small">
          {label && <span className="min-w-0 truncate text-foreground">{label}</span>}
          {valueLabel && <span className="shrink-0 text-muted-foreground tabular-nums">{valueLabel}</span>}
        </div>
      )}
      <div
        role="meter"
        aria-label={ariaLabel ?? (typeof label === "string" ? label : undefined)}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.round(value * 100) / 100}
        aria-valuetext={`${Math.round(share)}%`}
        className={cn("relative w-full rounded-full bg-muted", height)}
      >
        {segments ? (
          <div className="absolute inset-0 flex overflow-hidden rounded-full">
            {segments.map((segment) => (
              <span
                key={segment.label}
                title={segment.label}
                className="h-full border-r-2 border-card last:border-r-0"
                style={{ width: `${max > 0 ? (segment.value / max) * 100 : 0}%`, background: segment.color }}
              />
            ))}
          </div>
        ) : (
          // A full-width fill slid left by what is missing, inside a clipping track: the change animates `transform`
          // (compositor only, no layout or paint per frame on live pages) and the fill keeps its rounded end.
          <span className="absolute inset-0 overflow-hidden rounded-full">
            <span
              className={cn("absolute inset-0 rounded-full transition-transform duration-(--dur-slow) ease-out", fill)}
              style={{ transform: `translateX(${width - 100}%)` }}
            />
          </span>
        )}
        {ticks.map((tick) => (
          <span
            key={tick.label}
            title={tick.label}
            aria-hidden
            className="absolute -inset-y-0.5 w-0.5 -translate-x-1/2 rounded-full bg-foreground/40"
            style={{ left: `${Math.min(100, Math.max(0, max > 0 ? (tick.at / max) * 100 : 0))}%` }}
          />
        ))}
      </div>
    </div>
  )
}

/**
 * A goal ring (§11.4): at most 120px, 10px stroke, muted track, the value in the middle. Goals only — never a gauge
 * for a metric that has no target.
 */
export function Ring({
  value,
  size = 96,
  stroke = 10,
  tone = "positive",
  children,
  ariaLabel,
  className,
}: {
  /** Percent, 0–100. */
  value: number
  size?: number
  stroke?: number
  tone?: "positive" | "primary"
  children?: React.ReactNode
  ariaLabel: string
  className?: string
}) {
  const clamped = Math.min(120, size)
  const radius = (clamped - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const offset = circumference * (1 - Math.min(100, Math.max(0, value)) / 100)
  return (
    <div
      role="meter"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value)}
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: clamped, height: clamped }}
    >
      <svg width={clamped} height={clamped} viewBox={`0 0 ${clamped} ${clamped}`} className="-rotate-90" aria-hidden>
        <circle cx={clamped / 2} cy={clamped / 2} r={radius} fill="none" strokeWidth={stroke} className="stroke-muted" />
        <circle
          cx={clamped / 2}
          cy={clamped / 2}
          r={radius}
          fill="none"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className={cn("transition-[stroke-dashoffset] duration-(--dur-slow) ease-out", tone === "positive" ? "stroke-positive" : "stroke-primary")}
        />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</span>
    </div>
  )
}

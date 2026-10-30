import type { LucideIcon } from "lucide-react"
import Link from "@/components/kit/intent-link"
import * as React from "react"

import { IconChip } from "@/components/kit/icon-chip"
import { Skeleton } from "@/components/kit/states"
import { cn } from "@/lib/utils"

export type StatCardVariant = "default" | "hero" | "alert"
export type StatCardTone = "negative" | "warning" | "positive" | "info"

const ruleClass: Record<StatCardTone, string> = {
  negative: "before:bg-negative",
  warning: "before:bg-warning",
  positive: "before:bg-positive",
  info: "before:bg-info",
}

const toneText: Record<StatCardTone, string> = {
  negative: "text-negative-text",
  warning: "text-warning-text",
  positive: "text-positive-text",
  info: "text-info-text",
}

export type StatCardProps = {
  label: React.ReactNode
  icon?: LucideIcon
  /** The figure: <Money size="kpi" compact /> or a formatted number. */
  value: React.ReactNode
  /** A <Delta /> (with its comparison as `suffix`). */
  delta?: React.ReactNode
  /** A muted sub-label or chip ("Last 4 months", "8 overdue"). */
  footnote?: React.ReactNode
  /** A Sparkline or mini bars, bottom right (96×32; larger in the hero). */
  chart?: React.ReactNode
  variant?: StatCardVariant
  /** Alert variant: the 3px rule on the left and the value's colour. */
  tone?: StatCardTone
  /** Clicking applies a filter or opens a page (§11.2). */
  href?: string
  onClick?: () => void
  /** Pressed state when the card toggles a filter. */
  pressed?: boolean
  loading?: boolean
  className?: string
}

/**
 * A KPI tile (§11.2, replaces the reference's 2×2 divider grids): label and neutral icon chip, the value, then the delta
 * and its comparison, with an optional sparkline. `hero` is the page's one signature surface; `alert` carries a 3px
 * intent rule for things like "4 days overdue".
 */
export function StatCard({
  label,
  icon,
  value,
  delta,
  footnote,
  chart,
  variant = "default",
  tone = "negative",
  href,
  onClick,
  pressed,
  loading,
  className,
}: StatCardProps) {
  const hero = variant === "hero"
  const interactive = Boolean(href || onClick)
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="text-caption text-muted-foreground">{label}</span>
        {/* phones pair the tiles two by two: the neutral chip makes way for the label (an alert keeps its own) */}
        {icon && <IconChip icon={icon} tone={variant === "alert" ? tone : "neutral"} className={cn(variant !== "alert" && "max-sm:hidden")} />}
      </div>
      {loading ? (
        <div className="flex flex-col gap-3" aria-hidden>
          <Skeleton className={cn("h-7 w-32", hero && "h-10 w-44")} />
          <Skeleton className="h-5 w-24" />
        </div>
      ) : (
        <>
          <div className={cn("-mt-1 min-w-0 truncate tabular-nums", hero ? "text-display" : "text-kpi", variant === "alert" && toneText[tone])}>{value}</div>
          {(delta || footnote || chart) && (
            <div className="flex min-h-8 items-end justify-between gap-3">
              {/* Never narrower than its words. In a tight tile (four across at 1280–1440px) this column gives way first,
                  the comparison wrapping under the pill, and then the chart shortens: the two never overlap. */}
              <div className="flex shrink-100 flex-col gap-1.5">
                {delta}
                {footnote && <span className="text-caption text-muted-foreground">{footnote}</span>}
              </div>
              {chart && <div className={cn("min-w-0 max-sm:hidden", hero ? "h-12 w-40" : "h-8 w-24")}>{chart}</div>}
            </div>
          )}
        </>
      )}
    </>
  )

  const classes = cn(
    "relative flex min-w-0 flex-col gap-3 overflow-hidden rounded-xl border bg-card p-card text-left shadow-xs inset-shadow-highlight max-sm:p-4",
    hero && "surface-hero",
    variant === "alert" && cn("before:absolute before:inset-y-0 before:left-0 before:w-0.75", ruleClass[tone]),
    interactive &&
      "transition-[translate,box-shadow,border-color] duration-(--dur-fast) hover:-translate-y-px hover:shadow-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background focus-visible:outline-none motion-reduce:hover:translate-y-0",
    pressed && "border-primary/40 ring-1 ring-primary/30",
    className,
  )

  if (href) {
    return (
      <Link href={href} data-slot="stat-card" className={classes} aria-busy={loading || undefined}>
        {body}
      </Link>
    )
  }
  if (onClick) {
    return (
      <button type="button" onClick={onClick} aria-pressed={pressed} data-slot="stat-card" className={classes} aria-busy={loading || undefined}>
        {body}
      </button>
    )
  }
  return (
    <div data-slot="stat-card" className={classes} aria-busy={loading || undefined}>
      {body}
    </div>
  )
}

/**
 * A row of KPI tiles (§11.2): two columns up to 1280px, four from there. On phones the pairs are compact — no icon
 * chip or sparkline, the comparison under the delta — so four KPIs take two rows, not four screens' worth.
 */
export function KpiStrip({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4 xl:gap-5", className)}>{children}</div>
}

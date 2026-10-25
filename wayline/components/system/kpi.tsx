"use client"

import { useEffect, useRef, useState } from "react"
import { ArrowDownRight, ArrowUpRight, Info, Minus } from "lucide-react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { Sparkline } from "./charts"

/** Tweens a number to its new value over 600 ms (instant under reduced motion). */
export function useTween(value: number, ms = 600) {
  const [shown, setShown] = useState(value)
  const from = useRef(value)
  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce"
    if (reduce || !Number.isFinite(value)) {
      from.current = value
      setShown(value)
      return
    }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / ms)
      const e = 1 - Math.pow(1 - p, 3)
      setShown(a + (value - a) * e)
      if (p < 1) raf = requestAnimationFrame(step)
      else from.current = value
    }
    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      from.current = value
    }
  }, [value, ms])
  return shown
}

export function DeltaChip({ delta, format, goodWhen = "up", title }: { delta: number; format: (v: number) => string; goodWhen?: "up" | "down"; title?: string }) {
  const flat = Math.abs(delta) < 1e-9
  const up = delta > 0
  const good = flat ? null : (up && goodWhen === "up") || (!up && goodWhen === "down")
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          tabIndex={0}
          className={cn(
            "num inline-flex h-5 items-center gap-0.5 rounded-full px-1.5 text-[11.5px] font-medium",
            good === null ? "bg-neutral-bg text-neutral-fg" : good ? "bg-success-bg text-success-fg" : "bg-critical-bg text-critical-fg",
          )}
        >
          <Icon className="size-3" strokeWidth={2.4} />
          {format(Math.abs(delta))}
        </span>
      </TooltipTrigger>
      <TooltipContent>{title ?? "vs previous period"}</TooltipContent>
    </Tooltip>
  )
}

interface KpiProps {
  label: string
  value: number
  format: (v: number) => string
  /** Exact value for the tooltip when the shown value is compact. */
  exact?: string
  unit?: string
  delta?: { value: number; format: (v: number) => string; goodWhen?: "up" | "down"; title?: string }
  spark?: number[]
  definition?: string
  tone?: "default" | "critical" | "warning" | "info" | "success"
  icon?: React.ComponentType<{ className?: string }>
  onClick?: () => void
  active?: boolean
  footnote?: React.ReactNode
  className?: string
}

const TONE: Record<NonNullable<KpiProps["tone"]>, string> = {
  default: "text-foreground",
  critical: "text-critical-fg",
  warning: "text-warning-fg",
  info: "text-info-fg",
  success: "text-success-fg",
}

/** KPI tile: label, tweened mono value (never truncated — compact with exact in tooltip), delta, sparkline. */
export function KpiTile({ label, value, format, exact, unit, delta, spark, definition, tone = "default", icon: Icon, onClick, active, footnote, className }: KpiProps) {
  const shown = useTween(value)
  const Comp = onClick ? "button" : "div"
  return (
    <Comp
      type={onClick ? "button" : undefined}
      onClick={onClick}
      aria-pressed={onClick ? active : undefined}
      className={cn(
        "group relative flex min-w-0 flex-col gap-2 rounded-[var(--radius)] border bg-surface p-[var(--card-p)] text-start shadow-card transition-[border-color,box-shadow] duration-150",
        onClick && "hover:border-border-strong",
        active && "border-signal-ink ring-1 ring-signal-ink",
        className,
      )}
    >
      <div className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
        {Icon && <Icon className="size-4" />}
        <span className="truncate">{label}</span>
        {definition && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} role="img" aria-label={`How ${label} is calculated`} className="text-faint-foreground hover:text-foreground">
                <Info className="size-3.5" />
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-64">{definition}</TooltipContent>
          </Tooltip>
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <span className={cn("num block whitespace-nowrap text-[28px] leading-8 font-semibold tracking-[-0.03em] sm:text-[30px] sm:leading-9", TONE[tone])}>
                {format(shown)}
                {unit && <span className="ms-1 text-[15px] font-medium text-muted-foreground">{unit}</span>}
              </span>
            </TooltipTrigger>
            {exact && <TooltipContent>{exact}</TooltipContent>}
          </Tooltip>
          <div className="mt-1.5 flex min-h-5 flex-wrap items-center gap-1.5 text-[12px] text-muted-foreground">
            {delta && <DeltaChip delta={delta.value} format={delta.format} goodWhen={delta.goodWhen} title={delta.title} />}
            {footnote}
          </div>
        </div>
        {spark && spark.length > 1 && <Sparkline data={spark} className="h-9 w-24 shrink-0" />}
      </div>
    </Comp>
  )
}

/** KPI row: horizontal snap scroller on phones, 2×2 on tablets, 4-up on desktop. */
export function KpiRow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:snap-none sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:px-0 sm:pb-0 xl:grid-cols-4 [&>*]:min-w-[220px] [&>*]:snap-start sm:[&>*]:min-w-0",
        className,
      )}
    >
      {children}
    </div>
  )
}

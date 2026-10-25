"use client"

import { useId, useState } from "react"
import { cn } from "@/lib/utils"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { FAMILY_CLASS } from "./status-badge"
import type { Family } from "@/lib/domain/status"

/** Tiny trend line in signal-ink with a soft fill; draws in once. */
export function Sparkline({ data, className, color = "var(--signal-ink)", fill = true }: { data: number[]; className?: string; color?: string; fill?: boolean }) {
  const id = useId()
  const w = 100
  const h = 32
  const min = Math.min(...data)
  const max = Math.max(...data)
  const span = max - min || 1
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)] as const)
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join("")
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn("overflow-visible", className)} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.22" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={`${d}L${w},${h}L0,${h}Z`} fill={`url(#${id})`} />}
      <path d={d} fill="none" stroke={color} strokeWidth={1.6} vectorEffect="non-scaling-stroke" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r={2.2} fill={color} vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Capacity / utilisation bar with threshold markers. Colour follows the thresholds; the label carries the value. */
export function Meter({
  value,
  max = 1,
  thresholds = [0.8, 0.9],
  label,
  className,
  size = "md",
  invert = false,
}: {
  value: number
  max?: number
  thresholds?: [number, number]
  label?: string
  className?: string
  size?: "sm" | "md"
  /** Low is bad (stock): colour flips. */
  invert?: boolean
}) {
  const r = Math.max(0, Math.min(1, value / max))
  const [warn, crit] = thresholds
  const family: Family = invert ? (r <= crit ? "critical" : r <= warn ? "warning" : "success") : r >= crit ? "critical" : r >= warn ? "warning" : "info"
  return (
    <div className={cn("w-full", className)}>
      <div
        role="meter"
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-label={label}
        className={cn("relative w-full overflow-hidden rounded-full bg-surface-sunken hairline", size === "sm" ? "h-1.5" : "h-2")}
      >
        <div className={cn("h-full rounded-full transition-[width] duration-500 ease-[var(--ease)]", FAMILY_CLASS[family].dot)} style={{ width: `${r * 100}%` }} />
        {!invert &&
          thresholds.map((t) => <span key={t} aria-hidden className="absolute top-0 h-full w-px bg-foreground/25" style={{ insetInlineStart: `${t * 100}%` }} />)}
      </div>
    </div>
  )
}

/** Ring gauge with the value as text inside (never colour-only). */
export function RingGauge({ value, size = 64, stroke = 6, family = "info", label, sub }: { value: number; size?: number; stroke?: number; family?: Family; label?: string; sub?: string }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const v = Math.max(0, Math.min(1, value))
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={FAMILY_CLASS[family].line}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${c * v} ${c}`}
            className="transition-[stroke-dasharray] duration-700 ease-[var(--ease)]"
          />
        </svg>
        <span className="num absolute inset-0 flex items-center justify-center text-[14px] font-semibold">{Math.round(v * 100)}%</span>
      </div>
      {label && <span className="text-center text-[12px] leading-tight font-medium">{label}</span>}
      {sub && <span className="-mt-1 text-center text-[11px] text-muted-foreground">{sub}</span>}
    </div>
  )
}

/** Bullet chart: actual vs target, with qualitative bands. */
export function Bullet({ value, target, max = 1, format, label }: { value: number; target: number; max?: number; format: (v: number) => string; label: string }) {
  const p = (v: number) => `${Math.max(0, Math.min(1, v / max)) * 100}%`
  const good = value >= target
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between text-[12.5px]">
        <span className="text-muted-foreground">{label}</span>
        <span className="num">
          <span className={cn("font-semibold", good ? "text-success-fg" : "text-warning-fg")}>{format(value)}</span>
          <span className="text-faint-foreground"> / {format(target)} target</span>
        </span>
      </div>
      <div className="relative h-3 overflow-hidden rounded-full bg-surface-sunken" role="img" aria-label={`${label}: ${format(value)} against a ${format(target)} target`}>
        <div className="absolute inset-y-0 start-0 bg-foreground/[0.04]" style={{ width: p(target * 0.92) }} />
        <div className={cn("absolute inset-y-[3px] start-0 rounded-full", good ? "bg-success-line" : "bg-warning-line")} style={{ width: p(value) }} />
        <span className="absolute inset-y-0 w-0.5 bg-foreground" style={{ insetInlineStart: p(target) }} />
      </div>
    </div>
  )
}

export interface Segment {
  key: string
  label: string
  value: number
  family: Family
  onClick?: () => void
}

/** Stacked bar with a legend underneath (labels never collide). */
export function StackedBar({ segments, height = 14, format = (v: number) => String(v) }: { segments: Segment[]; height?: number; format?: (v: number) => string }) {
  const total = segments.reduce((a, s) => a + s.value, 0) || 1
  return (
    <div>
      <div className="flex w-full gap-0.5 overflow-hidden rounded-full" style={{ height }} role="img" aria-label={segments.map((s) => `${s.label} ${format(s.value)}`).join(", ")}>
        {segments
          .filter((s) => s.value > 0)
          .map((s) => (
            <Tooltip key={s.key}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={s.onClick}
                  aria-label={`${s.label}: ${format(s.value)}`}
                  className={cn("h-full min-w-1 transition-[flex-grow,opacity] duration-500 first:rounded-s-full last:rounded-e-full hover:opacity-80", FAMILY_CLASS[s.family].dot)}
                  style={{ flexGrow: s.value / total }}
                />
              </TooltipTrigger>
              <TooltipContent>
                {s.label}: {format(s.value)} ({Math.round((s.value / total) * 100)}%)
              </TooltipContent>
            </Tooltip>
          ))}
      </div>
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
        {segments.map((s) => (
          <li key={s.key}>
            <button type="button" onClick={s.onClick} className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground hover:text-foreground">
              <span className={cn("size-2 rounded-full", FAMILY_CLASS[s.family].dot)} />
              {s.label}
              <span className="num font-medium text-foreground">{format(s.value)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Weekday × hour heatmap on a sequential signal ramp. */
export function Heatmap({ grid, rowLabels, colLabel, format = (v: number) => String(v) }: { grid: number[][]; rowLabels: string[]; colLabel: (c: number) => string; format?: (v: number) => string }) {
  const max = Math.max(1, ...grid.flat())
  const cols = grid[0]?.length ?? 0
  const [hover, setHover] = useState<[number, number] | null>(null)
  return (
    <div className="w-full">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `32px repeat(${cols}, minmax(0, 1fr))` }} role="table" aria-label="Deliveries by weekday and hour">
        {grid.map((row, r) => (
          <div key={r} className="contents" role="row">
            <span className="num flex items-center text-[11px] text-muted-foreground" role="rowheader">
              {rowLabels[r]}
            </span>
            {row.map((v, c) => {
              const t = v / max
              return (
                <span
                  key={c}
                  role="cell"
                  aria-label={`${rowLabels[r]} ${colLabel(c)}: ${format(v)}`}
                  onMouseEnter={() => setHover([r, c])}
                  onMouseLeave={() => setHover(null)}
                  className="aspect-square min-h-3 rounded-[3px] transition-transform hover:scale-110"
                  style={{ background: v === 0 ? "var(--surface-sunken)" : `color-mix(in oklch, var(--signal) ${Math.round(12 + t * 88)}%, var(--surface-sunken))` }}
                />
              )
            })}
          </div>
        ))}
        <span />
        {Array.from({ length: cols }, (_, c) => (
          <span key={c} className="num text-center text-[10px] text-faint-foreground">
            {c % 3 === 0 ? colLabel(c) : ""}
          </span>
        ))}
      </div>
      <div className="mt-2 flex h-5 items-center justify-between text-[12px] text-muted-foreground">
        <span>{hover ? `${rowLabels[hover[0]]} ${colLabel(hover[1])} · ${format(grid[hover[0]][hover[1]])} deliveries` : "Hover a cell for counts"}</span>
        <span className="flex items-center gap-1.5">
          Fewer
          {[0.12, 0.35, 0.6, 0.85, 1].map((t) => (
            <span key={t} className="size-3 rounded-[3px]" style={{ background: `color-mix(in oklch, var(--signal) ${Math.round(t * 100)}%, var(--surface-sunken))` }} />
          ))}
          More
        </span>
      </div>
    </div>
  )
}

/** Three-column flow (Sankey-style) for order → shipment → outcome, with explicit links. */
export function Flow({
  stages,
  links,
  format = (v: number) => String(v),
}: {
  stages: Array<{ label: string; items: Array<{ key: string; label: string; value: number; family: Family; href?: string }> }>
  links: Array<{ from: string; to: string; value: number }>
  format?: (v: number) => string
}) {
  const W = 640
  const H = 200
  const colW = 12
  const gap = 12
  const total = Math.max(...stages.map((s) => s.items.reduce((a, i) => a + i.value, 0)), 1)
  const scale = (H - gap * (Math.max(...stages.map((s) => s.items.length)) - 1)) / total
  type Node = { key: string; label: string; value: number; family: Family; href?: string; x: number; y: number; h: number }
  const nodes = new Map<string, Node>()
  stages.forEach((s, ci) => {
    const x = ((W - colW) * ci) / (stages.length - 1)
    const used = s.items.reduce((a, i) => a + i.value * scale, 0) + gap * (s.items.length - 1)
    let y = (H - used) / 2
    for (const it of s.items) {
      const h = Math.max(2, it.value * scale)
      nodes.set(it.key, { ...it, x, y, h })
      y += h + gap
    }
  })
  const outUsed = new Map<string, number>()
  const inUsed = new Map<string, number>()
  const paths = links
    .filter((l) => l.value > 0)
    .map((l) => {
      const a = nodes.get(l.from)!
      const b = nodes.get(l.to)!
      const h = l.value * scale
      const y1 = a.y + (outUsed.get(a.key) ?? 0)
      const y2 = b.y + (inUsed.get(b.key) ?? 0)
      outUsed.set(a.key, (outUsed.get(a.key) ?? 0) + h)
      inUsed.set(b.key, (inUsed.get(b.key) ?? 0) + h)
      const x1 = a.x + colW
      const x2 = b.x
      const mx = (x1 + x2) / 2
      return { key: `${l.from}>${l.to}`, family: b.family, d: `M${x1},${y1}C${mx},${y1} ${mx},${y2} ${x2},${y2}L${x2},${y2 + h}C${mx},${y2 + h} ${mx},${y1 + h} ${x1},${y1 + h}Z` }
    })
  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={stages.map((s) => `${s.label}: ${s.items.map((i) => `${i.label} ${format(i.value)}`).join(", ")}`).join(". ")}>
        {paths.map((p) => (
          <path key={p.key} d={p.d} fill={FAMILY_CLASS[p.family].line} opacity={0.18} />
        ))}
        {[...nodes.values()].map((n) => (
          <rect key={n.key} x={n.x} y={n.y} width={colW} height={n.h} rx={3} fill={FAMILY_CLASS[n.family].line} />
        ))}
      </svg>
      <div className="mt-3 grid gap-3" style={{ gridTemplateColumns: `repeat(${stages.length}, minmax(0, 1fr))` }}>
        {stages.map((s, ci) => (
          <div key={s.label} className={cn(ci === stages.length - 1 && "text-end", ci > 0 && ci < stages.length - 1 && "text-center")}>
            <p className="micro text-faint-foreground">{s.label}</p>
            <ul className="mt-1 space-y-0.5">
              {s.items.map((i) => (
                <li key={i.key} className="text-[12.5px]">
                  <a href={i.href} className={cn("inline-flex items-center gap-1.5", i.href && "hover:underline")}>
                    <span className={cn("size-1.5 rounded-full", FAMILY_CLASS[i.family].dot)} />
                    <span className="num font-semibold">{format(i.value)}</span> <span className="text-muted-foreground">{i.label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}

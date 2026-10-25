"use client"

import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { cn } from "@/lib/utils"

const axis = { fontSize: 11, fill: "var(--muted-foreground)", fontFamily: "var(--mono)" }

export interface TrendPoint {
  x: number
  y: number | null
  prev?: number | null
}

/** Nice percentage ticks (5- or 10-point steps) that keep the target visible. */
export function percentAxis(values: Array<number | null | undefined>, target?: number, fromZero = false) {
  const vals = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v))
  if (fromZero) {
    const max = Math.max(...vals, target ?? 0, 0.01)
    const step = max > 0.5 ? 0.2 : max > 0.2 ? 0.1 : 0.05
    const hi = Math.min(1, Math.ceil((max + step / 4) / step) * step)
    const ticks: number[] = []
    for (let t = 0; t <= hi + 0.0001; t += step) ticks.push(Math.round(t * 1000) / 1000)
    return { domain: [0, hi] as [number, number], ticks }
  }
  const min = Math.min(...vals, target ?? 1, 1)
  const span = 1 - min
  const step = span > 0.45 ? 0.2 : span > 0.2 ? 0.1 : 0.05
  const lo = Math.max(0, Math.floor((min - step / 2) / step) * step)
  const ticks: number[] = []
  for (let t = lo; t <= 1.0001; t += step) ticks.push(Math.round(t * 1000) / 1000)
  return { domain: [lo, 1] as [number, number], ticks }
}

function Tip({ title, rows }: { title: string; rows: Array<{ color: string; label: string; value: string; dashed?: boolean }> }) {
  return (
    <div className="min-w-44 rounded-[10px] border bg-surface-raised px-3 py-2 text-[12px] shadow-float">
      <p className="mb-1 font-semibold">{title}</p>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className={cn("h-0.5 w-3 rounded-full", r.dashed && "opacity-50")} style={{ background: r.color }} />
            {r.label}
          </span>
          <span className="num font-medium">{r.value}</span>
        </div>
      ))}
    </div>
  )
}

/**
 * A trend over days: line, area or bars, an optional dashed comparison series (same hue at 40 %), and an
 * optional target reference line. Fills its container.
 */
export function TrendChart({
  data,
  kind = "line",
  color = "var(--signal-ink)",
  format,
  axisFormat,
  xFormat,
  label,
  compareLabel = "Previous period",
  target,
  targetLabel,
  percent,
  percentFromZero,
}: {
  data: TrendPoint[]
  kind?: "line" | "area" | "bar"
  color?: string
  format: (v: number) => string
  axisFormat?: (v: number) => string
  xFormat: (x: number) => string
  label: string
  compareLabel?: string
  target?: number
  targetLabel?: string
  percent?: boolean
  /** Percent axis from 0 to a nice maximum (low rates like utilisation) instead of ending at 100 %. */
  percentFromZero?: boolean
}) {
  const hasPrev = data.some((d) => d.prev !== undefined && d.prev !== null)
  const pct = percent ? percentAxis(data.flatMap((d) => [d.y, d.prev]), target, percentFromZero) : null
  const gid = `rg-${label.replace(/\W/g, "")}`
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 12, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.2} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="x" tickFormatter={xFormat} tick={axis} axisLine={false} tickLine={false} minTickGap={28} />
        <YAxis
          tickFormatter={axisFormat ?? format}
          tick={axis}
          axisLine={false}
          tickLine={false}
          width={56}
          domain={pct ? pct.domain : [0, "auto"]}
          ticks={pct ? pct.ticks : undefined}
          allowDecimals={!!percent}
          tickCount={pct ? undefined : 5}
        />
        <Tooltip
          cursor={kind === "bar" ? { fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" } : { stroke: "var(--border-strong)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const d = payload[0].payload as TrendPoint
            const rows = [{ color, label, value: d.y === null ? "—" : format(d.y) }]
            if (hasPrev) rows.push({ color, label: compareLabel, value: d.prev === null || d.prev === undefined ? "—" : format(d.prev), dashed: true } as (typeof rows)[number])
            return <Tip title={xFormat(d.x)} rows={rows} />
          }}
        />
        {target !== undefined && (
          <ReferenceLine y={target} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="4 4" label={{ value: targetLabel ?? format(target), position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 11 }} />
        )}
        {kind === "bar" && <Bar dataKey="y" fill={color} fillOpacity={0.55} radius={[3, 3, 0, 0]} maxBarSize={22} isAnimationActive={false} name={label} />}
        {kind === "area" && <Area dataKey="y" type="monotone" stroke={color} strokeWidth={2} fill={`url(#${gid})`} isAnimationActive={false} connectNulls name={label} />}
        {kind === "line" && <Line dataKey="y" type="monotone" stroke={color} strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} connectNulls name={label} />}
        {hasPrev && <Line dataKey="prev" type="monotone" stroke={color} strokeOpacity={0.4} strokeWidth={1.75} strokeDasharray="5 4" dot={false} activeDot={false} isAnimationActive={false} connectNulls name={compareLabel} />}
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export interface Series {
  key: string
  label: string
  color: string
}

/** Stacked bars per day with a legend underneath. */
export function StackedChart({ data, series, xFormat, format }: { data: Array<Record<string, number>>; series: Series[]; xFormat: (x: number) => string; format: (v: number) => string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="x" tickFormatter={xFormat} tick={axis} axisLine={false} tickLine={false} minTickGap={28} />
        <YAxis tickFormatter={format} tick={axis} axisLine={false} tickLine={false} width={56} allowDecimals={false} tickCount={5} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const d = payload[0].payload as Record<string, number>
            return <Tip title={xFormat(d.x)} rows={series.map((s) => ({ color: s.color, label: s.label, value: format(d[s.key] ?? 0) }))} />
          }}
        />
        <Legend
          verticalAlign="bottom"
          height={28}
          content={() => (
            <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1 pt-2 text-[12px] text-muted-foreground">
              {series.map((s) => (
                <li key={s.key} className="flex items-center gap-1.5">
                  <span className="size-2 rounded-sm" style={{ background: s.color }} />
                  {s.label}
                </li>
              ))}
            </ul>
          )}
        />
        {series.map((s, i) => (
          <Bar key={s.key} dataKey={s.key} stackId="a" fill={s.color} fillOpacity={0.75} radius={i === series.length - 1 ? [3, 3, 0, 0] : 0} maxBarSize={22} isAnimationActive={false} name={s.label} />
        ))}
      </BarChart>
    </ResponsiveContainer>
  )
}

export interface BarItem {
  key: string
  label: React.ReactNode
  value: number
  display: string
  sub?: React.ReactNode
  /** Bar colour (a token). */
  color?: string
}

/** Horizontal bars as an HTML list: labels never collide and every value is visible text. */
export function BarList({ items, min = 0, max, target, targetLabel, className }: { items: BarItem[]; min?: number; max?: number; target?: number; targetLabel?: string; className?: string }) {
  const top = max ?? Math.max(...items.map((i) => i.value), target ?? 0, 1e-9)
  const pos = (v: number) => `${Math.max(0, Math.min(1, (v - min) / Math.max(1e-9, top - min))) * 100}%`
  return (
    <div className={className}>
      <ul className="space-y-3">
        {items.map((i) => (
          <li key={i.key}>
            <div className="mb-1 flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate">{i.label}</span>
              <span className="flex shrink-0 items-baseline gap-2">
                {i.sub && <span className="num text-[12px] text-faint-foreground">{i.sub}</span>}
                <span className="num font-medium">{i.display}</span>
              </span>
            </div>
            <div className="relative h-2 rounded-full bg-surface-sunken" aria-hidden>
              <div className="h-full rounded-full transition-[width] duration-500 ease-[var(--ease)]" style={{ width: pos(i.value), background: i.color ?? "var(--signal-ink)" }} />
              {target !== undefined && <span className="absolute -top-0.5 h-3 w-0.5 rounded-full bg-foreground/60" style={{ insetInlineStart: pos(target) }} />}
            </div>
          </li>
        ))}
      </ul>
      {target !== undefined && (
        <p className="mt-3 flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <span className="h-3 w-0.5 rounded-full bg-foreground/60" /> {targetLabel}
        </p>
      )}
    </div>
  )
}

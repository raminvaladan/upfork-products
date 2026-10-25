"use client"

import { Area, Bar, BarChart, CartesianGrid, Cell, ComposedChart, LabelList, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useFormat } from "@/lib/format"
import type { AbcItem, MovementBuckets, ProjectionPoint, SalesPoint } from "@/lib/data/selectors/inventory"
import type { AdjustmentReason } from "@/lib/domain/types"
import { REASON_META } from "./shared"

const axis = { fontSize: 11, fill: "var(--muted-foreground)", fontFamily: "var(--mono)" }

/** Rounds up to a 1-2-2.5-5 step so axes read cleanly. */
function niceCeil(v: number) {
  const mag = 10 ** Math.floor(Math.log10(v))
  for (const s of [1, 2, 2.5, 5, 10]) if (s * mag >= v) return s * mag
  return 10 * mag
}

function TipBox({ title, rows, note }: { title: string; rows: Array<[string, string, string]>; note?: string }) {
  return (
    <div className="min-w-48 max-w-72 rounded-[10px] border bg-surface-raised px-3 py-2 text-[12px] shadow-float">
      <p className="mb-1 font-semibold">{title}</p>
      {rows.map(([color, k, v]) => (
        <div key={k} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            {color && <span className="size-2 rounded-full" style={{ background: color }} />}
            {k}
          </span>
          <span className="num font-medium">{v}</span>
        </div>
      ))}
      {note && <p className="mt-1 border-t pt-1 text-muted-foreground">{note}</p>}
    </div>
  )
}

export const ABC_COLOR = { A: "var(--signal-ink)", B: "var(--info-line)", C: "var(--neutral-line)" } as const

/** Pareto: SKUs by consumption value (bars, coloured by class) and the cumulative share (line), 80/95% marks. */
export function ParetoChart({ items }: { items: AbcItem[] }) {
  const f = useFormat()
  const data = items.map((i, n) => ({ ...i, rank: n + 1 }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 12, right: 4, bottom: 0, left: -8 }} barCategoryGap={1}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="rank" tick={axis} axisLine={false} tickLine={false} interval={19} tickFormatter={(v) => `#${v}`} />
        <YAxis yAxisId="v" tick={axis} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => f.moneyCompact(v)} />
        <YAxis yAxisId="p" orientation="right" domain={[0, 1]} ticks={[0, 0.25, 0.5, 0.75, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={axis} axisLine={false} tickLine={false} width={40} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as AbcItem & { rank: number }
            return (
              <TipBox
                title={`#${p.rank} · ${p.product.name}`}
                rows={[
                  [ABC_COLOR[p.cls], `Class ${p.cls}`, p.sku],
                  ["", "Consumption value", f.money0(p.value)],
                  ["", "Units sold", f.number(p.units)],
                  ["var(--planned-line)", "Cumulative share", f.percent(p.cum)],
                ]}
              />
            )
          }}
        />
        <ReferenceLine yAxisId="p" y={0.8} stroke="var(--foreground)" strokeOpacity={0.35} strokeDasharray="4 4" label={{ value: "80% · end of class A", position: "insideBottomRight", fill: "var(--muted-foreground)", fontSize: 11 }} />
        <ReferenceLine yAxisId="p" y={0.95} stroke="var(--foreground)" strokeOpacity={0.35} strokeDasharray="4 4" label={{ value: "95% · end of class B", position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 11 }} />
        <Bar yAxisId="v" dataKey="value" isAnimationActive={false} radius={[2, 2, 0, 0]}>
          {data.map((d) => (
            <Cell key={d.sku} fill={ABC_COLOR[d.cls]} fillOpacity={d.cls === "A" ? 0.9 : 0.6} />
          ))}
        </Bar>
        <Line yAxisId="p" dataKey="cum" type="monotone" stroke="var(--planned-line)" strokeWidth={2} dot={false} activeDot={{ r: 3.5 }} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

const STEPS: Array<{ key: keyof MovementBuckets; label: string }> = [
  { key: "opening", label: "Opening" },
  { key: "receipts", label: "Receipts" },
  { key: "sales", label: "Sales" },
  { key: "transfers", label: "Transfers" },
  { key: "adjustments", label: "Adjustments" },
  { key: "closing", label: "Closing" },
]

/** Opening → movements → closing; totals from zero, movements float from the running level. */
export function WaterfallChart({ buckets, format, unitLabel }: { buckets: MovementBuckets; format: (v: number) => string; unitLabel: string }) {
  type Step = { label: string; base: number; size: number; delta: number; total: boolean; end: number }
  const data: Step[] = []
  for (const s of STEPS) {
    const v = buckets[s.key]
    const start = data.length ? data[data.length - 1].end : 0
    if (s.key === "opening" || s.key === "closing") data.push({ label: s.label, base: 0, size: Math.max(0, v), delta: v, total: true, end: v })
    else data.push({ label: s.label, base: Math.min(start, start + v), size: Math.abs(v), delta: v, total: false, end: start + v })
  }
  const colorOf = (d: (typeof data)[number]) => (d.total ? "var(--neutral-line)" : d.delta >= 0 ? "var(--success-line)" : "var(--critical-line)")
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 22, right: 4, bottom: 0, left: -4 }} barCategoryGap="22%">
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="label" tick={{ ...axis, fontFamily: "var(--sans)" }} axisLine={false} tickLine={false} interval={0} />
        <YAxis tick={axis} axisLine={false} tickLine={false} width={60} tickFormatter={(v) => format(v)} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const d = payload[0].payload as (typeof data)[number]
            return (
              <TipBox
                title={d.label}
                rows={d.total ? [[colorOf(d), unitLabel, format(d.delta)]] : [[colorOf(d), "Change", `${d.delta > 0 ? "+" : d.delta < 0 ? "−" : ""}${format(Math.abs(d.delta))}`], ["", "Running level", format(d.end)]]}
              />
            )
          }}
        />
        <Bar dataKey="base" stackId="w" fill="transparent" isAnimationActive={false} />
        <Bar dataKey="size" stackId="w" isAnimationActive={false} radius={[3, 3, 3, 3]}>
          {data.map((d) => (
            <Cell key={d.label} fill={colorOf(d)} fillOpacity={d.total ? 0.55 : 0.85} />
          ))}
          <LabelList
            dataKey="delta"
            position="top"
            content={(p) => {
              const { x, y, width, value } = p as { x: number; y: number; width: number; value: number }
              const i = (p as { index?: number }).index ?? 0
              const total = data[i]?.total
              const txt = total ? format(value) : `${value > 0 ? "+" : value < 0 ? "−" : ""}${format(Math.abs(value))}`
              return (
                <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={11} fontFamily="var(--mono)" fill="var(--foreground)">
                  {txt}
                </text>
              )
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Available units for the next two weeks, inbound arrivals as bars, reorder point and zero as references. */
export function ProjectionChart({ points, reorderPoint }: { points: ProjectionPoint[]; reorderPoint: number }) {
  const f = useFormat()
  const min = Math.min(0, ...points.map((p) => p.available))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={points} margin={{ top: 14, right: 6, bottom: 0, left: -10 }}>
        <defs>
          <linearGradient id="proj-fill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--signal-ink)" stopOpacity={0.22} />
            <stop offset="1" stopColor="var(--signal-ink)" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="day" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis tick={axis} axisLine={false} tickLine={false} width={48} domain={[min, "auto"]} allowDecimals={false} />
        <Tooltip
          cursor={{ stroke: "var(--border-strong)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as ProjectionPoint
            return (
              <TipBox
                title={`${f.weekday(p.day)}, ${f.date(p.day)}`}
                rows={[
                  ["var(--signal-ink)", "Projected available", f.number(p.available)],
                  ["var(--info-line)", "Inbound", p.inbound ? `+${f.number(p.inbound)}` : "—"],
                  ["", "Demand / day", f.number1(p.demand)],
                ]}
                note={p.arrivals.length ? p.arrivals.map((a) => `${a.ref} · ${f.number(a.qty)} units`).join(" · ") : undefined}
              />
            )
          }}
        />
        <ReferenceLine y={reorderPoint} stroke="var(--warning-line)" strokeDasharray="4 4" label={{ value: "Reorder point", position: "insideTopRight", fill: "var(--warning-fg)", fontSize: 11 }} />
        <ReferenceLine y={0} stroke="var(--critical-line)" strokeOpacity={0.6} />
        <Bar dataKey="inbound" fill="var(--info-line)" fillOpacity={0.45} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={false} />
        <Area dataKey="available" type="monotone" stroke="var(--signal-ink)" strokeWidth={2} fill="url(#proj-fill)" isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/** Daily revenue split into cost and gross margin (stacked), last 60 days. */
export function SalesMarginChart({ points }: { points: SalesPoint[] }) {
  const f = useFormat()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={points} margin={{ top: 10, right: 14, bottom: 0, left: -6 }} barCategoryGap="18%">
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="day" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={28} />
        <YAxis tick={axis} axisLine={false} tickLine={false} width={56} tickFormatter={(v) => f.moneyCompact(v)} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as SalesPoint
            return (
              <TipBox
                title={`${f.weekday(p.day)}, ${f.date(p.day)}`}
                rows={[
                  ["", "Units sold", f.number(p.units)],
                  ["", "Revenue", f.money(p.revenue)],
                  ["var(--neutral-line)", "Cost", f.money(p.cost)],
                  ["var(--success-line)", "Gross margin", `${f.money(p.margin)}${p.revenue ? ` (${f.percent0(p.margin / p.revenue)})` : ""}`],
                ]}
              />
            )
          }}
        />
        <Bar dataKey="cost" stackId="r" fill="var(--neutral-line)" fillOpacity={0.45} isAnimationActive={false} />
        <Bar dataKey="margin" stackId="r" fill="var(--success-line)" fillOpacity={0.85} radius={[2, 2, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Net adjustment value per reason (diverging from zero: write-offs left, gains right). */
export function VarianceChart({ list }: { list: Array<{ reason: AdjustmentReason; count: number; units: number; value: number }> }) {
  const f = useFormat()
  const data = list.map((r) => ({ ...r, label: REASON_META[r.reason].label }))
  const max = niceCeil(Math.max(1, ...data.map((d) => Math.abs(d.value))) * 1.4)
  const ticks = [-max, -max / 2, 0, max / 2, max]
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} layout="vertical" margin={{ top: 4, right: 12, bottom: 0, left: 8 }} barCategoryGap="28%">
        <CartesianGrid horizontal={false} stroke="var(--chart-grid)" />
        <XAxis type="number" domain={[-max, max]} ticks={ticks} interval={0} tick={axis} axisLine={false} tickLine={false} tickFormatter={(v) => (v === 0 ? "0" : `${v < 0 ? "−" : "+"}${f.moneyCompact(Math.abs(v))}`)} />
        <YAxis type="category" dataKey="label" tick={{ ...axis, fontFamily: "var(--sans)", fontSize: 12 }} axisLine={false} tickLine={false} width={108} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const d = payload[0].payload as (typeof data)[number]
            return (
              <TipBox
                title={d.label}
                rows={[
                  [d.value < 0 ? "var(--critical-line)" : "var(--success-line)", "Net value", `${d.value > 0 ? "+" : d.value < 0 ? "−" : ""}${f.money(Math.abs(d.value))}`],
                  ["", "Net units", `${d.units > 0 ? "+" : d.units < 0 ? "−" : ""}${f.number(Math.abs(d.units))}`],
                  ["", "Adjustments", f.number(d.count)],
                ]}
              />
            )
          }}
        />
        <ReferenceLine x={0} stroke="var(--foreground)" strokeOpacity={0.4} />
        <Bar dataKey="value" isAnimationActive={false} radius={3}>
          {data.map((d) => (
            <Cell key={d.reason} fill={d.value < 0 ? "var(--critical-line)" : "var(--success-line)"} fillOpacity={0.8} />
          ))}
          <LabelList
            dataKey="value"
            position="right"
            content={(p) => {
              const { x, y, width, height, value } = p as { x: number; y: number; width: number; height: number; value: number }
              const lo = Math.min(x, x + width)
              const hi = Math.max(x, x + width)
              return (
                <text x={value < 0 ? lo - 6 : hi + 6} textAnchor={value < 0 ? "end" : "start"} y={y + height / 2 + 4} fontSize={11} fontFamily="var(--mono)" fill="var(--muted-foreground)">
                  {value === 0 ? "—" : `${value > 0 ? "+" : "−"}${f.moneyCompact(Math.abs(value))}`}
                </text>
              )
            }}
          />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

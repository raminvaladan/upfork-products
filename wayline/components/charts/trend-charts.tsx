"use client"

import { Area, AreaChart, Bar, CartesianGrid, ComposedChart, Line, ReferenceDot, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useFormat } from "@/lib/format"

const axis = { fontSize: 11, fill: "var(--muted-foreground)", fontFamily: "var(--mono)" }

function TipBox({ title, rows }: { title: string; rows: Array<[string, string, string]> }) {
  return (
    <div className="min-w-44 rounded-[10px] border bg-surface-raised px-3 py-2 text-[12px] shadow-float">
      <p className="mb-1 font-semibold">{title}</p>
      {rows.map(([color, k, v]) => (
        <div key={k} className="flex items-center justify-between gap-4 py-0.5">
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full" style={{ background: color }} />
            {k}
          </span>
          <span className="num font-medium">{v}</span>
        </div>
      ))}
    </div>
  )
}

export interface VolumePoint {
  day: number
  deliveries: number
  onTime: number
  note?: string
}

/** Bars = deliveries, line = on-time rate, dashed 95% target, annotated events. Fills its container. */
export function VolumeOnTimeChart({ data, target = 0.95 }: { data: VolumePoint[]; target?: number }) {
  const f = useFormat()
  const notes = data.filter((d) => d.note)
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 18, right: 6, bottom: 0, left: -12 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="day" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis yAxisId="v" tick={axis} axisLine={false} tickLine={false} allowDecimals={false} width={44} />
        <YAxis yAxisId="p" orientation="right" domain={[0.7, 1]} ticks={[0.7, 0.8, 0.9, 1]} tickFormatter={(v) => `${Math.round(v * 100)}%`} tick={axis} axisLine={false} tickLine={false} width={40} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TipBox
                title={`${f.weekday(payload[0].payload.day)}, ${f.date(payload[0].payload.day)}${payload[0].payload.note ? ` · ${payload[0].payload.note}` : ""}`}
                rows={[
                  ["var(--info-line)", "Deliveries", f.number(payload[0].payload.deliveries)],
                  ["var(--signal-ink)", "On-time", f.percent(payload[0].payload.onTime)],
                ]}
              />
            ) : null
          }
        />
        <Bar yAxisId="v" dataKey="deliveries" fill="var(--info-line)" fillOpacity={0.35} radius={[3, 3, 0, 0]} maxBarSize={18} isAnimationActive={false} />
        <ReferenceLine yAxisId="p" y={target} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="4 4" label={{ value: `${Math.round(target * 100)}% target`, position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 11 }} />
        <Line yAxisId="p" dataKey="onTime" type="monotone" stroke="var(--signal-ink)" strokeWidth={2} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        {notes.map((n) => (
          <ReferenceDot key={n.day} yAxisId="p" x={n.day} y={n.onTime} r={5} fill="var(--warning-line)" stroke="var(--surface)" strokeWidth={2} label={{ value: n.note, position: "top", fill: "var(--warning-fg)", fontSize: 11 }} />
        ))}
      </ComposedChart>
    </ResponsiveContainer>
  )
}

export interface SeriesPoint {
  x: number
  y: number
  prev?: number
}

/** Area trend with an optional dashed comparison series. */
export function TrendArea({ data, format, xFormat, color = "var(--signal-ink)", compareLabel = "Previous period", label = "Value" }: { data: SeriesPoint[]; format: (v: number) => string; xFormat: (x: number) => string; color?: string; compareLabel?: string; label?: string }) {
  const id = `g-${label.replace(/\W/g, "")}`
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 10, right: 8, bottom: 0, left: -6 }}>
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={color} stopOpacity={0.22} />
            <stop offset="1" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="x" tickFormatter={xFormat} tick={axis} axisLine={false} tickLine={false} minTickGap={28} />
        <YAxis tickFormatter={format} tick={axis} axisLine={false} tickLine={false} width={60} />
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.length ? (
              <TipBox
                title={xFormat(payload[0].payload.x)}
                rows={[[color, label, format(payload[0].payload.y)], ...(payload[0].payload.prev !== undefined ? ([["var(--neutral-line)", compareLabel, format(payload[0].payload.prev)]] as Array<[string, string, string]>) : [])]}
              />
            ) : null
          }
        />
        {data[0]?.prev !== undefined && <Area dataKey="prev" type="monotone" stroke="var(--neutral-line)" strokeDasharray="4 4" fill="none" strokeWidth={1.5} isAnimationActive={false} />}
        <Area dataKey="y" type="monotone" stroke={color} strokeWidth={2} fill={`url(#${id})`} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  )
}

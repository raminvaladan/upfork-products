"use client"

import { Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useFormat } from "@/lib/format"
import { useSettings } from "@/lib/settings"
import type { EnergyDay, EnergyUnit, TempLog, UtilDay } from "@/lib/data/selectors/fleet"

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

/** Chart legend chips (same look as the system legends). */
export function Legend({ items }: { items: Array<{ color: string; label: string; dashed?: boolean; muted?: boolean }> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground">
      {items.map((i) => (
        <li key={i.label} className="flex items-center gap-1.5">
          {i.dashed ? <span className="h-0 w-3.5 border-t-2 border-dashed" style={{ borderColor: i.color }} /> : <span className="size-2 rounded-[3px]" style={{ background: i.color, opacity: i.muted ? 0.45 : 1 }} />}
          {i.label}
        </li>
      ))}
    </ul>
  )
}

/** Hours per day on route, in the workshop and idle (stacked to the operating day). */
export function UtilisationChart({ data }: { data: UtilDay[] }) {
  const f = useFormat()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -8 }} barCategoryGap="18%">
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="day" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={22} />
        <YAxis tick={axis} axisLine={false} tickLine={false} width={48} ticks={[0, 3, 6, 9, 12]} domain={[0, 12]} tickFormatter={(v) => (v === 0 ? "0" : f.duration(v * 60))} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as UtilDay
            return (
              <TipBox
                title={`${f.weekday(p.day)}, ${f.date(p.day)}`}
                rows={[
                  ["var(--info-line)", "On route", f.duration(p.route * 60)],
                  ["var(--warning-line)", "Workshop", f.duration(p.workshop * 60)],
                  ["var(--neutral-line)", "Idle", f.duration(p.idle * 60)],
                  ["transparent", "Utilisation", f.percent0(p.available ? p.route / p.available : 0)],
                ]}
              />
            )
          }}
        />
        <Bar dataKey="route" stackId="h" fill="var(--info-line)" isAnimationActive={false} />
        <Bar dataKey="workshop" stackId="h" fill="var(--warning-line)" isAnimationActive={false} />
        <Bar dataKey="idle" stackId="h" fill="var(--neutral-line)" fillOpacity={0.2} radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Energy per day (bars) and efficiency per 100 distance units (line, right axis). */
export function EnergyChart({ data, unit }: { data: EnergyDay[]; unit: EnergyUnit }) {
  const f = useFormat()
  const du = useSettings((s) => s.distanceUnit)
  const rows = data.map((d) => {
    const dist = f.distanceValue(d.meters)
    return { ...d, per100: dist > 0.5 ? (d.amount / dist) * 100 : null }
  })
  const per = rows.filter((r) => r.per100 !== null).map((r) => r.per100 as number)
  const avg = per.length ? per.reduce((a, b) => a + b, 0) / per.length : 0
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={rows} margin={{ top: 8, right: 0, bottom: 0, left: -14 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="day" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={22} />
        <YAxis yAxisId="a" tick={axis} axisLine={false} tickLine={false} width={44} allowDecimals={false} tickFormatter={(v) => f.compact(v)} />
        <YAxis yAxisId="p" orientation="right" tick={axis} axisLine={false} tickLine={false} width={36} domain={[0, (max: number) => Math.ceil(max * 1.25)]} tickFormatter={(v) => f.number1(v)} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as (typeof rows)[number]
            return (
              <TipBox
                title={`${f.weekday(p.day)}, ${f.date(p.day)}`}
                rows={[
                  ["var(--chart-2)", "Used", `${f.number1(p.amount)} ${unit}`],
                  ["var(--neutral-line)", "Distance", f.distance(p.meters)],
                  ["var(--signal-ink)", "Efficiency", p.per100 !== null ? `${f.number1(p.per100)} ${unit}/100 ${du}` : "—"],
                ]}
              />
            )
          }}
        />
        <Bar yAxisId="a" dataKey="amount" fill="var(--info-line)" fillOpacity={0.4} radius={[3, 3, 0, 0]} maxBarSize={16} isAnimationActive={false} />
        {avg > 0 && <ReferenceLine yAxisId="p" y={avg} stroke="var(--foreground)" strokeOpacity={0.35} strokeDasharray="4 4" />}
        <Line yAxisId="p" dataKey="per100" type="monotone" stroke="var(--signal-ink)" strokeWidth={2} dot={false} connectNulls activeDot={{ r: 3.5 }} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

/** Today's cargo temperature with the allowed band (green) and excursions (red). */
export function TemperatureChart({ log }: { log: TempLog }) {
  const f = useFormat()
  const [lo, hi] = log.range
  const data = log.points.map((p) => ({ t: p.t, c: p.c, out: null as number | null }))
  // The red series covers out-of-range readings plus their neighbours, so it joins the blue line cleanly.
  log.points.forEach((p, i) => {
    if (!p.out) return
    data[i].out = p.c
    if (i > 0) data[i - 1].out = data[i - 1].c
    if (i + 1 < data.length) data[i + 1].out = data[i + 1].c
  })
  const yMin = Math.floor(Math.min(lo - 1, log.min - 0.5))
  const yMax = Math.ceil(Math.max(hi + 1.5, log.max + 0.5))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <ComposedChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -14 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="t" type="number" scale="time" domain={["dataMin", "dataMax"]} tickFormatter={(t) => f.time(t)} tick={axis} axisLine={false} tickLine={false} minTickGap={36} />
        <YAxis tick={axis} axisLine={false} tickLine={false} width={44} domain={[yMin, yMax]} allowDecimals={false} tickFormatter={(v) => `${v}°`} />
        <ReferenceArea y1={lo} y2={hi} fill="var(--success-line)" fillOpacity={0.12} stroke="none" ifOverflow="extendDomain" />
        <ReferenceLine y={hi} stroke="var(--success-line)" strokeDasharray="3 3" strokeOpacity={0.8} />
        <ReferenceLine y={lo} stroke="var(--success-line)" strokeDasharray="3 3" strokeOpacity={0.8} />
        {log.excursions.map((x) => (
          <ReferenceArea key={x.from} x1={x.from} x2={Math.min(x.to, log.points[log.points.length - 1].t)} fill="var(--critical-line)" fillOpacity={0.1} stroke="none" />
        ))}
        <Tooltip
          content={({ active, payload }) => {
            if (!active || !payload?.length) return null
            const p = payload[0].payload as (typeof data)[number]
            const out = p.c > hi || p.c < lo
            return <TipBox title={f.time(p.t)} rows={[[out ? "var(--critical-line)" : "var(--info-line)", out ? "Out of range" : "In range", f.temp(p.c)]]} />
          }}
        />
        <Line dataKey="c" type="monotone" stroke="var(--info-line)" strokeWidth={2} dot={false} activeDot={{ r: 3.5 }} isAnimationActive={false} />
        <Line dataKey="out" type="monotone" stroke="var(--critical-line)" strokeWidth={2.5} dot={false} activeDot={false} connectNulls={false} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}

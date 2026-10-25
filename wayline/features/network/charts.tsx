"use client"

import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { useFormat } from "@/lib/format"

const axis = { fontSize: 11, fill: "var(--muted-foreground)", fontFamily: "var(--mono)" }

function Tip({ title, rows }: { title: string; rows: Array<[string, string, string]> }) {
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

/** Weekly completed-order revenue (bars) with order counts in the tooltip. Fills its container. */
export function WeeklyRevenueChart({ data }: { data: Array<{ week: number; revenue: number; orders: number }> }) {
  const f = useFormat()
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 8, right: 4, bottom: 0, left: -4 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="week" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={18} />
        <YAxis tickFormatter={(v) => f.moneyCompact(v)} tick={axis} axisLine={false} tickLine={false} width={58} allowDecimals={false} />
        <Tooltip
          cursor={{ fill: "color-mix(in oklch, var(--foreground) 5%, transparent)" }}
          content={({ active, payload }) =>
            active && payload?.length ? (
              <Tip
                title={`Week of ${f.date(payload[0].payload.week)}`}
                rows={[
                  ["var(--signal-ink)", "Revenue", f.money0(payload[0].payload.revenue)],
                  ["var(--info-line)", "Completed orders", f.number(payload[0].payload.orders)],
                ]}
              />
            ) : null
          }
        />
        <Bar dataKey="revenue" fill="var(--signal-ink)" fillOpacity={0.85} radius={[4, 4, 0, 0]} maxBarSize={28} isAnimationActive={false} />
      </BarChart>
    </ResponsiveContainer>
  )
}

/** Lead time per received PO: standard orders as a line against the promise (dashed), rush orders as dots. */
export function LeadTimeChart({ data, promised }: { data: Array<{ po: string; at: number; days: number; onTime: boolean; rush: boolean }>; promised: number }) {
  const f = useFormat()
  const max = Math.max(promised + 2, ...data.map((d) => d.days))
  const rows = data.map((d) => ({ ...d, std: d.rush ? null : d.days, rushDays: d.rush ? d.days : null }))
  return (
    <ResponsiveContainer width="100%" height="100%">
      <LineChart data={rows} margin={{ top: 14, right: 8, bottom: 0, left: -14 }}>
        <CartesianGrid vertical={false} stroke="var(--chart-grid)" />
        <XAxis dataKey="at" tickFormatter={(d) => f.date(d, false)} tick={axis} axisLine={false} tickLine={false} minTickGap={24} />
        <YAxis domain={[0, Math.ceil(max)]} allowDecimals={false} tickFormatter={(v) => `${v} d`} tick={axis} axisLine={false} tickLine={false} width={44} />
        <Tooltip
          content={({ active, payload }) =>
            active && payload?.length ? (
              <Tip
                title={`${payload[0].payload.po} · received ${f.date(payload[0].payload.at)}`}
                rows={[
                  [payload[0].payload.rush ? "var(--planned-line)" : "var(--info-line)", payload[0].payload.rush ? "Rush order" : "Lead time", `${f.number1(payload[0].payload.days)} d`],
                  ["var(--neutral-line)", "Promised", payload[0].payload.rush ? "Same day" : `${promised} d`],
                  [payload[0].payload.onTime ? "var(--success-line)" : "var(--warning-line)", "Arrival", payload[0].payload.onTime ? "On time" : "Late"],
                ]}
              />
            ) : null
          }
        />
        <ReferenceLine y={promised} stroke="var(--foreground)" strokeOpacity={0.45} strokeDasharray="4 4" label={{ value: `Promised ${promised} d`, position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 11 }} />
        <Line dataKey="std" type="monotone" connectNulls stroke="var(--info-line)" strokeWidth={2} dot={{ r: 3, fill: "var(--info-line)" }} activeDot={{ r: 5 }} isAnimationActive={false} />
        <Line dataKey="rushDays" stroke="none" dot={{ r: 3.5, fill: "var(--surface)", stroke: "var(--planned-line)", strokeWidth: 1.6 }} activeDot={{ r: 5, fill: "var(--planned-line)" }} isAnimationActive={false} />
      </LineChart>
    </ResponsiveContainer>
  )
}

"use client"

import { useMemo } from "react"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { Heatmap } from "@/components/system/charts"
import { EntityLink } from "@/components/system/entity"
import { VolumeOnTimeChart } from "@/components/charts/trend-charts"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { deliveryHeatmap, periodStats } from "@/lib/data/selectors/metrics"
import { avgDeliveryHoursFor, breakdown } from "@/lib/data/selectors/reports"
import { ON_TIME_TARGET } from "@/lib/domain/thresholds"
import { DAY } from "@/lib/data/time"
import type { ServiceLevel } from "@/lib/domain/types"
import { SERVICE_LABEL } from "@/features/orders/orders-view"
import { ChartCard, type Column } from "./chart-card"
import { isoDay } from "./period"
import { BarList, TrendChart } from "./charts"
import { Note, ReportGrid, dayLabel, ptDelta, relDelta, withPrevious, type TabProps } from "./shared"

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export const DEF = {
  onTime: "On-time rate = shipments delivered within the promised window ÷ shipments delivered, in the period.",
  deliveries: "Stops completed with proof of delivery in the period (failed attempts excluded).",
  failedRate: "Failed delivery rate = failed attempts ÷ delivery attempts, in the period.",
  avgTime: "Average delivery time = mean of order created → proof of delivery, in hours, over orders delivered in the period.",
  heatmap: "Delivered stops counted by weekday and hour of proof of delivery, in network time.",
}

export function DeliveryTab({ rp }: TabProps) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { p, compare } = rp
  const cur = useMemo(() => periodStats(db, now, p.days, p.offsetDays), [db, now, p.days, p.offsetDays])
  const prev = useMemo(() => periodStats(db, now, p.days, p.offsetDays + p.days), [db, now, p.days, p.offsetDays])
  const avg = useMemo(() => avgDeliveryHoursFor(db, now, p.from, p.end + DAY, p.live, p.days), [db, now, p])
  const avgPrev = useMemo(() => avgDeliveryHoursFor(db, now, p.prevFrom, p.prevEnd + DAY, false, p.days), [db, now, p])
  const heatDays = Math.min(75, p.days + p.offsetDays)
  const heat = useMemo(() => deliveryHeatmap(db, now, heatDays), [db, now, heatDays])
  const byWh = useMemo(() => breakdown(db, now, p.from, p.end, "warehouse"), [db, now, p.from, p.end])
  const bySvc = useMemo(() => breakdown(db, now, p.from, p.end, "service"), [db, now, p.from, p.end])

  const pairs = withPrevious(cur.rows, prev.rows, p)
  const rate = (d: { deliveries: number; onTime: number } | null) => (d && d.deliveries ? d.onTime / d.deliveries : null)
  const trend = pairs.map(({ cur: c, prev: q }) => ({ x: c.day, y: rate(c), prev: compare ? rate(q) : undefined, deliveries: c.deliveries, onTime: c.onTime }))
  const x = dayLabel(f)
  const trendCols: Array<Column<(typeof trend)[number]>> = [
    { key: "day", label: "Day", cell: (r) => f.date(r.x), csv: (r) => isoDay(r.x, db.tz) },
    { key: "del", label: "Delivered", align: "end", cell: (r) => f.number(r.deliveries), csv: (r) => r.deliveries },
    { key: "ot", label: "On time", align: "end", cell: (r) => f.number(r.onTime), csv: (r) => r.onTime },
    { key: "rate", label: "On-time rate", align: "end", cell: (r) => (r.y === null ? "—" : f.percent(r.y)), csv: (r) => (r.y === null ? "" : r.y.toFixed(4)) },
    ...(compare ? [{ key: "prev", label: "Previous period", align: "end" as const, cell: (r: (typeof trend)[number]) => (r.prev == null ? "—" : f.percent(r.prev)), csv: (r: (typeof trend)[number]) => (r.prev == null ? "" : r.prev.toFixed(4)) }] : []),
  ]

  const volume = cur.rows.map((d) => ({ day: d.day, deliveries: d.deliveries, onTime: d.deliveries ? d.onTime / d.deliveries : 1, note: d.deliveries && d.onTime / d.deliveries < 0.85 ? "Storm delays" : undefined }))
  const heatRows = heat.flatMap((row, wd) => row.map((v, h) => ({ wd, h, v })))
  const whName = (code: string) => db.warehouses.find((w) => w.code === code)?.name ?? code
  const groupCols = (label: string, name: (k: string) => React.ReactNode, csvName: (k: string) => string): Array<Column<(typeof byWh)[number]>> => [
    { key: "k", label, cell: (r) => name(r.key), csv: (r) => csvName(r.key) },
    { key: "del", label: "Delivered", align: "end", cell: (r) => f.number(r.deliveries), csv: (r) => r.deliveries },
    { key: "rate", label: "On-time rate", align: "end", cell: (r) => f.percent(r.onTimeRate), csv: (r) => r.onTimeRate.toFixed(4) },
    { key: "fail", label: "Failed rate", align: "end", cell: (r) => f.percent(r.failedRate), csv: (r) => r.failedRate.toFixed(4) },
  ]
  const svcOrder: ServiceLevel[] = ["same_day", "next_day", "scheduled", "standard"]
  const svcRows = svcOrder.map((s) => bySvc.find((g) => g.key === s)).filter((g): g is (typeof bySvc)[number] => !!g)
  const whRows = byWh.slice().sort((a, b) => b.deliveries - a.deliveries)

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <KpiRow>
        <KpiTile label="On-time rate" value={cur.onTimeRate} format={(v) => f.percent(v)} tone={cur.onTimeRate >= ON_TIME_TARGET ? "success" : "warning"} delta={ptDelta(cur.onTimeRate, prev.onTimeRate, rp, "up", prev.deliveries > 0)} definition={DEF.onTime} footnote={<span className="num">target {f.percent0(ON_TIME_TARGET)}</span>} />
        <KpiTile label="Deliveries" value={cur.deliveries} format={(v) => f.number(Math.round(v))} delta={relDelta(cur.deliveries, prev.deliveries, rp, f)} spark={cur.rows.map((d) => d.deliveries)} definition={DEF.deliveries} />
        <KpiTile label="Failed delivery rate" value={cur.failedRate} format={(v) => f.percent(v)} tone={cur.failedRate > 0.04 ? "warning" : "default"} delta={ptDelta(cur.failedRate, prev.failedRate, rp, "down", prev.deliveries > 0)} definition={DEF.failedRate} footnote={<span className="num">{f.number(cur.failed)} failed</span>} />
        <KpiTile label="Avg delivery time" value={avg} format={(v) => f.number1(v)} unit="h" delta={avgPrev ? { value: avg - avgPrev, format: (v) => `${f.number1(v)} h`, goodWhen: "down", title: `vs previous period (${rp.prevLabel})` } : undefined} definition={DEF.avgTime} />
      </KpiRow>
      {compare && p.partialPrev && <Note>The previous period starts before the demo&apos;s history, so its first days have no data and count changes are hidden.</Note>}

      <ChartCard title="On-time rate" description={`Daily · ${rp.label}${compare ? ` vs ${rp.prevLabel}` : ""}`} definition={DEF.onTime} columns={trendCols} rows={trend} csvName="on-time-rate" height={280}>
        <TrendChart data={trend} format={(v) => f.percent(v)} axisFormat={(v) => `${Math.round(v * 100)}%`} xFormat={x} label="On-time rate" percent target={ON_TIME_TARGET} targetLabel={`${f.percent0(ON_TIME_TARGET)} target`} />
      </ChartCard>

      <ReportGrid>
        <ChartCard
          title="Volume vs on-time"
          description="Bars are deliveries, the line is the on-time rate"
          definition={`${DEF.deliveries} ${DEF.onTime}`}
          columns={[
            { key: "day", label: "Day", cell: (r) => f.date(r.day), csv: (r) => isoDay(r.day, db.tz) },
            { key: "del", label: "Delivered", align: "end", cell: (r) => f.number(r.deliveries), csv: (r) => r.deliveries },
            { key: "ot", label: "On-time rate", align: "end", cell: (r) => f.percent(r.onTime), csv: (r) => r.onTime.toFixed(4) },
          ]}
          rows={volume}
          csvName="volume-vs-on-time"
          height={260}
        >
          <VolumeOnTimeChart data={volume} target={ON_TIME_TARGET} />
        </ChartCard>
        <ChartCard
          title="Deliveries by hour"
          description={`Weekday × hour · last ${heatDays} days to today`}
          definition={DEF.heatmap}
          columns={[
            { key: "wd", label: "Weekday", cell: (r) => WEEKDAYS[r.wd], csv: (r) => WEEKDAYS[r.wd] },
            { key: "h", label: "Hour", align: "end", cell: (r) => `${String(r.h).padStart(2, "0")}:00`, csv: (r) => r.h },
            { key: "v", label: "Deliveries", align: "end", cell: (r) => f.number(r.v), csv: (r) => r.v },
          ]}
          rows={heatRows}
          csvName="deliveries-by-hour"
          height="auto"
        >
          <Heatmap grid={heat} rowLabels={WEEKDAYS} colLabel={(c) => `${String(c).padStart(2, "0")}h`} format={(v) => f.number(v)} />
        </ChartCard>
      </ReportGrid>

      <ReportGrid>
        <ChartCard title="On-time by warehouse" description={rp.label} definition={DEF.onTime} columns={groupCols("Warehouse", (k) => <EntityLink type="warehouse" id={k}>{whName(k)}</EntityLink>, whName)} rows={whRows} csvName="on-time-by-warehouse" height="auto">
          <BarList
            min={0.7}
            max={1}
            target={ON_TIME_TARGET}
            targetLabel={`${f.percent0(ON_TIME_TARGET)} target · bars start at 70%`}
            items={whRows.map((g) => ({
              key: g.key,
              label: <EntityLink type="warehouse" id={g.key}>{whName(g.key)}</EntityLink>,
              value: g.onTimeRate,
              display: f.percent(g.onTimeRate),
              sub: `${f.number(g.deliveries)} delivered`,
              color: g.onTimeRate >= ON_TIME_TARGET ? "var(--success-line)" : "var(--warning-line)",
            }))}
          />
        </ChartCard>
        <ChartCard title="On-time by service level" description={rp.label} definition={DEF.onTime} columns={groupCols("Service", (k) => SERVICE_LABEL[k as ServiceLevel], (k) => SERVICE_LABEL[k as ServiceLevel])} rows={svcRows} csvName="on-time-by-service" height="auto">
          <BarList
            min={0.7}
            max={1}
            target={ON_TIME_TARGET}
            targetLabel={`${f.percent0(ON_TIME_TARGET)} target · bars start at 70%`}
            items={svcRows.map((g) => ({
              key: g.key,
              label: SERVICE_LABEL[g.key as ServiceLevel],
              value: g.onTimeRate,
              display: f.percent(g.onTimeRate),
              sub: `${f.number(g.deliveries)} delivered`,
              color: g.onTimeRate >= ON_TIME_TARGET ? "var(--success-line)" : "var(--warning-line)",
            }))}
          />
        </ChartCard>
      </ReportGrid>
    </div>
  )
}

"use client"

import { useMemo } from "react"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { VehicleGlyph, VEHICLE_TYPE_LABEL } from "@/components/system/vehicle-glyph"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { fleetKpis } from "@/lib/data/selectors/ops"
import { breakdown, fleetDays, hoursByVehicleType, type FleetDay } from "@/lib/data/selectors/reports"
import type { VehicleType } from "@/lib/domain/types"
import { ChartCard, type Column } from "./chart-card"
import { BarList, TrendChart, type TrendPoint } from "./charts"
import { isoDay } from "./period"
import { ReportGrid, dayLabel, ptDelta, relDelta, withPrevious, type TabProps } from "./shared"

const DEF = {
  hours: "Vehicle-hours = Σ time on route (departure → return) across every route in the period.",
  perHour: "Deliveries per vehicle-hour = stops delivered ÷ vehicle-hours on route.",
  distance: "Distance per stop = road distance of the period's routes ÷ delivery attempts.",
  utilisation: "Fleet utilisation = vehicles with a dispatched route ÷ vehicles not out of service, summed over the period's days — the same rule as Operations and Vehicles.",
  stops: "Stops per route = delivery attempts ÷ routes run, per day.",
  type: "Vehicle-hours and deliveries per vehicle type in the period.",
}

const sum = (rows: FleetDay[], k: keyof FleetDay) => rows.reduce((a, r) => a + r[k], 0)

export function FleetTab({ rp }: TabProps) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const { p, compare } = rp
  const cur = useMemo(() => fleetDays(db, now, p.from, p.end), [db, now, p.from, p.end])
  const prev = useMemo(() => fleetDays(db, now, p.prevFrom, p.prevEnd), [db, now, p.prevFrom, p.prevEnd])
  const today = useMemo(() => fleetKpis(db, now), [db, now])
  const byType = useMemo(() => {
    const hours = hoursByVehicleType(db, now, p.from, p.end)
    const del = breakdown(db, now, p.from, p.end, "vehicleType")
    return (["truck", "van", "reefer", "bike"] as VehicleType[]).map((t) => {
      const h = hours.get(t)
      const d = del.find((g) => g.key === t)
      return { type: t, hours: h?.hours ?? 0, routes: h?.routes ?? 0, vehicles: h?.vehicles.size ?? 0, deliveries: d?.deliveries ?? 0, perHour: h?.hours ? (d?.deliveries ?? 0) / h.hours : 0 }
    })
  }, [db, now, p.from, p.end])

  const t = { hours: sum(cur, "vehicleHours"), del: sum(cur, "deliveries"), att: sum(cur, "attempts"), dist: sum(cur, "distanceM"), routes: sum(cur, "routes"), avail: sum(cur, "available") }
  const q = { hours: sum(prev, "vehicleHours"), del: sum(prev, "deliveries"), att: sum(prev, "attempts"), dist: sum(prev, "distanceM"), routes: sum(prev, "routes"), avail: sum(prev, "available") }
  const perHour = t.hours ? t.del / t.hours : 0
  const perHourPrev = q.hours ? q.del / q.hours : 0
  const perStop = t.att ? t.dist / t.att : 0
  const perStopPrev = q.att ? q.dist / q.att : 0
  const util = t.avail ? Math.min(1, t.routes / t.avail) : 0
  const utilPrev = q.avail ? Math.min(1, q.routes / q.avail) : 0
  const pairs = withPrevious(cur, prev, p)
  const series = (val: (d: FleetDay) => number | null) => pairs.map(({ cur: c, prev: pr }) => ({ x: c.day, y: val(c), prev: compare ? (pr ? val(pr) : null) : undefined }))
  const hoursSeries = series((d) => d.vehicleHours)
  const perHourSeries = series((d) => (d.vehicleHours ? d.deliveries / d.vehicleHours : null))
  const utilSeries = series((d) => (d.available ? Math.min(1, d.routes / d.available) : null))
  const stopsSeries = series((d) => (d.routes ? d.attempts / d.routes : null))
  const x = dayLabel(f)
  const iso = (ms: number) => isoDay(ms, db.tz)
  const cols = (label: string, fmt: (v: number) => string, csv: (v: number) => string | number): Array<Column<TrendPoint>> => [
    { key: "day", label: "Day", cell: (r) => f.date(r.x), csv: (r) => iso(r.x) },
    { key: "v", label, align: "end", cell: (r) => (r.y === null ? "—" : fmt(r.y)), csv: (r) => (r.y === null ? "" : csv(r.y)) },
    ...(compare ? [{ key: "prev", label: "Previous period", align: "end" as const, cell: (r: TrendPoint) => (r.prev == null ? "—" : fmt(r.prev)), csv: (r: TrendPoint) => (r.prev == null ? "" : csv(r.prev)) }] : []),
  ]
  const hrs = (v: number) => `${f.number1(v)} h`

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <KpiRow>
        <KpiTile label="Vehicle-hours" value={t.hours} format={(v) => f.number(Math.round(v))} unit="h" delta={relDelta(t.hours, q.hours, rp, f)} spark={cur.map((d) => d.vehicleHours)} definition={DEF.hours} footnote={<span className="num">{f.number(sum(cur, "routes"))} routes</span>} />
        <KpiTile label="Deliveries per vehicle-hour" value={perHour} format={(v) => f.number1(v)} delta={relDelta(perHour, perHourPrev, rp, f)} definition={DEF.perHour} />
        <KpiTile label="Distance per stop" value={perStop} format={(v) => f.distance(v)} delta={relDelta(perStop, perStopPrev, rp, f, "down")} definition={DEF.distance} />
        <KpiTile label="Fleet utilisation" value={util} format={(v) => f.percent0(v)} delta={ptDelta(util, utilPrev, rp, "up", q.avail > 0 && q.routes > 0)} definition={DEF.utilisation} footnote={<span className="num">{f.percent0(today.utilisation)} dispatched today</span>} />
      </KpiRow>

      <ReportGrid>
        <ChartCard title="Vehicle-hours on route" description={`Daily · ${rp.label}`} definition={DEF.hours} columns={cols("Vehicle-hours", hrs, (v) => v.toFixed(2))} rows={hoursSeries} csvName="vehicle-hours" height={240}>
          <TrendChart data={hoursSeries} kind="bar" color="var(--info-line)" format={hrs} axisFormat={(v) => f.number(Math.round(v))} xFormat={x} label="Vehicle-hours" />
        </ChartCard>
        <ChartCard title="Deliveries per vehicle-hour" description={`Daily · ${rp.label}`} definition={DEF.perHour} columns={cols("Deliveries per vehicle-hour", (v) => f.number1(v), (v) => v.toFixed(3))} rows={perHourSeries} csvName="deliveries-per-vehicle-hour" height={240}>
          <TrendChart data={perHourSeries} format={(v) => f.number1(v)} xFormat={x} label="Deliveries per vehicle-hour" />
        </ChartCard>
      </ReportGrid>

      <ReportGrid>
        <ChartCard title="Fleet utilisation" description={`Vehicles dispatched ÷ vehicles available · ${rp.label}`} definition={DEF.utilisation} columns={cols("Utilisation", (v) => f.percent(v), (v) => v.toFixed(4))} rows={utilSeries} csvName="fleet-utilisation" height={240}>
          <TrendChart data={utilSeries} kind="area" color="var(--planned-line)" format={(v) => f.percent(v)} axisFormat={(v) => `${Math.round(v * 100)}%`} xFormat={x} label="Utilisation" percent percentFromZero />
        </ChartCard>
        <ChartCard title="Stops per route" description={`Daily · ${rp.label}`} definition={DEF.stops} columns={cols("Stops per route", (v) => f.number1(v), (v) => v.toFixed(2))} rows={stopsSeries} csvName="stops-per-route" height={240}>
          <TrendChart data={stopsSeries} format={(v) => f.number1(v)} xFormat={x} label="Stops per route" color="var(--success-line)" />
        </ChartCard>
      </ReportGrid>

      <ChartCard
        title="By vehicle type"
        description={rp.label}
        definition={DEF.type}
        columns={[
          { key: "t", label: "Type", cell: (r) => VEHICLE_TYPE_LABEL[r.type], csv: (r) => VEHICLE_TYPE_LABEL[r.type] },
          { key: "v", label: "Vehicles", align: "end", cell: (r) => f.number(r.vehicles), csv: (r) => r.vehicles },
          { key: "r", label: "Routes", align: "end", cell: (r) => f.number(r.routes), csv: (r) => r.routes },
          { key: "h", label: "Vehicle-hours", align: "end", cell: (r) => hrs(r.hours), csv: (r) => r.hours.toFixed(2) },
          { key: "d", label: "Deliveries", align: "end", cell: (r) => f.number(r.deliveries), csv: (r) => r.deliveries },
          { key: "ph", label: "Per vehicle-hour", align: "end", cell: (r) => f.number1(r.perHour), csv: (r) => r.perHour.toFixed(3) },
        ]}
        rows={byType}
        csvName="fleet-by-vehicle-type"
        height="auto"
      >
        <BarList
          items={byType.map((r) => ({
            key: r.type,
            label: (
              <span className="inline-flex items-center gap-2">
                <VehicleGlyph type={r.type} className="size-4 text-muted-foreground" /> {VEHICLE_TYPE_LABEL[r.type]}
                <span className="num text-[12px] text-faint-foreground">{r.vehicles} vehicles</span>
              </span>
            ),
            value: r.hours,
            display: hrs(r.hours),
            sub: `${f.number1(r.perHour)} deliveries / h`,
            color: "var(--info-line)",
          }))}
        />
      </ChartCard>
    </div>
  )
}

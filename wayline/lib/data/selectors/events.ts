/**
 * The live event stream, derived from the time-based plan: departures, deliveries, failed attempts, delays,
 * returns, dock arrivals and temperature alarms that happened between two moments. The ticker, notifications,
 * toasts and aria-live announcements all read this, so they never disagree with the map.
 */
import type { DB } from "@/lib/data/db-types"
import type { Family } from "@/lib/domain/status"
import type { EntityType } from "@/lib/domain/types"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { MINUTE } from "@/lib/data/time"
import { ix_, routeLive } from "./ops"

export interface LiveEvent {
  id: string
  at: number
  family: Family
  kind: "departed" | "delivered" | "failed" | "delay" | "returned" | "dock" | "temperature" | "at_risk"
  title: string
  detail: string
  entity: { type: EntityType; id: string }
  vehicle?: string
}

export function eventsBetween(db: DB, from: number, to: number): LiveEvent[] {
  const ix = ix_(db, to)
  const out: LiveEvent[] = []
  for (const r of ix.todayRoutes) {
    const rl = routeLive(db, r, to)
    const wh = WAREHOUSE_BY_CODE.get(r.warehouse)!
    if (r.departAt > from && r.departAt <= to)
      out.push({ id: `dep-${r.id}`, at: r.departAt, family: "info", kind: "departed", title: `${r.vehicle} departed ${wh.short}`, detail: `${r.stops.length} stops · ${ix.driver.get(r.driver)?.name ?? ""}`, entity: { type: "route", id: r.id }, vehicle: r.vehicle })
    for (const s of rl.stops) {
      if ((s.state === "done" || s.state === "failed") && s.leaveAt > from && s.leaveAt <= to) {
        const site = SITE_BY_ID.get(s.site)!
        const client = ix.client.get(ix.order.get(s.order)?.client ?? "")?.name ?? ""
        out.push(
          s.state === "failed"
            ? { id: `fail-${s.shipment}`, at: s.leaveAt, family: "critical", kind: "failed", title: `Failed delivery · ${s.shipment}`, detail: `${client} — ${site.area}`, entity: { type: "shipment", id: s.shipment }, vehicle: r.vehicle }
            : { id: `del-${s.shipment}`, at: s.leaveAt, family: s.late ? "warning" : "success", kind: "delivered", title: `${s.shipment} delivered${s.late ? " late" : ""}`, detail: `${client} — ${site.area}`, entity: { type: "shipment", id: s.shipment }, vehicle: r.vehicle },
        )
      }
    }
    for (const d of r.delays)
      if (d.at > from && d.at <= to)
        out.push({ id: `dly-${r.id}-${d.at}`, at: d.at, family: "warning", kind: "delay", title: `${r.vehicle} slowed — ${d.cause.toLowerCase()}`, detail: `${d.road} · about +${d.minutes} min`, entity: { type: "vehicle", id: r.vehicle }, vehicle: r.vehicle })
    if (r.returnToBase && rl.status === "completed") {
      const back = r.endAt + rl.projectedMin * MINUTE
      if (back > from && back <= to) out.push({ id: `ret-${r.id}`, at: back, family: "neutral", kind: "returned", title: `${r.vehicle} back at ${wh.short}`, detail: `Route ${r.id} completed`, entity: { type: "route", id: r.id }, vehicle: r.vehicle })
    }
  }
  for (const a of db.docks) {
    if (a.kind !== "inbound" || a.arrivalOffset === null) continue
    const at = a.at + a.arrivalOffset * MINUTE
    if (at > from && at <= to)
      out.push({ id: `dock-${a.id}`, at, family: a.arrivalOffset > 15 ? "warning" : "info", kind: "dock", title: `${a.carrier} at ${WAREHOUSE_BY_CODE.get(a.warehouse)!.short} door ${a.dock}`, detail: `${a.ref.id}${a.arrivalOffset > 15 ? ` · ${a.arrivalOffset} min late` : ""}`, entity: { type: a.ref.type === "po" ? "po" : "route", id: a.ref.id } })
  }
  for (const t of db.temps) {
    const v = ix.vehicle.get(t.vehicle)
    if (!v?.tempRange) continue
    for (let i = 1; i < t.readings.length; i++) {
      const at = t.start + i * 5 * MINUTE
      if (at <= from || at > to) continue
      const out1 = t.readings[i] > v.tempRange[1] || t.readings[i] < v.tempRange[0]
      const out0 = t.readings[i - 1] > v.tempRange[1] || t.readings[i - 1] < v.tempRange[0]
      if (out1 && !out0) out.push({ id: `tmp-${t.vehicle}-${i}`, at, family: "critical", kind: "temperature", title: `${t.vehicle} temperature ${t.readings[i].toFixed(1)} °C`, detail: `Above the ${v.tempRange[0]}–${v.tempRange[1]} °C range`, entity: { type: "vehicle", id: t.vehicle }, vehicle: t.vehicle })
    }
  }
  return out.sort((a, b) => b.at - a.at)
}

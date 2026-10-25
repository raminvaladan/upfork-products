/**
 * A shipment's full story — routine scans derived from its route (created, loaded, departed, arrived, delivered)
 * merged with stored exceptional events — plus its proof of delivery and customer notification log.
 */
import type { DB } from "@/lib/data/db-types"
import type { LngLat, ProofOfDelivery, Shipment, ShipmentEvent } from "@/lib/domain/types"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { hashString } from "@/lib/data/seed/rng"
import { MINUTE } from "@/lib/data/time"
import { ix_, shipmentLive } from "./ops"

export interface TimelineEvent extends ShipmentEvent {
  future?: boolean
}

export function shipmentTimeline(db: DB, s: Shipment, now: number): TimelineEvent[] {
  const ix = ix_(db, now)
  const o = ix.order.get(s.order)
  const live = shipmentLive(db, s, now)
  const out: TimelineEvent[] = [{ at: s.createdAt, type: "created", label: "Shipment created", actor: "system" }]
  const loc = ix.stopOf.get(s.id)
  if (loc) {
    const r = loc.route
    const wh = WAREHOUSE_BY_CODE.get(r.warehouse)!
    const site = SITE_BY_ID.get(loc.route.stops[loc.index].site)!
    const load = r.departAt - 40 * MINUTE
    if (load <= now) out.push({ at: load, type: "picked_up", label: `Loaded on ${r.vehicle} at ${wh.name}`, lngLat: wh.lngLat, actor: r.driver })
    else out.push({ at: load, type: "picked_up", label: `Loading at ${wh.name}`, lngLat: wh.lngLat, actor: r.driver, future: true })
    if (r.departAt <= now) out.push({ at: r.departAt, type: "departed", label: `Out for delivery on ${r.vehicle}`, lngLat: wh.lngLat, actor: r.driver })
    else out.push({ at: r.departAt, type: "departed", label: `Departs on ${r.vehicle}`, actor: r.driver, future: true })
    const stop = live.stop
    if (stop) {
      if (stop.state === "done" || stop.state === "failed" || stop.state === "serving") out.push({ at: stop.arriveAt, type: "arrived", label: `Arrived at ${site.street}`, lngLat: site.lngLat, actor: r.driver })
      if (stop.state === "done") out.push({ at: s.pod?.at ?? stop.leaveAt, type: "delivered", label: `Delivered — signed by ${podFor(db, s, now)?.recipient ?? "recipient"}`, lngLat: site.lngLat, actor: r.driver })
      if (stop.state === "next" || stop.state === "pending") out.push({ at: stop.arriveAt, type: "arrived", label: `Estimated arrival at ${site.street}`, lngLat: site.lngLat, actor: r.driver, future: true })
    }
    // Delay notices that went out.
    for (const d of r.delays) if (d.at <= now && stop && d.at < stop.arriveAt) out.push({ at: d.at + 4 * MINUTE, type: "delay", label: `Running late — ${d.cause.toLowerCase()} on ${d.road}`, actor: "system" })
  }
  for (const e of s.events) if (!out.some((x) => x.type === e.type && Math.abs(x.at - e.at) < 60_000)) out.push(e)
  if (o && o.windowFrom > now && !loc) out.push({ at: o.windowFrom, type: "arrived", label: "Promised window opens", actor: "system", future: true })
  return out.sort((a, b) => a.at - b.at)
}

const FIRST = ["J.", "M.", "A.", "R.", "S.", "T.", "K.", "L.", "D.", "C."]
const LAST = ["Alvarez", "Brown", "Chen", "Diaz", "Evans", "Fox", "Garcia", "Hughes", "Ito", "Jones", "Khan", "Lopez", "Miller", "Nash", "Ortiz", "Patel", "Reyes", "Smith", "Torres", "Wong"]

/** Stored POD, or a deterministic one for stops completed by the live simulation. */
export function podFor(db: DB, s: Shipment, now: number): ProofOfDelivery | null {
  if (s.pod) return s.pod
  const live = shipmentLive(db, s, now)
  if (live.status !== "delivered" || !live.stop) return null
  const h = hashString(s.id)
  const site = SITE_BY_ID.get(live.stop.site)!
  return {
    at: live.deliveredAt ?? live.stop.leaveAt,
    recipient: `${FIRST[h % FIRST.length]} ${LAST[(h >> 4) % LAST.length]}`,
    photos: 1 + (h % 3),
    signed: h % 10 !== 0,
    lngLat: [site.lngLat[0] + ((h % 7) - 3) * 0.00004, site.lngLat[1] + (((h >> 3) % 7) - 3) * 0.00003] as LngLat,
    note: h % 9 === 0 ? "Left with front desk." : "",
  }
}

export interface Notice {
  at: number
  channel: "SMS" | "Email"
  label: string
}

/** Customer notifications log (what the recipient was sent). */
export function notifications(db: DB, s: Shipment, now: number): Notice[] {
  const out: Notice[] = []
  for (const e of shipmentTimeline(db, s, now)) {
    if (e.future) continue
    if (e.type === "created") out.push({ at: e.at + 2 * MINUTE, channel: "Email", label: "Order confirmed with tracking link" })
    if (e.type === "departed") out.push({ at: e.at + MINUTE, channel: "SMS", label: "Out for delivery today" })
    if (e.type === "delay") out.push({ at: e.at, channel: "SMS", label: "Delay notice with new ETA" })
    if (e.type === "delivered") out.push({ at: e.at + MINUTE, channel: "Email", label: "Delivered — proof of delivery attached" })
    if (e.type === "failed") out.push({ at: e.at + 2 * MINUTE, channel: "SMS", label: "Missed you — reschedule link" })
    if (e.type === "rescheduled") out.push({ at: e.at, channel: "Email", label: "New delivery date confirmed" })
  }
  return out.sort((a, b) => b.at - a.at)
}

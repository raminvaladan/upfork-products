/**
 * Live operational state: routes, stops, shipments, orders, vehicles and drivers at a given time.
 * Pure functions of (DB, now). Every screen reads status through these, so a vehicle is "Delayed" on the map,
 * in the fleet table, on its detail page and in Exceptions at the same moment.
 */
import type { DB } from "@/lib/data/db-types"
import { indexes, type Indexes } from "@/lib/data/indexes"
import { momentAt, stopTimes, type RouteMoment } from "@/lib/data/sim/timeline"
import { dayStart, MINUTE, HOUR, localMinutes, zoned } from "@/lib/data/time"
import type { Driver, Order, Route, Shipment, Vehicle, ComplianceDocument } from "@/lib/domain/types"
import type { DriverStatus, OrderStatus, RouteStatus, ShipmentStatus, VehicleStatus, DocStatus } from "@/lib/domain/status"
import { DELAY_MINUTES, LOADING_WINDOW_MIN, docStatus } from "@/lib/domain/thresholds"

export type StopState = "done" | "failed" | "serving" | "next" | "pending"

export interface StopLive {
  index: number
  site: string
  shipment: string
  order: string
  state: StopState
  /** Arrival time: actual for visited stops, ETA for the rest. */
  arriveAt: number
  leaveAt: number
  plannedAt: number
  windowFrom: number
  windowTo: number
  /** ETA past the promised window (future stops). */
  atRisk: boolean
  /** Arrived after the window closed (visited stops). */
  late: boolean
  /** Minutes past the window (positive) or slack before it closes (negative). */
  slackMin: number
}

export interface RouteLive {
  route: Route
  moment: RouteMoment
  status: RouteStatus
  stops: StopLive[]
  done: number
  total: number
  next: StopLive | null
  atRisk: number
  delayMin: number
  projectedMin: number
  endEta: number
  departed: boolean
}

const routeCache = new WeakMap<Route, { now: number; v: RouteLive }>()

export function routeLive(db: DB, route: Route, now: number): RouteLive {
  const hit = routeCache.get(route)
  if (hit && hit.now === now) return hit.v
  const ix = ix_(db, now)
  const tl = ix.timeline(route)
  const historic = route.stops.length > 0 && route.stops.every((s) => s.outcome !== null && s.doneAt !== null) && route.endAt < now
  const moment = momentAt(route, tl, now)
  const stops: StopLive[] = route.stops.map((s, i) => {
    if (historic || (s.doneAt !== null && s.outcome !== null && s.doneAt <= now)) {
      const at = s.doneAt ?? s.plannedAt
      return {
        index: i,
        site: s.site,
        shipment: s.shipment,
        order: s.order,
        state: s.outcome === "failed" ? "failed" : "done",
        arriveAt: at - s.serviceMin * MINUTE * 0.7,
        leaveAt: at,
        plannedAt: s.plannedAt,
        windowFrom: s.windowFrom,
        windowTo: s.windowTo,
        atRisk: false,
        late: at > s.windowTo,
        slackMin: Math.round((at - s.windowTo) / MINUTE),
      }
    }
    const t = stopTimes(route, i, now)
    let state: StopState
    if (route.status === "cancelled") state = "pending"
    else if (moment.done > i || moment.phase === "done") state = s.outcome === "failed" ? "failed" : "done"
    else if ((moment.phase === "dwell" || moment.phase === "break") && moment.stop === i) state = moment.phase === "break" ? "done" : "serving"
    else state = "pending"
    const visited = state === "done" || state === "failed" || state === "serving"
    return {
      index: i,
      site: s.site,
      shipment: s.shipment,
      order: s.order,
      state,
      arriveAt: t.arrive,
      leaveAt: t.leave,
      plannedAt: s.plannedAt,
      windowFrom: s.windowFrom,
      windowTo: s.windowTo,
      atRisk: !visited && t.eta > s.windowTo,
      late: visited && t.arrive > s.windowTo,
      slackMin: Math.round((t.eta - s.windowTo) / MINUTE),
    }
  })
  const next = stops.find((s) => s.state === "pending") ?? null
  if (next && route.status !== "draft" && route.status !== "planned" && route.status !== "cancelled") next.state = "next"
  const done = stops.filter((s) => s.state === "done" || s.state === "failed").length
  let status: RouteStatus = route.status
  if (status === "dispatched" || status === "ready") {
    if (moment.phase === "done" || (done === stops.length && stops.length > 0 && moment.phase !== "drive")) status = "completed"
    else if (moment.phase !== "before") status = "dispatched"
  }
  const lastLeave = stops.length ? stops[stops.length - 1].leaveAt : route.departAt
  const v: RouteLive = {
    route,
    moment,
    status,
    stops,
    done,
    total: stops.length,
    next,
    atRisk: stops.filter((s) => s.atRisk).length,
    delayMin: Math.round(moment.delayMin),
    projectedMin: Math.round(moment.projectedMin),
    endEta: route.returnToBase ? route.endAt + moment.projectedMin * MINUTE : lastLeave,
    departed: moment.phase !== "before" || historic,
  }
  routeCache.set(route, { now, v })
  return v
}

let lastIx: { db: DB; day: number; ix: Indexes } | null = null
/** Indexes for the day containing `now` (cached). */
export function ix_(db: DB, now: number): Indexes {
  const day = dayStart(now, db.tz)
  if (lastIx && lastIx.db === db && lastIx.day === day) return lastIx.ix
  const ix = indexes(db, day)
  lastIx = { db, day, ix }
  return ix
}

// ── Shipments & orders ─────────────────────────────────────────────────────────────────────────────────────
export interface ShipmentLive {
  status: ShipmentStatus
  delayed: boolean
  route: Route | null
  stop: StopLive | null
  eta: number | null
  deliveredAt: number | null
}

export function shipmentLive(db: DB, s: Shipment, now: number): ShipmentLive {
  const ix = ix_(db, now)
  if (s.status === "cancelled" || s.status === "returned") return { status: s.status, delayed: false, route: null, stop: null, eta: null, deliveredAt: null }
  const loc = ix.stopOf.get(s.id)
  if (!loc) return { status: s.status === "delivered" ? "delivered" : "scheduled", delayed: false, route: null, stop: null, eta: null, deliveredAt: s.pod?.at ?? null }
  const rl = routeLive(db, loc.route, now)
  const stop = rl.stops[loc.index]
  if (s.pod && s.pod.at <= now) return { status: "delivered", delayed: false, route: loc.route, stop, eta: null, deliveredAt: s.pod.at }
  if (stop.state === "done") return { status: "delivered", delayed: false, route: loc.route, stop, eta: null, deliveredAt: stop.leaveAt }
  if (stop.state === "failed") return { status: "failed", delayed: false, route: loc.route, stop, eta: null, deliveredAt: null }
  if (!rl.departed || rl.status === "planned" || rl.status === "draft") {
    const loading = loc.route.departAt - now <= 60 * MINUTE && loc.route.departAt > now
    return { status: loading ? "picked_up" : "scheduled", delayed: false, route: loc.route, stop, eta: stop.arriveAt, deliveredAt: null }
  }
  return { status: "out_for_delivery", delayed: stop.atRisk, route: loc.route, stop, eta: stop.arriveAt, deliveredAt: null }
}

export function orderStatus(db: DB, o: Order, now: number): OrderStatus {
  if (o.status !== "in_fulfilment" && o.status !== "completed" && o.status !== "ready") return o.status
  const ships = ix_(db, now).shipmentsByOrder.get(o.id)
  if (!ships || !ships.length) return o.status === "completed" ? "completed" : o.status
  let delivered = 0
  let moving = false
  for (const s of ships) {
    const st = shipmentLive(db, s, now).status
    if (st === "delivered") delivered++
    else if (st === "out_for_delivery" || st === "failed" || st === "in_transit") moving = true
  }
  if (delivered === ships.length) return "completed"
  if (moving || delivered > 0) return "in_fulfilment"
  return o.status === "completed" ? "in_fulfilment" : o.status
}

export const orderGoods = (o: Order) => o.lines.reduce((a, l) => a + l.qty * l.price, 0)
export const orderTotal = (o: Order) => Math.round((orderGoods(o) + o.fee) * 100) / 100
export const orderWeight = (o: Order) => o.packages.reduce((a, p) => a + p.weightKg, 0)
export const orderUnits = (o: Order) => o.lines.reduce((a, l) => a + l.qty, 0)
export const orderPackages = (o: Order) => o.packages.reduce((a, p) => a + p.count, 0)

// ── Compliance ─────────────────────────────────────────────────────────────────────────────────────────────
export function docsState(docs: ComplianceDocument[], now: number): { worst: DocStatus; expired: ComplianceDocument[]; expiring: ComplianceDocument[] } {
  const expired = docs.filter((d) => docStatus(d.expiresAt, now) === "expired")
  const expiring = docs.filter((d) => docStatus(d.expiresAt, now) === "expiring")
  return { worst: expired.length ? "expired" : expiring.length ? "expiring" : "valid", expired, expiring }
}

// ── Vehicles ───────────────────────────────────────────────────────────────────────────────────────────────
export interface VehicleLive {
  status: VehicleStatus
  reason: string
  route: RouteLive | null
  driver: Driver | null
}

export function vehicleLive(db: DB, v: Vehicle, now: number): VehicleLive {
  const ix = ix_(db, now)
  const rt = ix.todayRouteByVehicle.get(v.id) ?? null
  const rl = rt ? routeLive(db, rt, now) : null
  const driver = rt ? ix.driver.get(rt.driver) ?? null : null
  if (v.outOfService && v.outOfService.since <= now) return { status: "out_of_service", reason: v.outOfService.reason, route: null, driver: null }
  const docs = docsState(v.docs, now)
  if (docs.expired.length && !(rl && rl.departed && rl.status === "dispatched"))
    return { status: "blocked", reason: `${docs.expired.map((d) => DOC_LABEL[d.kind]).join(", ")} expired`, route: rl, driver }
  const m = (ix.maintenanceByVehicle.get(v.id) ?? []).find((x) => x.startAt <= now && x.endAt > now && x.kind !== "inspection" && x.cost > 0)
  if (m && !(rl && rl.departed && rl.status === "dispatched")) return { status: "maintenance", reason: m.title, route: null, driver: null }
  if (rl) {
    if (rl.status === "dispatched" && rl.departed) {
      const delayed = rl.delayMin >= DELAY_MINUTES || rl.atRisk > 0
      return {
        status: delayed ? "delayed" : "on_route",
        reason: delayed ? (rl.delayMin >= 1 ? `${rl.delayMin} min behind plan` : `${rl.atRisk} stop${rl.atRisk === 1 ? "" : "s"} at risk`) : rl.next ? `Next stop ${rl.next.index + 1} of ${rl.total}` : "Returning to base",
        route: rl,
        driver,
      }
    }
    if (rl.status === "completed") return { status: "idle", reason: "Route completed", route: rl, driver }
    if (rt!.departAt - now <= LOADING_WINDOW_MIN * MINUTE) return { status: "loading", reason: `Departs in ${Math.max(1, Math.round((rt!.departAt - now) / MINUTE))} min`, route: rl, driver }
    return { status: "idle", reason: "Route later today", route: rl, driver }
  }
  return { status: "idle", reason: "No route today", route: null, driver: null }
}

export const DOC_LABEL: Record<ComplianceDocument["kind"], string> = {
  insurance: "Insurance",
  registration: "Registration",
  inspection: "Inspection",
  license: "Licence",
  medical: "Medical card",
  hazmat: "Hazmat permit",
}

// ── Drivers ────────────────────────────────────────────────────────────────────────────────────────────────
export interface DriverLive {
  status: DriverStatus
  reason: string
  route: RouteLive | null
  vehicle: Vehicle | null
}

export function driverLive(db: DB, d: Driver, now: number): DriverLive {
  const ix = ix_(db, now)
  const rt = ix.todayRouteByDriver.get(d.id) ?? null
  const rl = rt ? routeLive(db, rt, now) : null
  const vehicle = rt ? ix.vehicle.get(rt.vehicle) ?? null : null
  const docs = docsState(d.docs, now)
  if (docs.expired.length) return { status: "blocked", reason: `${docs.expired.map((x) => DOC_LABEL[x.kind]).join(", ")} expired`, route: null, vehicle: null }
  if (d.leave && d.leave.from <= now && d.leave.to > now) return { status: "on_leave", reason: d.leave.reason, route: null, vehicle: null }
  if (rl && rl.status === "dispatched" && rl.departed) {
    if (rl.moment.phase === "break") return { status: "on_break", reason: "Scheduled 30 min break", route: rl, vehicle }
    return { status: "on_duty", reason: `Driving ${rt!.vehicle}`, route: rl, vehicle }
  }
  const wd = zoned(now, db.tz).weekday
  const m = localMinutes(now, db.tz)
  const inShift = d.shift.days.includes(wd) && m >= d.shift.start && m < d.shift.end
  if (rl && rl.status !== "completed" && !rl.departed) return { status: "on_duty", reason: `Loading ${rt!.vehicle}`, route: rl, vehicle }
  if (inShift) return { status: "on_duty", reason: rl?.status === "completed" ? "Route completed — available" : "Available for dispatch", route: rl, vehicle }
  return { status: "off_duty", reason: rl?.status === "completed" ? "Shift ended" : "Outside shift hours", route: rl, vehicle }
}

/** Hours driven today and over the last 7 days (route time), for the hours-of-service gauge. */
export function driverHours(db: DB, d: Driver, now: number) {
  const ix = ix_(db, now)
  const routes = ix.routesByDriver.get(d.id) ?? []
  let today = 0
  let week = 0
  for (const r of routes) {
    if (r.departAt > now || r.departAt < now - 7 * 24 * HOUR) continue
    const h = (Math.min(now, r.endAt) - r.departAt) / HOUR
    week += Math.max(0, h)
    if (r.date === ix.today) today += Math.max(0, h)
  }
  return { today, week }
}

/** Fleet headline numbers (the shared metric definitions). */
export function fleetKpis(db: DB, now: number) {
  let active = 0
  let onRoute = 0
  let delayed = 0
  let loading = 0
  let idle = 0
  let unavailable = 0
  let dispatchedToday = 0
  let available = 0
  for (const v of db.vehicles) {
    const l = vehicleLive(db, v, now)
    const hasRoute = !!l.route
    if (l.status !== "out_of_service") available++
    if (l.status === "out_of_service" || l.status === "blocked" || l.status === "maintenance") unavailable++
    if (hasRoute && l.status !== "out_of_service" && l.status !== "blocked") active++
    if (hasRoute && l.route!.departed && l.status !== "out_of_service") dispatchedToday++
    if (l.status === "on_route") onRoute++
    if (l.status === "delayed") {
      onRoute++
      delayed++
    }
    if (l.status === "loading") loading++
    if (l.status === "idle") idle++
  }
  return { active, onRoute, delayed, loading, idle, unavailable, utilisation: available ? dispatchedToday / available : 0, total: db.vehicles.length }
}

/** Today's delivery progress across every dispatched route. */
export function todayProgress(db: DB, now: number) {
  const ix = ix_(db, now)
  let planned = 0
  let done = 0
  let failed = 0
  let late = 0
  let atRisk = 0
  let projectedEnd = 0
  for (const r of ix.todayRoutes) {
    const rl = routeLive(db, r, now)
    planned += rl.total
    for (const s of rl.stops) {
      if (s.state === "done") {
        done++
        if (s.late) late++
      } else if (s.state === "failed") failed++
      else if (s.atRisk) atRisk++
    }
    projectedEnd = Math.max(projectedEnd, rl.stops.length ? rl.stops[rl.stops.length - 1].leaveAt : 0)
  }
  return { planned, done, failed, late, atRisk, onTime: done ? (done - late) / done : 1, projectedEnd }
}

export const isToday = (db: DB, t: number, now: number) => dayStart(t, db.tz) === dayStart(now, db.tz)

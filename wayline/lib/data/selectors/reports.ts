/**
 * Reports: breakdowns and series built on the shared metrics. Every per-dimension number counts stops exactly the
 * way `dailyStats` does (history: past routes' stops with an outcome, bucketed by route date; today: departed
 * routes, live), so a breakdown always sums to the `periodStats` total for the same period.
 */
import type { DB } from "@/lib/data/db-types"
import type { LedgerType, ServiceLevel, VehicleType } from "@/lib/domain/types"
import { DAY, HOUR, dayStart } from "@/lib/data/time"
import { ix_, orderTotal, routeLive, shipmentLive } from "./ops"
import { avgDeliveryHours, dailyStats, failureReasons, inbound, inventoryValue, poOrdered, poReceived, warehouseLoad } from "./metrics"

// ── Memo ───────────────────────────────────────────────────────────────────────────────────────────────────
const memoDb = new WeakMap<DB, Map<string, unknown>>()
function memo<T>(db: DB, key: string, fn: () => T): T {
  let m = memoDb.get(db)
  if (!m) memoDb.set(db, (m = new Map()))
  if (m.has(key)) return m.get(key) as T
  const v = fn()
  m.set(key, v)
  return v
}

/** The previous local midnight (DST-safe stepping between days). */
const prevDay = (day: number, tz: string) => dayStart(day - 12 * HOUR, tz)

// ── Periods ────────────────────────────────────────────────────────────────────────────────────────────────
export interface ReportPeriod {
  days: number
  offsetDays: number
  /** First and last day (local midnights), bounded exactly like `periodStats`. */
  from: number
  end: number
  /** The comparison period: the same number of days immediately before. */
  prevFrom: number
  prevEnd: number
  today: number
  /** First day with history in the demo. */
  earliest: number
  /** The comparison period starts before the history does. */
  partialPrev: boolean
  /** The period ends today, so live numbers are included. */
  live: boolean
}

export function reportPeriod(db: DB, now: number, days: number, offsetDays = 0): ReportPeriod {
  const today = dayStart(now, db.tz)
  const end = today - offsetDays * DAY
  const from = end - (days - 1) * DAY
  const prevEnd = end - days * DAY
  const prevFrom = prevEnd - (days - 1) * DAY
  const earliest = dailyStats(db, now)[0]?.day ?? today
  return { days, offsetDays, from, end, prevFrom, prevEnd, today, earliest, partialPrev: prevFrom < earliest, live: offsetDays === 0 }
}

// ── Stop facts (the delivery truth, one row per attempt) ───────────────────────────────────────────────────
export interface StopFact {
  day: number
  warehouse: string
  client: string
  service: ServiceLevel
  vehicle: string
  vehicleType: VehicleType
  failed: boolean
  onTime: boolean
  revenue: number
}

export function stopFacts(db: DB, now: number): StopFact[] {
  const today = dayStart(now, db.tz)
  const history = memo(db, `facts:${today}`, () => {
    const ix = ix_(db, now)
    const out: StopFact[] = []
    for (const r of db.routes) {
      if (r.date >= today) continue
      const vt = ix.vehicle.get(r.vehicle)?.type ?? "truck"
      for (const st of r.stops) {
        if (!st.outcome || !st.doneAt) continue
        const o = ix.order.get(st.order)
        const failed = st.outcome === "failed"
        out.push({
          day: r.date,
          warehouse: r.warehouse,
          client: o?.client ?? "",
          service: o?.service ?? "standard",
          vehicle: r.vehicle,
          vehicleType: vt,
          failed,
          onTime: !failed && st.doneAt <= st.windowTo,
          revenue: !failed && o ? orderTotal(o) : 0,
        })
      }
    }
    return out
  })
  const ix = ix_(db, now)
  const live: StopFact[] = []
  for (const r of ix.todayRoutes) {
    const rl = routeLive(db, r, now)
    if (!rl.departed) continue
    const vt = ix.vehicle.get(r.vehicle)?.type ?? "truck"
    for (const s of rl.stops) {
      if (s.state !== "done" && s.state !== "failed") continue
      const o = ix.order.get(s.order)
      const failed = s.state === "failed"
      live.push({ day: today, warehouse: r.warehouse, client: o?.client ?? "", service: o?.service ?? "standard", vehicle: r.vehicle, vehicleType: vt, failed, onTime: !failed && !s.late, revenue: !failed && o ? orderTotal(o) : 0 })
    }
  }
  return history.concat(live)
}

export type Dimension = "warehouse" | "service" | "client" | "vehicleType"

export interface Group {
  key: string
  deliveries: number
  onTime: number
  failed: number
  attempts: number
  revenue: number
  orders: number
  onTimeRate: number
  failedRate: number
}

const emptyGroup = (key: string): Group => ({ key, deliveries: 0, onTime: 0, failed: 0, attempts: 0, revenue: 0, orders: 0, onTimeRate: 0, failedRate: 0 })

/** Orders bucketed by creation day, the way `dailyStats` counts them (today: created up to now). */
function ordersIn(db: DB, now: number, from: number, end: number) {
  return memo(db, `orders:${from}:${end}:${Math.floor(now / 60_000)}`, () =>
    db.orders.filter((o) => {
      if (o.createdAt > now) return false
      const d = dayStart(o.createdAt, db.tz)
      return d >= from && d <= end
    }),
  )
}

/** Delivery and order numbers per dimension value for a period (sums equal `periodStats`). */
export function breakdown(db: DB, now: number, from: number, end: number, dim: Dimension): Group[] {
  const m = new Map<string, Group>()
  const get = (k: string) => {
    let g = m.get(k)
    if (!g) m.set(k, (g = emptyGroup(k)))
    return g
  }
  for (const f of stopFacts(db, now)) {
    if (f.day < from || f.day > end) continue
    const g = get(f[dim])
    g.attempts++
    if (f.failed) g.failed++
    else {
      g.deliveries++
      if (f.onTime) g.onTime++
      g.revenue += f.revenue
    }
  }
  if (dim !== "vehicleType") {
    for (const o of ordersIn(db, now, from, end)) get(dim === "warehouse" ? o.warehouse : dim === "service" ? o.service : o.client).orders++
  }
  return [...m.values()].map((g) => ({ ...g, onTimeRate: g.deliveries ? g.onTime / g.deliveries : 0, failedRate: g.attempts ? g.failed / g.attempts : 0 }))
}

/** Orders created in the period (not cancelled or draft): count, value and the average order value. */
export function orderValueStats(db: DB, now: number, from: number, end: number) {
  let count = 0
  let total = 0
  for (const o of ordersIn(db, now, from, end)) {
    if (o.status === "cancelled" || o.status === "draft") continue
    count++
    total += orderTotal(o)
  }
  return { count, total, average: count ? total / count : 0 }
}

/**
 * Mean hours from order created to proof of delivery: the shared `avgDeliveryHours` for a period that ends now,
 * the same rule bounded to [from, end of `end`) otherwise.
 */
export function avgDeliveryHoursFor(db: DB, now: number, from: number, endExclusive: number, live: boolean, days: number) {
  if (live) return avgDeliveryHours(db, now, days)
  const ix = ix_(db, now)
  let total = 0
  let n = 0
  for (const r of db.routes)
    for (const s of r.stops) {
      if (s.outcome !== "delivered" || !s.doneAt || s.doneAt < from || s.doneAt >= endExclusive || s.doneAt > now) continue
      const o = ix.order.get(s.order)
      if (!o) continue
      total += (s.doneAt - o.createdAt) / HOUR
      n++
    }
  return n ? total / n : 0
}

// ── Fleet efficiency ───────────────────────────────────────────────────────────────────────────────────────
/** Hours a vehicle is available on an operating day (the denominator of period utilisation). */
export const AVAILABLE_HOURS_PER_VEHICLE = 10

export interface FleetDay {
  day: number
  routes: number
  vehicleHours: number
  deliveries: number
  attempts: number
  distanceM: number
  /** Vehicles not out of service that day. */
  available: number
  availableHours: number
}

/** Per day: routes, vehicle-hours (from `dailyStats`), distance driven and available vehicle-hours. */
export function fleetDays(db: DB, now: number, from: number, end: number): FleetDay[] {
  const today = dayStart(now, db.tz)
  const ix = ix_(db, now)
  const dist = memo(db, `dist:${today}`, () => {
    const m = new Map<number, number>()
    for (const r of db.routes) if (r.date < today) m.set(r.date, (m.get(r.date) ?? 0) + r.distanceM)
    return m
  })
  let todayDist = 0
  for (const r of ix.todayRoutes) {
    const rl = routeLive(db, r, now)
    if (!rl.departed) continue
    todayDist += r.distanceM * (rl.total ? rl.done / rl.total : 0)
  }
  return dailyStats(db, now)
    .filter((d) => d.day >= from && d.day <= end)
    .map((d) => {
      const available = db.vehicles.filter((v) => !(v.outOfService && v.outOfService.since <= d.day + DAY)).length
      return {
        day: d.day,
        routes: d.routes,
        vehicleHours: d.vehicleHours,
        deliveries: d.deliveries,
        attempts: d.attempts,
        distanceM: d.day === today ? todayDist : dist.get(d.day) ?? 0,
        available,
        availableHours: available * AVAILABLE_HOURS_PER_VEHICLE,
      }
    })
}

/** Vehicle-hours on route per vehicle type for the period (same route time rule as `dailyStats`). */
export function hoursByVehicleType(db: DB, now: number, from: number, end: number) {
  const today = dayStart(now, db.tz)
  const ix = ix_(db, now)
  const m = new Map<VehicleType, { hours: number; routes: number; vehicles: Set<string> }>()
  const add = (vt: VehicleType, h: number, v: string) => {
    const cur = m.get(vt) ?? { hours: 0, routes: 0, vehicles: new Set<string>() }
    cur.hours += h
    cur.routes++
    cur.vehicles.add(v)
    m.set(vt, cur)
  }
  for (const r of db.routes) {
    if (r.date >= today || r.date < from || r.date > end) continue
    add(ix.vehicle.get(r.vehicle)?.type ?? "truck", (r.endAt - r.departAt) / HOUR, r.vehicle)
  }
  if (today >= from && today <= end)
    for (const r of ix.todayRoutes) {
      const rl = routeLive(db, r, now)
      if (!rl.departed) continue
      add(ix.vehicle.get(r.vehicle)?.type ?? "truck", (Math.min(now, r.endAt) - r.departAt) / HOUR, r.vehicle)
    }
  return m
}

// ── Inventory ──────────────────────────────────────────────────────────────────────────────────────────────
/** Inventory value at the end of each day (Σ on hand × unit cost, walking the ledger back from today). */
export function inventoryValueSeries(db: DB, now: number, from: number, end: number) {
  return memo(db, `invSeries:${from}:${end}:${Math.floor(now / 60_000)}`, () => {
    const ix = ix_(db, now)
    const today = dayStart(now, db.tz)
    const sorted = db.ledger.slice().sort((a, b) => b.at - a.at)
    let value = inventoryValue(db)
    let i = 0
    const out: Array<{ day: number; value: number }> = []
    for (let d = today; d >= from; d = prevDay(d, db.tz)) {
      const close = d === today ? now : dayStart(d + 36 * HOUR, db.tz)
      while (i < sorted.length && sorted[i].at > close) {
        const e = sorted[i]
        value -= e.qty * (ix.product.get(e.sku)?.cost ?? e.unitCost)
        i++
      }
      if (d <= end) out.push({ day: d, value })
      if (out.length > 400) break
    }
    return out.reverse()
  })
}

/** Open inbound (POs not received + transfers in transit) per warehouse: units and value at cost. */
export function inboundByWarehouse(db: DB) {
  const ix = ix_(db, db.anchor)
  const m = new Map<string, { units: number; value: number; skus: number; next: number | null }>()
  for (const [k, v] of inbound(db)) {
    const [sku, wh] = k.split("|")
    const p = ix.product.get(sku)
    const cur = m.get(wh) ?? { units: 0, value: 0, skus: 0, next: null }
    cur.units += v.qty
    cur.value += v.qty * (p?.cost ?? 0)
    cur.skus++
    if (v.next && (cur.next === null || v.next.at < cur.next)) cur.next = v.next.at
    m.set(wh, cur)
  }
  return m
}

/** Occupied ÷ total pallet positions across every warehouse (Σ of the shared `warehouseLoad`). */
export function networkUtilisation(db: DB) {
  let occupied = 0
  let positions = 0
  for (const w of db.warehouses) {
    const l = warehouseLoad(db, w)
    occupied += l.occupied
    positions += l.positions
  }
  return { occupied, positions, utilisation: positions ? occupied / positions : 0 }
}

// ── Warehouse operations ───────────────────────────────────────────────────────────────────────────────────
export type FlowKey = "receipt" | "sale" | "transfer_in" | "transfer_out" | "adjustment" | "return"

export interface FlowDay {
  day: number
  receipt: number
  sale: number
  transfer_in: number
  transfer_out: number
  adjustment: number
  return: number
  net: number
}

/** Units moved per day by ledger type (picks as positive units), optionally for one warehouse. */
export function ledgerFlows(db: DB, now: number, from: number, end: number, warehouse?: string): FlowDay[] {
  return memo(db, `flows:${from}:${end}:${warehouse ?? "all"}:${Math.floor(now / 60_000)}`, () => {
    const days: number[] = []
    for (let d = end; d >= from; d = prevDay(d, db.tz)) days.unshift(d)
    const rows = new Map<number, FlowDay>(days.map((day) => [day, { day, receipt: 0, sale: 0, transfer_in: 0, transfer_out: 0, adjustment: 0, return: 0, net: 0 }]))
    for (const e of db.ledger) {
      if (warehouse && e.warehouse !== warehouse) continue
      if (e.at > now || e.type === "opening") continue
      const row = rows.get(dayStart(e.at, db.tz))
      if (!row) continue
      const t = e.type as Exclude<LedgerType, "opening">
      row[t] += t === "sale" || t === "transfer_out" ? -e.qty : e.qty
      row.net += e.qty
    }
    return days.map((d) => rows.get(d)!)
  })
}

/** Inbound carriers: received POs in the period, on time when the first receipt lands within 2 h of expected. */
export function carrierPerformance(db: DB, from: number, endExclusive: number) {
  const m = new Map<string, { carrier: string; received: number; onTime: number; delayHours: number; ordered: number; got: number }>()
  for (const p of db.pos) {
    const r = p.receipts[0]
    if (!r || r.at < from || r.at >= endExclusive) continue
    const cur = m.get(p.carrier) ?? { carrier: p.carrier, received: 0, onTime: 0, delayHours: 0, ordered: 0, got: 0 }
    cur.received++
    if (r.at <= p.expectedAt + 2 * HOUR) cur.onTime++
    cur.delayHours += Math.max(0, r.at - p.expectedAt) / HOUR
    cur.ordered += poOrdered(p)
    cur.got += poReceived(p)
    m.set(p.carrier, cur)
  }
  return [...m.values()].map((c) => ({ ...c, onTimeRate: c.received ? c.onTime / c.received : 0, avgDelayHours: c.received ? c.delayHours / c.received : 0, fillRate: c.ordered ? c.got / c.ordered : 0 })).sort((a, b) => b.received - a.received)
}

// ── Customer service ───────────────────────────────────────────────────────────────────────────────────────
/** Failure reasons for a period: the shared `failureReasons` when it ends now, the same rule bounded otherwise. */
export function failureReasonsFor(db: DB, now: number, p: ReportPeriod) {
  if (p.live) return failureReasons(db, now, p.days)
  const endEx = p.end + DAY
  const m = new Map<string, number>()
  for (const s of db.shipments) {
    if (!s.failReason) continue
    const at = s.events.find((e) => e.type === "failed")?.at ?? s.createdAt
    if (at < p.from || at >= endEx) continue
    m.set(s.failReason, (m.get(s.failReason) ?? 0) + 1)
  }
  return [...m].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count)
}

/** Shipments with a failed attempt in the period and how the re-attempt went. */
export function reattemptOutcomes(db: DB, now: number, from: number, endExclusive: number) {
  let total = 0
  let delivered = 0
  let pending = 0
  let notDelivered = 0
  const hoursToRecover: number[] = []
  for (const s of db.shipments) {
    const failed = s.events.find((e) => e.type === "failed")
    if (!failed && s.attempts <= 1 && !s.failReason) continue
    const live = shipmentLive(db, s, now)
    // Today's failures live on the route stop until the driver app syncs the event.
    const at = failed?.at ?? (live.status === "failed" && live.stop ? live.stop.leaveAt : s.createdAt)
    if (at < from || at >= endExclusive || at > now) continue
    total++
    if (live.status === "delivered") {
      delivered++
      if (live.deliveredAt && live.deliveredAt > at) hoursToRecover.push((live.deliveredAt - at) / HOUR)
    } else if (live.status === "scheduled" || live.status === "picked_up" || live.status === "out_for_delivery" || live.status === "in_transit" || live.status === "failed") pending++
    else notDelivered++
  }
  const avgRecover = hoursToRecover.length ? hoursToRecover.reduce((a, b) => a + b, 0) / hoursToRecover.length : 0
  return { total, delivered, pending, notDelivered, rate: total ? delivered / total : 0, avgRecoverHours: avgRecover }
}

// ── Builder ────────────────────────────────────────────────────────────────────────────────────────────────
export type BuilderMetric = "deliveries" | "on_time" | "failed" | "failed_rate" | "revenue" | "orders"
export type BuilderDimension = "day" | "warehouse" | "service" | "client"

/** One value per dimension member for the report builder (days come straight from `periodStats` rows). */
export function builderSeries(db: DB, now: number, metric: BuilderMetric, dim: BuilderDimension, days: number): Array<{ key: string; value: number }> {
  const p = reportPeriod(db, now, days)
  const pick = (g: { deliveries: number; onTime: number; failed: number; attempts: number; revenue: number; orders: number }) => {
    switch (metric) {
      case "deliveries":
        return g.deliveries
      case "on_time":
        return g.deliveries ? g.onTime / g.deliveries : 0
      case "failed":
        return g.failed
      case "failed_rate":
        return g.attempts ? g.failed / g.attempts : 0
      case "revenue":
        return g.revenue
      case "orders":
        return g.orders
    }
  }
  if (dim === "day") return dailyStats(db, now).filter((d) => d.day >= p.from && d.day <= p.end).map((d) => ({ key: String(d.day), value: pick(d) }))
  const groups = breakdown(db, now, p.from, p.end, dim).map((g) => ({ key: g.key, value: pick(g) }))
  groups.sort((a, b) => b.value - a.value)
  return dim === "client" ? groups.slice(0, 10) : groups
}


/**
 * Fleet and driver metrics: vehicle health, maintenance plans, utilisation, energy use, the compliance calendar,
 * driver scorecards, hours of service, trips and rosters. Pure functions of (DB, now) built on the live selectors
 * in `ops.ts`, so the Vehicles list, a vehicle's page, the Drivers roster and the driver app never disagree.
 */
import type { DB } from "@/lib/data/db-types"
import type { ComplianceDocument, Driver, Fuel, MaintenanceRecord, Route, Vehicle, VehicleType } from "@/lib/domain/types"
import type { DocStatus, Family } from "@/lib/domain/status"
import { DOC_EXPIRING_DAYS, EXCURSION_MINUTES, HOS, docStatus } from "@/lib/domain/thresholds"
import { DAY, HOUR, MINUTE, atLocal, dayStart, zoned } from "@/lib/data/time"
import { createRng, hashString } from "@/lib/data/seed/rng"
import { docsState, driverHours, driverLive, ix_, routeLive, vehicleLive, type DriverLive, type RouteLive, type VehicleLive } from "./ops"

// ── Constants ──────────────────────────────────────────────────────────────────────────────────────────────
/** Service intervals by vehicle type (days between scheduled services). */
export const SERVICE_INTERVAL_DAYS: Record<VehicleType, number> = { truck: 90, van: 90, reefer: 90, bike: 60 }
/** Service or documents due within this many days count as "due soon". */
export const DUE_SOON_DAYS = DOC_EXPIRING_DAYS
/** Hours a vehicle can work per day; utilisation = hours on route ÷ these. */
export const OPERATING_HOURS = 12
/** The operating day starts at 06:00 network time. */
const OPERATING_START_MIN = 6 * 60
/** Documents each vehicle type must carry. */
export const VEHICLE_DOC_KINDS: Record<VehicleType, ComplianceDocument["kind"][]> = {
  truck: ["insurance", "registration", "inspection"],
  van: ["insurance", "registration", "inspection"],
  reefer: ["insurance", "registration", "inspection", "hazmat"],
  bike: ["insurance"],
}

// Single-slot caches: a screen asks for the same (db, now) many times per render.
function slot<A extends unknown[], R>(fn: (db: DB, now: number, ...rest: A) => R, keyOf: (...rest: A) => string = () => "") {
  const cache = new WeakMap<DB, Map<string, { now: number; v: R }>>()
  return (db: DB, now: number, ...rest: A): R => {
    let m = cache.get(db)
    if (!m) cache.set(db, (m = new Map()))
    const k = keyOf(...rest)
    const hit = m.get(k)
    if (hit && hit.now === now) return hit.v
    const v = fn(db, now, ...rest)
    m.set(k, { now, v })
    return v
  }
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Local midnight `d` days before today (d = 0 → today). */
function dayAgo(db: DB, now: number, d: number) {
  return dayStart(dayStart(now, db.tz) - d * DAY + 12 * HOUR, db.tz)
}

/** Monday 00:00 of the week containing `ms`, network time. */
export function weekStartOf(ms: number, tz: string) {
  const start = dayStart(ms, tz)
  const wd = zoned(start, tz).weekday
  const back = (wd + 6) % 7
  return dayStart(start - back * DAY + 12 * HOUR, tz)
}

/** Adds whole days to a local midnight, staying on local midnight across DST changes. */
export function addDays(dayMs: number, n: number, tz: string) {
  return dayStart(dayMs + n * DAY + 12 * HOUR, tz)
}

const live = (r: Route) => r.status !== "cancelled" && r.status !== "draft"

// ── Maintenance ────────────────────────────────────────────────────────────────────────────────────────────
export interface MaintenancePlan {
  /** Every record, newest first. */
  records: MaintenanceRecord[]
  past: MaintenanceRecord[]
  active: MaintenanceRecord | null
  upcoming: MaintenanceRecord[]
  lastService: MaintenanceRecord | null
  /** The next booked record, or the interval estimate after the last service. */
  next: { at: number; record: MaintenanceRecord | null; estimated: boolean; overdue: boolean }
}

export function vehicleMaintenance(db: DB, v: Vehicle, now: number): MaintenancePlan {
  const list = (ix_(db, now).maintenanceByVehicle.get(v.id) ?? []).slice().sort((a, b) => b.startAt - a.startAt)
  const past = list.filter((m) => m.endAt <= now)
  const active = list.find((m) => m.startAt <= now && m.endAt > now) ?? null
  const upcoming = list.filter((m) => m.startAt > now).sort((a, b) => a.startAt - b.startAt)
  const lastService = past.find((m) => m.kind === "service" || m.kind === "inspection") ?? past[0] ?? null
  let next: MaintenancePlan["next"]
  if (upcoming.length) next = { at: upcoming[0].startAt, record: upcoming[0], estimated: false, overdue: false }
  else {
    const at = (lastService?.endAt ?? now) + SERVICE_INTERVAL_DAYS[v.type] * DAY
    next = { at, record: null, estimated: true, overdue: at < now }
  }
  return { records: list, past, active, upcoming, lastService, next }
}

// ── Health score ───────────────────────────────────────────────────────────────────────────────────────────
export type HealthFactor =
  | { kind: "doc_expired"; doc: ComplianceDocument; impact: number }
  | { kind: "doc_expiring"; doc: ComplianceDocument; days: number; impact: number }
  | { kind: "service_overdue"; days: number; impact: number }
  | { kind: "workshop"; record: MaintenanceRecord; impact: number }
  | { kind: "out_of_service"; reason: string; impact: number }
  | { kind: "age"; years: number; impact: number }
  | { kind: "mileage"; km: number; impact: number }

export interface Health {
  score: number
  family: Family
  factors: HealthFactor[]
}

/**
 * Health score 0–100: starts at 100 and loses points for expired (−35) or expiring (−8) documents, an overdue
 * service (−15), time in the workshop (−12), being out of service (−40), age (−3 a year, max −18) and mileage
 * (−3 per 50,000 km, max −15). ≥ 80 healthy, 60–79 watch, < 60 poor.
 */
export function vehicleHealth(db: DB, v: Vehicle, now: number): Health {
  const factors: HealthFactor[] = []
  const docs = docsState(v.docs, now)
  for (const d of docs.expired) factors.push({ kind: "doc_expired", doc: d, impact: -35 })
  for (const d of docs.expiring) factors.push({ kind: "doc_expiring", doc: d, days: Math.max(0, Math.ceil((d.expiresAt - now) / DAY)), impact: -8 })
  const plan = vehicleMaintenance(db, v, now)
  if (plan.next.overdue) factors.push({ kind: "service_overdue", days: Math.ceil((now - plan.next.at) / DAY), impact: -15 })
  if (plan.active && plan.active.cost > 0) factors.push({ kind: "workshop", record: plan.active, impact: -12 })
  if (v.outOfService && v.outOfService.since <= now) factors.push({ kind: "out_of_service", reason: v.outOfService.reason, impact: -40 })
  const years = Math.max(0, zoned(now, db.tz).year - v.year)
  if (years > 0) factors.push({ kind: "age", years, impact: -Math.min(18, years * 3) })
  const mileage = -Math.min(15, Math.floor(v.odometerKm / 50_000) * 3)
  if (mileage < 0) factors.push({ kind: "mileage", km: v.odometerKm, impact: mileage })
  const score = clamp(Math.round(100 + factors.reduce((a, f) => a + f.impact, 0)), 0, 100)
  return { score, family: healthFamily(score), factors }
}

export const healthFamily = (score: number): Family => (score >= 80 ? "success" : score >= 60 ? "warning" : "critical")

// ── Utilisation & energy ───────────────────────────────────────────────────────────────────────────────────
export interface UtilDay {
  day: number
  /** Hours driving a route. */
  route: number
  /** Hours in the workshop or off the road. */
  workshop: number
  /** Available but not used. */
  idle: number
  available: number
}

/**
 * Utilisation over the last `days` days. `share` follows the fleet definition per vehicle: days with a dispatched
 * route ÷ days not out of service (today counts once its route has left). `days` also carries the hours on
 * route, in the workshop and idle per day for the chart (today up to now).
 */
export const vehicleUtilisation = slot(
  (db: DB, now: number, v: Vehicle, days: number): { days: UtilDay[]; share: number; usedDays: number; serviceDays: number; routeHours: number; hourShare: number } => {
    const routes = (ix_(db, now).routesByVehicle.get(v.id) ?? []).filter(live)
    const records = ix_(db, now).maintenanceByVehicle.get(v.id) ?? []
    const out: UtilDay[] = []
    let route = 0
    let avail = 0
    let used = 0
    let inService = 0
    for (let d = days - 1; d >= 0; d--) {
      const day = dayAgo(db, now, d)
      const open = atLocal(day, OPERATING_START_MIN, db.tz)
      const close = Math.min(now, open + OPERATING_HOURS * HOUR)
      const available = Math.max(0, (close - open) / HOUR)
      let onRoute = 0
      let hadRoute = false
      for (const r of routes) {
        if (r.date !== day || r.departAt > now) continue
        hadRoute = true
        onRoute += Math.max(0, (Math.min(now, r.endAt) - r.departAt) / HOUR)
      }
      const offRoad = !!v.outOfService && v.outOfService.since < day
      if (hadRoute) used++
      if (!offRoad && (d > 0 || hadRoute)) inService++
      let shop = 0
      if (v.outOfService && v.outOfService.since < close) shop = Math.max(0, (close - Math.max(open, v.outOfService.since)) / HOUR)
      else
        for (const m of records) {
          // Same rule as vehicleLive: booked (zero-cost) slots and inspections don't take the vehicle off the road.
          if (m.cost <= 0 || m.kind === "inspection") continue
          const a = Math.max(open, m.startAt)
          const b = Math.min(close, m.endAt)
          if (b > a) shop += (b - a) / HOUR
        }
      onRoute = Math.min(onRoute, available)
      shop = Math.min(shop, Math.max(0, available - onRoute))
      out.push({ day, route: onRoute, workshop: shop, idle: Math.max(0, available - onRoute - shop), available })
      route += onRoute
      avail += available
    }
    return { days: out, share: inService ? Math.min(1, used / inService) : 0, usedDays: used, serviceDays: inService, routeHours: route, hourShare: avail ? route / avail : 0 }
  },
  (v, days) => `${v.id}:${days}`,
)

export type EnergyUnit = "L" | "kg" | "kWh"

export const FUEL_UNIT: Record<Fuel, EnergyUnit> = { Diesel: "L", Gasoline: "L", CNG: "kg", Electric: "kWh" }
export const FUEL_LABEL: Record<Fuel, string> = { Diesel: "Diesel", Gasoline: "Gasoline", CNG: "Natural gas", Electric: "Electricity" }

/** Typical use per 100 km by vehicle type and fuel (fleet averages, before age and day-to-day variation). */
function ratePer100(type: VehicleType, fuel: Fuel): number {
  if (fuel === "Electric") return type === "bike" ? 1.6 : type === "van" ? 30 : 95
  if (fuel === "CNG") return type === "van" ? 12 : 31
  if (type === "reefer") return 34
  if (type === "van") return fuel === "Diesel" ? 12 : 15
  return 29
}

export interface EnergyDay {
  day: number
  meters: number
  amount: number
}

/**
 * Energy use per day for the last `days` days, derived from the distance driven on the vehicle's routes (today
 * prorated by progress) × a per-type rate, +1 % per year of age, ±8 % deterministic daily variation.
 */
export const vehicleEnergy = slot(
  (db: DB, now: number, v: Vehicle, days: number): { days: EnergyDay[]; unit: EnergyUnit; total: number; meters: number; ratePer100km: number } => {
    const routes = (ix_(db, now).routesByVehicle.get(v.id) ?? []).filter(live)
    const age = Math.max(0, zoned(now, db.tz).year - v.year)
    const base = ratePer100(v.type, v.fuel) * (1 + age * 0.01)
    const out: EnergyDay[] = []
    let total = 0
    let meters = 0
    for (let d = days - 1; d >= 0; d--) {
      const day = dayAgo(db, now, d)
      let m = 0
      for (const r of routes) {
        if (r.date !== day || r.departAt > now) continue
        const span = Math.max(1, r.endAt - r.departAt)
        m += r.distanceM * clamp((now - r.departAt) / span, 0, 1)
      }
      const jitter = 1 + ((hashString(`${v.id}:${day}`) % 1000) / 1000 - 0.5) * 0.16
      const amount = (m / 1000 / 100) * base * jitter
      out.push({ day, meters: m, amount })
      total += amount
      meters += m
    }
    return { days: out, unit: FUEL_UNIT[v.fuel], total, meters, ratePer100km: meters ? total / (meters / 1000 / 100) : base }
  },
  (v, days) => `${v.id}:${days}`,
)

// ── Temperature (reefers) ──────────────────────────────────────────────────────────────────────────────────
export interface TempPoint {
  t: number
  c: number
  out: boolean
}

export interface TempLog {
  points: TempPoint[]
  range: [number, number]
  current: number
  min: number
  max: number
  minutesOut: number
  excursions: Array<{ from: number; to: number; peak: number; minutes: number }>
}

/** Today's reefer readings up to now (every 5 min), with out-of-range runs of ≥ EXCURSION_MINUTES as excursions. */
export function vehicleTemps(db: DB, v: Vehicle, now: number): TempLog | null {
  const log = ix_(db, now).tempByVehicle.get(v.id)
  if (!log || !v.tempRange) return null
  const [lo, hi] = v.tempRange
  const n = Math.min(log.readings.length, Math.floor((now - log.start) / (5 * MINUTE)) + 1)
  if (n < 2) return null
  const points: TempPoint[] = log.readings.slice(0, n).map((c, i) => ({ t: log.start + i * 5 * MINUTE, c, out: c > hi || c < lo }))
  const excursions: TempLog["excursions"] = []
  let run: TempPoint[] = []
  const flush = () => {
    if (run.length * 5 >= EXCURSION_MINUTES) {
      const cs = run.map((p) => p.c)
      excursions.push({ from: run[0].t, to: run[run.length - 1].t + 5 * MINUTE, peak: run[0].c > hi ? Math.max(...cs) : Math.min(...cs), minutes: run.length * 5 })
    }
    run = []
  }
  for (const p of points) {
    if (p.out) run.push(p)
    else flush()
  }
  flush()
  const cs = points.map((p) => p.c)
  return { points, range: [lo, hi], current: cs[cs.length - 1], min: Math.min(...cs), max: Math.max(...cs), minutesOut: points.filter((p) => p.out).length * 5, excursions }
}

// ── Vehicle rows (list) ────────────────────────────────────────────────────────────────────────────────────
export interface VehicleRow {
  v: Vehicle
  live: VehicleLive
  /** Worst document state and the document that sets it (soonest to expire, or longest expired). */
  compliance: DocStatus
  keyDoc: ComplianceDocument | null
  maintenance: MaintenancePlan
  utilisation: number
  health: Health
  /** Service booked or documents expiring within DUE_SOON_DAYS (or already overdue). */
  dueSoon: boolean
  driver: Driver | null
  route: RouteLive | null
}

export const vehicleRows = slot((db: DB, now: number): VehicleRow[] =>
  db.vehicles.map((v) => {
    const l = vehicleLive(db, v, now)
    const docs = docsState(v.docs, now)
    const keyDoc = docs.expired.sort((a, b) => a.expiresAt - b.expiresAt)[0] ?? docs.expiring.sort((a, b) => a.expiresAt - b.expiresAt)[0] ?? v.docs.slice().sort((a, b) => a.expiresAt - b.expiresAt)[0] ?? null
    const maintenance = vehicleMaintenance(db, v, now)
    const dueSoon = docs.worst !== "valid" || maintenance.next.overdue || maintenance.next.at - now <= DUE_SOON_DAYS * DAY
    return {
      v,
      live: l,
      compliance: docs.worst,
      keyDoc,
      maintenance,
      utilisation: vehicleUtilisation(db, now, v, 30).share,
      health: vehicleHealth(db, v, now),
      dueSoon,
      driver: l.driver,
      route: l.route,
    }
  }),
)

/** Headline numbers for the Vehicles page. Available = not in maintenance, blocked or out of service. */
export const fleetSummary = slot((db: DB, now: number) => {
  const byType: Record<VehicleType, number> = { truck: 0, van: 0, reefer: 0, bike: 0 }
  let available = 0
  let maintenance = 0
  let blocked = 0
  let outOfService = 0
  let notOut = 0
  let dispatched = 0
  for (const v of db.vehicles) {
    byType[v.type]++
    const l = vehicleLive(db, v, now)
    if (l.status === "maintenance") maintenance++
    else if (l.status === "blocked") blocked++
    else if (l.status === "out_of_service") outOfService++
    else available++
    if (l.status !== "out_of_service") notOut++
    if (l.route && l.route.departed && l.status !== "out_of_service") dispatched++
  }
  // Daily utilisation for the last 14 days: vehicles with a route that day ÷ vehicles not out of service.
  const spark: number[] = []
  for (let d = 13; d >= 0; d--) {
    const day = dayAgo(db, now, d)
    const used = new Set<string>()
    for (const r of db.routes) if (r.date === day && live(r) && r.departAt <= now) used.add(r.vehicle)
    const fleet = db.vehicles.filter((v) => !(v.outOfService && v.outOfService.since < day + DAY)).length
    spark.push(fleet ? used.size / fleet : 0)
  }
  return { total: db.vehicles.length, byType, available, maintenance, blocked, outOfService, unavailable: maintenance + blocked + outOfService, utilisation: notOut ? dispatched / notOut : 0, spark }
})

// ── Compliance ─────────────────────────────────────────────────────────────────────────────────────────────
export interface DocRow {
  id: string
  doc: ComplianceDocument
  vehicle: Vehicle
  status: DocStatus
  /** Days until expiry (negative = days since). */
  days: number
}

export const vehicleDocRows = slot((db: DB, now: number): DocRow[] =>
  db.vehicles.flatMap((v) =>
    v.docs.map((doc) => ({ id: `${v.id}:${doc.kind}`, doc, vehicle: v, status: docStatus(doc.expiresAt, now), days: Math.floor((doc.expiresAt - now) / DAY) })),
  ),
)

export interface CalendarItem {
  id: string
  kind: "doc" | "service"
  at: number
  vehicle: Vehicle
  doc?: ComplianceDocument
  record?: MaintenanceRecord
  /** Service date from the interval, not a booking. */
  estimated?: boolean
  /** Document state at `now`, or "overdue" for a service past its interval. */
  status: DocStatus | "scheduled" | "overdue"
}

export interface CalendarWeek {
  start: number
  end: number
  items: CalendarItem[]
}

/** Expiring documents and services (booked or due by interval) for the next `days` days, by week from Monday. */
export const complianceCalendar = slot((db: DB, now: number, days: number): { overdue: CalendarItem[]; weeks: CalendarWeek[] } => {
  const horizon = now + days * DAY
  const overdue: CalendarItem[] = []
  const items: CalendarItem[] = []
  for (const v of db.vehicles) {
    for (const doc of v.docs) {
      const st = docStatus(doc.expiresAt, now)
      const item: CalendarItem = { id: `doc:${v.id}:${doc.kind}`, kind: "doc", at: doc.expiresAt, vehicle: v, doc, status: st }
      if (st === "expired") overdue.push(item)
      else if (doc.expiresAt <= horizon) items.push(item)
    }
    if (v.outOfService) continue
    const plan = vehicleMaintenance(db, v, now)
    for (const m of plan.upcoming) if (m.startAt <= horizon) items.push({ id: `mnt:${m.id}`, kind: "service", at: m.startAt, vehicle: v, record: m, status: "scheduled" })
    if (plan.next.estimated) {
      if (plan.next.overdue) overdue.push({ id: `due:${v.id}`, kind: "service", at: plan.next.at, vehicle: v, estimated: true, status: "overdue" })
      else if (plan.next.at <= horizon) items.push({ id: `due:${v.id}`, kind: "service", at: plan.next.at, vehicle: v, estimated: true, status: "scheduled" })
    }
  }
  const first = weekStartOf(now, db.tz)
  const weeks: CalendarWeek[] = []
  for (let w = 0; w * 7 < days + 7; w++) {
    const start = addDays(first, w * 7, db.tz)
    const end = addDays(start, 7, db.tz)
    if (start > horizon) break
    weeks.push({ start, end, items: items.filter((i) => i.at >= start && i.at < end).sort((a, b) => a.at - b.at) })
  }
  return { overdue: overdue.sort((a, b) => a.at - b.at), weeks }
}, (days) => String(days))

// ── Trips (routes as history rows) ─────────────────────────────────────────────────────────────────────────
export interface TripRow {
  route: Route
  rl: RouteLive
  delivered: number
  failed: number
  late: number
  total: number
  /** Delivered within the window ÷ delivered; null when nothing was delivered yet. */
  onTime: number | null
  hours: number
  meters: number
}

function tripRow(db: DB, r: Route, now: number): TripRow {
  const rl = routeLive(db, r, now)
  let delivered = 0
  let failed = 0
  let late = 0
  for (const s of rl.stops) {
    if (s.state === "done") {
      delivered++
      if (s.late) late++
    } else if (s.state === "failed") failed++
  }
  const span = Math.max(1, r.endAt - r.departAt)
  const progress = clamp((now - r.departAt) / span, 0, 1)
  return { route: r, rl, delivered, failed, late, total: rl.total, onTime: delivered ? (delivered - late) / delivered : null, hours: Math.max(0, (Math.min(now, r.endAt) - r.departAt) / HOUR), meters: r.distanceM * progress }
}

/** The vehicle's or driver's latest routes that have started (or are planned for today), newest first. */
export const trips = slot(
  (db: DB, now: number, by: "vehicle" | "driver", id: string, limit: number): TripRow[] => {
    const ix = ix_(db, now)
    const list = (by === "vehicle" ? ix.routesByVehicle.get(id) : ix.routesByDriver.get(id)) ?? []
    const end = ix.today + DAY
    return list
      .filter((r) => live(r) && r.date < end)
      .sort((a, b) => b.departAt - a.departAt)
      .slice(0, limit)
      .map((r) => tripRow(db, r, now))
  },
  (by, id, limit) => `${by}:${id}:${limit}`,
)

// ── Drivers ────────────────────────────────────────────────────────────────────────────────────────────────
export interface DriverRow {
  d: Driver
  live: DriverLive
  compliance: DocStatus
  keyDoc: ComplianceDocument | null
  hoursToday: number
  hoursWeek: number
  vehicle: Vehicle | null
  route: Route | null
}

export const driverRows = slot((db: DB, now: number): DriverRow[] => {
  const ix = ix_(db, now)
  return db.drivers.map((d) => {
    const l = driverLive(db, d, now)
    const docs = docsState(d.docs, now)
    const keyDoc = docs.expired[0] ?? docs.expiring.sort((a, b) => a.expiresAt - b.expiresAt)[0] ?? d.docs.slice().sort((a, b) => a.expiresAt - b.expiresAt)[0] ?? null
    const h = driverHours(db, d, now)
    const route = ix.todayRouteByDriver.get(d.id) ?? null
    return { d, live: l, compliance: docs.worst, keyDoc, hoursToday: h.today, hoursWeek: h.week, vehicle: l.vehicle ?? (route ? ix.vehicle.get(route.vehicle) ?? null : null), route }
  })
})

export interface HosState {
  today: number
  week: number
  dayLimit: number
  weekLimit: number
  dayRatio: number
  weekRatio: number
  family: Family
}

/** Hours of service: route time today and over the last 7 days against the limits in thresholds.ts. */
export function hosState(db: DB, d: Driver, now: number): HosState {
  const h = driverHours(db, d, now)
  const dayRatio = h.today / HOS.dayHours
  const weekRatio = h.week / HOS.weekHours
  const worst = Math.max(dayRatio, weekRatio)
  return { today: h.today, week: h.week, dayLimit: HOS.dayHours, weekLimit: HOS.weekHours, dayRatio, weekRatio, family: worst >= 0.9 ? "critical" : worst >= 0.75 ? "warning" : "success" }
}

export const hosFamily = (ratio: number): Family => (ratio >= 0.9 ? "critical" : ratio >= 0.75 ? "warning" : "success")

export interface Scorecard {
  days: number
  routes: number
  delivered: number
  failed: number
  late: number
  /** Delivered within the promised window ÷ delivered. */
  onTime: number
  /** Failed attempts ÷ delivery attempts. */
  failedRate: number
  /** Completed stops (delivered + failed) ÷ hours on route. */
  stopsPerHour: number
  hours: number
  meters: number
  safety: { total: number; hardBraking: number; speeding: number; harshCornering: number; phoneUse: number; per1000km: number }
  rating: number
  /** Deliveries per day, oldest first (sparkline). */
  daily: number[]
}

/**
 * Driver scorecard over the last `days` days, from the stops on the driver's routes. Safety events are a
 * deterministic simulation per driver (telematics are not part of the demo data), scaled by distance driven.
 */
export const driverScorecard = slot(
  (db: DB, now: number, d: Driver, days: number): Scorecard => {
    const ix = ix_(db, now)
    const from = dayAgo(db, now, days - 1)
    const routes = (ix.routesByDriver.get(d.id) ?? []).filter((r) => live(r) && r.date >= from && r.departAt <= now)
    let delivered = 0
    let failed = 0
    let late = 0
    let hours = 0
    let meters = 0
    const daily = new Array<number>(days).fill(0)
    for (const r of routes) {
      const t = tripRow(db, r, now)
      delivered += t.delivered
      failed += t.failed
      late += t.late
      hours += t.hours
      meters += t.meters
      const idx = days - 1 - Math.round((ix.today - r.date) / DAY)
      if (idx >= 0 && idx < days) daily[idx] += t.delivered
    }
    const rng = createRng(hashString(`safety:${d.id}`))
    const rate = rng.float(0.4, 2.6)
    const km = meters / 1000
    const total = Math.round((km / 1000) * rate * 1.6)
    const hardBraking = Math.round(total * rng.float(0.3, 0.5))
    const speeding = Math.round((total - hardBraking) * rng.float(0.35, 0.6))
    const phoneUse = total - hardBraking - speeding > 1 && rng.chance(0.35) ? 1 : 0
    const harshCornering = Math.max(0, total - hardBraking - speeding - phoneUse)
    const attempts = delivered + failed
    return {
      days,
      routes: routes.length,
      delivered,
      failed,
      late,
      onTime: delivered ? (delivered - late) / delivered : 1,
      failedRate: attempts ? failed / attempts : 0,
      stopsPerHour: hours ? attempts / hours : 0,
      hours,
      meters,
      safety: { total, hardBraking, speeding, harshCornering, phoneUse, per1000km: km ? (total / km) * 1000 : 0 },
      rating: d.rating,
      daily,
    }
  },
  (d, days) => `${d.id}:${days}`,
)

// ── Roster ─────────────────────────────────────────────────────────────────────────────────────────────────
export type RosterKind = "shift" | "leave" | "off" | "blocked"

export interface RosterDay {
  day: number
  kind: RosterKind
  start: number | null
  end: number | null
  route: Route | null
  reason: string
  today: boolean
  /** Today and on duty or on break right now. */
  onNow: boolean
  /** A route on a day outside the regular shift pattern. */
  extra: boolean
}

/** Seven days from `weekStart` for one driver: shift, leave, block (expired document) or day off. */
export function driverWeek(db: DB, d: Driver, now: number, weekStart: number): RosterDay[] {
  const ix = ix_(db, now)
  const today = ix.today
  const routes = (ix.routesByDriver.get(d.id) ?? []).filter(live)
  const l = driverLive(db, d, now)
  const out: RosterDay[] = []
  for (let i = 0; i < 7; i++) {
    const day = addDays(weekStart, i, db.tz)
    const end = addDays(day, 1, db.tz)
    const wd = zoned(day + 12 * HOUR, db.tz).weekday
    const route = routes.find((r) => r.date === day) ?? null
    // Blocked from the day a document expires (unless it has been replaced since).
    const expired = d.docs.find((x) => dayStart(x.expiresAt, db.tz) <= day)
    const onLeave = d.leave && d.leave.from < end && d.leave.to > day
    const inPattern = d.shift.days.includes(wd)
    const isToday = day === today
    const base = { day, today: isToday, route, extra: false, onNow: false }
    if (expired) out.push({ ...base, kind: "blocked", start: null, end: null, reason: "Document expired", route: null })
    else if (onLeave) out.push({ ...base, kind: "leave", start: null, end: null, reason: d.leave!.reason, route: null })
    else if (inPattern || route) {
      const start = route ? Math.min(route.departAt - 30 * MINUTE, atLocal(day, d.shift.start, db.tz)) : atLocal(day, d.shift.start, db.tz)
      const stop = route ? Math.max(route.endAt + 15 * MINUTE, atLocal(day, d.shift.end, db.tz)) : atLocal(day, d.shift.end, db.tz)
      out.push({ ...base, kind: "shift", start: inPattern ? atLocal(day, d.shift.start, db.tz) : start, end: inPattern ? atLocal(day, d.shift.end, db.tz) : stop, reason: "", extra: !inPattern, onNow: isToday && (l.status === "on_duty" || l.status === "on_break") })
    } else out.push({ ...base, kind: "off", start: null, end: null, reason: "Day off" })
  }
  return out
}

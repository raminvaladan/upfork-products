/**
 * The network: warehouses (dock appointments, floor plans, staff), clients and suppliers. Pure functions of
 * (DB, now), shared by the Warehouses, Clients and Suppliers screens so a dock state, a bay's contents or a
 * client's health read the same everywhere.
 */
import type { DB } from "@/lib/data/db-types"
import type { Client, DockAppointment, Driver, Supplier, User, Warehouse, Zone } from "@/lib/domain/types"
import type { DockStatus } from "@/lib/domain/status"
import { DAY, HOUR, MINUTE, atLocal, dayStart } from "@/lib/data/time"
import { DORMANT_DAYS, docStatus } from "@/lib/domain/thresholds"
import { stockKey } from "@/lib/data/indexes"
import { hashString } from "@/lib/data/seed/rng"
import { ix_, driverLive, orderStatus, orderTotal } from "./ops"
import { clientDelivery, clientStats, inbound, poValue, supplierStats, warehouseLoad } from "./metrics"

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

// ── Dock appointments ──────────────────────────────────────────────────────────────────────────────────────
/** An appointment becomes "Arriving" this many minutes before its slot. */
export const DOCK_ARRIVING_MIN = 30
/** Minutes after the slot start before a missing truck counts as late. */
export const DOCK_LATE_GRACE_MIN = 15
/** Minutes after the slot start before a missing truck counts as a no-show (matches the 2 h critical late rule). */
export const DOCK_NO_SHOW_MIN = 120
/** Minutes a truck stands at the door (paperwork, seal check) before loading or unloading starts. */
export const DOCK_AT_DOOR_MIN = 8

/** Hours the dock timeline covers by default (local), widened to fit every appointment. */
export const DOCK_DAY = { from: 5, to: 22 } as const

export interface DockLive {
  appt: DockAppointment
  state: DockStatus
  start: number
  end: number
  arrivedAt: number | null
  doneAt: number | null
  /** Minutes after the slot start the truck arrived (or has been missing so far). */
  lateBy: number
  /** Only appointments whose truck hasn't arrived can move to another slot. */
  movable: boolean
}

/**
 * When the truck reached the door. Inbound POs arrive when they're received (the receipt is posted ~45 min after
 * the truck docks); our own fleet runs to the minute, so a slot that hasn't happened yet gets a deterministic
 * arrival a few minutes either side of it.
 */
export function dockArrival(db: DB, a: DockAppointment): number | null {
  if (a.arrivalOffset !== null) return a.at + a.arrivalOffset * MINUTE
  if (a.ref.type === "po") {
    const po = ix_(db, db.anchor).po.get(a.ref.id)
    const day = dayStart(a.at, db.tz)
    const r = po?.receipts.filter((x) => x.at >= day).sort((x, y) => x.at - y.at)[0]
    return r ? r.at - 45 * MINUTE : null
  }
  if (a.at >= db.anchor) return a.at + ((hashString(a.id) % 11) - 4) * MINUTE
  return null
}

export function dockLive(db: DB, a: DockAppointment, now: number): DockLive {
  const start = a.at
  const end = a.at + a.minutes * MINUTE
  const arrived = dockArrival(db, a)
  if (arrived !== null && arrived <= now) {
    const base = Math.max(arrived, start)
    const doneAt = base + a.minutes * MINUTE
    const state: DockStatus = now < base + DOCK_AT_DOOR_MIN * MINUTE ? "at_door" : now < doneAt ? "working" : "completed"
    return { appt: a, state, start, end, arrivedAt: arrived, doneAt, lateBy: Math.max(0, Math.round((arrived - start) / MINUTE)), movable: false }
  }
  let state: DockStatus
  if (now < start - DOCK_ARRIVING_MIN * MINUTE) state = "scheduled"
  else if (now < start + DOCK_LATE_GRACE_MIN * MINUTE) state = "arriving"
  else if (arrived !== null || now < start + DOCK_NO_SHOW_MIN * MINUTE) state = "late"
  else state = "no_show"
  return { appt: a, state, start, end, arrivedAt: null, doneAt: null, lateBy: state === "late" || state === "no_show" ? Math.round((now - start) / MINUTE) : 0, movable: true }
}

/** Every appointment at a warehouse (or the whole network), live. */
export function dockBoard(db: DB, now: number, warehouse?: string): DockLive[] {
  return db.docks.filter((a) => !warehouse || a.warehouse === warehouse).map((a) => dockLive(db, a, now))
}

/** Doors in use right now, today's inbound/outbound counts and the trucks that need chasing. */
export function dockSummary(db: DB, warehouse: string, now: number) {
  const list = dockBoard(db, now, warehouse)
  const busy = new Set(list.filter((d) => d.state === "at_door" || d.state === "working").map((d) => d.appt.dock))
  const upcoming = list.filter((d) => d.state === "scheduled" || d.state === "arriving").sort((a, b) => a.start - b.start)
  return {
    list,
    busyDocks: busy.size,
    inbound: list.filter((d) => d.appt.kind === "inbound").length,
    outbound: list.filter((d) => d.appt.kind === "outbound").length,
    late: list.filter((d) => d.state === "late").length,
    noShow: list.filter((d) => d.state === "no_show").length,
    completed: list.filter((d) => d.state === "completed").length,
    next: upcoming[0] ?? null,
  }
}

/** Appointments on `dock` that would overlap a slot starting at `at` (no-shows and completed visits don't block it). */
export function dockConflicts(db: DB, a: DockAppointment, dock: number, at: number, now: number): DockLive[] {
  const end = at + a.minutes * MINUTE
  return dockBoard(db, now, a.warehouse).filter((d) => {
    if (d.appt.id === a.id || d.appt.dock !== dock || d.state === "no_show") return false
    const s = d.arrivedAt !== null ? Math.max(d.arrivedAt, d.start) : d.start
    const e = d.doneAt ?? d.end
    return s < end && at < e
  })
}

/** The window a dock timeline shows: the operating day, widened to fit every appointment. */
export function dockWindow(db: DB, now: number, list: DockLive[]) {
  const day = dayStart(now, db.tz)
  let from = atLocal(day, DOCK_DAY.from * 60, db.tz)
  let to = atLocal(day, DOCK_DAY.to * 60, db.tz)
  for (const d of list) {
    from = Math.min(from, Math.floor(d.start / HOUR) * HOUR)
    to = Math.max(to, Math.ceil((d.doneAt ?? d.end) / HOUR) * HOUR)
  }
  return { from, to, day }
}

// ── Warehouse operations ───────────────────────────────────────────────────────────────────────────────────
/** Order lines picked for routes that left this warehouse today ÷ hours since the 05:00 shift start. */
export function pickRate(db: DB, warehouse: string, now: number) {
  const ix = ix_(db, now)
  let lines = 0
  let units = 0
  for (const r of ix.todayRoutes) {
    if (r.warehouse !== warehouse || r.departAt > now) continue
    for (const s of r.stops) {
      const o = ix.order.get(s.order)
      if (!o) continue
      lines += o.lines.length
      units += o.lines.reduce((a, l) => a + l.qty, 0)
    }
  }
  const shiftStart = atLocal(dayStart(now, db.tz), DOCK_DAY.from * 60, db.tz)
  const hours = Math.max(1, (now - shiftStart) / HOUR)
  return { lines, units, perHour: lines / hours, hours }
}

/** Mean minutes a truck spent at the door for today's finished visits (arrival → done). */
export function dockDwell(db: DB, warehouse: string, now: number) {
  const done = dockBoard(db, now, warehouse).filter((d) => d.state === "completed" && d.arrivedAt !== null && d.doneAt !== null)
  if (!done.length) return { minutes: 0, visits: 0 }
  const total = done.reduce((a, d) => a + (d.doneAt! - d.arrivedAt!) / MINUTE, 0)
  return { minutes: total / done.length, visits: done.length }
}

/** Office staff scoped to this warehouse plus the drivers based here who are working now. */
export function staffOnShift(db: DB, warehouse: Warehouse, now: number): { staff: User[]; drivers: Array<{ driver: Driver; status: ReturnType<typeof driverLive> }> } {
  const staff = db.users.filter((u) => u.status === "active" && (u.id === warehouse.managerId || (u.warehouses !== "all" && u.warehouses.includes(warehouse.code))))
  const drivers = db.drivers
    .filter((d) => d.home === warehouse.code)
    .map((driver) => ({ driver, status: driverLive(db, driver, now) }))
    .filter((d) => d.status.status === "on_duty" || d.status.status === "on_break")
  return { staff, drivers }
}

/** Transfers moving between warehouses (in transit now, or dispatched/received today), for the network map. */
export function activeLanes(db: DB, now: number) {
  const today = dayStart(now, db.tz)
  const out = new Map<string, { from: string; to: string; transfers: string[]; moving: boolean }>()
  for (const t of db.transfers) {
    const moving = t.status === "in_transit"
    const today_ = (t.dispatchedAt ?? 0) >= today || (t.receivedAt ?? 0) >= today
    if (!moving && !today_) continue
    const key = `${t.from}>${t.to}`
    const cur = out.get(key) ?? { from: t.from, to: t.to, transfers: [], moving: false }
    cur.transfers.push(t.id)
    cur.moving ||= moving
    out.set(key, cur)
  }
  return [...out.values()]
}

// ── Floor plan ─────────────────────────────────────────────────────────────────────────────────────────────
export type PositionContent =
  | { kind: "sku"; sku: string; qty: number }
  | { kind: "client"; client: string }
  | { kind: "reserved"; sku: string; ref: string; refType: "po" | "transfer" }
  | { kind: "blocked"; reason: string }

export type BayState = "occupied" | "reserved" | "empty" | "blocked"

export interface Bay {
  /** "A-03-12": zone, aisle, bay. */
  id: string
  zone: string
  aisle: number
  bay: number
  /** Index 0 = level 1 (floor). */
  levels: Array<PositionContent | null>
  occupied: number
  reserved: number
  blocked: number
  skus: string[]
}

export interface FloorZone {
  zone: Zone
  /** bays[aisle - 1][bay - 1] */
  bays: Bay[][]
  positions: number
  occupied: number
  reserved: number
  blocked: number
}

export interface FloorPlan {
  zones: FloorZone[]
  positions: number
  occupied: number
  reserved: number
  blocked: number
  empty: number
  utilisation: number
  /** SKU → bays holding it (with the units per bay). */
  skuBays: Map<string, Array<{ bay: string; qty: number; levels: number[] }>>
}

export const bayId = (zone: string, aisle: number, bay: number) => `${zone}-${String(aisle).padStart(2, "0")}-${String(bay).padStart(2, "0")}`

/** Bay state for the heat legend: blocked beats occupied beats reserved beats empty. */
export function bayState(b: Bay): BayState {
  if (b.blocked === b.levels.length) return "blocked"
  if (b.occupied > 0) return "occupied"
  if (b.reserved > 0) return "reserved"
  if (b.blocked > 0) return "blocked"
  return "empty"
}

const STORAGE_KINDS = new Set(["ambient", "bulk", "staging", "chilled"])

/**
 * Lays the warehouse's pallets into its racking: our SKUs in the bins the stock records name (spilling to the next
 * free level when a bin holds several pallets), client storage contracts in clustered runs, inbound POs and
 * transfers reserved next to their SKU, and one damaged rack run blocked. Occupied positions equal
 * `warehouseLoad().occupied`, so the floor plan reads the same utilisation as every other screen.
 */
export function floorPlan(db: DB, w: Warehouse): FloorPlan {
  return memo(db, `floor:${w.code}`, () => {
    const ix = ix_(db, db.anchor)
    const zones = w.zones.filter((z) => z.aisles > 0 && z.bays > 0 && z.levels > 0)
    if (!zones.length) return { zones: [], positions: 0, occupied: 0, reserved: 0, blocked: 0, empty: 0, utilisation: 0, skuBays: new Map() }
    const offsets: number[] = []
    let total = 0
    for (const z of zones) {
      offsets.push(total)
      total += z.aisles * z.bays * z.levels
    }
    const cells: Array<PositionContent | null> = new Array(total).fill(null)
    const zoneIndex = new Map(zones.map((z, i) => [z.id, i]))
    const posOf = (zi: number, aisle: number, bay: number, level: number) => {
      const z = zones[zi]
      return offsets[zi] + ((aisle - 1) * z.bays + (bay - 1)) * z.levels + (level - 1)
    }
    const free = (i: number) => cells[i] === null
    /** Next free position from `start`, walking levels → bays → aisles → zones (wrapping). */
    const probe = (start: number) => {
      for (let k = 0; k < total; k++) {
        const i = (start + k) % total
        if (free(i)) return i
      }
      return -1
    }

    // 1. One damaged rack run: two adjacent bays, every level.
    const h = hashString(w.code)
    const second = zones.findIndex((z, i) => i > 0 && STORAGE_KINDS.has(z.kind))
    const bz = second >= 0 ? second : 0
    const bzone = zones[bz]
    if (bzone.bays >= 2) {
      const ba = (h % bzone.aisles) + 1
      const bb = Math.min(bzone.bays - 1, ((h >>> 5) % (bzone.bays - 1)) + 1)
      for (const bay of [bb, bb + 1])
        for (let l = 1; l <= bzone.levels; l++) cells[posOf(bz, ba, bay, l)] = { kind: "blocked", reason: "Rack upright damaged — out of use until the inspection" }
    }

    // 2. Our SKUs, in the bins the stock records name. Pallets per SKU match warehouseLoad (⌈on hand ÷ units per pallet⌉).
    const levels = (ix.stockByWarehouse.get(w.code) ?? []).filter((s) => s.onHand > 0).sort((a, b) => a.sku.localeCompare(b.sku))
    let skuPlaced = 0
    for (const s of levels) {
      const p = ix.product.get(s.sku)
      if (!p) continue
      let pallets = Math.ceil(s.onHand / p.unitsPerPallet)
      const bins = s.bins.filter((b) => b.qty > 0)
      const shares = bins.length ? bins.map((b) => b.qty / s.onHand) : [1]
      const plan = shares.map((x) => Math.floor(x * pallets))
      let left = pallets - plan.reduce((a, b) => a + b, 0)
      for (let i = 0; left > 0; i = (i + 1) % plan.length, left--) plan[i]++
      let unitsLeft = s.onHand
      plan.forEach((n, bi) => {
        const bin = bins[bi]
        let start: number
        const m = bin?.bin.match(/^([A-Z])-(\d+)-(\d+)-(\d+)$/)
        const zi = m ? zoneIndex.get(m[1]) : undefined
        if (m && zi !== undefined) {
          const z = zones[zi]
          start = posOf(zi, Math.min(+m[2], z.aisles), Math.min(+m[3], z.bays), Math.min(+m[4], z.levels))
        } else {
          const fallback = Math.max(0, zones.findIndex((z) => z.kind === "ambient"))
          start = offsets[fallback] + (hashString(s.sku) % (zones[fallback].aisles * zones[fallback].bays * zones[fallback].levels))
        }
        for (let k = 0; k < n && pallets > 0; k++) {
          const i = probe(start)
          if (i < 0) break
          const qty = pallets === 1 ? unitsLeft : Math.min(unitsLeft, p.unitsPerPallet)
          cells[i] = { kind: "sku", sku: s.sku, qty }
          unitsLeft -= qty
          pallets--
          skuPlaced++
          start = i
        }
      })
    }

    // 3. Client storage contracts: a handful of clients per site, filling clustered runs of bays.
    const storageClients = db.clients
      .filter((c) => c.tier !== "Standard")
      .sort((a, b) => (hashString(a.id + w.code) % 997) - (hashString(b.id + w.code) % 997))
      .slice(0, 4)
      .map((c) => c.id)
    const order: Array<{ i: number; key: number; owner: string }> = []
    zones.forEach((z, zi) => {
      if (!STORAGE_KINDS.has(z.kind)) return
      for (let a = 1; a <= z.aisles; a++)
        for (let b = 1; b <= z.bays; b++) {
          const bh = hashString(`${w.code}:${z.id}:${a}:${Math.floor((b - 1) / 4)}`)
          const owner = storageClients.length ? storageClients[bh % storageClients.length] : ""
          for (let l = 1; l <= z.levels; l++) {
            const i = posOf(zi, a, b, l)
            if (!free(i)) continue
            order.push({ i, key: (bh % 1000) / 1000 + (hashString(`${i}`) % 1000) / 4000 + l * 0.0001, owner })
          }
        }
    })
    order.sort((x, y) => x.key - y.key)
    let clientPlaced = 0
    for (const o of order) {
      if (clientPlaced >= w.clientPallets) break
      if (!free(o.i) || !o.owner) continue
      cells[o.i] = { kind: "client", client: o.owner }
      clientPlaced++
    }
    // Overflow (tiny sites): any free position.
    for (let i = 0; clientPlaced < w.clientPallets && i < total; i++)
      if (free(i) && storageClients.length) {
        cells[i] = { kind: "client", client: storageClients[i % storageClients.length] }
        clientPlaced++
      }

    // 4. Inbound reservations next to the SKU's stock, leaving a little headroom.
    const inb = inbound(db)
    let freeLeft = cells.filter((c) => c === null).length
    for (const s of ix.stockByWarehouse.get(w.code) ?? []) {
      const entry = inb.get(stockKey(s.sku, w.code))
      if (!entry || entry.qty <= 0 || !entry.next) continue
      const p = ix.product.get(s.sku)
      if (!p) continue
      let need = Math.ceil(entry.qty / p.unitsPerPallet)
      let start = cells.findIndex((c) => c?.kind === "sku" && c.sku === s.sku)
      if (start < 0) start = hashString(s.sku) % total
      while (need > 0 && freeLeft > Math.ceil(total * 0.01)) {
        const i = probe(start)
        if (i < 0) break
        cells[i] = { kind: "reserved", sku: s.sku, ref: entry.next.ref, refType: entry.next.type }
        need--
        freeLeft--
        start = i
      }
    }

    // 5. Roll up into bays.
    let occupied = 0
    let reserved = 0
    let blocked = 0
    const skuBays = new Map<string, Array<{ bay: string; qty: number; levels: number[] }>>()
    const fz: FloorZone[] = zones.map((z, zi) => {
      let zo = 0
      let zr = 0
      let zb = 0
      const bays: Bay[][] = []
      for (let a = 1; a <= z.aisles; a++) {
        const row: Bay[] = []
        for (let b = 1; b <= z.bays; b++) {
          const lv: Array<PositionContent | null> = []
          let o = 0
          let r = 0
          let bl = 0
          const skus = new Map<string, { qty: number; levels: number[] }>()
          for (let l = 1; l <= z.levels; l++) {
            const c = cells[posOf(zi, a, b, l)]
            lv.push(c)
            if (!c) continue
            if (c.kind === "sku" || c.kind === "client") o++
            if (c.kind === "reserved") r++
            if (c.kind === "blocked") bl++
            if (c.kind === "sku") {
              const cur = skus.get(c.sku) ?? { qty: 0, levels: [] }
              cur.qty += c.qty
              cur.levels.push(l)
              skus.set(c.sku, cur)
            }
          }
          const id = bayId(z.id, a, b)
          for (const [sku, v] of skus) skuBays.set(sku, [...(skuBays.get(sku) ?? []), { bay: id, qty: v.qty, levels: v.levels }])
          row.push({ id, zone: z.id, aisle: a, bay: b, levels: lv, occupied: o, reserved: r, blocked: bl, skus: [...skus.keys()] })
          zo += o
          zr += r
          zb += bl
        }
        bays.push(row)
      }
      occupied += zo
      reserved += zr
      blocked += zb
      return { zone: z, bays, positions: z.aisles * z.bays * z.levels, occupied: zo, reserved: zr, blocked: zb }
    })
    void skuPlaced
    void clientPlaced
    return { zones: fz, positions: total, occupied, reserved, blocked, empty: total - occupied - reserved - blocked, utilisation: total ? occupied / total : 0, skuBays }
  })
}

/** Utilisation for a warehouse card: the shared metric, with the positions it's measured against. */
export function warehouseCard(db: DB, w: Warehouse, now: number) {
  const load = warehouseLoad(db, w)
  const docks = dockSummary(db, w.code, now)
  return { load, docks }
}

// ── Clients ────────────────────────────────────────────────────────────────────────────────────────────────
export type HealthBand = "healthy" | "watch" | "at_risk"

/** Mock receivables: a deterministic overdue picture per client, plus any order held for credit. */
export function clientReceivables(db: DB, c: Client, now: number) {
  const ix = ix_(db, now)
  const credit = (ix.ordersByClient.get(c.id) ?? []).filter((o) => o.hold?.reason.toLowerCase().includes("credit"))
  const h = hashString(c.id)
  const stats = clientStats(db, c, now)
  const base = c.tier === "Enterprise" ? 0 : h % 5 === 0 ? 1 : 0
  const overdue = Math.min(2, base + credit.length)
  const overdueValue = overdue ? Math.round(((h % 37) / 37) * 4000 + 1800 + stats.open * 0.08) * overdue : 0
  const oldestDays = credit.length ? 61 : overdue ? 34 + (h % 20) : 0
  return { overdue, overdueValue, oldestDays, terms: c.terms }
}

/** Completed-order revenue per week for the last `weeks` weeks (by delivery window), oldest first. */
export function clientRevenueWeeks(db: DB, c: Client, now: number, weeks = 12) {
  return memo(db, `clientRev:${c.id}:${weeks}:${Math.floor(now / DAY)}`, () => {
    const ix = ix_(db, now)
    const end = dayStart(now, db.tz) + DAY
    const start = end - weeks * 7 * DAY
    const out = Array.from({ length: weeks }, (_, i) => ({ week: start + i * 7 * DAY, revenue: 0, orders: 0 }))
    for (const o of ix.ordersByClient.get(c.id) ?? []) {
      if (o.windowTo < start || o.windowTo >= end) continue
      if (orderStatus(db, o, now) !== "completed") continue
      const i = Math.floor((o.windowTo - start) / (7 * DAY))
      out[i].revenue += orderTotal(o)
      out[i].orders++
    }
    return out
  })
}

/**
 * Account health 0–100: on-time delivery against the client's SLA (50 %), order volume trend over the last four
 * weeks vs the four before (30 %) and receivables (20 %). Healthy ≥ 80 · Watch 60–79 · At risk < 60.
 */
export function clientHealth(db: DB, c: Client, now: number) {
  const stats = clientStats(db, c, now)
  const delivery = clientDelivery(db, c, now, 60)
  const weeks = clientRevenueWeeks(db, c, now, 8)
  const recent = weeks.slice(4).reduce((a, w) => a + w.orders, 0)
  const before = weeks.slice(0, 4).reduce((a, w) => a + w.orders, 0)
  const trend = before ? recent / before : recent ? 1.5 : 0
  const rec = clientReceivables(db, c, now)
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  const onTimeScore = delivery.delivered ? clamp((delivery.onTimeRate - 0.8) / Math.max(0.01, c.slaTarget - 0.8)) : stats.state === "dormant" ? 0.5 : 0.8
  const volumeScore = stats.state === "dormant" ? 0 : clamp(0.7 + (trend - 1))
  const paymentScore = rec.overdue === 0 ? 1 : rec.overdue === 1 ? 0.6 : 0.3
  const score = Math.round((onTimeScore * 0.5 + volumeScore * 0.3 + paymentScore * 0.2) * 100)
  const band: HealthBand = score >= 80 ? "healthy" : score >= 60 ? "watch" : "at_risk"
  return { score, band, onTime: delivery.onTimeRate, delivered: delivery.delivered, trend, recentOrders: recent, previousOrders: before, receivables: rec, parts: { onTime: onTimeScore, volume: volumeScore, payment: paymentScore } }
}

/** Orders per service level over the last `days` days. */
export function clientServiceMix(db: DB, c: Client, now: number, days = 90) {
  const from = now - days * DAY
  const m = { same_day: 0, next_day: 0, standard: 0, scheduled: 0 }
  for (const o of ix_(db, now).ordersByClient.get(c.id) ?? []) if (o.createdAt >= from && o.status !== "cancelled") m[o.service]++
  return m
}

/** The client's orders newest first; `recent` = inside the dormancy window. */
export function clientOrders(db: DB, c: Client, now: number) {
  const all = (ix_(db, now).ordersByClient.get(c.id) ?? []).slice().sort((a, b) => b.createdAt - a.createdAt)
  const recent = all.filter((o) => o.createdAt >= now - DORMANT_DAYS * DAY)
  return { all, recent, last: all.find((o) => o.status !== "cancelled") ?? null }
}

export interface PartnerDocument {
  id: string
  name: string
  kind: string
  number: string
  issuedAt: number
  expiresAt: number | null
}

/** Contracts and certificates on file for a client (deterministic per client). */
export function clientDocuments(c: Client, now: number): PartnerDocument[] {
  const h = hashString(c.id)
  const year = new Date(now).getUTCFullYear()
  const docs: PartnerDocument[] = [
    { id: `${c.id}-MSA`, name: "Master services agreement", kind: "Contract", number: `MSA-${(h % 9000) + 1000}`, issuedAt: c.createdAt, expiresAt: c.createdAt + 3 * 365 * DAY },
    { id: `${c.id}-COI`, name: "Certificate of insurance", kind: "Insurance", number: `COI-${(h % 90000) + 10000}`, issuedAt: now - (300 - (h % 40)) * DAY, expiresAt: now + ((h % 9) * 11 + (c.tier === "Standard" ? 4 : 40)) * DAY },
    { id: `${c.id}-RATE`, name: `Rate card ${year}`, kind: "Pricing", number: `RC-${year}-${(h % 90) + 10}`, issuedAt: Date.UTC(year, 0, 1), expiresAt: Date.UTC(year, 11, 31, 23) },
    { id: `${c.id}-CREDIT`, name: "Credit application", kind: "Finance", number: `CA-${(h % 900) + 100}`, issuedAt: c.createdAt - 14 * DAY, expiresAt: null },
  ]
  return docs
}

/** Tax and compliance documents on file for a supplier (deterministic per supplier). */
export function supplierDocuments(s: Supplier, now: number): PartnerDocument[] {
  const h = hashString(s.id)
  const docs: PartnerDocument[] = [
    { id: `${s.id}-W9`, name: "Form W-9", kind: "Tax", number: `EIN ··${String(h % 100).padStart(2, "0")}-···${String(h % 10000).padStart(4, "0")}`, issuedAt: s.createdAt, expiresAt: null },
    { id: `${s.id}-COI`, name: "Certificate of insurance", kind: "Insurance", number: `COI-${(h % 90000) + 10000}`, issuedAt: now - 320 * DAY, expiresAt: now + ((h % 13) * 9 - 6) * DAY },
    { id: `${s.id}-SA`, name: "Supplier agreement", kind: "Contract", number: `SA-${(h % 9000) + 1000}`, issuedAt: s.createdAt, expiresAt: s.createdAt + 3 * 365 * DAY },
  ]
  if (/grocery|health/i.test(s.category)) docs.push({ id: `${s.id}-FS`, name: /grocery/i.test(s.category) ? "Food safety certificate" : "GMP certificate", kind: "Certificate", number: `CERT-${(h % 9000) + 1000}`, issuedAt: now - 200 * DAY, expiresAt: now + ((h % 7) * 23 + 18) * DAY })
  return docs
}

export const documentStatus = (d: PartnerDocument, now: number) => (d.expiresAt === null ? null : docStatus(d.expiresAt, now))

// ── Suppliers ──────────────────────────────────────────────────────────────────────────────────────────────
/** Lead time (order → first receipt, days) per received PO, oldest first. `rush` = booked for same-day delivery. */
export function supplierLeadTimes(db: DB, s: Supplier, now: number) {
  return (ix_(db, now).posBySupplier.get(s.id) ?? [])
    .filter((p) => p.receipts.length)
    .map((p) => ({ po: p.id, at: p.receipts[0].at, days: (p.receipts[0].at - p.createdAt) / DAY, onTime: p.receipts[0].at <= p.expectedAt + 2 * HOUR, rush: p.expectedAt - p.createdAt < DAY }))
    .sort((a, b) => a.at - b.at)
}

/** Mock price variance: invoiced unit cost vs the catalog price list over the last 90 days (positive = paid more). */
export function supplierPriceVariance(s: Supplier) {
  const h = hashString(s.id)
  return ((h % 61) - 18) / 1000
}

/** Scorecard grade from the shared supplier metrics. */
export function supplierScore(db: DB, s: Supplier, now: number) {
  const st = supplierStats(db, s, now)
  const variance = supplierPriceVariance(s)
  const clamp = (v: number) => Math.max(0, Math.min(1, v))
  const lead = clamp(1 - (st.leadDays - s.leadTimeDays) / Math.max(1, s.leadTimeDays))
  const score = Math.round((clamp((st.onTimeRate - 0.7) / 0.3) * 0.4 + clamp((st.fillRate - 0.9) / 0.1) * 0.3 + lead * 0.2 + clamp(1 - Math.max(0, variance) / 0.04) * 0.1) * 100)
  const band: HealthBand = score >= 80 ? "healthy" : score >= 60 ? "watch" : "at_risk"
  return { ...st, variance, score, band }
}

/**
 * Network-wide purchasing, with the same rules as `supplierStats`: spend = received qty × unit cost; on-time = first
 * receipt by expected + 2 h ÷ received POs; fill rate = received qty ÷ ordered qty on received POs.
 */
export function supplierTotals(db: DB, now: number) {
  return memo(db, "supplierTotals", () => {
    let spend = 0
    let received = 0
    let onTime = 0
    let ordered = 0
    let got = 0
    let openValue = 0
    let open = 0
    for (const s of db.suppliers) {
      const st = supplierStats(db, s, now)
      spend += st.spend
      openValue += st.openValue
      open += st.open
    }
    for (const p of db.pos) {
      if (!p.receipts.length) continue
      received++
      if (p.receipts[0].at <= p.expectedAt + 2 * HOUR) onTime++
      ordered += p.lines.reduce((a, l) => a + l.qty, 0)
      got += p.receipts.reduce((a, r) => a + r.lines.reduce((b, l) => b + l.qty, 0), 0)
    }
    return { spend, openValue, open, received, onTimeRate: received ? onTime / received : 0, fillRate: ordered ? got / ordered : 0 }
  })
}

export { poValue }

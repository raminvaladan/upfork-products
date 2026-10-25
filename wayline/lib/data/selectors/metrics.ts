/**
 * Every business metric, implemented once. Pages, KPI tiles, charts and reports all call these, so the same
 * number is identical wherever it appears.
 */
import type { DB } from "@/lib/data/db-types"
import { stockKey } from "@/lib/data/indexes"
import { DAY, HOUR, dayStart } from "@/lib/data/time"
import type { Category, Client, Order, Product, PurchaseOrder, StockLevel, Supplier, Warehouse } from "@/lib/domain/types"
import type { ClientState, StockHealth } from "@/lib/domain/status"
import { DORMANT_DAYS, stockHealth } from "@/lib/domain/thresholds"
import { ix_, orderStatus, orderTotal, routeLive } from "./ops"

// ── Memo helpers ───────────────────────────────────────────────────────────────────────────────────────────
const memoDb = new WeakMap<DB, Map<string, unknown>>()
function memo<T>(db: DB, key: string, fn: () => T): T {
  let m = memoDb.get(db)
  if (!m) memoDb.set(db, (m = new Map()))
  if (m.has(key)) return m.get(key) as T
  const v = fn()
  m.set(key, v)
  return v
}

/** Reorders, inventory and delivery history only change when the DB changes, not every second. */
export const minuteBucket = (now: number) => Math.floor(now / 60_000)

// ── Inventory ──────────────────────────────────────────────────────────────────────────────────────────────
const RESERVING = new Set(["confirmed", "on_hold"])

/** Units promised to confirmed orders that haven't been picked yet, per SKU × warehouse. */
export function reservations(db: DB): Map<string, number> {
  return memo(db, "reserved", () => {
    const m = new Map<string, number>()
    for (const o of db.orders) {
      if (!RESERVING.has(o.status)) continue
      for (const l of o.lines) m.set(stockKey(l.sku, o.warehouse), (m.get(stockKey(l.sku, o.warehouse)) ?? 0) + l.qty)
    }
    return m
  })
}

/** Average units picked per day over the last 30 days, per SKU × warehouse. */
export function dailySales(db: DB, now: number): Map<string, number> {
  return memo(db, `sales:${Math.floor(now / DAY)}`, () => {
    const from = now - 30 * DAY
    const m = new Map<string, number>()
    for (const e of db.ledger) if (e.type === "sale" && e.at >= from && e.at <= now) m.set(stockKey(e.sku, e.warehouse), (m.get(stockKey(e.sku, e.warehouse)) ?? 0) - e.qty)
    for (const [k, v] of m) m.set(k, v / 30)
    return m
  })
}

/** Open inbound quantity (POs not fully received + transfers in transit), and the next arrival. */
export function inbound(db: DB): Map<string, { qty: number; next: { at: number; ref: string; type: "po" | "transfer" } | null }> {
  return memo(db, "inbound", () => {
    const m = new Map<string, { qty: number; next: { at: number; ref: string; type: "po" | "transfer" } | null }>()
    const add = (k: string, qty: number, at: number, ref: string, type: "po" | "transfer") => {
      const cur = m.get(k) ?? { qty: 0, next: null }
      cur.qty += qty
      if (!cur.next || at < cur.next.at) cur.next = { at, ref, type }
      m.set(k, cur)
    }
    for (const p of db.pos) {
      if (p.status !== "confirmed" && p.status !== "in_transit" && p.status !== "partial") continue
      for (const l of p.lines) {
        const got = p.receipts.reduce((a, r) => a + (r.lines.find((x) => x.sku === l.sku)?.qty ?? 0), 0)
        if (l.qty - got > 0 && p.status !== "partial") add(stockKey(l.sku, p.warehouse), l.qty - got, p.expectedAt, p.id, "po")
      }
    }
    for (const t of db.transfers) if (t.status === "in_transit") for (const l of t.lines) add(stockKey(l.sku, t.to), l.qty, (t.dispatchedAt ?? 0) + DAY, t.id, "transfer")
    return m
  })
}

export interface StockRow {
  level: StockLevel
  product: Product
  onHand: number
  reserved: number
  available: number
  health: StockHealth
  daysOfCover: number
  inbound: number
  nextInbound: { at: number; ref: string; type: "po" | "transfer" } | null
  value: number
}

export function stockRow(db: DB, level: StockLevel, now: number): StockRow {
  const ix = ix_(db, now)
  const k = stockKey(level.sku, level.warehouse)
  const reserved = reservations(db).get(k) ?? 0
  const available = level.onHand - reserved
  const sold = dailySales(db, now).get(k) ?? 0
  const inb = inbound(db).get(k)
  const product = ix.product.get(level.sku)!
  return {
    level,
    product,
    onHand: level.onHand,
    reserved,
    available,
    health: stockHealth(available, level.reorderPoint),
    daysOfCover: sold > 0 ? Math.max(0, available) / sold : Infinity,
    inbound: inb?.qty ?? 0,
    nextInbound: inb?.next ?? null,
    value: level.onHand * product.cost,
  }
}

export function productStock(db: DB, sku: string, now: number) {
  const ix = ix_(db, now)
  const rows = (ix.stockBySku.get(sku) ?? []).map((l) => stockRow(db, l, now))
  const onHand = rows.reduce((a, r) => a + r.onHand, 0)
  const reserved = rows.reduce((a, r) => a + r.reserved, 0)
  const rop = rows.reduce((a, r) => a + r.level.reorderPoint, 0)
  const available = onHand - reserved
  const worst = rows.some((r) => r.health === "out") ? "out" : rows.some((r) => r.health === "low") ? "low" : stockHealth(available, rop)
  return { rows, onHand, reserved, available, rop, health: (onHand - reserved <= 0 ? "out" : worst) as StockHealth, inbound: rows.reduce((a, r) => a + r.inbound, 0) }
}

export function allStockRows(db: DB, now: number): StockRow[] {
  return memo(db, `rows:${Math.floor(now / DAY)}`, () => db.stock.map((l) => stockRow(db, l, now)))
}

export function inventoryValue(db: DB, warehouse?: string) {
  const ix = ix_(db, db.anchor)
  let v = 0
  for (const s of db.stock) if (!warehouse || s.warehouse === warehouse) v += s.onHand * ix.product.get(s.sku)!.cost
  return v
}

/** Σ open-order shortfall × price: confirmed demand the shelves can't cover. */
export function revenueAtRisk(db: DB, now: number) {
  let total = 0
  const items: Array<{ sku: string; warehouse: string; short: number; value: number }> = []
  for (const r of allStockRows(db, now)) {
    if (r.available >= 0) continue
    const short = -r.available
    const value = short * r.product.price
    total += value
    items.push({ sku: r.level.sku, warehouse: r.level.warehouse, short, value })
  }
  return { total, items }
}

export function stockHealthCounts(db: DB, now: number) {
  const out: Record<StockHealth, number> = { healthy: 0, watch: 0, low: 0, out: 0 }
  for (const r of allStockRows(db, now)) out[r.health]++
  return out
}

/** Per category: Σ available ÷ Σ reorder point, judged with the shared thresholds. */
export function healthByCategory(db: DB, now: number) {
  const m = new Map<Category, { available: number; rop: number; skus: number; low: number; out: number }>()
  for (const r of allStockRows(db, now)) {
    const c = r.product.category
    const cur = m.get(c) ?? { available: 0, rop: 0, skus: 0, low: 0, out: 0 }
    cur.available += Math.max(0, r.available)
    cur.rop += r.level.reorderPoint
    cur.skus++
    if (r.health === "low") cur.low++
    if (r.health === "out") cur.out++
    m.set(c, cur)
  }
  return [...m].map(([category, v]) => ({ category, ratio: v.rop ? v.available / v.rop : 0, health: stockHealth(v.available, v.rop), ...v }))
}

/** Occupied pallet positions ÷ total positions. */
export function warehouseLoad(db: DB, w: Warehouse) {
  const ix = ix_(db, db.anchor)
  let skuPallets = 0
  let units = 0
  for (const s of ix.stockByWarehouse.get(w.code) ?? []) {
    units += s.onHand
    skuPallets += Math.ceil(s.onHand / ix.product.get(s.sku)!.unitsPerPallet)
  }
  const occupied = skuPallets + w.clientPallets
  return { occupied, positions: w.positions, utilisation: occupied / w.positions, skuPallets, clientPallets: w.clientPallets, units, skus: (ix.stockByWarehouse.get(w.code) ?? []).filter((s) => s.onHand > 0).length }
}

/** COGS(period) ÷ average inventory value(period). `annualised` scales to 365 days. */
export function turnover(db: DB, days: number, now: number) {
  return memo(db, `turnover:${days}:${Math.floor(now / DAY)}`, () => {
    const from = now - days * DAY
    const ix = ix_(db, now)
    let cogs = 0
    const end = inventoryValue(db)
    // Walk the ledger backwards to sample inventory value daily across the period.
    const entries = db.ledger.filter((e) => e.at > from)
    const samples: number[] = [end]
    let value = end
    let di = 1
    for (let i = entries.length - 1; i >= 0; i--) {
      const e = entries[i]
      if (e.type === "sale") cogs += -e.qty * e.unitCost
      while (e.at < now - di * DAY && di <= days) {
        samples.push(value)
        di++
      }
      value -= e.qty * ix.product.get(e.sku)!.cost
    }
    while (samples.length < days + 1) samples.push(value)
    const avg = samples.reduce((a, b) => a + b, 0) / samples.length
    const t = avg ? cogs / avg : 0
    return { turnover: t, annualised: (t * 365) / days, cogs, avgValue: avg }
  })
}

/** Turnover per category over a period (shares the same definition). */
export function turnoverByCategory(db: DB, days: number, now: number) {
  return memo(db, `turnoverCat:${days}:${Math.floor(now / DAY)}`, () => {
    const ix = ix_(db, now)
    const from = now - days * DAY
    const cogs = new Map<string, number>()
    for (const e of db.ledger) if (e.type === "sale" && e.at > from) cogs.set(ix.product.get(e.sku)!.category, (cogs.get(ix.product.get(e.sku)!.category) ?? 0) - e.qty * e.unitCost)
    const value = new Map<string, number>()
    for (const s of db.stock) {
      const p = ix.product.get(s.sku)!
      value.set(p.category, (value.get(p.category) ?? 0) + s.onHand * p.cost)
    }
    return [...value].map(([category, v]) => ({ category, annualised: v ? ((cogs.get(category) ?? 0) / v) * (365 / days) : 0 })).sort((a, b) => b.annualised - a.annualised)
  })
}

// ── Delivery performance (history is per DB; today is live) ────────────────────────────────────────────────
export interface DayStats {
  day: number
  deliveries: number
  onTime: number
  failed: number
  attempts: number
  revenue: number
  orders: number
  routes: number
  vehicleHours: number
}

export function dailyStats(db: DB, now: number): DayStats[] {
  const today = dayStart(now, db.tz)
  const history = memo(db, `daily:${today}`, () => {
    const map = new Map<number, DayStats>()
    const get = (day: number) => {
      let s = map.get(day)
      if (!s) map.set(day, (s = { day, deliveries: 0, onTime: 0, failed: 0, attempts: 0, revenue: 0, orders: 0, routes: 0, vehicleHours: 0 }))
      return s
    }
    const ix = ix_(db, now)
    for (const r of db.routes) {
      if (r.date >= today) continue
      const s = get(r.date)
      s.routes++
      s.vehicleHours += (r.endAt - r.departAt) / HOUR
      for (const st of r.stops) {
        if (!st.outcome || !st.doneAt) continue
        s.attempts++
        if (st.outcome === "failed") s.failed++
        else {
          s.deliveries++
          if (st.doneAt <= st.windowTo) s.onTime++
          const o = ix.order.get(st.order)
          if (o) s.revenue += orderTotal(o)
        }
      }
    }
    for (const o of db.orders) if (o.createdAt < today) get(dayStart(o.createdAt, db.tz)).orders++
    return [...map.values()].sort((a, b) => a.day - b.day)
  })
  // Today, live.
  const ix = ix_(db, now)
  const t: DayStats = { day: today, deliveries: 0, onTime: 0, failed: 0, attempts: 0, revenue: 0, orders: 0, routes: 0, vehicleHours: 0 }
  for (const r of ix.todayRoutes) {
    const rl = routeLive(db, r, now)
    if (!rl.departed) continue
    t.routes++
    t.vehicleHours += (Math.min(now, r.endAt) - r.departAt) / HOUR
    for (const s of rl.stops) {
      if (s.state === "done") {
        t.deliveries++
        t.attempts++
        if (!s.late) t.onTime++
        const o = ix.order.get(s.order)
        if (o) t.revenue += orderTotal(o)
      } else if (s.state === "failed") {
        t.failed++
        t.attempts++
      }
    }
  }
  for (const o of db.orders) if (o.createdAt >= today && o.createdAt <= now) t.orders++
  return [...history, t]
}

export function periodStats(db: DB, now: number, days: number, offsetDays = 0) {
  const all = dailyStats(db, now)
  const today = dayStart(now, db.tz)
  // Day arithmetic through noon, so a period that crosses a daylight-saving change still starts on a midnight.
  const end = dayStart(today - offsetDays * DAY + 12 * HOUR, db.tz)
  const from = dayStart(end - (days - 1) * DAY + 12 * HOUR, db.tz)
  const rows = all.filter((d) => d.day >= from && d.day <= end)
  const sum = (k: keyof DayStats) => rows.reduce((a, r) => a + (r[k] as number), 0)
  const deliveries = sum("deliveries")
  const attempts = sum("attempts")
  return {
    rows,
    deliveries,
    onTimeRate: deliveries ? sum("onTime") / deliveries : 0,
    failedRate: attempts ? sum("failed") / attempts : 0,
    failed: sum("failed"),
    revenue: sum("revenue"),
    orders: sum("orders"),
    routes: sum("routes"),
    vehicleHours: sum("vehicleHours"),
  }
}

/** Mean hours from order created to proof of delivery, over delivered orders in the period. */
export function avgDeliveryHours(db: DB, now: number, days: number) {
  return memo(db, `avgDel:${days}:${Math.floor(now / DAY)}`, () => {
    const ix = ix_(db, now)
    const from = now - days * DAY
    let total = 0
    let n = 0
    for (const r of db.routes)
      for (const s of r.stops) {
        if (s.outcome !== "delivered" || !s.doneAt || s.doneAt < from || s.doneAt > now) continue
        const o = ix.order.get(s.order)
        if (!o) continue
        total += (s.doneAt - o.createdAt) / HOUR
        n++
      }
    return n ? total / n : 0
  })
}

/** Deliveries per weekday × hour over the last N days (heatmap). */
export function deliveryHeatmap(db: DB, now: number, days = 28) {
  return memo(db, `heat:${days}:${Math.floor(now / DAY)}`, () => {
    const grid = Array.from({ length: 7 }, () => new Array(24).fill(0) as number[])
    const from = now - days * DAY
    for (const r of db.routes)
      for (const s of r.stops) {
        if (s.outcome !== "delivered" || !s.doneAt || s.doneAt < from) continue
        const off = new Date(s.doneAt + tzOffsetFor(db, s.doneAt))
        grid[off.getUTCDay()][off.getUTCHours()]++
      }
    return grid
  })
}

import { zoneOffset } from "@/lib/data/time"
const tzOffsetFor = (db: DB, t: number) => zoneOffset(t, db.tz)

/** Failure reasons over a period (customer service report). */
export function failureReasons(db: DB, now: number, days: number) {
  // The same calendar days as periodStats, so the reasons add up to the period's failed attempts.
  const from = dayStart(dayStart(now, db.tz) - (days - 1) * DAY + 12 * HOUR, db.tz)
  const m = new Map<string, number>()
  for (const s of db.shipments) {
    if (!s.failReason) continue
    const ev = s.events.find((e) => e.type === "failed")
    const at = ev?.at ?? s.createdAt
    if (at < from) continue
    m.set(s.failReason, (m.get(s.failReason) ?? 0) + 1)
  }
  return [...m].map(([reason, count]) => ({ reason, count })).sort((a, b) => b.count - a.count)
}

// ── Clients & suppliers ────────────────────────────────────────────────────────────────────────────────────
export function clientStats(db: DB, c: Client, now: number) {
  return memo(db, `client:${c.id}:${minuteBucket(now)}`, () => {
    const ix = ix_(db, now)
    const orders = ix.ordersByClient.get(c.id) ?? []
    let ltv = 0
    let open = 0
    let completed = 0
    let last = 0
    for (const o of orders) {
      const st = orderStatus(db, o, now)
      if (st === "completed") {
        ltv += orderTotal(o)
        completed++
      } else if (st !== "cancelled" && st !== "draft") open += orderTotal(o)
      if (st !== "cancelled" && o.createdAt > last) last = o.createdAt
    }
    const state: ClientState = last && now - last <= DORMANT_DAYS * DAY ? "active" : "dormant"
    return { ltv, open, completed, orders: orders.length, last, state }
  })
}

export function clientDelivery(db: DB, c: Client, now: number, days = 60) {
  const ix = ix_(db, now)
  const from = now - days * DAY
  let delivered = 0
  let onTime = 0
  for (const o of ix.ordersByClient.get(c.id) ?? []) {
    if (o.createdAt < from - 3 * DAY) continue
    for (const s of ix.shipmentsByOrder.get(o.id) ?? []) {
      const loc = ix.stopOf.get(s.id)
      if (!loc) continue
      const st = loc.route.stops[loc.index]
      if (st.outcome !== "delivered" || !st.doneAt || st.doneAt < from) continue
      delivered++
      if (st.doneAt <= st.windowTo) onTime++
    }
  }
  return { delivered, onTimeRate: delivered ? onTime / delivered : 0 }
}

export function supplierStats(db: DB, s: Supplier, now: number) {
  return memo(db, `supplier:${s.id}`, () => {
    const ix = ix_(db, now)
    const pos = ix.posBySupplier.get(s.id) ?? []
    let spend = 0
    let received = 0
    let onTime = 0
    let ordered = 0
    let got = 0
    let leadSum = 0
    for (const p of pos) {
      for (const r of p.receipts) for (const l of r.lines) spend += l.qty * (p.lines.find((x) => x.sku === l.sku)?.unitCost ?? 0)
      if (!p.receipts.length) continue
      received++
      if (p.receipts[0].at <= p.expectedAt + 2 * HOUR) onTime++
      ordered += p.lines.reduce((a, l) => a + l.qty, 0)
      got += p.receipts.reduce((a, r) => a + r.lines.reduce((b, l) => b + l.qty, 0), 0)
      leadSum += (p.receipts[0].at - p.createdAt) / DAY
    }
    const open = pos.filter((p) => p.status === "confirmed" || p.status === "in_transit" || p.status === "partial")
    return {
      spend,
      pos: pos.length,
      open: open.length,
      openValue: open.reduce((a, p) => a + poValue(p), 0),
      onTimeRate: received ? onTime / received : 0,
      fillRate: ordered ? got / ordered : 0,
      leadDays: received ? leadSum / received : s.leadTimeDays,
      products: db.products.filter((p) => p.supplier === s.id).length,
    }
  })
}

export const poValue = (p: PurchaseOrder) => p.lines.reduce((a, l) => a + l.qty * l.unitCost, 0)
export const poReceived = (p: PurchaseOrder) => p.receipts.reduce((a, r) => a + r.lines.reduce((b, l) => b + l.qty, 0), 0)
export const poOrdered = (p: PurchaseOrder) => p.lines.reduce((a, l) => a + l.qty, 0)

export function orderValueOpen(db: DB, now: number) {
  let v = 0
  for (const o of db.orders) {
    const st = orderStatus(db, o, now)
    if (st !== "completed" && st !== "cancelled" && st !== "draft") v += orderTotal(o)
  }
  return v
}

export type { Order }

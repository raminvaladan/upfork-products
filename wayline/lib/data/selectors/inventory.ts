/**
 * Inventory selectors that sit on top of `metrics.ts`: ledger balances and reconciliation, ABC analysis, the
 * stock-movement waterfall, reorder suggestions, availability projections, purchasing and transfer summaries,
 * and adjustment values. Pure functions over the DB, memoised per DB version, so every inventory screen (and
 * Reports) reads the same numbers.
 */
import type { DB } from "@/lib/data/db-types"
import { stockKey } from "@/lib/data/indexes"
import { DAY, HOUR, dayStart } from "@/lib/data/time"
import type { ActivityEvent, AdjustmentReason, LedgerEntry, LedgerType, Product, PurchaseOrder, StockAdjustment, StockTransfer, WarehouseCode } from "@/lib/domain/types"
import { ADJUSTMENT_APPROVAL_VALUE, stockHealth } from "@/lib/domain/thresholds"
import type { StockHealth } from "@/lib/domain/status"
import { ix_ } from "./ops"
import { allStockRows, dailySales, inbound, poOrdered, poReceived, poValue, productStock, supplierStats, type StockRow } from "./metrics"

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
const dayKey = (now: number) => Math.floor(now / DAY)

// ── Ledger ─────────────────────────────────────────────────────────────────────────────────────────────────
/** Ledger entries in time order (the viewer's own rows can be appended out of order after a reload). */
export function ledgerChrono(db: DB): LedgerEntry[] {
  return memo(db, "ledgerChrono", () => {
    const idx = db.ledger.map((_, i) => i)
    idx.sort((a, b) => db.ledger[a].at - db.ledger[b].at || a - b)
    return idx.map((i) => db.ledger[i])
  })
}

/** Ledger newest first, for the Stock ledger table. */
export function ledgerNewestFirst(db: DB): LedgerEntry[] {
  return memo(db, "ledgerNewest", () => ledgerChrono(db).slice().reverse())
}

/** Running balance per SKU × warehouse after each entry, keyed by ledger entry id. Computed once per DB. */
export function ledgerBalances(db: DB): Map<string, number> {
  return memo(db, "ledgerBalances", () => {
    const running = new Map<string, number>()
    const out = new Map<string, number>()
    for (const e of ledgerChrono(db)) {
      const k = stockKey(e.sku, e.warehouse)
      const b = (running.get(k) ?? 0) + e.qty
      running.set(k, b)
      out.set(e.id, b)
    }
    return out
  })
}

/** Σ ledger quantity per SKU × warehouse (what the books say is on the shelf). */
export function ledgerSums(db: DB): Map<string, number> {
  return memo(db, "ledgerSums", () => {
    const m = new Map<string, number>()
    for (const e of db.ledger) m.set(stockKey(e.sku, e.warehouse), (m.get(stockKey(e.sku, e.warehouse)) ?? 0) + e.qty)
    return m
  })
}

export interface ReconcileRow {
  key: string
  sku: string
  warehouse: WarehouseCode
  product: Product
  /** Σ ledger entries. */
  ledger: number
  /** Counted quantity in the bins. */
  onHand: number
  /** Counted − ledger: negative means the shelf holds fewer units than the books. */
  variance: number
  /** Variance × unit cost. */
  value: number
}

/** Ledger sum vs counted on-hand per SKU × warehouse, variances first (largest value first). */
export function reconcile(db: DB): ReconcileRow[] {
  return memo(db, "reconcile", () => {
    const ix = ix_(db, db.anchor)
    const sums = ledgerSums(db)
    const rows: ReconcileRow[] = db.stock.map((s) => {
      const k = stockKey(s.sku, s.warehouse)
      const ledger = sums.get(k) ?? 0
      const product = ix.product.get(s.sku)!
      const variance = s.onHand - ledger
      return { key: k, sku: s.sku, warehouse: s.warehouse, product, ledger, onHand: s.onHand, variance, value: variance * product.cost }
    })
    return rows.sort((a, b) => Math.abs(b.value) - Math.abs(a.value) || a.sku.localeCompare(b.sku) || a.warehouse.localeCompare(b.warehouse))
  })
}

/** Units in / out / net and the number of movements in a period (opening balances excluded). */
export function ledgerFlow(db: DB, now: number, days: number) {
  return memo(db, `flow:${days}:${Math.floor(now / 60_000)}`, () => {
    const from = now - days * DAY
    let unitsIn = 0
    let unitsOut = 0
    let count = 0
    const byDay = new Map<number, number>()
    for (const e of db.ledger) {
      if (e.type === "opening" || e.at < from || e.at > now) continue
      count++
      if (e.qty > 0) unitsIn += e.qty
      else unitsOut += e.qty
      const d = dayStart(e.at, db.tz)
      byDay.set(d, (byDay.get(d) ?? 0) + 1)
    }
    const today = dayStart(now, db.tz)
    const spark = Array.from({ length: 14 }, (_, i) => byDay.get(today - (13 - i) * DAY) ?? 0)
    return { unitsIn, unitsOut, net: unitsIn + unitsOut, count, spark }
  })
}

// ── Stock movement waterfall ───────────────────────────────────────────────────────────────────────────────
export interface MovementBuckets {
  opening: number
  receipts: number
  sales: number
  transfers: number
  adjustments: number
  closing: number
}

const BUCKET: Record<LedgerType, keyof MovementBuckets | null> = {
  opening: null,
  receipt: "receipts",
  sale: "sales",
  transfer_in: "transfers",
  transfer_out: "transfers",
  adjustment: "adjustments",
  return: "adjustments",
}

/**
 * Opening → receipts → sales → transfers (net; in-transit stock shows as a negative) → adjustments → closing,
 * in units and at unit cost, built from the ledger. Closing equals the ledger balance at `now`.
 */
export function stockMovement(db: DB, now: number, days: number, warehouse?: string) {
  return memo(db, `movement:${days}:${warehouse ?? "all"}:${Math.floor(now / 60_000)}`, () => {
    const ix = ix_(db, now)
    const from = now - days * DAY
    const units: MovementBuckets = { opening: 0, receipts: 0, sales: 0, transfers: 0, adjustments: 0, closing: 0 }
    const value: MovementBuckets = { opening: 0, receipts: 0, sales: 0, transfers: 0, adjustments: 0, closing: 0 }
    for (const e of db.ledger) {
      if (warehouse && e.warehouse !== warehouse) continue
      if (e.at > now) continue
      const cost = ix.product.get(e.sku)?.cost ?? e.unitCost
      if (e.at < from) {
        units.opening += e.qty
        value.opening += e.qty * cost
        continue
      }
      const b = BUCKET[e.type]
      if (!b) {
        // An opening stock take inside the period counts toward the opening balance.
        units.opening += e.qty
        value.opening += e.qty * cost
        continue
      }
      units[b] += e.qty
      value[b] += e.qty * cost
    }
    units.closing = units.opening + units.receipts + units.sales + units.transfers + units.adjustments
    value.closing = value.opening + value.receipts + value.sales + value.transfers + value.adjustments
    return { units, value }
  })
}

// ── Reorder intelligence ───────────────────────────────────────────────────────────────────────────────────
export interface ReorderRow extends StockRow {
  key: string
  /** Order-up-to (reorder point + reorder qty) − available − inbound, never negative. */
  suggested: number
  leadDays: number
  /** Stocks out before a new order placed today could arrive. */
  beforeLead: boolean
}

/** Positions below their reorder point, or that will run dry inside the supplier's lead time. */
export function reorderSuggestions(db: DB, now: number): ReorderRow[] {
  return memo(db, `reorder:${dayKey(now)}`, () => {
    const ix = ix_(db, now)
    const out: ReorderRow[] = []
    for (const r of allStockRows(db, now)) {
      const lead = ix.supplier.get(r.product.supplier)?.leadTimeDays ?? 5
      const beforeLead = Number.isFinite(r.daysOfCover) && r.daysOfCover < lead
      if (r.available >= r.level.reorderPoint && !beforeLead) continue
      const suggested = Math.max(0, Math.ceil(r.level.reorderPoint + r.level.reorderQty - r.available - r.inbound))
      out.push({ ...r, key: stockKey(r.level.sku, r.level.warehouse), suggested, leadDays: lead, beforeLead })
    }
    const rank = { out: 0, low: 1, watch: 2, healthy: 3 } as const
    return out.sort((a, b) => rank[a.health] - rank[b.health] || a.daysOfCover - b.daysOfCover || a.available - b.available)
  })
}

/** Stock positions (SKU × warehouse) and distinct SKUs below their reorder point. */
export function belowReorderPoint(db: DB, now: number) {
  const rows = allStockRows(db, now).filter((r) => r.available < r.level.reorderPoint)
  return { positions: rows.length, skus: new Set(rows.map((r) => r.level.sku)).size, total: db.stock.length }
}

/** Median days of cover across positions that sold anything in the last 30 days. */
export function medianDaysOfCover(db: DB, now: number) {
  return memo(db, `doc:${dayKey(now)}`, () => {
    const v = allStockRows(db, now)
      .map((r) => r.daysOfCover)
      .filter((d) => Number.isFinite(d))
      .sort((a, b) => a - b)
    if (!v.length) return 0
    const m = Math.floor(v.length / 2)
    return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
  })
}

// ── ABC analysis ───────────────────────────────────────────────────────────────────────────────────────────
/** Class A = SKUs making up the first 80% of consumption value, B = the next 15%, C = the rest. */
export const ABC_SPLIT = { a: 0.8, b: 0.95 } as const
export type AbcClass = "A" | "B" | "C"

export interface AbcItem {
  sku: string
  product: Product
  value: number
  units: number
  share: number
  cum: number
  cls: AbcClass
}

/** SKUs ranked by consumption value (units sold × unit cost) over the period. */
export function abcAnalysis(db: DB, now: number, days = 60) {
  return memo(db, `abc:${days}:${dayKey(now)}`, () => {
    const ix = ix_(db, now)
    const from = now - days * DAY
    const value = new Map<string, number>()
    const units = new Map<string, number>()
    for (const p of db.products) {
      value.set(p.sku, 0)
      units.set(p.sku, 0)
    }
    for (const e of db.ledger) {
      if (e.type !== "sale" || e.at < from || e.at > now) continue
      value.set(e.sku, (value.get(e.sku) ?? 0) - e.qty * e.unitCost)
      units.set(e.sku, (units.get(e.sku) ?? 0) - e.qty)
    }
    const total = [...value.values()].reduce((a, b) => a + b, 0) || 1
    let cum = 0
    const items: AbcItem[] = [...value]
      .sort((a, b) => b[1] - a[1])
      .map(([sku, v]) => {
        const before = cum
        cum += v / total
        const cls: AbcClass = before < ABC_SPLIT.a ? "A" : before < ABC_SPLIT.b ? "B" : "C"
        return { sku, product: ix.product.get(sku)!, value: v, units: units.get(sku) ?? 0, share: v / total, cum, cls }
      })
    const classes = (["A", "B", "C"] as const).map((c) => {
      const list = items.filter((i) => i.cls === c)
      return { cls: c, count: list.length, value: list.reduce((a, i) => a + i.value, 0), share: list.reduce((a, i) => a + i.share, 0) }
    })
    return { items, classes, total }
  })
}

// ── Product stock in a warehouse scope ─────────────────────────────────────────────────────────────────────
/**
 * `productStock` restricted to some warehouses (all when empty). Same health rule: any position out → out,
 * any position low → low, otherwise judged on the totals.
 */
export function scopedProductStock(db: DB, sku: string, now: number, warehouses: string[] = []) {
  if (!warehouses.length || warehouses.length >= db.warehouses.length) {
    const s = productStock(db, sku, now)
    return { onHand: s.onHand, reserved: s.reserved, available: s.available, rop: s.rop, health: s.health, inbound: s.inbound, rows: s.rows }
  }
  const rows = productStock(db, sku, now).rows.filter((r) => warehouses.includes(r.level.warehouse))
  const onHand = rows.reduce((a, r) => a + r.onHand, 0)
  const reserved = rows.reduce((a, r) => a + r.reserved, 0)
  const rop = rows.reduce((a, r) => a + r.level.reorderPoint, 0)
  const available = onHand - reserved
  const health: StockHealth = available <= 0 || rows.some((r) => r.health === "out") ? "out" : rows.some((r) => r.health === "low") ? "low" : stockHealth(available, rop)
  return { onHand, reserved, available, rop, health, inbound: rows.reduce((a, r) => a + r.inbound, 0), rows }
}

// ── Product analytics ──────────────────────────────────────────────────────────────────────────────────────
/** Average daily units sold (last 30 days) for a SKU, across the network or one warehouse. */
export function dailyDemand(db: DB, now: number, sku: string, warehouse?: string) {
  const m = dailySales(db, now)
  let v = 0
  for (const w of db.warehouses) if (!warehouse || w.code === warehouse) v += m.get(stockKey(sku, w.code)) ?? 0
  return v
}

export interface ProjectionPoint {
  day: number
  available: number
  inbound: number
  demand: number
  arrivals: Array<{ ref: string; type: "po" | "transfer"; qty: number }>
}

/**
 * Availability for the next `days` days: today's available, minus average daily demand, plus open PO lines and
 * transfers in transit on the day they are due.
 */
export function availabilityProjection(db: DB, now: number, sku: string, days = 14, warehouse?: string): ProjectionPoint[] {
  return memo(db, `proj:${sku}:${days}:${warehouse ?? "all"}:${Math.floor(now / 60_000)}`, () => {
    const rows = allStockRows(db, now).filter((r) => r.level.sku === sku && (!warehouse || r.level.warehouse === warehouse))
    const start = rows.reduce((a, r) => a + r.available, 0)
    const demand = dailyDemand(db, now, sku, warehouse)
    const today = dayStart(now, db.tz)
    const arrivals = new Map<number, ProjectionPoint["arrivals"]>()
    const add = (at: number, a: ProjectionPoint["arrivals"][number]) => {
      const d = Math.max(0, Math.round((dayStart(at, db.tz) - today) / DAY))
      arrivals.set(d, [...(arrivals.get(d) ?? []), a])
    }
    for (const p of db.pos) {
      if (p.status !== "confirmed" && p.status !== "in_transit" && p.status !== "partial") continue
      if (warehouse && p.warehouse !== warehouse) continue
      for (const l of p.lines) {
        if (l.sku !== sku) continue
        const got = p.receipts.reduce((a, r) => a + (r.lines.find((x) => x.sku === sku)?.qty ?? 0), 0)
        if (l.qty - got > 0) add(Math.max(now, p.expectedAt), { ref: p.id, type: "po", qty: l.qty - got })
      }
    }
    for (const t of db.transfers) {
      if (t.status !== "in_transit" || (warehouse && t.to !== warehouse)) continue
      for (const l of t.lines) if (l.sku === sku) add(Math.max(now, transferEta(t)), { ref: t.id, type: "transfer", qty: l.qty })
    }
    const out: ProjectionPoint[] = []
    let avail = start
    for (let d = 0; d <= days; d++) {
      const arr = arrivals.get(d) ?? []
      const inb = arr.reduce((a, x) => a + x.qty, 0)
      if (d > 0) avail -= demand
      avail += inb
      out.push({ day: today + d * DAY, available: Math.round(avail), inbound: inb, demand, arrivals: arr })
    }
    return out
  })
}

export interface SalesPoint {
  day: number
  units: number
  revenue: number
  cost: number
  margin: number
}

/** Daily units sold, revenue (units × price), cost (units × unit cost) and margin for a SKU. */
export function productSales(db: DB, now: number, sku: string, days = 60): SalesPoint[] {
  return memo(db, `sales:${sku}:${days}:${dayKey(now)}`, () => {
    const ix = ix_(db, now)
    const p = ix.product.get(sku)
    const today = dayStart(now, db.tz)
    const from = today - (days - 1) * DAY
    const map = new Map<number, SalesPoint>()
    for (let d = 0; d < days; d++) map.set(from + d * DAY, { day: from + d * DAY, units: 0, revenue: 0, cost: 0, margin: 0 })
    if (!p) return [...map.values()]
    for (const e of ix.ledgerBySku.get(sku) ?? []) {
      if (e.type !== "sale" || e.at < from || e.at > now) continue
      const pt = map.get(dayStart(e.at, db.tz))
      if (!pt) continue
      const u = -e.qty
      pt.units += u
      pt.revenue += u * p.price
      pt.cost += u * e.unitCost
    }
    for (const pt of map.values()) pt.margin = pt.revenue - pt.cost
    return [...map.values()]
  })
}

// ── Purchasing ─────────────────────────────────────────────────────────────────────────────────────────────
export interface PoLineProgress {
  sku: string
  ordered: number
  received: number
  damaged: number
  remaining: number
  unitCost: number
}

export function poProgress(po: PurchaseOrder) {
  const lines: PoLineProgress[] = po.lines.map((l) => {
    let received = 0
    let damaged = 0
    for (const r of po.receipts)
      for (const x of r.lines)
        if (x.sku === l.sku) {
          received += x.qty
          damaged += x.damaged
        }
    return { sku: l.sku, ordered: l.qty, received, damaged, remaining: Math.max(0, l.qty - received), unitCost: l.unitCost }
  })
  const ordered = poOrdered(po)
  const received = poReceived(po)
  return {
    lines,
    ordered,
    received,
    damaged: lines.reduce((a, l) => a + l.damaged, 0),
    remaining: lines.reduce((a, l) => a + l.remaining, 0),
    ratio: ordered ? Math.min(1, received / ordered) : 0,
    value: poValue(po),
    receivedValue: lines.reduce((a, l) => a + Math.min(l.received, l.ordered) * l.unitCost, 0),
  }
}

export const PO_OPEN = new Set<PurchaseOrder["status"]>(["confirmed", "in_transit", "partial"])

/** Open and past its expected time with nothing received. */
export const poOverdue = (po: PurchaseOrder, now: number) => (po.status === "confirmed" || po.status === "in_transit") && po.expectedAt < now

export function poKpis(db: DB, now: number) {
  return memo(db, `poKpis:${Math.floor(now / 60_000)}`, () => {
    let openValue = 0
    let open = 0
    let inTransit = 0
    let inTransitValue = 0
    let partial = 0
    let partialShort = 0
    let overdue = 0
    let dueToday = 0
    const today = dayStart(now, db.tz)
    for (const p of db.pos) {
      if (!PO_OPEN.has(p.status)) continue
      open++
      openValue += poValue(p)
      if (p.status === "in_transit") {
        inTransit++
        inTransitValue += poValue(p)
      }
      if (p.status === "partial") {
        partial++
        partialShort += poOrdered(p) - poReceived(p)
      }
      if (poOverdue(p, now)) overdue++
      if (p.expectedAt >= today && p.expectedAt < today + DAY) dueToday++
    }
    // Network on-time: each supplier's rate weighted by its received POs (same rule as supplierStats).
    let received = 0
    let onTime = 0
    for (const s of db.suppliers) {
      const n = (ix_(db, now).posBySupplier.get(s.id) ?? []).filter((p) => p.receipts.length).length
      received += n
      onTime += supplierStats(db, s, now).onTimeRate * n
    }
    return { openValue, open, inTransit, inTransitValue, partial, partialShort, overdue, dueToday, onTimeRate: received ? onTime / received : 0, received }
  })
}

export type MatchState = "ok" | "partial" | "missing" | "mismatch"

/** PO ↔ receipt ↔ invoice. The invoice is a mock: the supplier bills the ordered quantity. */
export function threeWayMatch(po: PurchaseOrder) {
  const pr = poProgress(po)
  const poState: MatchState = po.status === "draft" ? "missing" : "ok"
  const receipt: MatchState = !po.receipts.length ? "missing" : pr.remaining > 0 ? "partial" : "ok"
  const invoice: MatchState = !po.invoiced ? "missing" : pr.remaining > 0 ? "mismatch" : "ok"
  const matched = poState === "ok" && receipt === "ok" && invoice === "ok"
  return { po: poState, receipt, invoice, matched, invoicedUnits: po.invoiced ? pr.ordered : 0, receivedUnits: pr.received, orderedUnits: pr.ordered }
}

// ── Transfers ──────────────────────────────────────────────────────────────────────────────────────────────
/** Expected arrival of a dispatched transfer (same rule as the inbound selector). */
export const transferEta = (t: StockTransfer) => (t.dispatchedAt ?? 0) + DAY

export const transferUnits = (t: StockTransfer) => t.lines.reduce((a, l) => a + l.qty, 0)
export const transferReceived = (t: StockTransfer) => t.lines.reduce((a, l) => a + l.received, 0)

/** Dispatched units / received units in the period, and everything in transit right now. */
export function transferSummary(db: DB, now: number, days = 30) {
  return memo(db, `trfSum:${days}:${Math.floor(now / 60_000)}`, () => {
    const from = now - days * DAY
    let dispatched = 0
    let received = 0
    let inTransit = 0
    let inTransitCount = 0
    let drafts = 0
    let value = 0
    const ix = ix_(db, now)
    for (const t of db.transfers) {
      if (t.status === "draft") drafts++
      if (t.dispatchedAt && t.dispatchedAt >= from && t.dispatchedAt <= now && t.status !== "cancelled") dispatched += transferUnits(t)
      if (t.receivedAt && t.receivedAt >= from && t.receivedAt <= now) received += transferReceived(t)
      if (t.status === "in_transit") {
        inTransit += transferUnits(t)
        inTransitCount++
        value += t.lines.reduce((a, l) => a + l.qty * (ix.product.get(l.sku)?.cost ?? 0), 0)
      }
    }
    return { dispatched, received, inTransit, inTransitCount, inTransitValue: value, drafts }
  })
}

// ── Adjustments ────────────────────────────────────────────────────────────────────────────────────────────
/** Signed units and value (at unit cost) of an adjustment; `abs` is what the approval threshold is judged on. */
export function adjustmentValue(db: DB, a: Pick<StockAdjustment, "lines">) {
  const ix = ix_(db, db.anchor)
  let units = 0
  let value = 0
  let abs = 0
  for (const l of a.lines) {
    const cost = ix.product.get(l.sku)?.cost ?? 0
    units += l.qty
    value += l.qty * cost
    abs += Math.abs(l.qty) * cost
  }
  return { units, value, abs }
}

export const needsApproval = (absValue: number) => absValue > ADJUSTMENT_APPROVAL_VALUE

/** Posted adjustments in the period, by reason: count, signed units and signed value. */
export function varianceByReason(db: DB, now: number, days = 30) {
  return memo(db, `varReason:${days}:${Math.floor(now / 60_000)}`, () => {
    const from = now - days * DAY
    const reasons: AdjustmentReason[] = ["damaged", "expired", "shrinkage", "cycle_count", "found", "return_to_stock"]
    const m = new Map<AdjustmentReason, { reason: AdjustmentReason; count: number; units: number; value: number }>(reasons.map((r) => [r, { reason: r, count: 0, units: 0, value: 0 }]))
    for (const a of db.adjustments) {
      if (a.status !== "posted" || !a.postedAt || a.postedAt < from || a.postedAt > now) continue
      const v = adjustmentValue(db, a)
      const cur = m.get(a.reason)!
      cur.count++
      cur.units += v.units
      cur.value += v.value
    }
    const list = [...m.values()]
    return {
      list,
      net: list.reduce((a, r) => a + r.value, 0),
      writeOff: list.reduce((a, r) => a + Math.min(0, r.value), 0),
      gains: list.reduce((a, r) => a + Math.max(0, r.value), 0),
      count: list.reduce((a, r) => a + r.count, 0),
    }
  })
}

// ── Put-away ───────────────────────────────────────────────────────────────────────────────────────────────
const CHILLED = /Salmon|Yogurt|Berry/

/** Where receiving should put a SKU: its largest existing bin, else a free slot in a zone that suits it. */
export function putawaySuggestion(db: DB, sku: string, warehouse: string): { bin: string; reason: string } {
  const ix = ix_(db, db.anchor)
  const level = ix.stock.get(stockKey(sku, warehouse))
  const best = level?.bins.filter((b) => b.qty > 0).sort((a, b) => b.qty - a.qty)[0]
  if (best) return { bin: best.bin, reason: `Top up the existing bin (${best.qty} units there)` }
  const p = ix.product.get(sku)
  const w = ix.warehouse.get(warehouse)
  if (!p || !w) return { bin: "R-01-01-1", reason: "Receiving lane" }
  const chilled = p.category === "Grocery" && CHILLED.test(p.name)
  const zone = w.zones.find((z) => (chilled ? z.kind === "chilled" : z.kind === "pick")) ?? w.zones.find((z) => z.kind === "ambient") ?? w.zones[0]
  // Deterministic free slot: hash the SKU into the zone's racking and skip occupied bins.
  const used = new Set((ix.stockByWarehouse.get(warehouse) ?? []).flatMap((s) => s.bins.map((b) => b.bin)))
  let h = 0
  for (const c of sku) h = (h * 31 + c.charCodeAt(0)) >>> 0
  for (let i = 0; i < 50; i++) {
    const n = h + i * 7919
    const bin = `${zone.id}-${String((n % zone.aisles) + 1).padStart(2, "0")}-${String((Math.floor(n / zone.aisles) % zone.bays) + 1).padStart(2, "0")}-${(Math.floor(n / (zone.aisles * zone.bays)) % zone.levels) + 1}`
    if (!used.has(bin)) return { bin, reason: `${zone.name}${chilled ? " (chilled SKU)" : ""} · free slot` }
  }
  return { bin: `${zone.id}-01-01-1`, reason: zone.name }
}

// ── Activity ───────────────────────────────────────────────────────────────────────────────────────────────
/** The inventory module's activity log, newest first. */
export function inventoryActivity(db: DB, limit = 12): ActivityEvent[] {
  return memo(db, `invAct:${limit}`, () =>
    db.activity
      .filter((e) => e.module === "inventory")
      .sort((a, b) => b.at - a.at)
      .slice(0, limit),
  )
}

/** Inbound arrivals due within `hours` for a SKU position (used by the "Inbound this week" view). */
export function inboundWithin(db: DB, sku: string, now: number, hours: number, warehouse?: string) {
  const inb = inbound(db)
  let qty = 0
  let next: { at: number; ref: string; type: "po" | "transfer" } | null = null
  for (const w of db.warehouses) {
    if (warehouse && w.code !== warehouse) continue
    const x = inb.get(stockKey(sku, w.code))
    if (!x?.next) continue
    if (x.next.at <= now + hours * HOUR) {
      qty += x.qty
      if (!next || x.next.at < next.at) next = x.next
    }
  }
  return { qty, next }
}

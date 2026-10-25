/**
 * The viewer's changes, as an append-only log replayed over the seed on every load (persisted per browser).
 * Records the viewer creates get IDs from their own range (ORD-90001…), so they never collide with the seed.
 */
import type { DB } from "./db-types"
import type {
  ActivityEvent,
  Client,
  Driver,
  Order,
  Product,
  ProofOfDelivery,
  PurchaseOrder,
  Receipt,
  Route,
  Shipment,
  StockAdjustment,
  StockTransfer,
  Supplier,
  Vehicle,
  Warehouse,
  MaintenanceRecord,
  ComplianceDocument,
  DockAppointment,
  User,
} from "@/lib/domain/types"
import type { OrderStatus } from "@/lib/domain/status"
import type { ExceptionOverride } from "./selectors/exceptions"
import { stockKey } from "./indexes"
import { DAY } from "./time"

export type Mutation =
  | { t: "order.create"; at: number; order: Order }
  | { t: "order.update"; at: number; id: string; patch: Partial<Order> }
  | { t: "order.status"; at: number; id: string; to: OrderStatus; reason?: string; by: string }
  | { t: "shipment.create"; at: number; shipment: Shipment }
  | { t: "shipment.deliver"; at: number; id: string; pod: ProofOfDelivery; by: string }
  | { t: "shipment.fail"; at: number; id: string; reason: string; by: string }
  | { t: "shipment.event"; at: number; id: string; event: Shipment["events"][number] }
  | { t: "route.create"; at: number; route: Route }
  | { t: "route.update"; at: number; id: string; patch: Partial<Route> }
  | { t: "exception.state"; at: number; id: string; override: ExceptionOverride }
  | { t: "notification.read"; at: number; ids: string[] }
  | { t: "po.create"; at: number; po: PurchaseOrder }
  | { t: "po.update"; at: number; id: string; patch: Partial<PurchaseOrder> }
  | { t: "po.receive"; at: number; id: string; receipt: Receipt }
  | { t: "transfer.create"; at: number; transfer: StockTransfer }
  | { t: "transfer.dispatch"; at: number; id: string; by: string }
  | { t: "transfer.receive"; at: number; id: string; by: string }
  | { t: "adjustment.create"; at: number; adjustment: StockAdjustment }
  | { t: "adjustment.post"; at: number; id: string; by: string; approvedBy: string | null }
  | { t: "adjustment.update"; at: number; id: string; patch: Partial<StockAdjustment> }
  | { t: "vehicle.upsert"; at: number; vehicle: Vehicle }
  | { t: "vehicle.doc"; at: number; id: string; doc: ComplianceDocument }
  | { t: "maintenance.create"; at: number; record: MaintenanceRecord }
  | { t: "driver.upsert"; at: number; driver: Driver }
  | { t: "product.upsert"; at: number; product: Product }
  | { t: "client.upsert"; at: number; client: Client }
  | { t: "supplier.upsert"; at: number; supplier: Supplier }
  | { t: "warehouse.upsert"; at: number; warehouse: Warehouse }
  | { t: "dock.update"; at: number; id: string; patch: Partial<DockAppointment> }
  | { t: "user.upsert"; at: number; user: User }
  | { t: "activity"; at: number; event: ActivityEvent }

export interface Overlay {
  exceptions: Record<string, ExceptionOverride>
  read: Set<string>
}

const CREATES = new Set(["user.upsert", "order.create", "shipment.create", "route.create", "po.create", "transfer.create", "adjustment.create", "vehicle.upsert", "driver.upsert", "product.upsert", "client.upsert", "supplier.upsert", "warehouse.upsert", "maintenance.create"])

/** Edits to seeded records belong to the demo day they were made on; created records persist. */
export function keepMutation(m: Mutation, today: number) {
  return CREATES.has(m.t) || m.t === "activity" || (m.at >= today && m.at < today + DAY)
}

const replace = <T,>(list: T[], match: (x: T) => boolean, next: (x: T) => T) => {
  const i = list.findIndex(match)
  if (i < 0) return list
  const copy = list.slice()
  copy[i] = next(list[i])
  return copy
}
const upsert = <T,>(list: T[], item: T, match: (x: T) => boolean) => {
  const i = list.findIndex(match)
  if (i < 0) return [...list, item]
  const copy = list.slice()
  copy[i] = item
  return copy
}

/** Applies one mutation, returning a new DB (only touched collections are copied). */
export function apply(db: DB, m: Mutation, overlay: Overlay): DB {
  switch (m.t) {
    case "order.create":
      return { ...db, orders: [...db.orders, m.order] }
    case "order.update":
      return { ...db, orders: replace(db.orders, (o) => o.id === m.id, (o) => ({ ...o, ...m.patch })) }
    case "order.status":
      return {
        ...db,
        orders: replace(db.orders, (o) => o.id === m.id, (o) => ({
          ...o,
          status: m.to,
          confirmedAt: m.to === "confirmed" && !o.confirmedAt ? m.at : o.confirmedAt,
          cancel: m.to === "cancelled" ? { at: m.at, by: m.by, reason: m.reason ?? "Cancelled by operator" } : o.cancel,
          hold: m.to === "on_hold" ? { at: m.at, by: m.by, reason: m.reason ?? "Put on hold" } : m.to === "confirmed" || m.to === "ready" ? null : o.hold,
        })),
      }
    case "shipment.create":
      return { ...db, shipments: [...db.shipments, m.shipment] }
    case "shipment.deliver": {
      const shipments = replace(db.shipments, (s) => s.id === m.id, (s) => ({ ...s, pod: m.pod, status: "delivered" as const, failReason: null }))
      return { ...db, shipments, routes: markStop(db.routes, m.id, "delivered", m.at) }
    }
    case "shipment.fail": {
      const shipments = replace(db.shipments, (s) => s.id === m.id, (s) => ({
        ...s,
        failReason: m.reason,
        status: "failed" as const,
        events: [...s.events, { at: m.at, type: "failed" as const, label: `Delivery attempt failed — ${m.reason.toLowerCase()}`, actor: m.by }],
      }))
      return { ...db, shipments, routes: markStop(db.routes, m.id, "failed", m.at) }
    }
    case "shipment.event":
      return { ...db, shipments: replace(db.shipments, (s) => s.id === m.id, (s) => ({ ...s, events: [...s.events, m.event] })) }
    case "route.create":
      return { ...db, routes: [...db.routes, m.route] }
    case "route.update":
      return { ...db, routes: replace(db.routes, (r) => r.id === m.id, (r) => ({ ...r, ...m.patch })) }
    case "exception.state":
      overlay.exceptions[m.id] = m.override
      return db
    case "notification.read":
      for (const id of m.ids) overlay.read.add(id)
      return db
    case "po.create":
      return { ...db, pos: [...db.pos, m.po] }
    case "po.update":
      return { ...db, pos: replace(db.pos, (p) => p.id === m.id, (p) => ({ ...p, ...m.patch })) }
    case "po.receive": {
      const po = db.pos.find((p) => p.id === m.id)
      if (!po) return db
      const receipts = [...po.receipts, m.receipt]
      const got = (sku: string) => receipts.reduce((a, r) => a + (r.lines.find((l) => l.sku === sku)?.qty ?? 0), 0)
      const full = po.lines.every((l) => got(l.sku) >= l.qty)
      const pos = replace(db.pos, (p) => p.id === m.id, (p) => ({ ...p, receipts, status: full ? ("received" as const) : ("partial" as const) }))
      let next = { ...db, pos }
      for (const l of m.receipt.lines) if (l.qty > 0) next = book(next, l.sku, po.warehouse, l.qty, "receipt", { type: "po", id: po.id }, m.receipt.user, m.receipt.at)
      return next
    }
    case "transfer.create":
      return { ...db, transfers: [...db.transfers, m.transfer] }
    case "transfer.dispatch": {
      const t = db.transfers.find((x) => x.id === m.id)
      if (!t) return db
      let next: DB = { ...db, transfers: replace(db.transfers, (x) => x.id === m.id, (x) => ({ ...x, status: "in_transit" as const, dispatchedAt: m.at })) }
      for (const l of t.lines) next = book(next, l.sku, t.from, -l.qty, "transfer_out", { type: "transfer", id: t.id }, m.by, m.at)
      return next
    }
    case "transfer.receive": {
      const t = db.transfers.find((x) => x.id === m.id)
      if (!t) return db
      let next: DB = { ...db, transfers: replace(db.transfers, (x) => x.id === m.id, (x) => ({ ...x, status: "completed" as const, receivedAt: m.at, lines: x.lines.map((l) => ({ ...l, received: l.qty })) })) }
      for (const l of t.lines) next = book(next, l.sku, t.to, l.qty, "transfer_in", { type: "transfer", id: t.id }, m.by, m.at)
      return next
    }
    case "adjustment.create":
      return { ...db, adjustments: [...db.adjustments, m.adjustment] }
    case "adjustment.post": {
      const a = db.adjustments.find((x) => x.id === m.id)
      if (!a) return db
      let next: DB = { ...db, adjustments: replace(db.adjustments, (x) => x.id === m.id, (x) => ({ ...x, status: "posted" as const, postedAt: m.at, approvedBy: m.approvedBy })) }
      for (const l of a.lines) next = book(next, l.sku, a.warehouse, l.qty, "adjustment", { type: "adjustment", id: a.id }, m.by, m.at, a.ledgerOnly)
      return next
    }
    case "adjustment.update":
      return { ...db, adjustments: replace(db.adjustments, (x) => x.id === m.id && x.status !== "posted", (x) => ({ ...x, ...m.patch })) }
    case "vehicle.upsert":
      return { ...db, vehicles: upsert(db.vehicles, m.vehicle, (v) => v.id === m.vehicle.id) }
    case "vehicle.doc":
      return { ...db, vehicles: replace(db.vehicles, (v) => v.id === m.id, (v) => ({ ...v, docs: upsert(v.docs, m.doc, (d) => d.kind === m.doc.kind) })) }
    case "maintenance.create":
      return { ...db, maintenance: [...db.maintenance, m.record] }
    case "driver.upsert":
      return { ...db, drivers: upsert(db.drivers, m.driver, (d) => d.id === m.driver.id) }
    case "product.upsert": {
      const exists = db.products.some((p) => p.sku === m.product.sku)
      const products = upsert(db.products, m.product, (p) => p.sku === m.product.sku)
      if (exists) return { ...db, products }
      return {
        ...db,
        products,
        stock: [...db.stock, ...db.warehouses.map((w) => ({ sku: m.product.sku, warehouse: w.code, onHand: 0, reorderPoint: Math.max(4, Math.round(m.product.reorderPoint / 4)), reorderQty: Math.max(6, Math.round(m.product.reorderQty / 4)), bins: [] }))],
      }
    }
    case "client.upsert":
      return { ...db, clients: upsert(db.clients, m.client, (c) => c.id === m.client.id) }
    case "supplier.upsert":
      return { ...db, suppliers: upsert(db.suppliers, m.supplier, (s) => s.id === m.supplier.id) }
    case "warehouse.upsert":
      return { ...db, warehouses: upsert(db.warehouses, m.warehouse, (w) => w.code === m.warehouse.code) }
    case "dock.update":
      return { ...db, docks: replace(db.docks, (d) => d.id === m.id, (d) => ({ ...d, ...m.patch })) }
    case "user.upsert":
      return { ...db, users: upsert(db.users, m.user, (u) => u.id === m.user.id) }
    case "activity":
      return { ...db, activity: [m.event, ...db.activity] }
  }
}

function markStop(routes: Route[], shipment: string, outcome: "delivered" | "failed", at: number): Route[] {
  return routes.map((r) => {
    const i = r.stops.findIndex((s) => s.shipment === shipment)
    if (i < 0) return r
    const stops = r.stops.slice()
    stops[i] = { ...stops[i], outcome, doneAt: at }
    return { ...r, stops }
  })
}

/** Writes a ledger row and moves the bins with it, so on-hand and the ledger stay in step. */
function book(db: DB, sku: string, warehouse: string, qty: number, type: DB["ledger"][number]["type"], ref: DB["ledger"][number]["ref"], user: string, at: number, ledgerOnly = false): DB {
  const product = db.products.find((p) => p.sku === sku)
  const id = `LED-U${String(db.ledger.length + 1).padStart(6, "0")}`
  const ledger = [...db.ledger, { id, at, sku, warehouse: warehouse as DB["ledger"][number]["warehouse"], qty, type, ref, user, unitCost: product?.cost ?? 0 }]
  if (ledgerOnly) return { ...db, ledger }
  const k = stockKey(sku, warehouse)
  const stock = db.stock.map((s) => {
    if (stockKey(s.sku, s.warehouse) !== k) return s
    const bins = s.bins.length ? s.bins.slice() : [{ bin: "R-01-01-1", qty: 0 }]
    bins[0] = { ...bins[0], qty: Math.max(0, bins[0].qty + qty) }
    return { ...s, onHand: Math.max(0, s.onHand + qty), bins }
  })
  return { ...db, ledger, stock }
}

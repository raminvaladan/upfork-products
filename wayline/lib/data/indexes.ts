/**
 * Lookup tables over the DB, built once per DB version. Selectors use these so pages stay fast with ~6k orders,
 * ~14k ledger rows and a live clock.
 */
import type { DB } from "./db-types"
import type {
  Client,
  Driver,
  LedgerEntry,
  Order,
  Product,
  PurchaseOrder,
  Route,
  Shipment,
  StockLevel,
  Supplier,
  Vehicle,
  Warehouse,
  MaintenanceRecord,
  StockAdjustment,
  StockTransfer,
  User,
  TemperatureLog,
} from "@/lib/domain/types"
import { routeTimeline, type Timeline } from "./sim/timeline"
import { DAY } from "./time"

export interface Indexes {
  order: Map<string, Order>
  shipment: Map<string, Shipment>
  route: Map<string, Route>
  vehicle: Map<string, Vehicle>
  driver: Map<string, Driver>
  client: Map<string, Client>
  supplier: Map<string, Supplier>
  product: Map<string, Product>
  warehouse: Map<string, Warehouse>
  po: Map<string, PurchaseOrder>
  transfer: Map<string, StockTransfer>
  adjustment: Map<string, StockAdjustment>
  user: Map<string, User>
  shipmentsByOrder: Map<string, Shipment[]>
  stopOf: Map<string, { route: Route; index: number }>
  routesByVehicle: Map<string, Route[]>
  routesByDriver: Map<string, Route[]>
  todayRoutes: Route[]
  todayRouteByVehicle: Map<string, Route>
  todayRouteByDriver: Map<string, Route>
  ordersByClient: Map<string, Order[]>
  stock: Map<string, StockLevel>
  stockBySku: Map<string, StockLevel[]>
  stockByWarehouse: Map<string, StockLevel[]>
  ledgerByKey: Map<string, LedgerEntry[]>
  ledgerBySku: Map<string, LedgerEntry[]>
  posBySupplier: Map<string, PurchaseOrder[]>
  maintenanceByVehicle: Map<string, MaintenanceRecord[]>
  tempByVehicle: Map<string, TemperatureLog>
  siteClient: Map<string, string>
  timeline: (r: Route) => Timeline
  today: number
}

const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => {
  const a = m.get(k)
  if (a) a.push(v)
  else m.set(k, [v])
}
export const stockKey = (sku: string, wh: string) => `${sku}|${wh}`

const cache = new WeakMap<DB, Indexes>()

export function indexes(db: DB, today: number): Indexes {
  const hit = cache.get(db)
  if (hit && hit.today === today) return hit
  const byId = <T,>(list: T[], k: (t: T) => string) => new Map(list.map((x) => [k(x), x]))
  const ix: Indexes = {
    order: byId(db.orders, (x) => x.id),
    shipment: byId(db.shipments, (x) => x.id),
    route: byId(db.routes, (x) => x.id),
    vehicle: byId(db.vehicles, (x) => x.id),
    driver: byId(db.drivers, (x) => x.id),
    client: byId(db.clients, (x) => x.id),
    supplier: byId(db.suppliers, (x) => x.id),
    product: byId(db.products, (x) => x.sku),
    warehouse: byId(db.warehouses, (x) => x.code),
    po: byId(db.pos, (x) => x.id),
    transfer: byId(db.transfers, (x) => x.id),
    adjustment: byId(db.adjustments, (x) => x.id),
    user: byId(db.users, (x) => x.id),
    shipmentsByOrder: new Map(),
    stopOf: new Map(),
    routesByVehicle: new Map(),
    routesByDriver: new Map(),
    todayRoutes: [],
    todayRouteByVehicle: new Map(),
    todayRouteByDriver: new Map(),
    ordersByClient: new Map(),
    stock: new Map(),
    stockBySku: new Map(),
    stockByWarehouse: new Map(),
    ledgerByKey: new Map(),
    ledgerBySku: new Map(),
    posBySupplier: new Map(),
    maintenanceByVehicle: new Map(),
    tempByVehicle: new Map(),
    siteClient: new Map(),
    timeline: () => ({ segs: [], departAt: 0, endAt: 0 }),
    today,
  }
  for (const s of db.shipments) push(ix.shipmentsByOrder, s.order, s)
  for (const r of db.routes) {
    push(ix.routesByVehicle, r.vehicle, r)
    push(ix.routesByDriver, r.driver, r)
    r.stops.forEach((s, i) => {
      if (s.shipment) {
        const prev = ix.stopOf.get(s.shipment)
        // Keep the latest attempt.
        if (!prev || prev.route.departAt < r.departAt) ix.stopOf.set(s.shipment, { route: r, index: i })
      }
    })
    if (r.date >= today && r.date < today + DAY && r.status !== "cancelled" && r.status !== "draft") {
      ix.todayRoutes.push(r)
      ix.todayRouteByVehicle.set(r.vehicle, r)
      ix.todayRouteByDriver.set(r.driver, r)
    }
  }
  for (const o of db.orders) push(ix.ordersByClient, o.client, o)
  for (const s of db.stock) {
    ix.stock.set(stockKey(s.sku, s.warehouse), s)
    push(ix.stockBySku, s.sku, s)
    push(ix.stockByWarehouse, s.warehouse, s)
  }
  for (const e of db.ledger) {
    push(ix.ledgerByKey, stockKey(e.sku, e.warehouse), e)
    push(ix.ledgerBySku, e.sku, e)
  }
  for (const p of db.pos) push(ix.posBySupplier, p.supplier, p)
  for (const m of db.maintenance) push(ix.maintenanceByVehicle, m.vehicle, m)
  for (const t of db.temps) ix.tempByVehicle.set(t.vehicle, t)
  for (const c of db.clients) for (const s of c.sites) ix.siteClient.set(s, c.id)
  const tl = new WeakMap<Route, Timeline>()
  ix.timeline = (r) => {
    let t = tl.get(r)
    if (!t) tl.set(r, (t = routeTimeline(r)))
    return t
  }
  cache.set(db, ix)
  return ix
}

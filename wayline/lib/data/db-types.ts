import type {
  ActivityEvent,
  Client,
  DockAppointment,
  Driver,
  LedgerEntry,
  MaintenanceRecord,
  Order,
  Product,
  PurchaseOrder,
  Route,
  Shipment,
  StockAdjustment,
  StockLevel,
  StockTransfer,
  Supplier,
  TemperatureLog,
  User,
  Vehicle,
  Warehouse,
} from "@/lib/domain/types"

/** The whole demo company in memory: the seed with the viewer's own changes layered on top. */
export interface DB {
  /** The "now" the seed was materialised for. */
  anchor: number
  tz: string
  users: User[]
  warehouses: Warehouse[]
  vehicles: Vehicle[]
  drivers: Driver[]
  clients: Client[]
  suppliers: Supplier[]
  products: Product[]
  stock: StockLevel[]
  ledger: LedgerEntry[]
  pos: PurchaseOrder[]
  transfers: StockTransfer[]
  adjustments: StockAdjustment[]
  orders: Order[]
  shipments: Shipment[]
  routes: Route[]
  maintenance: MaintenanceRecord[]
  docks: DockAppointment[]
  activity: ActivityEvent[]
  temps: TemperatureLog[]
}

export type Collection = Exclude<keyof DB, "anchor" | "tz">

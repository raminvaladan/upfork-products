/**
 * The domain model. Every entity is defined here once; screens read it through `lib/data/selectors` so two
 * screens can never disagree. Times are epoch milliseconds, materialised relative to "now" when the demo loads.
 */
import type { LngLat, WarehouseCode } from "@/lib/data/network"
import type {
  AdjustmentStatus,
  DocStatus,
  OrderStatus,
  POStatus,
  RouteStatus,
  ShipmentStatus,
  TransferStatus,
} from "./status"

export type { LngLat, WarehouseCode }
export type Ms = number

export type RoleId = "admin" | "ops_manager" | "dispatcher" | "warehouse" | "finance" | "viewer"

export interface User {
  id: string
  name: string
  email: string
  role: RoleId
  title: string
  warehouses: WarehouseCode[] | "all"
  status: "active" | "invited" | "suspended"
  lastActiveAt: Ms
  twoFactor: boolean
  hue: number
}

export type ZoneKind = "ambient" | "chilled" | "bulk" | "pick" | "returns" | "staging"

export interface Zone {
  id: string
  name: string
  kind: ZoneKind
  aisles: number
  bays: number
  levels: number
}

export interface Warehouse {
  code: WarehouseCode
  name: string
  short: string
  street: string
  city: string
  state: "NY" | "NJ"
  zip: string
  lngLat: LngLat
  positions: number
  /** Pallets stored for clients under storage contracts (not our SKUs). */
  clientPallets: number
  docks: number
  zones: Zone[]
  managerId: string
  phone: string
  hours: string
  openedAt: Ms
}

export interface DockAppointment {
  id: string
  warehouse: WarehouseCode
  dock: number
  kind: "inbound" | "outbound"
  ref: { type: "po" | "route" | "transfer"; id: string }
  carrier: string
  at: Ms
  minutes: number
  /** Minutes late on arrival (positive) for appointments that already happened; null = no-show. */
  arrivalOffset: number | null
}

export type VehicleType = "truck" | "van" | "reefer" | "bike"
export type Fuel = "Diesel" | "CNG" | "Electric" | "Gasoline"

export type DocKind = "insurance" | "registration" | "inspection" | "license" | "medical" | "hazmat"

export interface ComplianceDocument {
  id: string
  kind: DocKind
  number: string
  issuedAt: Ms
  expiresAt: Ms
}

export interface MaintenanceRecord {
  id: string
  vehicle: string
  kind: "service" | "repair" | "tires" | "inspection"
  title: string
  startAt: Ms
  endAt: Ms
  odometerKm: number
  cost: number
  vendor: string
}

export interface Vehicle {
  id: string
  type: VehicleType
  model: string
  plate: string
  year: number
  fuel: Fuel
  capacityKg: number
  capacityM3: number
  pallets: number
  home: WarehouseCode
  odometerKm: number
  outOfService: { since: Ms; reason: string } | null
  docs: ComplianceDocument[]
  tempRange: [number, number] | null
  notes: string
}

export interface Driver {
  id: string
  name: string
  phone: string
  email: string
  home: WarehouseCode
  licenseClass: string
  hiredAt: Ms
  /** Shift in minutes after local midnight. */
  shift: { start: number; end: number; days: number[] }
  leave: { from: Ms; to: Ms; reason: string } | null
  docs: ComplianceDocument[]
  rating: number
  hue: number
  languages: string[]
}

export interface Contact {
  name: string
  role: string
  email: string
  phone: string
}

export type ServiceLevel = "same_day" | "next_day" | "standard" | "scheduled"

export interface Client {
  id: string
  name: string
  industry: string
  tier: "Enterprise" | "Growth" | "Standard"
  contacts: Contact[]
  sites: string[]
  terms: string
  slaTarget: number
  defaultService: ServiceLevel
  createdAt: Ms
  accountManager: string
  hue: number
  notes: string
}

export interface Supplier {
  id: string
  name: string
  category: string
  contact: Contact
  leadTimeDays: number
  terms: string
  city: string
  state: string
  createdAt: Ms
  hue: number
}

export type Category =
  | "Electronics"
  | "Apparel"
  | "Home & Kitchen"
  | "Health & Beauty"
  | "Grocery"
  | "Sports & Outdoors"
  | "Office Supplies"
  | "Tools & Hardware"

export interface Product {
  sku: string
  name: string
  category: Category
  icon: string
  unit: string
  cost: number
  price: number
  weightKg: number
  unitsPerPallet: number
  barcode: string
  supplier: string
  reorderPoint: number
  reorderQty: number
  tags: string[]
  variants: Array<{ id: string; label: string }>
  createdAt: Ms
  description: string
}

/** Physical quantity per product × warehouse, as counted in the bins. Ledger totals must match it. */
export interface StockLevel {
  sku: string
  warehouse: WarehouseCode
  onHand: number
  reorderPoint: number
  reorderQty: number
  bins: Array<{ bin: string; qty: number }>
}

export type LedgerType = "receipt" | "sale" | "transfer_out" | "transfer_in" | "adjustment" | "return" | "opening"

export interface LedgerEntry {
  id: string
  at: Ms
  sku: string
  warehouse: WarehouseCode
  qty: number
  type: LedgerType
  ref: { type: "po" | "order" | "transfer" | "adjustment" | "opening"; id: string }
  user: string
  unitCost: number
}

export interface POLine {
  sku: string
  qty: number
  unitCost: number
}

export interface Receipt {
  id: string
  at: Ms
  user: string
  lines: Array<{ sku: string; qty: number; damaged: number }>
  note: string
}

export interface PurchaseOrder {
  id: string
  supplier: string
  warehouse: WarehouseCode
  createdAt: Ms
  expectedAt: Ms
  status: POStatus
  lines: POLine[]
  receipts: Receipt[]
  carrier: string
  createdBy: string
  notes: string
  invoiced: boolean
}

export interface StockTransfer {
  id: string
  from: WarehouseCode
  to: WarehouseCode
  createdAt: Ms
  dispatchedAt: Ms | null
  receivedAt: Ms | null
  status: TransferStatus
  lines: Array<{ sku: string; qty: number; received: number }>
  createdBy: string
  note: string
}

export type AdjustmentReason = "damaged" | "cycle_count" | "expired" | "found" | "shrinkage" | "return_to_stock"

export interface StockAdjustment {
  id: string
  warehouse: WarehouseCode
  createdAt: Ms
  postedAt: Ms | null
  status: AdjustmentStatus
  reason: AdjustmentReason
  lines: Array<{ sku: string; qty: number }>
  createdBy: string
  approvedBy: string | null
  note: string
  evidence: string | null
  /** Raised from Reconcile: posting corrects the ledger only (the bins were already counted). */
  ledgerOnly?: boolean
  rejection?: { at: Ms; by: string; reason: string } | null
}

export interface OrderLine {
  sku: string
  qty: number
  price: number
}

export interface Package {
  kind: "pallet" | "carton" | "envelope"
  count: number
  weightKg: number
}

export type OrderSource = "api" | "portal" | "csv" | "manual"

export interface Order {
  id: string
  client: string
  site: string
  warehouse: WarehouseCode
  createdAt: Ms
  windowFrom: Ms
  windowTo: Ms
  service: ServiceLevel
  source: OrderSource
  status: OrderStatus
  lines: OrderLine[]
  packages: Package[]
  fee: number
  reference: string
  notes: string
  cancel: { at: Ms; by: string; reason: string } | null
  hold: { at: Ms; by: string; reason: string } | null
  createdBy: string
  confirmedAt: Ms | null
}

export interface ShipmentEvent {
  at: Ms
  type: "created" | "picked_up" | "departed" | "arrived" | "delivered" | "failed" | "rescheduled" | "returned" | "note" | "notified" | "delay"
  label: string
  lngLat?: LngLat
  actor: string
}

export interface ProofOfDelivery {
  at: Ms
  recipient: string
  photos: number
  signed: boolean
  lngLat: LngLat
  note: string
}

export interface Shipment {
  id: string
  order: string
  tracking: string
  /** Route + stop index for the attempt that is planned or last made. */
  route: string | null
  stop: number | null
  status: ShipmentStatus
  events: ShipmentEvent[]
  pod: ProofOfDelivery | null
  failReason: string | null
  attempts: number
  packages: Package[]
  weightKg: number
  createdAt: Ms
}

export interface RouteStop {
  shipment: string
  order: string
  site: string
  windowFrom: Ms
  windowTo: Ms
  serviceMin: number
  /** Planned arrival (free-flow drive times plus traffic factor and dwell). */
  plannedAt: Ms
  /** Outcome for stops that already happened on past days. */
  outcome: "delivered" | "failed" | null
  doneAt: Ms | null
}

export interface Route {
  id: string
  date: Ms
  warehouse: WarehouseCode
  vehicle: string
  driver: string
  status: RouteStatus
  stops: RouteStop[]
  departAt: Ms
  endAt: Ms
  returnToBase: boolean
  /** Key into the committed road geometry (today's routes). Null = estimated lines. */
  geometry: string | null
  distanceM: number
  createdBy: string
  createdAt: Ms
  /** Scheduled breaks, minutes after departure, and their length. */
  breakAfterMin: number | null
  delays: DelayEvent[]
  notes: string
}

/** A slowdown on a route: from `at`, the vehicle loses `minutes` over `spreadMin` minutes. */
export interface DelayEvent {
  at: Ms
  minutes: number
  spreadMin: number
  cause: string
  road: string
}

export interface ActivityEvent {
  id: string
  at: Ms
  actor: string
  module: "orders" | "shipments" | "fleet" | "drivers" | "routes" | "inventory" | "warehouses" | "partners" | "settings" | "system"
  action: string
  entity: { type: EntityType; id: string }
  summary: string
  diff?: Array<{ field: string; from: string; to: string }>
}

export type EntityType =
  | "order"
  | "shipment"
  | "route"
  | "vehicle"
  | "driver"
  | "client"
  | "supplier"
  | "product"
  | "warehouse"
  | "po"
  | "transfer"
  | "adjustment"
  | "user"
  | "exception"

export interface TemperatureLog {
  vehicle: string
  /** Readings every 5 minutes for today, °C. */
  start: Ms
  readings: number[]
}

export type { DocStatus }

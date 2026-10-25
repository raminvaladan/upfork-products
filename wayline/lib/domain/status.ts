/**
 * Every status vocabulary in the app: label, semantic family, icon, and the transitions allowed between them.
 * Badges, filters, legends, Kanban columns and map markers all read from here, so a status looks and reads the
 * same everywhere and is never colour-only.
 */
import {
  Ban,
  BookCheck,
  CalendarCheck,
  CalendarClock,
  CalendarRange,
  CheckCheck,
  CircleCheck,
  CircleCheckBig,
  CircleDashed,
  CirclePause,
  Coffee,
  DoorOpen,
  Eye,
  FileCheck,
  FilePen,
  Flag,
  Hourglass,
  ListChecks,
  Moon,
  Navigation,
  OctagonX,
  PackageCheck,
  PackageMinus,
  PackageOpen,
  PackageX,
  PencilLine,
  Plane,
  Route as RouteIcon,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Stamp,
  Timer,
  TrendingDown,
  TriangleAlert,
  Truck,
  Undo2,
  UserCheck,
  UserX,
  Wrench,
  ArrowRightLeft,
  ArrowUpDown,
  type LucideIcon,
} from "lucide-react"

export type Family = "info" | "warning" | "critical" | "success" | "planned" | "neutral"

export interface StatusDef {
  label: string
  family: Family
  icon: LucideIcon
  /** Pulsing dot for states that are happening right now. */
  live?: boolean
  /** Identity is struck through (cancelled records). */
  strike?: boolean
  hint: string
}

type Vocab<K extends string> = Record<K, StatusDef>

const def = (label: string, family: Family, icon: LucideIcon, hint: string, extra: Partial<StatusDef> = {}): StatusDef => ({
  label,
  family,
  icon,
  hint,
  ...extra,
})

// ── Orders ───────────────────────────────────────────────────────────────────────────────────────────────
export type OrderStatus = "draft" | "pending_review" | "confirmed" | "ready" | "in_fulfilment" | "completed" | "on_hold" | "cancelled"

export const ORDER_STATUS: Vocab<OrderStatus> = {
  draft: def("Draft", "neutral", FilePen, "Saved but not submitted"),
  pending_review: def("Pending review", "warning", Hourglass, "Waiting for an operator to check it"),
  confirmed: def("Confirmed", "planned", CalendarCheck, "Accepted; picking not started"),
  ready: def("Ready to ship", "planned", PackageCheck, "Picked and packed; needs a shipment"),
  in_fulfilment: def("In fulfilment", "info", PackageOpen, "Shipped on a route; delivery in progress", { live: true }),
  completed: def("Completed", "success", CircleCheckBig, "Every shipment delivered"),
  on_hold: def("On hold", "warning", CirclePause, "Paused by an operator"),
  cancelled: def("Cancelled", "neutral", Ban, "Cancelled; no further work", { strike: true }),
}

/** The order lifecycle, in Kanban order. */
export const ORDER_FLOW: OrderStatus[] = ["pending_review", "confirmed", "ready", "in_fulfilment", "completed"]

export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  draft: ["pending_review", "confirmed", "cancelled"],
  pending_review: ["confirmed", "on_hold", "cancelled"],
  confirmed: ["ready", "on_hold", "cancelled"],
  ready: ["confirmed", "on_hold", "cancelled"],
  in_fulfilment: ["completed", "on_hold"],
  completed: [],
  on_hold: ["pending_review", "confirmed", "ready", "cancelled"],
  cancelled: [],
}

/** Why a move is refused, for the Kanban's spring-back explanation. */
export function orderTransitionError(from: OrderStatus, to: OrderStatus): string | null {
  if (from === to) return null
  if (ORDER_TRANSITIONS[from].includes(to)) return null
  if (to === "in_fulfilment") return "Orders enter fulfilment when a shipment is dispatched on a route."
  if (to === "completed") return "An order completes when every shipment is delivered."
  if (from === "completed") return "Completed orders are locked."
  if (from === "cancelled") return "Cancelled orders are locked."
  return `${ORDER_STATUS[from].label} orders can't move straight to ${ORDER_STATUS[to].label}.`
}

// ── Shipments ────────────────────────────────────────────────────────────────────────────────────────────
export type ShipmentStatus = "scheduled" | "picked_up" | "in_transit" | "out_for_delivery" | "delivered" | "failed" | "returned" | "cancelled"

export const SHIPMENT_STATUS: Vocab<ShipmentStatus> = {
  scheduled: def("Scheduled", "planned", CalendarClock, "Planned on a route that hasn't left yet"),
  picked_up: def("Picked up", "info", PackageCheck, "Loaded on the vehicle"),
  in_transit: def("In transit", "info", RouteIcon, "Moving between facilities", { live: true }),
  out_for_delivery: def("Out for delivery", "info", Truck, "On a dispatched route", { live: true }),
  delivered: def("Delivered", "success", CircleCheckBig, "Delivered with proof of delivery"),
  failed: def("Failed attempt", "critical", TriangleAlert, "Delivery attempted and failed"),
  returned: def("Returned", "critical", Undo2, "Sent back to the warehouse"),
  cancelled: def("Cancelled", "neutral", Ban, "Cancelled before delivery", { strike: true }),
}

export const SHIPMENT_FLOW: ShipmentStatus[] = ["scheduled", "picked_up", "out_for_delivery", "delivered"]

/** "Delayed" is an overlay flag on a moving shipment, not a stage. */
export const DELAYED = def("Delayed", "warning", Timer, "Running behind its promised window")

// ── Vehicles ─────────────────────────────────────────────────────────────────────────────────────────────
export type VehicleStatus = "on_route" | "delayed" | "loading" | "idle" | "maintenance" | "out_of_service" | "blocked"

export const VEHICLE_STATUS: Vocab<VehicleStatus> = {
  on_route: def("On route", "info", Navigation, "Driving a dispatched route", { live: true }),
  delayed: def("Delayed", "warning", Timer, "More than 15 min behind plan or a stop at risk", { live: true }),
  loading: def("Loading", "planned", PackageOpen, "Route departs within two hours"),
  idle: def("Idle", "neutral", CircleDashed, "No active route"),
  maintenance: def("In maintenance", "warning", Wrench, "In the workshop"),
  out_of_service: def("Out of service", "critical", OctagonX, "Taken off the road"),
  blocked: def("Blocked", "critical", ShieldAlert, "A compliance document has expired; can't be assigned"),
}

// ── Drivers ──────────────────────────────────────────────────────────────────────────────────────────────
export type DriverStatus = "on_duty" | "on_break" | "off_duty" | "on_leave" | "blocked"

export const DRIVER_STATUS: Vocab<DriverStatus> = {
  on_duty: def("On duty", "success", UserCheck, "In shift"),
  on_break: def("On break", "info", Coffee, "On a scheduled break"),
  off_duty: def("Off duty", "neutral", Moon, "Outside shift hours"),
  on_leave: def("On leave", "neutral", Plane, "Approved leave"),
  blocked: def("Blocked", "critical", ShieldAlert, "Licence or medical card expired; can't be dispatched"),
}

// ── Routes ───────────────────────────────────────────────────────────────────────────────────────────────
export type RouteStatus = "draft" | "planned" | "ready" | "dispatched" | "completed" | "cancelled"

export const ROUTE_STATUS: Vocab<RouteStatus> = {
  draft: def("Draft", "neutral", PencilLine, "Being planned"),
  planned: def("Planned", "planned", CalendarRange, "Stops and times set"),
  ready: def("Ready", "planned", ListChecks, "Vehicle and driver assigned; checks passed"),
  dispatched: def("Dispatched", "info", Send, "Released to the driver", { live: true }),
  completed: def("Completed", "success", Flag, "Every stop done"),
  cancelled: def("Cancelled", "neutral", Ban, "Cancelled", { strike: true }),
}

export const ROUTE_FLOW: RouteStatus[] = ["draft", "planned", "ready", "dispatched", "completed"]

// ── Purchase orders ──────────────────────────────────────────────────────────────────────────────────────
export type POStatus = "draft" | "confirmed" | "in_transit" | "partial" | "received" | "cancelled"

export const PO_STATUS: Vocab<POStatus> = {
  draft: def("Draft", "neutral", FilePen, "Not sent to the supplier"),
  confirmed: def("Confirmed", "planned", FileCheck, "Accepted by the supplier"),
  in_transit: def("In transit", "info", Truck, "On its way to the warehouse", { live: true }),
  partial: def("Partially received", "warning", PackageMinus, "Some lines are short"),
  received: def("Received", "success", PackageCheck, "Every line received"),
  cancelled: def("Cancelled", "neutral", Ban, "Cancelled", { strike: true }),
}

export const PO_FLOW: POStatus[] = ["draft", "confirmed", "in_transit", "received"]

// ── Transfers & adjustments ──────────────────────────────────────────────────────────────────────────────
export type TransferStatus = "draft" | "in_transit" | "completed" | "cancelled"

export const TRANSFER_STATUS: Vocab<TransferStatus> = {
  draft: def("Draft", "neutral", FilePen, "Not dispatched"),
  in_transit: def("In transit", "info", ArrowRightLeft, "Dispatched; not yet received", { live: true }),
  completed: def("Completed", "success", CheckCheck, "Received at the destination"),
  cancelled: def("Cancelled", "neutral", Ban, "Cancelled", { strike: true }),
}

export const TRANSFER_FLOW: TransferStatus[] = ["draft", "in_transit", "completed"]

export type AdjustmentStatus = "draft" | "pending_approval" | "posted" | "rejected"

export const ADJUSTMENT_STATUS: Vocab<AdjustmentStatus> = {
  draft: def("Draft", "neutral", FilePen, "Not posted"),
  pending_approval: def("Pending approval", "warning", Stamp, "Above the approval threshold"),
  posted: def("Posted", "success", BookCheck, "Written to the ledger"),
  rejected: def("Rejected", "critical", Ban, "Returned by an approver; never posted"),
}

// ── Compliance documents ─────────────────────────────────────────────────────────────────────────────────
export type DocStatus = "valid" | "expiring" | "expired"

export const DOC_STATUS: Vocab<DocStatus> = {
  valid: def("Valid", "success", ShieldCheck, "More than 30 days left"),
  expiring: def("Expiring", "warning", ShieldAlert, "Expires within 30 days"),
  expired: def("Expired", "critical", ShieldX, "Expired; the vehicle or driver is blocked"),
}

// ── Dock appointments ────────────────────────────────────────────────────────────────────────────────────
export type DockStatus = "scheduled" | "arriving" | "at_door" | "working" | "completed" | "no_show" | "late"

export const DOCK_STATUS: Vocab<DockStatus> = {
  scheduled: def("Scheduled", "planned", CalendarClock, "Booked"),
  arriving: def("Arriving", "info", Navigation, "Due within 30 minutes", { live: true }),
  at_door: def("At door", "info", DoorOpen, "Parked at the door", { live: true }),
  working: def("Loading", "info", ArrowUpDown, "Loading or unloading", { live: true }),
  completed: def("Completed", "success", CheckCheck, "Done"),
  no_show: def("No-show", "critical", UserX, "Didn't arrive"),
  late: def("Late", "warning", Timer, "Arrived after the slot"),
}

// ── Stock health ─────────────────────────────────────────────────────────────────────────────────────────
export type StockHealth = "healthy" | "watch" | "low" | "out"

export const STOCK_HEALTH: Vocab<StockHealth> = {
  healthy: def("Healthy", "success", CircleCheck, "Available ≥ 1.5 × reorder point"),
  watch: def("Watch", "info", Eye, "Available 1–1.5 × reorder point"),
  low: def("Low", "warning", TrendingDown, "Available below the reorder point"),
  out: def("Out of stock", "critical", PackageX, "Nothing available"),
}

// ── Exceptions ───────────────────────────────────────────────────────────────────────────────────────────
export type Severity = "critical" | "warning" | "info"

export const SEVERITY: Vocab<Severity> = {
  critical: def("Critical", "critical", OctagonX, "Blocking work or breaking a promise now"),
  warning: def("Warning", "warning", TriangleAlert, "At risk; act soon"),
  info: def("Info", "info", CircleDashed, "Worth knowing"),
}

export type ExceptionState = "open" | "acknowledged" | "snoozed" | "resolved"

export const EXCEPTION_STATE: Vocab<ExceptionState> = {
  open: def("Open", "critical", CircleDashed, "Nobody has picked it up"),
  acknowledged: def("Acknowledged", "info", Eye, "Someone is on it"),
  snoozed: def("Snoozed", "neutral", Moon, "Hidden until later"),
  resolved: def("Resolved", "success", CheckCheck, "Closed with a note"),
}

// ── Clients ──────────────────────────────────────────────────────────────────────────────────────────────
export type ClientState = "active" | "dormant"

export const CLIENT_STATE: Vocab<ClientState> = {
  active: def("Active", "success", CircleCheck, "Ordered in the last 60 days"),
  dormant: def("Dormant", "neutral", Moon, "No orders in 60 days"),
}

export const ALL_VOCABS = {
  order: ORDER_STATUS,
  shipment: SHIPMENT_STATUS,
  vehicle: VEHICLE_STATUS,
  driver: DRIVER_STATUS,
  route: ROUTE_STATUS,
  po: PO_STATUS,
  transfer: TRANSFER_STATUS,
  adjustment: ADJUSTMENT_STATUS,
  doc: DOC_STATUS,
  dock: DOCK_STATUS,
  stock: STOCK_HEALTH,
  severity: SEVERITY,
  exception: EXCEPTION_STATE,
  client: CLIENT_STATE,
} as const

export type VocabName = keyof typeof ALL_VOCABS

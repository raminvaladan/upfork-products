import {
  ArrowLeftRight,
  BookOpenText,
  Boxes,
  Building,
  ChartColumn,
  ChartGantt,
  ClipboardList,
  Factory,
  FileInput,
  Gauge,
  IdCard,
  Package,
  Radar,
  Route,
  Settings,
  Siren,
  SlidersHorizontal,
  Smartphone,
  Tags,
  Truck,
  Warehouse,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  label: string
  href: string
  icon: LucideIcon
  /** Live count shown beside the label. */
  badge?: "exceptions" | "review"
  match?: RegExp
  shortcut?: string
}

export interface NavGroup {
  id: string
  label: string
  items: NavItem[]
}

export const NAV: NavGroup[] = [
  {
    id: "command",
    label: "Command",
    items: [
      { label: "Live map", href: "/live-map", icon: Radar, shortcut: "G M" },
      { label: "Operations", href: "/operations", icon: Gauge, shortcut: "G H" },
      { label: "Exceptions", href: "/exceptions", icon: Siren, badge: "exceptions", shortcut: "G E" },
      { label: "Dispatch board", href: "/dispatch", icon: ChartGantt },
    ],
  },
  {
    id: "orders",
    label: "Orders",
    items: [
      { label: "Orders", href: "/orders", icon: ClipboardList, badge: "review", shortcut: "G O" },
      { label: "Shipments", href: "/shipments", icon: Package, shortcut: "G S" },
    ],
  },
  {
    id: "fleet",
    label: "Fleet",
    items: [
      { label: "Vehicles", href: "/fleet", icon: Truck, shortcut: "G F" },
      { label: "Drivers", href: "/drivers", icon: IdCard, shortcut: "G D" },
      { label: "Route planner", href: "/routes", icon: Route, shortcut: "G R" },
      { label: "Driver app", href: "/driver", icon: Smartphone },
    ],
  },
  {
    id: "inventory",
    label: "Inventory",
    items: [
      { label: "Overview", href: "/inventory-overview", icon: Boxes, shortcut: "G I" },
      { label: "Products", href: "/products", icon: Tags, shortcut: "G P" },
      { label: "Stock ledger", href: "/stock-ledger", icon: BookOpenText },
      { label: "Purchase orders", href: "/purchase-orders", icon: FileInput },
      { label: "Transfers", href: "/stock-transfers", icon: ArrowLeftRight },
      { label: "Adjustments", href: "/stock-adjustments", icon: SlidersHorizontal },
    ],
  },
  {
    id: "network",
    label: "Network",
    items: [
      { label: "Warehouses", href: "/warehouses", icon: Warehouse, shortcut: "G W" },
      { label: "Clients", href: "/clients", icon: Building, shortcut: "G C" },
      { label: "Suppliers", href: "/suppliers", icon: Factory },
    ],
  },
  {
    id: "insights",
    label: "Insights",
    items: [{ label: "Reports", href: "/reports", icon: ChartColumn }],
  },
]

export const SETTINGS_ITEM: NavItem = { label: "Settings", href: "/settings/general", icon: Settings, match: /^\/settings/ }

export const ALL_NAV = [...NAV.flatMap((g) => g.items), SETTINGS_ITEM]

/** Keyboard "g then x" targets. */
export const GO_KEYS: Record<string, string> = {
  m: "/live-map",
  h: "/operations",
  e: "/exceptions",
  o: "/orders",
  s: "/shipments",
  f: "/fleet",
  d: "/drivers",
  r: "/routes",
  i: "/inventory-overview",
  p: "/products",
  w: "/warehouses",
  c: "/clients",
}

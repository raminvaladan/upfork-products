/**
 * The back-office navigation: groups, items, icons, live badges and the permission each item needs.
 * Labels live in messages/<locale>/nav.json under the same keys.
 */
import type { Resource } from "@/mock/types";

export type BadgeKey = "activeOrders" | "lateTickets" | "reservationsToday" | "lowStock" | "newReviews" | "unreadNotifications";

export type NavItem = {
  key: string;
  href: string;
  icon: string;
  resource?: Resource;
  badge?: BadgeKey;
  /** Opens in its own window (POS, KDS and the customer-facing screens). */
  external?: boolean;
  /** Extra paths that also mark this item active. */
  match?: string[];
  /** Only the page itself, not the pages below it (Stock at /inventory sits above Recipes, Suppliers…). */
  exact?: boolean;
};

export type NavGroup = { key: string; items: NavItem[]; showcase?: boolean };

export const navGroups: NavGroup[] = [
  {
    key: "overview",
    items: [
      { key: "dashboard", href: "/dashboard", icon: "LayoutDashboard", resource: "reports" },
      { key: "reports", href: "/reports", icon: "ChartNoAxesColumn", resource: "reports" },
    ],
  },
  {
    key: "service",
    items: [
      { key: "pos", href: "/pos", icon: "Store", resource: "pos", external: true },
      { key: "orders", href: "/orders", icon: "ReceiptText", resource: "orders", badge: "activeOrders" },
      { key: "kitchen", href: "/kds", icon: "ChefHat", resource: "kitchen", badge: "lateTickets", external: true },
      { key: "floor", href: "/floor", icon: "Armchair", resource: "floor" },
      { key: "reservations", href: "/reservations", icon: "CalendarClock", resource: "reservations", badge: "reservationsToday" },
    ],
  },
  {
    key: "menu",
    items: [
      { key: "items", href: "/menu/items", icon: "UtensilsCrossed", resource: "menu" },
      { key: "categories", href: "/menu/categories", icon: "Shapes", resource: "menu" },
      { key: "modifiers", href: "/menu/modifiers", icon: "SlidersHorizontal", resource: "menu" },
      { key: "combos", href: "/menu/combos", icon: "Layers", resource: "menu" },
      { key: "promotions", href: "/menu/promotions", icon: "TicketPercent", resource: "promotions" },
      { key: "insights", href: "/menu/insights", icon: "Sparkles", resource: "menu" },
    ],
  },
  {
    key: "inventory",
    items: [
      { key: "stock", href: "/inventory", icon: "Package", resource: "inventory", badge: "lowStock", exact: true },
      { key: "recipes", href: "/inventory/recipes", icon: "BookOpen", resource: "inventory" },
      { key: "suppliers", href: "/inventory/suppliers", icon: "Truck", resource: "purchasing" },
      { key: "purchaseOrders", href: "/inventory/purchase-orders", icon: "ClipboardList", resource: "purchasing" },
      { key: "waste", href: "/inventory/waste", icon: "Trash2", resource: "inventory" },
      { key: "count", href: "/inventory/count", icon: "ListChecks", resource: "inventory" },
    ],
  },
  {
    key: "guests",
    items: [
      { key: "customers", href: "/customers", icon: "Users", resource: "customers" },
      { key: "loyalty", href: "/loyalty", icon: "Gem", resource: "loyalty" },
      { key: "reviews", href: "/reviews", icon: "Star", resource: "reviews", badge: "newReviews" },
    ],
  },
  {
    key: "finance",
    items: [
      { key: "invoices", href: "/finance/invoices", icon: "FileText", resource: "invoices" },
      { key: "payments", href: "/finance/payments", icon: "CreditCard", resource: "payments" },
      { key: "shifts", href: "/finance/shifts", icon: "Wallet", resource: "shifts" },
    ],
  },
  {
    key: "team",
    items: [
      { key: "staff", href: "/team/staff", icon: "IdCard", resource: "staff" },
      { key: "schedule", href: "/team/schedule", icon: "CalendarRange", resource: "schedule" },
      { key: "timeclock", href: "/team/timeclock", icon: "Clock", resource: "schedule" },
      { key: "roles", href: "/team/roles", icon: "ShieldCheck", resource: "roles", match: ["/team/permissions"] },
    ],
  },
  {
    key: "system",
    items: [
      { key: "settings", href: "/settings/store", icon: "Settings", resource: "settings", match: ["/settings"] },
      { key: "notifications", href: "/notifications", icon: "Bell", badge: "unreadNotifications" },
    ],
  },
  {
    key: "screens",
    items: [
      { key: "guestMenu", href: "/m/t-04", icon: "QrCode", external: true },
      { key: "customerDisplay", href: "/display/customer", icon: "MonitorPlay", external: true },
      { key: "orderBoard", href: "/display/board", icon: "Tv", external: true },
      { key: "kdsFullscreen", href: "/kds", icon: "Maximize", external: true },
    ],
  },
  {
    key: "pages",
    showcase: true,
    items: [
      { key: "auth", href: "/login", icon: "LogIn" },
      { key: "errors", href: "/errors", icon: "TriangleAlert" },
      { key: "onboarding", href: "/onboarding", icon: "Rocket" },
      { key: "lock", href: "/lock", icon: "Lock" },
      { key: "designSystem", href: "/design-system", icon: "Palette" },
      { key: "art", href: "/art", icon: "Brush" },
    ],
  },
];

export const allNavItems = navGroups.flatMap((g) => g.items);

/** "G then D" style shortcuts. */
export const gotoShortcuts: Record<string, string> = {
  d: "/dashboard",
  o: "/orders",
  k: "/kds",
  f: "/floor",
  r: "/reservations",
  m: "/menu/items",
  i: "/inventory",
  c: "/customers",
};

export const quickCreate = [
  { key: "newOrder", href: "/pos", icon: "Store" },
  { key: "newReservation", href: "/reservations?new=1", icon: "CalendarPlus" },
  { key: "addWaitlist", href: "/reservations?view=waitlist&add=1", icon: "Hourglass" },
  { key: "addItem", href: "/menu/items/new", icon: "UtensilsCrossed" },
  { key: "recordPayment", href: "/finance/payments?record=1", icon: "CreditCard" },
  { key: "addCustomer", href: "/customers?new=1", icon: "UserPlus" },
  { key: "newPurchaseOrder", href: "/inventory/purchase-orders?new=1", icon: "ClipboardPlus" },
] as const;

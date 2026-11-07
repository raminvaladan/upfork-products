import {
  BarChart3,
  BookOpenText,
  Building2,
  CalendarRange,
  CircleDollarSign,
  Compass,
  FileText,
  Gift,
  HandCoins,
  Headset,
  Image as ImageIcon,
  LayoutDashboard,
  Map as MapIcon,
  Megaphone,
  MessageSquareQuote,
  Puzzle,
  ReceiptText,
  Route as RouteIcon,
  Settings,
  Share2,
  Sparkles,
  Star,
  Ticket,
  TicketPercent,
  Truck,
  UserRoundCheck,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react"

import { routeById, toLabelKey, type Route } from "@/config/routes"

/**
 * The console's sidebar (§10.2), every page in the brief's order and groups, from the route registry: an item names a route id, and its
 * address, label and whether it's built come from there. Unbuilt pages are listed and answer 404 until their phase flips them (P7a's
 * Handover). A later phase adds nothing here unless it adds a page the brief didn't list.
 */

/** Counts the book keeps: `consoleBadges` in `lib/mock/selectors/console.ts` computes each from the same selectors the dashboard reads. */
export type BadgeKey = "refunds" | "reviews" | "support" | "leads" | "bookings"

export type ConsoleNavItem = {
  id: string
  route: Route
  Icon: LucideIcon
  badge?: BadgeKey
  /** Pages under it, opened in place (the parent stays a link to its list). */
  children?: readonly Route[]
}

export type ConsoleNavGroup = { id: "overview" | "operations" | "catalog" | "customers" | "partners" | "marketing" | "finance" | "content" | "settings"; items: readonly ConsoleNavItem[] }

const r = (id: string) => routeById(id)
const item = (id: string, Icon: LucideIcon, extra: { badge?: BadgeKey; children?: string[] } = {}): ConsoleNavItem => ({
  id,
  route: r(id),
  Icon,
  badge: extra.badge,
  children: extra.children?.map(r),
})

export const CONSOLE_NAV: readonly ConsoleNavGroup[] = [
  { id: "overview", items: [item("admin.dashboard", LayoutDashboard), item("admin.reports", BarChart3)] },
  {
    id: "operations",
    items: [
      item("admin.bookings", Ticket, { badge: "bookings", children: ["admin.bookings.calendar", "admin.bookings.board", "admin.bookings.new"] }),
      item("admin.departures", CalendarRange, { children: ["admin.departures.calendar"] }),
      item("admin.leads", Sparkles, { badge: "leads" }),
    ],
  },
  {
    id: "catalog",
    items: [item("admin.tours", RouteIcon, { children: ["admin.tours.new"] }), item("admin.destinations", MapIcon), item("admin.extras", Puzzle), item("admin.stays", Building2)],
  },
  {
    id: "customers",
    items: [
      item("admin.customers", Users, { children: ["admin.customers.segments"] }),
      item("admin.reviews", Star, { badge: "reviews" }),
      item("admin.support", Headset, { badge: "support" }),
    ],
  },
  { id: "partners", items: [item("admin.suppliers", Truck), item("admin.guides", Compass), item("admin.agents", UserRoundCheck)] },
  {
    id: "marketing",
    items: [item("admin.promotions", TicketPercent, { children: ["admin.promotions.new"] }), item("admin.gift-cards", Gift), item("admin.referrals", Share2), item("admin.banners", Megaphone)],
  },
  {
    id: "finance",
    items: [
      item("admin.payments", Wallet),
      item("admin.refunds", HandCoins, { badge: "refunds" }),
      item("admin.invoices", ReceiptText, { children: ["admin.invoices.new"] }),
      item("admin.payouts", CircleDollarSign),
      item("admin.finance.reports", BarChart3),
    ],
  },
  {
    id: "content",
    items: [item("admin.content.journal", BookOpenText), item("admin.content.pages", FileText), item("admin.content.faqs", MessageSquareQuote), item("admin.content.media", ImageIcon)],
  },
  {
    id: "settings",
    items: [
      item("admin.settings", Settings, {
        children: [
          "admin.settings.general",
          "admin.settings.branding",
          "admin.settings.localization",
          "admin.settings.booking-rules",
          "admin.settings.payments",
          "admin.settings.taxes",
          "admin.settings.notifications",
          "admin.settings.email-templates",
          "admin.settings.team",
          "admin.settings.roles",
          "admin.settings.integrations",
          "admin.settings.api",
          "admin.settings.audit-log",
          "admin.settings.billing",
          "admin.settings.profile",
          "admin.settings.security",
        ],
      }),
    ],
  },
]

/** The words for a route: the registry's flat key without its namespace, `adminBookingsNew` under `routes`. */
export const labelKeyOf = (route: Route) => toLabelKey(route.id).slice("routes.".length)

/** Every route the sidebar links to, parents and children: what the console's link test walks. */
export const consoleNavRoutes = (): Route[] => CONSOLE_NAV.flatMap((group) => group.items.flatMap((entry) => [entry.route, ...(entry.children ?? [])]))

/** True when `path` is this route or under it; the dashboard only matches itself. */
export function routeMatches(route: Route, path: string) {
  if (route.path === "/admin") return path === "/admin"
  return path === route.path || path.startsWith(`${route.path}/`)
}

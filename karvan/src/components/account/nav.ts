import { Bell, CreditCard, Heart, IdCard, LayoutGrid, Luggage, MessageCircle, Settings, Sparkles, Star, type LucideIcon } from "lucide-react"

/**
 * My Karvan's ten places (§9), in the brief's order. The sidebar shows all ten; a phone's tab bar shows `tab` ones and puts the rest
 * under "More" (DECISIONS P6a.4). A new account page joins by adding a row here and a page under `(account)/account/`; the guard,
 * the shell and the tab bar take it from there.
 */
export type AccountNavId = "overview" | "trips" | "wishlist" | "payments" | "rewards" | "reviews" | "travelers" | "messages" | "notifications" | "settings"

export type AccountNavItem = { id: AccountNavId; href: string; Icon: LucideIcon; tab: boolean; match: (path: string) => boolean }

const under = (prefix: string) => (path: string) => path === prefix || path.startsWith(`${prefix}/`)

export const ACCOUNT_NAV: readonly AccountNavItem[] = [
  { id: "overview", href: "/account", Icon: LayoutGrid, tab: true, match: (path) => path === "/account" },
  { id: "trips", href: "/account/trips", Icon: Luggage, tab: true, match: under("/account/trips") },
  { id: "wishlist", href: "/account/wishlist", Icon: Heart, tab: true, match: under("/account/wishlist") },
  { id: "payments", href: "/account/payments", Icon: CreditCard, tab: false, match: under("/account/payments") },
  { id: "rewards", href: "/account/rewards", Icon: Sparkles, tab: false, match: under("/account/rewards") },
  { id: "reviews", href: "/account/reviews", Icon: Star, tab: false, match: under("/account/reviews") },
  { id: "travelers", href: "/account/travelers", Icon: IdCard, tab: false, match: under("/account/travelers") },
  { id: "messages", href: "/account/messages", Icon: MessageCircle, tab: true, match: under("/account/messages") },
  { id: "notifications", href: "/account/notifications", Icon: Bell, tab: false, match: under("/account/notifications") },
  { id: "settings", href: "/account/settings", Icon: Settings, tab: false, match: under("/account/settings") },
]


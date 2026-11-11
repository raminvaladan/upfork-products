/**
 * Karvan route registry: the one typed list of every route in the product (brief §4.1, §10.2, §16 P0).
 *
 * It feeds the Demo Navigator (P3), the human /sitemap and sitemap.xml (P4d), and the QA scripts (P8): `qa:screens`,
 * `qa:a11y` and `qa:links`. Each phase flips `status` from "planned" to "built" on its own entries when the route
 * truly works (docs/BUILD-RULES.md). Nothing in here imports from the app, so it type-checks on its own:
 *
 *   pnpm dlx --package=typescript@~6.0 tsc --noEmit --strict src/config/routes.ts
 *
 * Paths are written without the locale. Locale handling lives in `withLocale` (docs/DECISIONS.md, "Locale prefix").
 * `labelKey` is a flat key under the `routes` namespace of messages/{en,fa}.json (P1 defines the files, P3 fills them).
 */

// ---------------------------------------------------------------------------------------------------------------
// Vocabulary
// ---------------------------------------------------------------------------------------------------------------

export const LOCALES = ["en", "fa"] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = "en"
export const RTL_LOCALES: readonly Locale[] = ["fa"]

/** The groups of the Demo Navigator, in its order (brief §4, Demo Navigator). */
export const ROUTE_GROUPS = ["Site", "Booking", "Auth", "Account", "Admin", "System"] as const
export type RouteGroup = (typeof ROUTE_GROUPS)[number]

/** The phases of docs/PHASES.md, in build order. */
export const PHASE_IDS = [
  "P0",
  "P1",
  "P2a",
  "P2b",
  "P3",
  "P4a",
  "P4b",
  "P4c",
  "P4d",
  "P5a",
  "P5b",
  "P6a",
  "P6b",
  "P7a",
  "P7b",
  "P7c",
  "P7d",
  "P7e",
  "P7f",
  "P7g",
  "P8",
] as const
export type PhaseId = (typeof PHASE_IDS)[number]

export type RouteStatus = "planned" | "built"

/**
 * page      a screen under app/[locale]
 * redirect  answers with a redirect to `redirectTo` (so the brief's "no dead ends" holds for the parent URL)
 * boundary  not-found / error UI; `expect` says which status the QA crawler should see
 * handler   a route handler or metadata file (sitemap.xml, robots.txt, manifest, OG image); never screenshotted
 */
export type RouteKind = "page" | "redirect" | "boundary" | "handler"

/** Who can open the route; the Demo Navigator's role switcher (Guest / Traveler / Admin) filters on it. */
export type RouteAccess = "public" | "traveler" | "admin"
export type DemoRole = "guest" | "traveler" | "admin"

export type Params = Readonly<Record<string, string>>

/** The dynamic segments of a path pattern: ParamNames<"/help/[category]/[article]"> = "category" | "article". */
export type ParamNames<P extends string> = P extends `${string}[${infer N}]${infer Rest}` ? N | ParamNames<Rest> : never

/** The eight styles of /travel-styles/[slug] (brief §4.1). */
export const TRAVEL_STYLE_SLUGS = [
  "adventure",
  "cultural",
  "beach",
  "honeymoon",
  "wildlife",
  "family",
  "wellness",
  "luxury",
] as const

export interface Route {
  /** Stable key, dotted: "site.tours.detail". Also the anchor used by PLAN.md. */
  readonly id: string
  /** Path pattern without the locale: "/tours/[slug]". */
  readonly path: string
  readonly group: RouteGroup
  readonly phase: PhaseId
  readonly status: RouteStatus
  /** Flat message key under `routes`: "routes.siteToursDetail". */
  readonly labelKey: string
  readonly kind: RouteKind
  readonly access: RouteAccess
  /** Brief §14: noindex for account, admin, checkout and auth (and the internal and system screens). */
  readonly noindex: boolean
  /** One of the key pages of the §16 QA matrix. */
  readonly key: boolean
  /** False for handlers and metadata files that live outside [locale]. */
  readonly localized: boolean
  /** The HTTP status the QA crawler should see. */
  readonly expect: number
  /** Names of the dynamic segments, in order. */
  readonly params: readonly string[]
  /** One real value per dynamic segment. The seed keeps these ids stable, and a test checks each is a real record (tests/unit/invariants.spec.ts). */
  readonly example?: Params
  /** Every value when the set is closed (the eight travel styles). */
  readonly allParams?: readonly Params[]
  /** Query string of the example link ("?step=travelers" for checkout). */
  readonly query?: Params
  /** Other query states worth a screenshot of their own (the four checkout steps). */
  readonly queryVariants?: readonly Params[]
  readonly redirectTo?: string
  readonly note?: string
}

interface RouteInput<P extends string> {
  id: string
  path: P
  phase: PhaseId
  status?: RouteStatus
  kind?: RouteKind
  access?: RouteAccess
  noindex?: boolean
  key?: boolean
  localized?: boolean
  expect?: number
  redirectTo?: string
  /** Must name every dynamic segment of `path`, or it does not compile. */
  example?: Readonly<Record<ParamNames<P>, string>>
  allParams?: readonly Readonly<Record<ParamNames<P>, string>>[]
  query?: Params
  queryVariants?: readonly Params[]
  note?: string
}

// ---------------------------------------------------------------------------------------------------------------
// Builders
// ---------------------------------------------------------------------------------------------------------------

/** "site.tours.detail" -> "routes.siteToursDetail" (flat, so a parent label never collides with a child's). */
export function toLabelKey(id: string): string {
  const words = id.split(/[.\-]/).filter(Boolean)
  return "routes." + words.map((w, i) => (i === 0 ? w : w.charAt(0).toUpperCase() + w.slice(1))).join("")
}

/** The dynamic segment names of a path pattern at run time. */
export function paramNamesOf(path: string): string[] {
  return (path.match(/\[[^\]]+\]/g) ?? []).map((s) => s.slice(1, -1))
}

interface GroupDefaults {
  access: RouteAccess
  noindex: boolean
}

function defineGroup(group: RouteGroup, defaults: GroupDefaults) {
  return <const P extends string>(input: RouteInput<P>): Route => ({
    id: input.id,
    path: input.path,
    group,
    phase: input.phase,
    status: input.status ?? "planned",
    labelKey: toLabelKey(input.id),
    kind: input.kind ?? "page",
    access: input.access ?? defaults.access,
    noindex: input.noindex ?? defaults.noindex,
    key: input.key ?? false,
    localized: input.localized ?? true,
    expect: input.expect ?? (input.kind === "redirect" ? 307 : 200),
    params: paramNamesOf(input.path),
    example: input.example as Params | undefined,
    allParams: input.allParams as readonly Params[] | undefined,
    query: input.query,
    queryVariants: input.queryVariants,
    redirectTo: input.redirectTo,
    note: input.note,
  })
}

const site = defineGroup("Site", { access: "public", noindex: false })
const booking = defineGroup("Booking", { access: "public", noindex: true })
const auth = defineGroup("Auth", { access: "public", noindex: true })
const account = defineGroup("Account", { access: "traveler", noindex: true })
const admin = defineGroup("Admin", { access: "admin", noindex: true })
const system = defineGroup("System", { access: "public", noindex: true })

// ---------------------------------------------------------------------------------------------------------------
// The registry
// ---------------------------------------------------------------------------------------------------------------

export const ROUTES: readonly Route[] = Object.freeze([
  // ---- Site (brief §4.1) ------------------------------------------------------------------------------------
  site({ id: "site.home", path: "/", phase: "P4a", key: true, status: "built" }),
  site({ id: "site.tours", path: "/tours", phase: "P4b", key: true, status: "built" }),
  site({ id: "site.tours.detail", path: "/tours/[slug]", phase: "P4b", key: true, status: "built", example: { slug: "kyoto-autumn-colours" } }),
  site({ id: "site.destinations", path: "/destinations", phase: "P4c", status: "built" }),
  site({ id: "site.destinations.detail", path: "/destinations/[slug]", phase: "P4c", status: "built", example: { slug: "kyoto" } }),
  site({
    id: "site.travel-styles.detail",
    path: "/travel-styles/[slug]",
    phase: "P4c",
    status: "built",
    example: { slug: "adventure" },
    allParams: TRAVEL_STYLE_SLUGS.map((slug) => ({ slug })),
  }),
  site({ id: "site.deals", path: "/deals", phase: "P4c", status: "built" }),
  site({ id: "site.plan-a-trip", path: "/plan-a-trip", phase: "P4c", status: "built" }),
  site({ id: "site.compare", path: "/compare", phase: "P4c", status: "built", noindex: true }),
  site({ id: "site.track-booking", path: "/track-booking", phase: "P4c", status: "built", noindex: true }),
  site({ id: "site.journal", status: "built", path: "/journal", phase: "P4d" }),
  site({ id: "site.journal.detail", status: "built", path: "/journal/[slug]", phase: "P4d", example: { slug: "the-first-hour-after-landing" } }),
  site({ id: "site.about", status: "built", path: "/about", phase: "P4d" }),
  site({ id: "site.contact", status: "built", path: "/contact", phase: "P4d" }),
  site({ id: "site.help", status: "built", path: "/help", phase: "P4d" }),
  site({ id: "site.help.article", status: "built", path: "/help/[category]/[article]", phase: "P4d", example: { category: "booking", article: "how-to-book-a-tour" } }),
  site({ id: "site.gift-cards", status: "built", path: "/gift-cards", phase: "P4d" }),
  site({ id: "site.partners", status: "built", path: "/partners", phase: "P4d" }),
  site({ id: "site.careers", status: "built", path: "/careers", phase: "P4d" }),
  site({ id: "site.legal.terms", status: "built", path: "/legal/terms", phase: "P4d" }),
  site({ id: "site.legal.privacy", status: "built", path: "/legal/privacy", phase: "P4d" }),
  site({ id: "site.legal.cookies", status: "built", path: "/legal/cookies", phase: "P4d" }),
  site({ id: "site.legal.booking-conditions", status: "built", path: "/legal/booking-conditions", phase: "P4d" }),
  site({ id: "site.credits", status: "built", path: "/credits", phase: "P4d" }),
  site({ id: "site.sitemap", status: "built", path: "/sitemap", phase: "P4d" }),

  // ---- Booking: the (checkout) layout (brief §4.1, §8.15) -----------------------------------------------------
  booking({
    id: "booking.checkout",
    path: "/checkout",
    phase: "P5a",
    status: "built",
    key: true,
    query: { step: "travelers" },
    queryVariants: [{ step: "travelers" }, { step: "extras" }, { step: "payment" }, { step: "review" }],
  }),
  booking({ id: "booking.success", path: "/checkout/success/[ref]", phase: "P5a", status: "built", example: { ref: "TRV-W4CA9N" } }),
  booking({ id: "booking.failed", path: "/checkout/failed", phase: "P5a", status: "built" }),

  // ---- Auth: the (auth) split-screen layout (brief §8.16) ----------------------------------------------------
  auth({ id: "auth.login", path: "/login", phase: "P5b", status: "built" }),
  auth({ id: "auth.register", path: "/register", phase: "P5b", status: "built" }),
  auth({ id: "auth.forgot-password", path: "/forgot-password", phase: "P5b", status: "built" }),
  auth({ id: "auth.reset-password", path: "/reset-password", phase: "P5b", status: "built" }),
  auth({ id: "auth.verify-email", path: "/verify-email", phase: "P5b", status: "built" }),
  auth({ id: "auth.two-factor", path: "/two-factor", phase: "P5b", status: "built" }),
  auth({ id: "auth.magic-link", path: "/magic-link", phase: "P5b", status: "built" }),
  auth({ id: "auth.onboarding", path: "/onboarding", phase: "P5b", access: "traveler", status: "built" }),

  // ---- Account: "My Karvan" (brief §9) ---------------------------------------------------------------------
  account({ id: "account.overview", path: "/account", phase: "P6a", key: true, status: "built" }),
  account({ id: "account.trips", path: "/account/trips", phase: "P6a", status: "built" }),
  account({ id: "account.trips.detail", path: "/account/trips/[ref]", phase: "P6a", key: true, status: "built", example: { ref: "TRV-W4CA9N" } }),
  account({ id: "account.wishlist", path: "/account/wishlist", phase: "P6b", status: "built" }),
  account({ id: "account.wishlist.collection", path: "/account/wishlist/[collection]", phase: "P6b", status: "built", example: { collection: "col-j4p2nx" } }),
  account({ id: "account.payments", path: "/account/payments", phase: "P6b", status: "built" }),
  account({ id: "account.rewards", path: "/account/rewards", phase: "P6b", status: "built" }),
  account({ id: "account.reviews", path: "/account/reviews", phase: "P6b", status: "built" }),
  account({ id: "account.travelers", path: "/account/travelers", phase: "P6b", status: "built" }),
  account({ id: "account.messages", path: "/account/messages", phase: "P6b", status: "built" }),
  account({ id: "account.messages.thread", path: "/account/messages/[thread]", phase: "P6b", status: "built", example: { thread: "TCK-1001" } }),
  account({ id: "account.notifications", path: "/account/notifications", phase: "P6b", status: "built" }),
  account({
    id: "account.settings",
    path: "/account/settings",
    phase: "P6b",
    status: "built",
    kind: "redirect",
    redirectTo: "/account/settings/profile",
    note: 'Not in the brief\'s list; the sidebar item "Settings" needs a parent URL that is not a dead end.',
  }),
  account({ id: "account.settings.profile", path: "/account/settings/profile", phase: "P6b", status: "built" }),
  account({ id: "account.settings.security", path: "/account/settings/security", phase: "P6b", status: "built" }),
  account({ id: "account.settings.preferences", path: "/account/settings/preferences", phase: "P6b", status: "built" }),
  account({ id: "account.settings.privacy", path: "/account/settings/privacy", phase: "P6b", status: "built" }),

  // ---- Admin: "Karvan Ops" (brief §10.2). 65 pages + the /admin/settings redirect ---------------------------
  // Overview
  admin({ id: "admin.dashboard", path: "/admin", phase: "P7a", key: true, status: "built" }),
  admin({ id: "admin.reports", path: "/admin/reports", phase: "P7g" }),
  // Operations
  admin({ id: "admin.bookings", path: "/admin/bookings", phase: "P7b", status: "built", key: true }),
  admin({ id: "admin.bookings.calendar", path: "/admin/bookings/calendar", phase: "P7b", status: "built" }),
  admin({ id: "admin.bookings.board", path: "/admin/bookings/board", phase: "P7b", status: "built" }),
  admin({ id: "admin.bookings.new", path: "/admin/bookings/new", phase: "P7b", status: "built" }),
  admin({ id: "admin.bookings.detail", path: "/admin/bookings/[ref]", phase: "P7b", status: "built", example: { ref: "TRV-W4CA9N" } }),
  admin({ id: "admin.bookings.edit", path: "/admin/bookings/[ref]/edit", phase: "P7b", status: "built", example: { ref: "TRV-W4CA9N" } }),
  admin({ id: "admin.departures", path: "/admin/departures", phase: "P7b", status: "built" }),
  admin({ id: "admin.departures.calendar", path: "/admin/departures/calendar", phase: "P7b", status: "built" }),
  admin({ id: "admin.departures.detail", path: "/admin/departures/[id]", phase: "P7b", status: "built", example: { id: "dep_03_sara" } }),
  admin({ id: "admin.leads", path: "/admin/leads", phase: "P7f" }),
  admin({ id: "admin.leads.detail", path: "/admin/leads/[id]", phase: "P7f", example: { id: "led-001" } }),
  // Catalog
  admin({ id: "admin.tours", path: "/admin/tours", phase: "P7c", status: "built" }),
  admin({ id: "admin.tours.new", path: "/admin/tours/new", phase: "P7c", key: true, status: "built" }),
  admin({ id: "admin.tours.detail", path: "/admin/tours/[id]", phase: "P7c", status: "built", example: { id: "tr-kyoto-autumn-colours" } }),
  admin({ id: "admin.tours.edit", path: "/admin/tours/[id]/edit", phase: "P7c", status: "built", example: { id: "tr-kyoto-autumn-colours" } }),
  admin({ id: "admin.tours.preview", path: "/admin/preview/tours/[id]", phase: "P7c", status: "built", example: { id: "tr-kyoto-autumn-colours" } }),
  admin({ id: "admin.destinations", path: "/admin/destinations", phase: "P7c", status: "built" }),
  admin({ id: "admin.destinations.detail", path: "/admin/destinations/[id]", phase: "P7c", status: "built", example: { id: "dst-kyoto" } }),
  admin({ id: "admin.extras", path: "/admin/extras", phase: "P7c", status: "built" }),
  admin({ id: "admin.stays", path: "/admin/stays", phase: "P7c", status: "built" }),
  // Customers
  admin({ id: "admin.customers", path: "/admin/customers", phase: "P7d" }),
  admin({ id: "admin.customers.detail", path: "/admin/customers/[id]", phase: "P7d", example: { id: "cus-sara-ahmadi" } }),
  admin({ id: "admin.customers.segments", path: "/admin/customers/segments", phase: "P7d" }),
  admin({ id: "admin.reviews", path: "/admin/reviews", phase: "P7d" }),
  admin({ id: "admin.support", path: "/admin/support", phase: "P7d" }),
  admin({ id: "admin.support.ticket", path: "/admin/support/[ticket]", phase: "P7d", example: { ticket: "TCK-1001" } }),
  // Partners
  admin({ id: "admin.suppliers", path: "/admin/suppliers", phase: "P7f" }),
  admin({ id: "admin.suppliers.detail", path: "/admin/suppliers/[id]", phase: "P7f", example: { id: "sup-kamogawa-stays" } }),
  admin({ id: "admin.guides", path: "/admin/guides", phase: "P7f" }),
  admin({ id: "admin.agents", path: "/admin/agents", phase: "P7f" }),
  // Marketing
  admin({ id: "admin.promotions", path: "/admin/promotions", phase: "P7e" }),
  admin({ id: "admin.promotions.new", path: "/admin/promotions/new", phase: "P7e" }),
  admin({ id: "admin.gift-cards", path: "/admin/gift-cards", phase: "P7e" }),
  admin({ id: "admin.referrals", path: "/admin/referrals", phase: "P7e" }),
  admin({ id: "admin.banners", path: "/admin/banners", phase: "P7e" }),
  // Finance
  admin({ id: "admin.payments", path: "/admin/payments", phase: "P7e" }),
  admin({ id: "admin.refunds", path: "/admin/refunds", phase: "P7e" }),
  admin({ id: "admin.invoices", path: "/admin/invoices", phase: "P7e" }),
  admin({ id: "admin.invoices.new", path: "/admin/invoices/new", phase: "P7e" }),
  admin({ id: "admin.invoices.detail", path: "/admin/invoices/[id]", phase: "P7e", example: { id: "INV-104045" } }),
  admin({ id: "admin.payouts", path: "/admin/payouts", phase: "P7e" }),
  admin({ id: "admin.finance.reports", path: "/admin/finance/reports", phase: "P7e" }),
  // Content
  admin({ id: "admin.content.journal", path: "/admin/content/journal", phase: "P7f" }),
  admin({ id: "admin.content.journal.edit", path: "/admin/content/journal/[id]", phase: "P7f", example: { id: "jrn-the-first-hour-after-landing" } }),
  admin({ id: "admin.content.pages", path: "/admin/content/pages", phase: "P7f" }),
  admin({ id: "admin.content.faqs", path: "/admin/content/faqs", phase: "P7f" }),
  admin({ id: "admin.content.media", path: "/admin/content/media", phase: "P7f" }),
  // Settings
  admin({
    id: "admin.settings",
    path: "/admin/settings",
    phase: "P7g",
    kind: "redirect",
    redirectTo: "/admin/settings/general",
    note: 'Not in the brief\'s list; the sidebar group "Settings" needs a parent URL that is not a dead end.',
  }),
  admin({ id: "admin.settings.general", path: "/admin/settings/general", phase: "P7g" }),
  admin({ id: "admin.settings.branding", path: "/admin/settings/branding", phase: "P7g" }),
  admin({ id: "admin.settings.localization", path: "/admin/settings/localization", phase: "P7g" }),
  admin({ id: "admin.settings.booking-rules", path: "/admin/settings/booking-rules", phase: "P7g" }),
  admin({ id: "admin.settings.payments", path: "/admin/settings/payments", phase: "P7g" }),
  admin({ id: "admin.settings.taxes", path: "/admin/settings/taxes", phase: "P7g" }),
  admin({ id: "admin.settings.notifications", path: "/admin/settings/notifications", phase: "P7g" }),
  admin({ id: "admin.settings.email-templates", path: "/admin/settings/email-templates", phase: "P7g" }),
  admin({ id: "admin.settings.email-templates.edit", path: "/admin/settings/email-templates/[id]", phase: "P7g", example: { id: "booking-confirmation" } }),
  admin({ id: "admin.settings.team", path: "/admin/settings/team", phase: "P7g" }),
  admin({ id: "admin.settings.roles", path: "/admin/settings/roles", phase: "P7g" }),
  admin({ id: "admin.settings.integrations", path: "/admin/settings/integrations", phase: "P7g" }),
  admin({ id: "admin.settings.api", path: "/admin/settings/api", phase: "P7g" }),
  admin({ id: "admin.settings.audit-log", path: "/admin/settings/audit-log", phase: "P7g" }),
  admin({ id: "admin.settings.billing", path: "/admin/settings/billing", phase: "P7g" }),
  admin({ id: "admin.settings.profile", path: "/admin/settings/profile", phase: "P7g" }),
  admin({ id: "admin.settings.security", path: "/admin/settings/security", phase: "P7g" }),

  // ---- System (brief §4.1, §8.17, §5.6, §14) -----------------------------------------------------------------
  system({
    id: "system.not-found",
    path: "/404",
    phase: "P5b",
    status: "built",
    kind: "boundary",
    expect: 404,
    note: "Next serves not-found.tsx for any unknown URL; /404 is the link the Demo Navigator and QA use.",
  }),
  system({
    id: "system.error",
    path: "/500",
    phase: "P5b",
    status: "built",
    kind: "boundary",
    note: "A preview route that renders the error.tsx UI without throwing (a real throw answers 500 and fails qa:links).",
  }),
  system({ id: "system.maintenance", path: "/maintenance", phase: "P5b", status: "built" }),
  system({ id: "system.coming-soon", path: "/coming-soon", phase: "P5b", status: "built" }),
  system({ id: "system.offline", path: "/offline", phase: "P5b", status: "built", note: "The page a PWA would show offline; no service worker yet (DECISIONS P5b.14)." }),
  system({
    id: "system.design-system",
    path: "/design-system",
    phase: "P1",
    status: "built",
    note: "Internal style guide (brief §5.6); also a selling point, so it stays public in the demo.",
  }),
  system({
    id: "system.sitemap-xml",
    status: "built",
    path: "/sitemap.xml",
    phase: "P4d",
    kind: "handler",
    localized: false,
    noindex: false,
  }),
  system({ id: "system.robots", status: "built", path: "/robots.txt", phase: "P4d", kind: "handler", localized: false, noindex: false }),
  system({
    id: "system.manifest",
    path: "/manifest.webmanifest",
    phase: "P5b",
    status: "built",
    kind: "handler",
    localized: false,
  }),
  system({
    id: "system.og",
    path: "/api/og",
    phase: "P5b",
    status: "built",
    kind: "handler",
    localized: false,
    query: { title: "Autumn in Kyoto" },
    note: "Dynamic Open Graph image (next/og): route title + hero photo + logo (brief §2, §14).",
  }),
])

// ---------------------------------------------------------------------------------------------------------------
// Lookups
// ---------------------------------------------------------------------------------------------------------------

const byId = new Map(ROUTES.map((r) => [r.id, r] as const))

/** The route with this id; throws on a typo so a broken Demo Navigator link fails loudly. */
export function routeById(id: string): Route {
  const route = byId.get(id)
  if (!route) throw new Error(`Unknown route id "${id}"`)
  return route
}

export const routesByGroup = (group: RouteGroup): Route[] => ROUTES.filter((r) => r.group === group)
export const routesByPhase = (phase: PhaseId): Route[] => ROUTES.filter((r) => r.phase === phase)
export const routesByStatus = (status: RouteStatus): Route[] => ROUTES.filter((r) => r.status === status)
/** P8 proves this list is empty: no link may point at a route that is still "planned". */
export const plannedRoutes = (): Route[] => routesByStatus("planned")
/** The key pages of the §16 QA matrix. */
export const keyRoutes = (): Route[] => ROUTES.filter((r) => r.key)
export const pageRoutes = (): Route[] => ROUTES.filter((r) => r.kind === "page")
export const isDynamic = (route: Route): boolean => route.params.length > 0

/** Demo Navigator: the routes in group order, each group in registry order. */
export function groupedRoutes(): { group: RouteGroup; routes: Route[] }[] {
  return ROUTE_GROUPS.map((group) => ({ group, routes: routesByGroup(group) }))
}

/** Whether the role switcher's current role may open the route. An admin opens everything. */
export function accessibleTo(role: DemoRole, route: Route): boolean {
  if (role === "admin") return true
  if (role === "traveler") return route.access !== "admin"
  return route.access === "public"
}

/** Routes for sitemap.xml: indexable pages (§14). The dynamic ones are expanded from the seeded database. */
export function sitemapRoutes(): { route: Route; dynamic: boolean }[] {
  return ROUTES.filter((r) => r.kind === "page" && !r.noindex && r.access === "public").map((route) => ({
    route,
    dynamic: isDynamic(route),
  }))
}

// ---------------------------------------------------------------------------------------------------------------
// Building links
// ---------------------------------------------------------------------------------------------------------------

/**
 * Prefix a locale-less path. `as-needed`: English has no prefix (`/tours`), Persian has one (`/fa/tours`).
 * Handlers and metadata files are never prefixed (use `hrefFor`, which knows).
 */
export function withLocale(path: string, locale: Locale): string {
  if (locale === DEFAULT_LOCALE) return path
  return path === "/" ? `/${locale}` : `/${locale}${path}`
}

/** Splits "/fa/tours/kyoto" into { locale: "fa", path: "/tours/kyoto" }; no prefix means the default locale. */
export function splitLocale(pathname: string): { locale: Locale; path: string } {
  for (const locale of LOCALES) {
    if (locale === DEFAULT_LOCALE) continue
    if (pathname === `/${locale}`) return { locale, path: "/" }
    if (pathname.startsWith(`/${locale}/`)) return { locale, path: pathname.slice(locale.length + 1) }
  }
  return { locale: DEFAULT_LOCALE, path: pathname }
}

/** Fills "[slug]" segments. Throws when a value is missing. */
export function fillPath(path: string, params: Params = {}): string {
  return path.replace(/\[([^\]]+)\]/g, (_m, name: string) => {
    const value = params[name]
    if (value === undefined || value === "") throw new Error(`Missing param "${name}" for ${path}`)
    return encodeURIComponent(value)
  })
}

export function toQueryString(query?: Params): string {
  if (!query) return ""
  const parts = Object.keys(query).map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(query[k] as string)}`)
  return parts.length ? `?${parts.join("&")}` : ""
}

export interface HrefOptions {
  params?: Params
  query?: Params
  locale?: Locale
}

/** The URL of a route: params filled, locale prefix applied (unless the route is not localized), query appended. */
export function hrefFor(route: Route, options: HrefOptions = {}): string {
  const path = fillPath(route.path, options.params)
  const located = route.localized ? withLocale(path, options.locale ?? DEFAULT_LOCALE) : path
  return located + toQueryString(options.query ?? route.query)
}

/** The route's link with its example values. */
export function exampleHref(route: Route, locale: Locale = DEFAULT_LOCALE, query?: Params): string | undefined {
  if (isDynamic(route) && !route.example) return undefined
  return hrefFor(route, { params: route.example, locale, query })
}

// ---------------------------------------------------------------------------------------------------------------
// Matching a URL back to its route (Demo Navigator highlight, breadcrumbs, QA reports)
// ---------------------------------------------------------------------------------------------------------------

interface Matcher {
  route: Route
  pattern: RegExp
  dynamicSegments: number
}

let matchers: Matcher[] | undefined

function getMatchers(): Matcher[] {
  if (matchers) return matchers
  matchers = ROUTES.map((route) => {
    const source = route.path
      .split("/")
      .map((segment) => (/^\[[^\]]+\]$/.test(segment) ? "([^/]+)" : segment.replace(/[.*+?^${}()|\\]/g, "\\$&")))
      .join("/")
    return { route, pattern: new RegExp(`^${source}/?$`), dynamicSegments: route.params.length }
  }).sort((a, b) => a.dynamicSegments - b.dynamicSegments)
  return matchers
}

/** The registry route for a concrete pathname ("/fa/admin/bookings/TRV-1" -> admin.bookings.detail). Static beats dynamic. */
export function matchRoute(pathname: string): { route: Route; locale: Locale; params: Params } | undefined {
  const { locale, path } = splitLocale(pathname.split("?")[0] ?? pathname)
  for (const m of getMatchers()) {
    const hit = m.pattern.exec(path)
    if (!hit) continue
    const params: Record<string, string> = {}
    m.route.params.forEach((name, i) => {
      params[name] = decodeURIComponent(hit[i + 1] as string)
    })
    return { route: m.route, locale, params }
  }
  return undefined
}

// ---------------------------------------------------------------------------------------------------------------
// QA (brief §16, docs/BUILD-RULES.md "Finish of a phase")
// ---------------------------------------------------------------------------------------------------------------

export type Theme = "light" | "dark"

export interface QaVariant {
  width: number
  theme: Theme
  locale: Locale
}

/** Key pages: 390/768/1440 as §16 asks, plus 1600 (Ramin's screen; docs/BUILD-RULES.md) x light/dark x en/fa. */
export const QA_KEY_WIDTHS = [390, 768, 1440, 1600] as const
const THEMES: readonly Theme[] = ["light", "dark"]

/** Every other route: 1440-light-en and 390-dark-fa. */
const QA_DEFAULT_VARIANTS: readonly QaVariant[] = [
  { width: 1440, theme: "light", locale: "en" },
  { width: 390, theme: "dark", locale: "fa" },
]

/** The screenshot variants of a route: 16 for a key page (4 widths x 2 themes x 2 locales), 2 for the rest, none for handlers. */
export function qaVariants(route: Route): QaVariant[] {
  if (route.kind === "handler") return []
  if (!route.key) return [...QA_DEFAULT_VARIANTS]
  const out: QaVariant[] = []
  for (const width of QA_KEY_WIDTHS)
    for (const theme of THEMES) for (const locale of LOCALES) out.push({ width, theme, locale })
  return out
}

export interface QaTarget {
  route: Route
  href: string
  expect: number
}

/**
 * The URLs qa:screens, qa:a11y and qa:links should visit. `resolve` supplies params the registry does not know
 * (a seeded tour slug, a booking ref); routes it cannot resolve are returned in `skipped`, never silently dropped.
 */
export function qaTargets(options: { locale?: Locale; resolve?: (route: Route) => Params | undefined } = {}): {
  targets: QaTarget[]
  skipped: Route[]
} {
  const targets: QaTarget[] = []
  const skipped: Route[] = []
  for (const route of ROUTES) {
    if (route.kind === "handler") continue
    const params = route.example ?? options.resolve?.(route)
    if (isDynamic(route) && !params) {
      skipped.push(route)
      continue
    }
    targets.push({ route, href: hrefFor(route, { params, locale: options.locale }), expect: route.expect })
  }
  return { targets, skipped }
}

// ---------------------------------------------------------------------------------------------------------------
// Totals and self-check
// ---------------------------------------------------------------------------------------------------------------

export interface RegistrySummary {
  total: number
  byGroup: Record<RouteGroup, number>
  byKind: Record<RouteKind, number>
  byPhase: Record<PhaseId, number>
  byStatus: Record<RouteStatus, number>
  keyPages: number
  dynamic: number
}

export function summarize(): RegistrySummary {
  const byGroup = Object.fromEntries(ROUTE_GROUPS.map((g) => [g, 0])) as Record<RouteGroup, number>
  const byKind: Record<RouteKind, number> = { page: 0, redirect: 0, boundary: 0, handler: 0 }
  const byPhase = Object.fromEntries(PHASE_IDS.map((p) => [p, 0])) as Record<PhaseId, number>
  const byStatus: Record<RouteStatus, number> = { planned: 0, built: 0 }
  for (const r of ROUTES) {
    byGroup[r.group]++
    byKind[r.kind]++
    byPhase[r.phase]++
    byStatus[r.status]++
  }
  return {
    total: ROUTES.length,
    byGroup,
    byKind,
    byPhase,
    byStatus,
    keyPages: keyRoutes().length,
    dynamic: ROUTES.filter(isDynamic).length,
  }
}

const GROUP_PREFIX: Partial<Record<RouteGroup, string>> = { Account: "/account", Admin: "/admin" }

/** Problems in the registry itself; an empty list is healthy. Run from a QA script or a unit test. */
export function validateRegistry(): string[] {
  const problems: string[] = []
  const ids = new Set<string>()
  const paths = new Set<string>()
  for (const r of ROUTES) {
    if (ids.has(r.id)) problems.push(`duplicate id ${r.id}`)
    ids.add(r.id)
    if (paths.has(r.path)) problems.push(`duplicate path ${r.path}`)
    paths.add(r.path)
    if (!r.path.startsWith("/")) problems.push(`${r.id}: path must start with /`)
    if (r.kind === "redirect" && !r.redirectTo) problems.push(`${r.id}: redirect without redirectTo`)
    if (r.kind !== "redirect" && r.redirectTo) problems.push(`${r.id}: redirectTo on a ${r.kind}`)
    const prefix = GROUP_PREFIX[r.group]
    if (prefix && r.path !== prefix && !r.path.startsWith(`${prefix}/`))
      problems.push(`${r.id}: ${r.group} route outside ${prefix}`)
    if (r.example) {
      const missing = r.params.filter((p) => !r.example?.[p])
      if (missing.length) problems.push(`${r.id}: example lacks ${missing.join(", ")}`)
    }
    for (const set of r.allParams ?? []) {
      const missing = r.params.filter((p) => !set[p])
      if (missing.length) problems.push(`${r.id}: allParams entry lacks ${missing.join(", ")}`)
    }
    if (
      r.kind === "redirect" &&
      r.redirectTo &&
      !paths.has(r.redirectTo) &&
      !ROUTES.some((o) => o.path === r.redirectTo)
    ) {
      problems.push(`${r.id}: redirectTo ${r.redirectTo} is not in the registry`)
    }
  }
  return problems
}

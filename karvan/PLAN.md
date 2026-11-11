# Karvan — PLAN

The living checklist of everything in `docs/BRIEF.md` (brief §0.8). **Tick only what is truly done**, in the phase that
owns it (`docs/PHASES.md`). Routes are generated from `src/config/routes.ts` — when a route works, flip its `status` to
`"built"` there as well. `§` numbers are brief sections; `row N` is the §12 upgrade matrix; `id` is the registry id.

Written in P0 on 2026-11-02. **129 registry entries**: 121 pages, 2 boundaries (404 and a 500 preview), 2 redirects, 4 handlers; 22 are dynamic; 9 are key pages of the §16 QA matrix. By group: Site 25 · Booking 3 · Auth 8 · Account 17 (16 pages + 1 redirect) · Admin 66 (65 pages + 1 redirect) · System 10 (4 pages, 2 boundaries, 4 handlers).

## How to read the phases

| Phase | Name | Owns |
|---|---|---|
| P0 | Plan | all, §4, §16 |
| P1 | Foundation | §3, §4, §5, §13, §2 · 1 route |
| P2a | Data | §4, §11 |
| P2b | Media | §6 |
| P3 | Global shell | §7, §4 Demo Navigator, rows 1–3, 16–20, 66 |
| P4a | Home | §8.1, rows 4–15, Tour Card v2, Destination Card v2 · 1 route |
| P4b | Tours | §8.2, §8.3, rows 21–31 · 2 routes |
| P4c | Discover | §8.4–8.9 · 7 routes |
| P4d | Editorial | §8.10–8.14 · 17 routes |
| P5a | Checkout | §8.15, row 28 · 3 routes |
| P5b | Auth + system | §8.16, §8.17, rows 32–33 · 15 routes |
| P6a | My Karvan I | §9 shell, §9.1–9.3, rows 34–37 · 3 routes |
| P6b | My Karvan II | §9.4–9.11, rows 38–41 · 14 routes |
| P7a | Ops: shell + kit | §10.1, §10.3, rows 42–49, Shared DataTable · 1 route |
| P7b | Ops: bookings, departures | §10.4, §10.5, rows 50–52 · 9 routes |
| P7c | Ops: catalog | §10.7, §10.8, rows 54–56 · 8 routes |
| P7d | Ops: customers | §10.9–10.11, rows 53, 64 · 6 routes |
| P7e | Ops: money | §10.13, §10.14, rows 57–59 · 12 routes |
| P7f | Ops: pipeline, partners, content | §10.6, §10.12, §10.15 · 11 routes |
| P7g | Ops: reports, settings | §10.16, §10.17, rows 60–63, 65 · 19 routes |
| P8 | Polish + QA | §14, §15, §16 QA, §17 |

Cross-cutting rules that every phase checks on its own routes (BUILD-RULES "Finish of a phase"): both themes, both
locales (`fa` RTL with logical properties), no hard-coded UI text, every list has loading / empty / error / no-results
states, no dead links or `href="#"`, no demo wording in the UI, reduced motion respected, metadata + canonical + hreflang
+ JSON-LD on public pages, `noindex` where the registry says so; marketing sections vary their composition (never two
in a row with the same "badge → centred title → grid" shape, §5.4); text over photos always has a scrim (§15).

---

## P0 — Plan

- [x] `package.json`, `.gitignore`, `LICENSE` (MIT, UpFork 2026)
- [x] `docs/STACK.md` — every §3 package, exact version, differences from the brief flagged
- [x] `PLAN.md` (this file) — nothing in the brief missing (coverage map at the end)
- [x] `src/config/routes.ts` — the typed route registry with Demo Navigator, sitemap and QA helpers (§16 P0)
- [x] `docs/DECISIONS.md`, `docs/PROGRESS.md`, `docs/LESSONS.md` started; `docs/BRIEF.md`, `docs/BUILD-RULES.md`, `docs/PHASES.md` committed
- [x] `preflight` run; lessons recorded

---

## P1 — Foundation (§3, §4, §5, §13, §2)

Routes
- [x] `/design-system` · `system.design-system`

Scaffold and tooling (§3, §4, §16 P1)
- [x] Next.js 16 App Router scaffold from `docs/STACK.md` (exact pins); TypeScript `strict` (~6.0); Turbopack; React Compiler on; typed routes; Cache Components only where it helps (decision in DECISIONS)
- [x] `pnpm-workspace.yaml` (`allowBuilds`, ESLint 10 `peerDependencyRules`); `pnpm peers check` clean
- [x] Scripts: `dev` (6601), `build`, `start`, `start:lan` (6600), `start:test` (6602), `typecheck`, `lint`, `test`, plus the `images:*` and `qa:*` names reserved for P2b and P8
- [x] ESLint (flat config), Prettier + tailwind plugin, knip, Playwright config on the installed Chrome (`channel: "chrome"`)
- [x] `src/config/site.ts`: the only place the product name is written; `links.get` from `NEXT_PUBLIC_LANDING_URL` (BUILD-RULES); the fictional demo company "Karvan Journeys Ltd." (address, phone, licence numbers; §2) and its social links
- [x] `.env.example` (image API keys, map style URL, `NEXT_PUBLIC_DEMO_MODE`, `NEXT_PUBLIC_LANDING_URL`, …)
- [x] Folder skeleton of §4: `app/[locale]/(site|checkout|auth|account/account|admin/admin|system)`, `not-found.tsx`, `error.tsx`, `global-error.tsx`, `loading.tsx` (never inside `@modal`), `api/`, `components/{ui,brand,icons,motion,site,booking,account,admin,charts,maps,data-table,forms,media,feedback}`, `features/`, `lib/{api,mock,schemas,i18n,currency,format,seo,pdf,ai}`, `stores/`, `styles/`, `messages/`, `public/images/`, `scripts/{images,qa,seed}`
- [ ] Server Components by default; Suspense skeletons that match the final layout (§4): a rule for the page phases, nothing streams yet
- [x] shadcn on Base UI: every component used installed with the CLI, restyled to the Karvan tokens (§3); themed select/date/popover — never a native `<select>`, `<datalist>`, `type=date`

Brand (§2)
- [x] Wordmark in the display serif + custom monogram (a "K" formed by a route line with a waypoint dot), original SVG: `components/brand/logo.tsx` with variants full, mark, mono, inverted
- [x] Favicon set, `apple-touch-icon`, maskable PWA icons (the dynamic OG image route is P5b)
- [x] Signature motifs as reusable pieces: route line (dashed arc with a travelling dot, `stroke-dashoffset`), passport stamp badge (rotated −6° … +8°, ink texture), ticket shape with perforation notches, topographic + film-grain textures, girih pattern (used only in the footer band and the 404)
- [x] Custom duotone travel icons drawn for Karvan: `components/icons/travel/*` (§3 Icons)
- [x] Brand voice rules written into `docs/CUSTOMIZATION.md` stub (warm, specific, short sentences, no exclamation marks except celebrations)

Tokens and presets (§5.1)
- [x] Light "Firouzeh" tokens in OKLCH under Tailwind v4 `@theme` (hex anchors kept in comments): background, card, popover, muted, foreground, muted-foreground, border/input, primary (+ foreground, soft), accent (Saffron), highlight (Pomegranate), lapis, success/warning/destructive/info, night, ring
- [x] Dark "Desert Night" tokens; photos get a 6 % darkening overlay in dark; never pure black
- [x] Chart palette (turquoise, saffron, lapis, pomegranate, sage, clay), colour-blind checked, both modes
- [x] Six presets, each light + dark: Firouzeh, Lapis & Gold, Sahara, Fjord, Jungle, Noir Luxe; switching restyles charts, map markers and illustrations too
- [x] Contrast checked for every preset in light and dark (§14)
- [x] Dark mode via a small boot script in `<head>` (not next-themes: L-ZG08); theme store with light / dark / system

Typography (§5.2)
- [x] Instrument Serif (regular + italic) display; Geist UI/body; Geist Mono; Vazirmatn for `fa` (headlines 800–900 with tighter tracking, body 400–500, line-height +10 %); fonts switch with the locale; no layout shift (size-adjust)
- [x] Fluid scale with `clamp()`: display-2xl `clamp(3.25rem, 6.5vw, 7rem)`, display-xl, h1…h6, body-lg/md/sm, caption, overline (uppercase, +0.12em); `tabular-nums` utility; `text-wrap: balance` on headings, `pretty` on paragraphs
- [x] Persian digits in `fa`

Shape, depth, texture, layout (§5.3, §5.4)
- [x] Radius scale (base 14, cards 20, media 24, inputs/buttons 12, pills full; nested radius rule); elevation tokens `shadow-xs … xl`, hover lift 2–4 px
- [x] Liquid-glass surface utility (blur-xl + saturate 160 % + inner highlight + hairline + noise) with a solid fallback
- [x] `.grain` and `.topo` utilities (2–4 %); ticket-shape mask utility
- [x] Marketing container **1520 px** (BUILD-RULES overrides §5.4's 1320), 12-column grid, gutters 24/32, section rhythm 112–144 desktop / 64–80 mobile; console layouts fluid, 8 px base, density toggle tokens
- [x] Breakpoints 360, 390, 640, 768, 1024, 1280, 1536; touch targets ≥ 44 px

Motion (§5.5)
- [x] Duration (150/250/400/700 ms), easing `cubic-bezier(0.2, 0.8, 0.2, 1)`, spring (stiffness 400, damping 30) tokens
- [x] Primitives: scroll reveal (fade + 12 px rise, stagger 50 ms, once), word-by-word headline reveal, route-line draw-on, count-up in view, price-ticker roll, heart pop with particles, coupon tear-off, confetti helper, parallax ≤ 8 %, Lenis (marketing only), View Transitions helper for card → detail (progressive enhancement)
- [x] `prefers-reduced-motion`: movement becomes opacity; Lenis, parallax and marquee autoplay off; max one ambient loop per viewport

i18n and RTL (§13)
- [x] next-intl with the `[locale]` segment: `en` (default), `fa` (RTL), Arabic-ready by adding a messages file; `<html lang dir>` per locale; locale prefix strategy (DECISIONS)
- [x] `messages/en.json`, `messages/fa.json` namespaced; zero hard-coded UI text (lint rule or test)
- [x] Logical-property discipline (`ms-*`, `me-*`, `ps-*`, `start-*`, `text-start`); mirrored-icon helper (chevrons, arrows, "next" mirror; media, play, brand icons do not); Embla `direction: 'rtl'`; charts mirror their x-axis; drawers/sheets open from the logical side; toasts mirror; codes and numbers (`TRV-…`, card numbers, phone) stay LTR in RTL via `dir="ltr"` spans
- [x] `Intl` helpers for numbers, currency, plurals, relative time (formatting utilities proper are P2a)

`/design-system` (§5.6) — also a selling point, make it beautiful
- [x] Tokens (colour, radius, shadow), type scale, buttons, inputs, cards, badges, tables, charts, motion samples, RTL preview
- [x] Every component state shown: default, hover, focus-visible, active, selected, disabled, loading, error, empty, success
- [x] Preset switcher and light/dark/locale controls on the page

---

## P2a — Data (§4, §11)

- [x] Fill the `example` of every dynamic route in `src/config/routes.ts` that the seed makes known (tour slug, journal slug, help category + article, booking ref, wishlist collection, thread, ticket, ids)
- [x] Zod schemas in `lib/schemas/` as the single source of types (`z.infer`) for every entity below
- [x] Seeded mock database in `lib/mock/` (named PRNG streams + hand-written hero content; no faker, DECISIONS P2a.5), relative dates, KPIs computed (no typed totals)
- [x] Hand-written flagship content in EN **and** FA: 12 flagship tours (real landmarks per day) and every destination (§11, §6.1; DECISIONS says 31 named places)
- [x] Entities and volumes (§11): Destination 30 (§6.1 names 31 places: DECISIONS) · Tour 48 (12 flagship + 36 generated, 3–16 days) · Departure ~600 (next 12 months, capacity 8–24) · Stay 40 · Extra 25 · Customer 150 · Traveler 320 · Booking 320 (past 18 months + upcoming, every status) · Payment 520 · Refund 30 · Invoice 320 · Review 900 (mostly 4–5★, photos, operator replies) · Coupon 30 · Gift card 40 · Lead 60 · Supplier 25 · Guide 18 · Agent 12 · Staff 14 · Ticket + messages 80 · Notification 200 · Journal post 18 · Help article 30 · FAQ 40 · Audit event 1,000
- [x] Data rules (§11): all dates relative to today; prices coherent with duration and destination; totals equal the sum of their lines; review counts and averages computed; no lorem ipsum; Persian content natural, not word-for-word; demo users Traveler "Sara Ahmadi" (6 past trips, 1 upcoming in ~23 days, wishlist, rewards) and Admin "Daniel Rezaei" (Owner)
- [x] Journal, help articles and FAQs written in EN and FA (real, useful travel writing)
- [x] Typed service layer `lib/api/*` (tours, bookings, …), each a mock adapter with an HTTP stub behind `service()` (§0.1); simulated latency 150–600 ms, seeded random errors with a toggle for demoing error states
- [x] React Query hooks over the services; mutations update the in-memory db and persist to `localStorage`; "Reset demo data" action (surfaced in the Demo Navigator, P3)
- [x] Currency: prices in USD minor units; display in USD, EUR, GBP, AED, TRY, IRT via a mock rates table; `fa` defaults to IRT with Persian digits (§4)
- [x] Format utils (`Intl`: number, currency, date, relative time, plurals; Persian digits; Jalali dates)
- [x] Photo slots reference ids from P2b's manifest through a stub until P2b lands

---

## P2b — Media (§6)

- [x] `scripts/images/manifest.ts`: every slot with id, category, specific query, fallbacks, orientation, min width, focal point, alt in EN + FA
- [x] Coverage (§6.1): home hero 6 · destinations 30 × 6 (cover + landmark, street/culture, food, nature, aerial) · travel styles 8 · hotels/stays 24 · activities/add-ons 20 · journal 18 · auth screens 6 · about/company 6 · deals/promo 8 · empty states and system pages 6 (404 dunes, maintenance compass, offline lighthouse …)
- [x] Hero video (§6.1 optional): **not made** — crossfade + Ken Burns instead (P2b rules)
- [x] `pnpm images:fetch` (`scripts/images/fetch.ts`): Unsplash → Pexels → Openverse → Wikimedia in the brief's order, skipping providers that don't answer; keys in `.env.local`; stop and say exactly which free keys to add only if nothing works; Unsplash `download_location` called; cache in `.cache/images/`; choices in `scripts/images/images.lock.json`
- [x] Licences: only CC0, PD, CC BY, CC BY-SA; author + licence + link recorded; never NC or ND
- [x] Selection (§6.3): reject watermarks, text, collages, heavy HDR, wrong place, visible brand logos, identifiable close-up faces, low resolution; one warm natural grade; variety of framing
- [x] `pnpm images:sheets`: labelled 6×5 contact sheets in `.cache/contact-sheets/`; **every sheet opened and checked**, mismatches replaced
- [x] `pnpm images:build`: sharp → `public/images/<category>/<id>.webp` (heroes ≤ 2400w, others ≤ 1600w; EXIF stripped; ≤ 60 MB in git; pushed in batches by category), `blurDataURL` + dominant colour + size → `src/lib/mock/image-meta.json`
- [x] `<KarvanImage>` over `next/image`: blur placeholder, correct `sizes`, focal-point `object-position`, dominant-colour background, optional caption/credit overlay, the 6 % dark-mode darkening overlay (§5.1)
- [x] `docs/CREDITS.md` generated; credits data for `/credits` (`creditsPage()`); CREDITS.md and the Photography section say the demo photos keep their own licences. The README itself is P8's
- [x] `pnpm images:placeholders` (branded gradient + route-line placeholders) and `pnpm images:restore`
- [x] People avatars: DiceBear generated locally, one CC0 style (STACK.md row 8), never real faces on fake names (§6.6)
- [x] Original SVG empty-state / feature illustrations in brand colours: suitcase, compass, passport, map pin, boarding pass, tent, camel caravan
- [x] Flags via `flag-icons` (local SVG) wired up as a component

---

## P3 — Global shell (§7, §4 Demo Navigator, rows 1–3, 16–20, 66)

Header (§7.1, row 1)
- [x] One row, 72 px (64 px scrolled); transparent liquid glass with white text over the home hero; after 40 px scroll morphs (animated) into a solid `background/80` blurred bar with hairline and shadow; hides on scroll-down, reveals on scroll-up (not on pages with a sticky subnav)
- [x] Optional announcement bar: dismissible, persisted, countdown, rotating messages (fed by `/admin/banners`, P7e)
- [x] Logo left; centre nav Destinations ▾ · Tours ▾ · Travel Styles ▾ · Deals · Plan a Trip · Journal
- [x] Mega menus with hover-intent (120 ms), click and arrow-key support, animated height/opacity, one shared animated viewport
- [x] Mega menu *Destinations*: region tabs (Asia, Europe, Middle East & North Africa, Africa, Americas, Oceania) → 6–8 tiles (photo, name, "from" price, tour count); right column "Trending now" + mini map or globe card + "View all destinations"
- [x] Mega menu *Tours*: columns by duration (Weekend, 1 week, 2+ weeks), budget, group type (Small group, Private, Family); featured tour card (photo, rating, price); "Last-minute departures" list
- [x] Mega menu *Travel Styles*: 8 photo cards with icon + one-line description
- [x] Right utilities: search trigger (opens the palette), currency & language switcher, wishlist heart with count badge + popover preview, compare count (opens tray), Get the app popover (QR + store badges), notifications (signed in only), account avatar menu (My trips, Wishlist, Rewards tier chip, Settings, Admin console if role, Sign out) **or** Sign in + primary "Plan my trip"
- [x] Mobile: logo + search icon + menu button; full-height sheet with large type nav, accordion submenus with photos, quick links, currency/language, sign in, contact/WhatsApp
- [x] Mobile bottom tab bar for signed-in users: Explore, Trips, Wishlist, Messages, Account

Trip Search Console (§7.2, row 3)
- [x] Glass console with tabs Tours · Experiences · Custom trip
- [x] *Where to*: combobox with recent searches, popular destinations (photo thumbnails), regions, "Anywhere", "Surprise me", keyboard navigation, highlighted matches, mini map preview of the selection
- [x] *When*: date-range picker (2 months side by side on desktop, full-screen sheet on mobile); exact dates, ±1/2/3 days, or a month chip picker (Jan … Dec); weekend / 1 week / 2 weeks length; prices or availability dots under dates; Jalali calendar in `fa`
- [x] *Travelers*: steppers for adults, children (with ages), infants; rooms; "traveling with pets" and "accessibility needs" toggles
- [x] *Style & budget* (expandable): travel-style chips, budget range slider with histogram
- [x] Primary search button that morphs into a compact pill in the sticky header; search writes the URL and navigates to `/tours`

Command palette (§7.3, row 2)
- [x] ⌘K / Ctrl K opens it (and closes it: Meridian 2.5), `/` focuses it; sections Destinations, Tours, Travel styles, Help articles, Pages, Actions (switch currency, toggle theme, change language, open recently viewed)
- [x] Thumbnails and prices, recent searches, keyboard hints, "Ask Karvan AI" as the last row (opens the concierge with the query)

Karvan AI Concierge (§7.4)
- [x] Floating button (bottom-end) → side panel chat; suggested prompts ("10 days in Japan in April under $3k", "Honeymoon with beaches and culture")
- [x] Mock streaming (typewriter) with rich blocks: tour-card carousel, draft day-by-day plan, comparison table, quick-reply chips, "Turn into custom trip request" CTA
- [x] `src/lib/ai/` with a `MockAIProvider` interface so a real LLM can be plugged in; clearly labelled as AI; never blocks the UI

Footer (§7.5, row 16)
- [x] Night-coloured, girih texture, route-line motif
- [x] Pre-footer CTA band: "Not sure where to go? Talk to a travel designer", planner's-desk photo, Plan a trip / Book a call, WhatsApp + phone, average response time
- [x] Newsletter: inline email form, interest chips (Deals, Inspiration, New tours), double-opt-in success state, privacy note
- [x] Link grid, 5 columns: Destinations (top 8 + all) · Travel styles · Company (About, Careers, Press, Partners, Gift cards) · Support (Help center, Track booking, Contact, Booking conditions, Travel insurance) · Account (Sign in, My trips, Wishlist, Rewards)
- [x] Contact & trust: address with mini-map link, phone, email, hours; fictional licence/membership badges ("Licensed Tour Operator No. TO-2041", "Member — Global Association of Travel Designers"); secure-payment note; rating summary ("4.9/5 from 12,480 reviews", computed from data)
- [x] App row: App Store / Google Play badges + QR code
- [x] Bottom bar: © year Karvan Journeys Ltd., legal links (Terms, Privacy, Cookies, Booking conditions, Sitemap), currency + language switchers, social icons (Instagram, YouTube, TikTok, X, Pinterest, WhatsApp) with tooltips, back-to-top
- [x] Accordions on mobile; every link real (no `#`)

Other global pieces (§7.6, rows 17–20)
- [x] Locale & currency popover (row 17): compact, searchable, suggested + recent, flags, Jalali/Gregorian note for `fa`; locale switcher preserves route and query (§13)
- [x] Recently-viewed store + rail (persisted; shown on home, listing, detail and in the palette) (row 18)
- [x] Notifications popover (row 19): grouped, tabbed, actionable, mark-all-read, link to preferences
- [x] Theme customizer (row 20): 6 presets, Latin + Persian font choice, radius, density, light / dark / system, LTR/RTL preview, reset
- [x] Currency store and UI-prefs store (zustand `persist`, with the wishlist, compare and recently-viewed stores; §3)
- [x] Compare tray (up to 3 tours, slides up from the bottom) + compare store
- [x] Wishlist store + heart pop with particles (`SaveTourButton`) + header popover. **Not collections:** a guest's wishlist is one list of ids; the collections are in the book (`useMyCollections`) and belong with their pages in P6b
- [x] Cookie consent: granular, privacy-first defaults
- [x] Toasts (sonner), branded
- [x] Back-to-top: appears after 2 screens, scroll-progress ring
- [x] Route progress bar; offline banner; skip-to-content link
- [x] Demo Navigator (§4): discreet pill bottom-start, only when `NEXT_PUBLIC_DEMO_MODE=true`; sheet listing every registry route by group (Site, Booking, Auth, Account, Admin, System); role switcher Guest / Traveler / Admin; theme preset; locale; "Reset demo data"; **"Get Karvan" link** to `links.get` (row 66, BUILD-RULES)
- [x] Row 66: no floating "Buy Now" button anywhere
- [x] Demo session store (guest / traveler / admin) so the header can show the right menu; P5b completes role handling

---

## P4a — Home (§8.1, rows 4–15, Tour Card v2, Destination Card v2)

Routes
- [x] `/` · `site.home` — key page

Home sections (§8.1)
- [x] 1 Hero: full-bleed cinematic media (5-image crossfade + slow Ken Burns, no video), dark scrim, display-serif headline ("Journeys, *beautifully* orchestrated" / fa equivalent) with word-by-word reveal, sub-copy, Trip Search Console, trust row (stars + review count, "Licensed operator", "Flexible booking"), slide indicators that double as destination labels, animated route line between two hero cities, scroll cue (rows 3, 6)
- [x] 2 Quick discovery strip: scrollable chips with icons — travel styles + "Under $1,000", "Last minute", "Small groups", "Visa-free for you" (row 5)
- [x] 3 Deals bento: 1 large + 3 small tiles (Weekend Getaways, Early-bird 2027, Honeymoon offers, Last-minute), each with photo, discount stamp, countdown or "ends in" chip, price "from" (row 4)
- [x] 4 Destination explorer: split view — 3D globe (cobe) or MapLibre map with markers (hover → card preview, click → fly to) + region tab bar with animated indicator + destination cards (photo, name, flag, tours count, "from" price, best-months chips); mobile: tabs + horizontal rail (rows 6, 7, 8)
- [x] 5 Trending tours: smart rail with tabs Trending, Best sellers, New, Last minute; Tour Cards v2 (rows 9, 10)
- [x] 6 Why Karvan: editorial split with a large photo + 4 value props with custom icons + count-up stats (computed from the book, DECISIONS P4a.12)
- [x] 7 How it works: 4-step horizontal scrollytelling (Choose → Customize → Book securely → Travel with support) with a route line that draws on scroll
- [x] 8 Travel styles: 8 tall photo cards in a snap-scrolling horizontal rail; hover reveals description + tour count
- [x] 9 Signature experience: immersive full-bleed section for one featured tour (parallax image, day highlights, CTA) (row 11)
- [x] 10 Offers & coupons: ticket-shaped coupon cards (perforation, code stub, tear-off animation + confetti on copy, terms tooltip, relative expiry, "applies to" chips) (row 12)
- [x] 11 Testimonials: rating summary (overall, breakdown bars, verified-traveler badges), masonry wall of text, photo and short video-review cards (poster + play), filter chips by destination; marquee only as an optional variant (row 13)
- [x] 12 From the Journal: 1 feature + 3 articles (cover, category, read time, author avatar)
- [x] 13 FAQ: searchable, categorized (Booking, Payments, Visas, Changes & Cancellation, On the trip) accordion + "Still need help?" contact card (row 14)
- [x] 14 App CTA: night band, device frame with app screens (hand-built in code until P8 swaps in real captures), QR, store badges, feature bullets (offline itinerary, live updates, e-tickets) (row 15)
- [x] 15 Press / partners: marquee of fictional wordmarks designed for Karvan

Components
- [x] Tour Card v2 (row 10): grid + list + compact variants; hover image carousel, badges as stamps, rating, duration, group size, next departure, seats left (from data), price with deal strikethrough, save (heart pop), compare, quick view; Signature tier (row 11): subtle animated gold sheen + "Signature" stamp
- [x] Destination Card v2 (row 7): flag, best-months chips, tours count, from-price, hover parallax, save
- [x] Ticket coupon component (row 12) and review wall (row 13) as reusable pieces
- [x] JSON-LD Organization + WebSite with SearchAction + FAQPage; metadata, canonical, hreflang

---

## P4b — Tours (§8.2, §8.3, rows 21–31)

Routes
- [x] `/tours` · `site.tours` — key page
- [x] `/tours/[slug]` · `site.tours.detail` — key page, dynamic

Listing (§8.2, rows 21–23)
- [x] Header area: result count, breadcrumb, removable active filter chips + "Clear all", sort (Recommended, Price ↑↓, Rating, Duration, Soonest departure, Most popular), view toggle Grid / List / Map split (row 22)
- [x] Filters (desktop sticky sidebar; mobile bottom sheet with "Show 42 tours"): destination multi-select with search grouped by region; dates / departure month; duration range + presets (Weekend 1–2, 3–4, 5–6, 7–9, 10–13, 14+ days); price range **with histogram**; travel style; group type (small group / private / family); activity level 1–5 with icons; rating; accommodation level; inclusions (flights, meals, guide); guide language; deals only; Signature only; instant confirmation; free cancellation; counts next to options; all URL-synced (nuqs; L-VHAN for dates) (row 21)
- [x] Map split view: list left, MapLibre right with clustered price markers; card hover highlights marker and vice versa; "Search as I move the map"
- [x] Infinite scroll with "Load more" fallback, page count, position restore (row 23); skeletons; "no results" with suggestions; saved-search / price-alert CTA
- [x] Recently-viewed rail, compare-tray integration, quick-view dialog (gallery + key facts + book)

Detail (§8.3, rows 24–31)
- [x] Gallery: 1 large + 4 grid, "Show all 24 photos" → fullscreen lightbox (zoom, thumbnails, captions, video tab, map tab); mobile swipe carousel with counter; save, share (copy link, WhatsApp, email), compare overlays; card → detail shared-element transition (row 24, §5.5)
- [x] Sticky section nav with scrollspy: Overview · Itinerary · Dates & prices · Stays · Inclusions · Reviews · FAQs · Policies
- [x] Overview: title, location with flag, rating + review count (anchor), badges (Best seller, Small group, Free cancellation), key-facts grid with icons (duration, group size, age range, activity-level meter, guide language, start/end city, accommodation, meals) (row 25), highlights list with photos, "Trip designer's note" with avatar (row 26)
- [x] Interactive itinerary: day timeline cards (photo, title, meal icons, overnight stay, activities, optional extras) + map with the route line (animated draw) synced to scroll/selection; Timeline / Compact toggle (row 27)
- [x] **Download itinerary PDF** — branded, `@react-pdf/renderer`, EN + FA (row 27)
- [x] Dates & prices: month tabs, departures table (date range, status Guaranteed / Few seats / Sold out / Waitlist, seats-left bar, price per person with deal strikethrough, "Select"), price-calendar heatmap alternative
- [x] Stays: hotel cards per night range (photos, stars, room type, amenities)
- [x] Included / not included: two-column checklist with icons + optional extras with prices (row 30)
- [x] Reviews module (row 29): summary (score, distribution bars, category scores Guide / Accommodation / Value / Itinerary), filters (rating, traveler type, with photos, language), sort, cards with photos, "helpful" votes, operator replies, pagination, AI "What travelers say" chips
- [x] Q&A: questions with answers + "Ask a question" dialog
- [x] Know before you go (row 31): visa, health, currency, weather-by-month chart, packing list, local customs, connectivity & emergency contacts; accordion with icons
- [x] Policies (row 31): confirmation, deposit & payment schedule, cancellation tiers as a visual timeline, changes, insurance
- [x] Similar tours rail + "Travelers also viewed" + recently viewed
- [x] Booking widget (row 28): sticky right column on desktop / sticky bottom bar opening a sheet on mobile; departure or date picker with availability; travelers by type (adult/child/infant, age rules); rooms + single supplement; add-ons (insurance, transfers, upgrades); coupon field; live price breakdown (base × travelers, discounts, taxes, total, deposit due today vs balance later); currency switch; "Reserve now — pay deposit" + "Ask a travel designer"; trust notes (secure payment, free cancellation until date); urgency only from data (seats left); WhatsApp button; sold-out dates disabled with validation; hands the selection to `/checkout`
- [x] JSON-LD TouristTrip + Offer + AggregateRating + BreadcrumbList; metadata, OG, canonical, hreflang

---

## P4c — Discover (§8.4–8.9)

Routes
- [x] `/destinations` · `site.destinations`
- [x] `/destinations/[slug]` · `site.destinations.detail` — dynamic
- [x] `/travel-styles/[slug]` · `site.travel-styles.detail` — dynamic
- [x] `/deals` · `site.deals`
- [x] `/plan-a-trip` · `site.plan-a-trip`
- [x] `/compare` · `site.compare`
- [x] `/track-booking` · `site.track-booking`

- [x] Destinations index (§8.4): region filter, search, map / globe, cards with best months and from-price, "Where to go by month" picker
- [x] Destination detail (§8.4): cinematic hero with the name in huge serif; quick facts (currency, language, timezone, visa note, flight time from the visitor's city); best-time-to-visit monthly climate chart (temperature + rainfall) with crowd level; highlights gallery; tours here (inline filters); local experiences; neighbourhood / region map; guides from the Journal; FAQs; related destinations; JSON-LD TouristDestination
- [x] Travel styles ×8 (§8.5): hero, what to expect, curated tours, destinations that fit, testimonials filtered to the style, FAQ — Adventure, Cultural, Beach, Honeymoon, Wildlife, Family, Wellness, Luxury
- [x] Deals (§8.6): categories Last minute / Early bird / Seasonal / Flash; countdown timers; coupon wallet (ticket cards); deal tour grid with discount stamps; "Deal alerts" newsletter
- [x] Plan a trip (§8.7): multi-step wizard — destinations → dates/flexibility → travelers → style & pace → budget → accommodation level → interests → contact — with a live summary card and a progress route line; "Plan with AI" tab turns a prompt into a mock draft itinerary that can be submitted; success screen (expected response time, travel-designer card); the request lands in the shared db as a lead (visible in `/admin/leads`, P7f)
- [x] Compare (§8.8): up to 3 tours side by side — photos, price, duration, rating, group size, inclusions ✓/✗, itinerary highlights, next departures; "highlight differences" toggle; "Book" per column
- [x] Track booking (§8.9): ref + last name/email → status page with a boarding-pass summary, status timeline (Requested → Confirmed → Deposit paid → Documents ready → Balance paid → Pre-trip briefing → Trip ready → Completed), next action, documents to download, contact coordinator

---

## P4d — Editorial (§8.10–8.14)

Routes
- [x] `/journal` · `site.journal`
- [x] `/journal/[slug]` · `site.journal.detail` — dynamic
- [x] `/about` · `site.about`
- [x] `/contact` · `site.contact`
- [x] `/help` · `site.help`
- [x] `/help/[category]/[article]` · `site.help.article` — dynamic
- [x] `/gift-cards` · `site.gift-cards`
- [x] `/partners` · `site.partners`
- [x] `/careers` · `site.careers`
- [x] `/legal/terms` · `site.legal.terms`
- [x] `/legal/privacy` · `site.legal.privacy`
- [x] `/legal/cookies` · `site.legal.cookies`
- [x] `/legal/booking-conditions` · `site.legal.booking-conditions`
- [x] `/credits` · `site.credits`
- [x] `/sitemap` · `site.sitemap`
- [x] `/sitemap.xml` · `system.sitemap-xml` — handler
- [x] `/robots.txt` · `system.robots` — handler

- [x] Journal index (§8.10): featured story, categories, search, tags, author filter, pagination
- [x] Journal article (§8.10): reading-progress bar, hero image, author, read time, table of contents, rich typography (pull quotes, image galleries, embedded map, tour cards inline: four new block types, on all 18 posts), share, related posts, newsletter CTA; JSON-LD Article
- [x] About (§8.11): story hero "From kārvān to Karvan", mission and values, route-line timeline of milestones, stats count-ups, "Meet our travel designers" grid (DiceBear avatars, specialties, languages), on-the-ground partners map, sustainability commitments, press quotes, awards (fictional), careers CTA — the brand story of §2
- [x] Contact (§8.12): option cards (call, WhatsApp, email, live chat, book a video call with a time-slot picker), form with topic select and booking-ref field, office locations with map and hours, FAQ shortcut, response-time indicator
- [x] Help centre (§8.13): search-first hero, category cards, popular articles; article page with breadcrumb, TOC, "Was this helpful?", related articles, contact fallback; FAQPage JSON-LD
- [x] Gift cards (§8.14): ticket-shaped design picker, amount chips / custom, message, delivery date, live preview, checkout
- [x] Partners (§8.14): benefits, commission-tiers table, application form
- [x] Careers (§8.14): culture, open-roles list with filters, role-detail drawer
- [x] Legal ×4 (§8.14): long-form typography, sticky TOC, last-updated date, print button — Terms, Privacy, Cookies, Booking conditions
- [x] Credits (§8.14): photo-credits grid from `docs/CREDITS.md` data
- [x] Human-readable sitemap (§8.14): every public route from the registry
- [x] `sitemap.xml` (`sitemap.ts`) from `sitemapRoutes()` with `hreflang` alternates and `robots.txt` (`robots.ts`), `noindex` per §14
- [x] Partner / press wordmarks: designed in P4a inside the home, moved to `components/site/wordmarks.tsx`, used by the home and About

---

## P5a — Checkout (§8.15, row 28)

Routes
- [x] `/checkout` · `booking.checkout` — key page
- [x] `/checkout/success/[ref]` · `booking.success` — dynamic
- [x] `/checkout/failed` · `booking.failed`

- [x] Focused layout: logo, step indicator, secure badge, help link; no footer links, no distractions
- [x] Persistent order summary: tour photo, dates, travelers, add-ons, coupon, price breakdown, deposit vs balance, cancellation-policy summary, hold timer ("Your seats are held for 14:59")
- [x] Step `travelers`: lead traveler (prefilled if signed in) + each traveler — title, name as in passport, gender, DOB, nationality, passport number + expiry (warning if < 6 months after return), dietary / accessibility; "Save to my travelers"; pick from saved travelers
- [x] Step `extras`: insurance tiers (comparison cards), airport transfers, room upgrades, pre/post-tour nights, activities — each with photo and price; live total
- [x] Step `payment`: deposit **or** full payment; card (live card preview that flips, brand detection); PayPal; Apple Pay / Google Pay buttons (mock); bank transfer (instructions); **USDT (TRC-20)** (QR + address + countdown, mock); "Pay in 3 installments" schedule preview; billing address; promo / gift card; terms acceptance
- [x] Step `review`: everything editable inline, final confirmation
- [x] Success: confetti, boarding-pass confirmation with QR, booking ref in mono, next-steps checklist, add to calendar (`.ics`), download voucher / invoice PDF, share trip, create-account prompt for guests, upsell rail
- [x] Failed: reason, retry, alternative methods, contact support
- [x] The booking lands in the shared mock db → `/account/trips` and `/admin/bookings` (§8.15, §17)
- [x] PDFs: voucher, invoice, e-ticket (EN + FA); card-brand payment icons set (checkout only); booking-draft store (persisted)

---

## P5b — Auth + system (§8.16, §8.17, rows 32–33)

Routes
- [x] `/login` · `auth.login`
- [x] `/register` · `auth.register`
- [x] `/forgot-password` · `auth.forgot-password`
- [x] `/reset-password` · `auth.reset-password`
- [x] `/verify-email` · `auth.verify-email`
- [x] `/two-factor` · `auth.two-factor`
- [x] `/magic-link` · `auth.magic-link`
- [x] `/onboarding` · `auth.onboarding`
- [x] `/404` · `system.not-found` — boundary, answers 404
- [x] `/500` · `system.error` — boundary, preview
- [x] `/maintenance` · `system.maintenance`
- [x] `/coming-soon` · `system.coming-soon`
- [x] `/offline` · `system.offline`
- [x] `/manifest.webmanifest` · `system.manifest` — handler
- [x] `/api/og` · `system.og` — handler

- [x] Auth layout: left 55 % full-bleed photo with location chip + rotating traveler quote + logo; right form panel with "← Back to site"; on mobile the photo becomes a short header; a distinct photo and quote per page (row 32)
- [x] Login: email/password with show/hide, remember me, Google / Apple / Facebook buttons, "Email me a sign-in link" → `/magic-link`, demo-credentials chip (Traveler / Admin) that autofills
- [x] Register: name, email, password with strength meter + rules checklist, country, marketing opt-in, terms, social sign-up; success → verify email
- [x] Forgot password, reset password
- [x] Verify email: resend with cooldown timer, open-mail-app buttons
- [x] Two-factor: 6-digit OTP inputs with paste support and auto-submit, "use recovery code", "trust this device"
- [x] Magic link / OTP
- [x] Onboarding, 3 steps: travel interests → typical budget & pace → home airport + currency/language → personalised home
- [x] All auth forms: zod validation, inline errors, loading states, success toasts; no SaaS copy ("free trial")
- [x] Role handling: guest / traveler / admin session, route guards for `/account` and `/admin`, demo autofill
- [x] 404 (row 33): desert-dunes photo, huge serif "404", "This road leads nowhere — yet", search box, popular-destination chips, home button (the girih pattern went to maintenance and offline, which have no photograph: DECISIONS P5b.10)
- [x] 500 / `error.tsx` + `global-error.tsx`: friendly message, retry, status link, error id in mono
- [x] Maintenance (illustration + countdown + email notify), Coming soon (launch countdown + newsletter), Offline (lighthouse illustration, cached-itinerary link)
- [x] Dynamic OG image route (`next/og`: route title + hero photo + logo); PWA manifest + maskable icons; offline page without a service worker (DECISIONS P5b.14)

---

## P6a — My Karvan I (§9 shell, §9.1–9.3, rows 34–37)

Routes
- [x] `/account` · `account.overview` — key page
- [x] `/account/trips` · `account.trips`
- [x] `/account/trips/[ref]` · `account.trips.detail` — key page, dynamic

- [x] Account shell (row 34): own sidebar (collapsible to icons; bottom tab bar on mobile) — Overview, My Trips, Wishlist, Payments, Rewards, Reviews, Travelers & Documents, Messages, Notifications, Settings; top bar with search, currency/language, notifications, "Book a new trip", avatar menu; sidebar footer tier card ("Voyager · 2,340 pts · 660 to Nomad Elite" with progress ring) and referral shortcut; **no marketing header or footer**
- [x] Overview (§9.1): next-trip hero card (photo, name, dates, live countdown, mock weather chips, status pill, quick actions View itinerary / Documents / Pay balance / Message coordinator) (row 35)
- [x] Trip-readiness checklist with progress ring: passport valid, visa applied, insurance added, balance paid (due date), documents uploaded, dietary info sent, packing list
- [x] Stat tiles with sparklines: trips taken, countries visited, nights traveled, reward points
- [x] Passport stamps & travel map: world map with visited countries filled + a grid of stylised stamps per completed trip
- [x] Recommendations rail ("Because you saved Kyoto …"), price-drop alerts from the wishlist, recent-activity feed, referral card ("Give $100, get $100")
- [x] My Trips (§9.2, row 36): tabs Upcoming · Past · Cancelled · Requests (custom trip requests with proposal status); trip cards (photo, title, dates, traveler avatars, status, payment bar, next-action CTA); filters, sort (soonest departure, recently booked, price), search; illustrated empty state
- [x] Trip detail header (§9.3, row 37): boarding-pass summary (ref, route, dates, travelers, QR) + timestamped status timeline
- [x] Tab Itinerary (day timeline + map, hotel and meeting-point details, add to calendar per day)
- [x] Tab Documents (e-tickets with QR, vouchers, invoice, visa support letter, insurance policy; download PDF; offline-ready badge)
- [x] Tab Travelers (edit details, passport-expiry warnings, add traveler with price-change preview)
- [x] Tab Payments (schedule: deposit paid, balance due with countdown; "Pay now" dialog; receipts; refunds)
- [x] Tab Add-ons (upsell extras)
- [x] Tab Messages (thread with the assigned coordinator, attachments, mock typing indicator)
- [x] Tab Manage (change dates with fare-difference calculator, request changes, **cancel flow** with refund calculator from policy tiers + reason + confirmation)
- [x] Post-trip "Write a review" prompt with star categories and photo upload

---

## P6b — My Karvan II (§9.4–9.11, rows 38–41)

Routes
- [x] `/account/wishlist` · `account.wishlist`
- [x] `/account/wishlist/[collection]` · `account.wishlist.collection` — dynamic
- [x] `/account/payments` · `account.payments`
- [x] `/account/rewards` · `account.rewards`
- [x] `/account/reviews` · `account.reviews`
- [x] `/account/travelers` · `account.travelers`
- [x] `/account/messages` · `account.messages`
- [x] `/account/messages/[thread]` · `account.messages.thread` — dynamic
- [x] `/account/notifications` · `account.notifications`
- [x] `/account/settings` · `account.settings` — redirect → `/account/settings/profile`
- [x] `/account/settings/profile` · `account.settings.profile`
- [x] `/account/settings/security` · `account.settings.security`
- [x] `/account/settings/preferences` · `account.settings.preferences`
- [x] `/account/settings/privacy` · `account.settings.privacy`

- [x] Wishlist (§9.4): collections (boards) with cover mosaics, create / rename / share, move items, notes per item, price-drop alerts toggle, compare from wishlist, sort by price / date added; collection page
- [x] Payments (§9.5, row 38): saved methods as card visuals with brand and expiry warnings, set default, remove with confirm; add-card dialog with live preview; transaction history (TanStack table, filters, download receipt); invoices; refund-status tracker; gift-card & credit balance
- [x] Rewards (§9.6, row 41): tier hero Explorer → Voyager → Nomad Elite with progress and benefits comparison, points history, ways to earn, redeem catalog (vouchers, upgrades), referral (unique link + QR, share buttons, invited friends with statuses, rewards earned), gift cards owned
- [x] Reviews (§9.7): to-review list, published reviews (edit, delete, operator replies), composer (overall + category stars, prompted text, photos, traveler type, publish anonymously)
- [x] Travelers & Documents (§9.8): saved co-traveler profiles (name, relationship, gender, DOB, nationality, masked passport, expiry chip, dietary / accessibility); document vault (passport scans, visas, vaccination) with expiry reminders
- [x] Messages (§9.9): inbox of threads (per booking + general), unread states, search, thread view with attachments, quick replies, satisfaction rating when resolved
- [x] Notifications (§9.10, row 39): centre (All / Bookings / Payments / Deals / System, mark all read, grouped by day) + preferences matrix (booking updates, payment reminders, price drops, trip tips, newsletters, security × Email, SMS, WhatsApp, Push) with quiet hours
- [x] Settings → Profile (§9.11, row 40): avatar upload with crop, personal info, home airport, bio
- [x] Settings → Security: password change with strength meter, 2FA setup (QR + recovery codes), active sessions / devices with sign-out, login history
- [x] Settings → Preferences: language, currency, calendar (Gregorian / Jalali), units, travel interests, dietary needs, seat / room preferences, marketing consent
- [x] Settings → Privacy: download my data, delete account (typed confirmation)

---

## P7a — Ops: shell + kit (§10.1, §10.3, rows 42–49, Shared DataTable)

Routes
- [x] `/admin` · `admin.dashboard` — key page

Shell (§10.1)
- [x] Sidebar: collapsible to an icon rail, resizable, remembers its state; grouped with section labels; count badges (pending refunds …); nested items animate open; keyboard navigable; search-in-menu field; workspace switcher "Karvan Journeys — Istanbul office"; bottom: "View live site" card with site thumbnail, help, what's new, user card with role
- [x] Top bar: breadcrumbs; global search (⌘K across bookings / customers / tours / invoices, type filters, recent items); Quick create (+: booking, tour, customer, coupon, invoice); date-range context picker; notifications (All / Mentions / System, actionable "Approve refund"); theme + locale + density toggles; avatar menu
- [x] Keyboard-shortcuts dialog (`?`): `g d` dashboard, `g b` bookings, `c b` create booking, …
- [x] Page-header pattern: title, description, primary + secondary actions, optional tabs, last-updated + refresh
- [x] RTL-perfect, dark first-class, responsive to tablet and usable on mobile with card layouts for tables; no marketing header or footer inside the console (§15)

Shared DataTable (§12, used by every admin list)
- [x] Multi-sort · faceted filters · global search · column visibility / pinning / resizing
- [x] Row selection + floating bulk-action bar · saved views · density toggle · CSV export
- [x] Sticky header · virtualization for > 200 rows (`@tanstack/react-virtual`) · row-actions menu · side-peek drawer
- [x] Keyboard navigation · URL-synced state (nuqs) · skeleton / empty / error states · responsive card mode under 768 px
- [x] Clickable rows: a row whose record has a page opens it wherever it is clicked (BUILD-RULES)

Kits
- [x] Chart kit (shadcn Charts / Recharts): custom tooltips, gradients, tabular numbers, accessible summary + "view as table" toggle, CSV/PNG export hook, mirrors x-axis in RTL
- [x] Form kit (react-hook-form + zod): fields, wizard / stepper, autosave, diff review, rich-text field (Tiptap), dropzone with mock progress

Dashboard `/admin` (§10.3, rows 42–49)
- [x] Top: greeting + date-range picker + compare toggle (vs previous period) + "Export"
- [x] 1 KPI row — 6 cards: Gross bookings value, Net revenue, Bookings, Travelers, Avg. order value, Conversion rate; delta vs previous period, sparkline, tooltip with exact values, click-through to report (row 42)
- [x] 2 Revenue & bookings combo chart (area revenue + bars bookings), range tabs 7D / 30D / 90D / 12M, previous-period ghost line (row 43)
- [x] 3 Departures this week: tour photo, date, guide avatar, seat-fill bar (sold / capacity), payment completeness, status (Guaranteed / At risk), "Open manifest" (row 46)
- [x] 4 Booking pipeline: status donut (Pending, Confirmed, Deposit paid, Fully paid, Completed, Cancelled) + legend with counts
- [x] 5 Conversion funnel with correct math: Sessions → Tour views → Checkout started → Payment → Confirmed, step conversion % and drop-off (row 45)
- [x] 6 Top destinations: MapLibre bubble map + ranked list with flags, revenue, growth (row 48)
- [x] 7 Top tours table: bookings, revenue, rating, occupancy % (row 49)
- [x] 8 Occupancy heatmap: next 12 weeks × top tours (row 46)
- [x] 9 Action center: pending refunds, unpaid balances due in 7 days, reviews awaiting moderation, leads with no reply > 24 h, expiring passports on upcoming departures — each actionable (row 44)
- [x] 10 Channel performance: Direct, Organic, Paid, Agents, Referrals (row 47)
- [x] 11 Recent activity feed (who did what, with avatars) and team on duty
- [x] Widget chrome: menu (refresh, view report, hide), skeleton loading, empty / error states; optional drag-to-rearrange layout, persisted

---

## P7b — Ops: bookings, departures (§10.4, §10.5, rows 50–52)

Routes
- [x] `/admin/bookings` · `admin.bookings` — key page
- [x] `/admin/bookings/calendar` · `admin.bookings.calendar`
- [x] `/admin/bookings/board` · `admin.bookings.board`
- [x] `/admin/bookings/new` · `admin.bookings.new`
- [x] `/admin/bookings/[ref]` · `admin.bookings.detail` — dynamic
- [x] `/admin/bookings/[ref]/edit` · `admin.bookings.edit` — dynamic
- [x] `/admin/departures` · `admin.departures`
- [x] `/admin/departures/calendar` · `admin.departures.calendar`
- [x] `/admin/departures/[id]` · `admin.departures.detail` — dynamic

- [x] Bookings list (§10.4): saved-view tabs (All, Needs action, Upcoming departures, Unpaid balance, Cancelled); faceted filters (status, payment status, tour, destination, departure range, agent, channel); column visibility; density; row selection with bulk actions (send reminder, export, change status, assign); status chips; payment progress bar; traveler avatars; row click → side-peek drawer with summary and quick actions + full-page link
- [x] Calendar (row 50): Month / Week / **Timeline** (resource rows = tours / departures); colour by tour style; drag to reschedule with confirm; "+3 more" popover; mini-calendar + filters sidebar
- [x] Board: kanban by status with drag-and-drop, column totals, WIP indicators
- [x] Create booking wizard (row 51): customer (search or create inline) → tour & departure (availability shown) → travelers by type → extras → pricing (overrides, discounts, coupon, manual adjustment with reason) → payment (record deposit / full, method, send payment link) → review; live summary panel
- [x] Booking detail (row 52): header with ref, status, quick actions (Send confirmation, Record payment, Refund, Cancel, Duplicate, Print); tabs Overview (trip, customer, travelers, rooms), Payments (schedule, transactions, refunds), Documents (generate voucher / invoice / e-tickets), Communication (email / WhatsApp log + composer with templates), Activity timeline (audit of every change), Notes (internal, @mentions)
- [x] Edit booking: same form as create with a diff summary before saving (row 51)
- [x] Departures list (§10.5): per tour — capacity, sold, held, waitlist, guaranteed threshold, guide, price overrides
- [x] Availability calendar heatmap; bulk-create departures (recurrence rule, e.g. every Monday Apr–Oct); seasonal pricing; blackout dates
- [x] Departure detail / manifest: traveler list with passport / dietary / medical flags, rooming-list generator, transport assignment, export PDF / CSV, message all travelers
- [x] The booking made in `/checkout` (P5a) is listed here; admin records a balance payment and the traveler sees it (§17 demo journey)

---

## P7c — Ops: catalog (§10.7, §10.8, rows 54–56)

Routes
- [x] `/admin/tours` · `admin.tours`
- [x] `/admin/tours/new` · `admin.tours.new` — key page
- [x] `/admin/tours/[id]` · `admin.tours.detail` — dynamic
- [x] `/admin/tours/[id]/edit` · `admin.tours.edit` — dynamic
- [x] `/admin/destinations` · `admin.destinations`
- [x] `/admin/destinations/[id]` · `admin.destinations.detail` — dynamic
- [x] `/admin/extras` · `admin.extras`
- [x] `/admin/stays` · `admin.stays`
- [x] `/admin/preview/tours/[id]` · `admin.tours.preview` — dynamic, the builder's "preview on site" (DECISIONS P7c.6)

- [x] Tours list (§10.7): table / grid toggle; KPIs (total, published, draft, premium); filters; bulk publish / unpublish; duplicate; quick-edit price; row / card actions (view, edit, view on live site, publish / unpublish, duplicate, archive)
- [x] Tour builder wizard (row 54), autosave drafts, step validation, side preview — step 1 Basics (name, slug, destinations multi-select, style, group type, activity level, languages, start/end city, max travelers per booking, Signature flag)
- [x] Step 2 Media: drag-drop gallery with reorder, set cover, focal-point picker, alt text EN / FA, video URL
- [x] Step 3 Itinerary builder: drag-and-drop day cards; per day title, rich-text description, stops with map pin picker, meals, overnight stay (link to Stays), activities and optional extras, image from gallery; map preview drawing the route; templates and duplicate day
- [x] Step 4 Pricing: base price per person, child / infant rules, single supplement, tour-level discount %, group discounts, seasonal price bands, deposit rule, currency preview
- [x] Step 5 Departures: dates / recurrence, capacity, guaranteed threshold
- [x] Step 6 Inclusions / exclusions, Know-before-you-go, Policies (from templates)
- [x] Step 7 SEO & sharing: meta title / description with counters, OG preview card, schema preview
- [x] Step 8 Review & publish: checklist of missing items, preview on site in a new tab, schedule publish
- [x] Tour overview page (row 56): views, conversion, revenue, occupancy, rating trend; upcoming departures; recent bookings; reviews
- [x] Destinations table + map + editor (row 55; §10.8): hero, gallery, facts, best-time climate data, visa notes, SEO
- [x] Extras catalog (insurance, transfers, activities) with pricing rules; Stays / properties directory with photos, rating, contracts, room types

---

## P7d — Ops: customers (§10.9–10.11, rows 53, 64)

Routes
- [ ] `/admin/customers` · `admin.customers`
- [ ] `/admin/customers/[id]` · `admin.customers.detail` — dynamic
- [ ] `/admin/customers/segments` · `admin.customers.segments`
- [ ] `/admin/reviews` · `admin.reviews`
- [ ] `/admin/support` · `admin.support`
- [ ] `/admin/support/[ticket]` · `admin.support.ticket` — dynamic

- [ ] Customers list (§10.9, row 53): KPIs (total, new this month, repeat rate, avg LTV); filters (tier, country, tags, last trip, spend); segment tabs; import (CSV with column-mapping preview) / export
- [ ] Customer profile: header (DiceBear avatar, name, tier, tags, contact buttons); tabs Overview (LTV, trips, next trip, preferences, documents status), Trips, Payments, **Timeline** (bookings, emails, calls, notes, reviews), Notes, Documents; actions email, WhatsApp, create booking, add note, merge duplicates, deactivate, GDPR export / delete
- [ ] Segments builder: rule-based ("visited Japan AND spend > $5k AND last trip > 12 months") with a live count
- [ ] Reviews moderation (§10.10, row 64; §10.17 KPIs): queue with filters, rating distribution, sentiment chips, approve / reject / feature, operator reply with templates, flag reasons, "show on tour page" toggle; KPIs average rating, total, published, pending
- [ ] Support inbox (§10.11): three panes (filters / folders · thread list · conversation), assignment, priority, SLA timers, canned responses, booking-context sidebar, internal notes, statuses; ticket page

---

## P7e — Ops: money (§10.13, §10.14, rows 57–59)

Routes
- [ ] `/admin/promotions` · `admin.promotions`
- [ ] `/admin/promotions/new` · `admin.promotions.new`
- [ ] `/admin/gift-cards` · `admin.gift-cards`
- [ ] `/admin/referrals` · `admin.referrals`
- [ ] `/admin/banners` · `admin.banners`
- [ ] `/admin/payments` · `admin.payments`
- [ ] `/admin/refunds` · `admin.refunds`
- [ ] `/admin/invoices` · `admin.invoices`
- [ ] `/admin/invoices/new` · `admin.invoices.new`
- [ ] `/admin/invoices/[id]` · `admin.invoices.detail` — dynamic
- [ ] `/admin/payouts` · `admin.payouts`
- [ ] `/admin/finance/reports` · `admin.finance.reports`

- [ ] Promotions list (§10.13, row 57): table / cards, KPIs (active, redemptions, revenue influenced)
- [ ] Coupon builder: code generator; % / fixed / free extra; min spend; eligible tours / destinations / styles; date window; usage limits per customer / total; stackability; first-booking only; channel; preview as a ticket card; performance chart; "Feature on homepage" toggle (max 4, drag to order) that feeds the home Offers section
- [ ] Gift cards (issue, balance, history); Referrals (programme settings + leaderboard); Banners (announcement manager with scheduling + live preview; home deal tiles)
- [ ] Payments ledger (§10.14, row 58): filters, status, method, currency, export
- [ ] Refunds queue: approve / reject with a policy calculator and notes; supplier payouts
- [ ] Invoices list; **invoice builder** (row 59): start from a booking / transaction search that prefills billed-to and lines, or blank; line items, taxes, discounts, due date, notes, live A4 preview; invoice view with Download PDF / Print / Send / Mark paid and a payment-status watermark
- [ ] Finance reports: revenue by tour / departure / destination, margins, outstanding-balance aging (P&L by tour / departure)

---

## P7f — Ops: pipeline, partners, content (§10.6, §10.12, §10.15)

Routes
- [ ] `/admin/leads` · `admin.leads`
- [ ] `/admin/leads/[id]` · `admin.leads.detail` — dynamic
- [ ] `/admin/suppliers` · `admin.suppliers`
- [ ] `/admin/suppliers/[id]` · `admin.suppliers.detail` — dynamic
- [ ] `/admin/guides` · `admin.guides`
- [ ] `/admin/agents` · `admin.agents`
- [ ] `/admin/content/journal` · `admin.content.journal`
- [ ] `/admin/content/journal/[id]` · `admin.content.journal.edit` — dynamic
- [ ] `/admin/content/pages` · `admin.content.pages`
- [ ] `/admin/content/faqs` · `admin.content.faqs`
- [ ] `/admin/content/media` · `admin.content.media`

- [ ] Leads pipeline (§10.6): kanban New → Contacted → Proposal sent → Negotiation → Won / Lost with values and age
- [ ] Lead detail: request summary, conversation, **proposal builder** (assemble days from tour / itinerary blocks by drag-and-drop, price calculator with margin, send as a branded PDF / web proposal), convert to booking
- [ ] Suppliers (§10.12): directory (type, location, rating, contract dates, payment terms) + detail (contacts, rates, linked tours, documents, payouts)
- [ ] Guides roster: skills / languages, availability calendar, assignments, ratings
- [ ] Agents / affiliates: commission tiers, referred bookings, payout status
- [ ] Journal list + editor (§10.15): Tiptap with image blocks, galleries, tour embeds, SEO panel, schedule
- [ ] Pages; FAQs manager (drag reorder, categories)
- [ ] Media library: grid, filters, search, details panel with alt texts / credits, usage

---

## P7g — Ops: reports, settings (§10.16, §10.17, rows 60–63, 65)

Routes
- [ ] `/admin/reports` · `admin.reports`
- [ ] `/admin/settings` · `admin.settings` — redirect → `/admin/settings/general`
- [ ] `/admin/settings/general` · `admin.settings.general`
- [ ] `/admin/settings/branding` · `admin.settings.branding`
- [ ] `/admin/settings/localization` · `admin.settings.localization`
- [ ] `/admin/settings/booking-rules` · `admin.settings.booking-rules`
- [ ] `/admin/settings/payments` · `admin.settings.payments`
- [ ] `/admin/settings/taxes` · `admin.settings.taxes`
- [ ] `/admin/settings/notifications` · `admin.settings.notifications`
- [ ] `/admin/settings/email-templates` · `admin.settings.email-templates`
- [ ] `/admin/settings/email-templates/[id]` · `admin.settings.email-templates.edit` — dynamic
- [ ] `/admin/settings/team` · `admin.settings.team`
- [ ] `/admin/settings/roles` · `admin.settings.roles`
- [ ] `/admin/settings/integrations` · `admin.settings.integrations`
- [ ] `/admin/settings/api` · `admin.settings.api`
- [ ] `/admin/settings/audit-log` · `admin.settings.audit-log`
- [ ] `/admin/settings/billing` · `admin.settings.billing`
- [ ] `/admin/settings/profile` · `admin.settings.profile`
- [ ] `/admin/settings/security` · `admin.settings.security`

- [ ] Reports hub (§10.16): tabs Sales, Bookings, Occupancy, Destinations, Customers (cohort-retention heatmap, repeat rate, LTV), Marketing (channel attribution, coupon ROI), Operations (on-time docs, support SLA); every chart exportable (CSV / PNG); date range + compare; saved reports
- [ ] General (row 60): company profile (name, tagline, support email / phone, address, city / state / ZIP, country, description), licence numbers, social links (Instagram, Facebook, X, YouTube, TikTok, WhatsApp) feeding the site footer
- [ ] Branding (row 60): logo, theme preset, colours, live preview of site + console as tokens change
- [ ] Localization (row 60): default currency, timezone, language, date format (DD/MM/YYYY, MM/DD/YYYY, Jalali), first day of week; languages, currencies and exchange rates, Gregorian / Jalali
- [ ] Booking rules (row 60): deposit %, balance-due days, hold timer, cancellation-tier editor, age bands
- [ ] Payments (gateways: cards, PayPal, bank transfer, crypto — mock connect states); Taxes; Notifications
- [ ] Email templates (row 63): list with KPIs (total / active / inactive) — booking confirmation, payment reminder, balance due, pre-trip info, review request, cancellation, password reset, welcome; visual block editor with variables picker (`{{traveler.first_name}}`), desktop / mobile preview, EN / FA versions, send test, Active toggle
- [ ] Team (row 61): KPIs (total, active, pending invites, suspended); invite dialog (email, role, personal message); statuses Active / Invited / Suspended; resend / revoke; last active; 2FA status
- [ ] Roles (row 62): cards Admin, Manager, Sales agent, Operations, Support, Finance, Content editor + matrix of resources × actions (view, create, edit, delete, export, approve); duplicate role; member counts; risky-permission warnings
- [ ] Integrations (calendar, accounting, WhatsApp, analytics — cards with connect states); API (keys + webhooks with logs); Audit log (filterable table + diff viewer); Billing (plan, usage, invoices)
- [ ] Profile & Security of the signed-in staff user: avatar, name, job title, phone, gender (optional), timezone, language, bio; password change with rules; 2FA; active sessions; danger zone (delete account, typed confirmation)
- [ ] Row 65: the reference's "menu level" demo and docs link are gone — replaced by the Demo Navigator, `/design-system` and `docs/`

---

## P8 — Polish + QA (§14, §15, §16 QA, §17)

QA scripts (§16)
- [ ] `pnpm qa:screens`: every registry route at 1440-light-en and 390-dark-fa; the 9 key pages at 390 / 768 / 1440 / 1600 × light / dark × en / fa; into `.cache/qa/`; labelled contact sheets **opened and fixed**
- [ ] `pnpm qa:a11y`: axe on every route, zero serious / critical
- [ ] `pnpm qa:links`: crawl every route — no 404 (except the registry's expected 404), no `href="#"`, no console errors, no `planned` route left in the registry
- [ ] Lighthouse (mobile) on `/`, `/tours`, a tour detail: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95

Passes (§16 P8, §14, §15)
- [ ] Motion pass; empty / loading / error states everywhere; RTL pass; dark-mode pass; accessibility pass; performance pass
- [ ] A11y (§14): WCAG 2.2 AA — landmarks, skip link, visible focus, full keyboard support (menus, comboboxes, date pickers, drag-and-drop alternatives), focus trapping in dialogs, `aria-live` for price updates and toasts, errors linked to fields, alt text EN / FA, charts with accessible summary + table toggle, contrast for every preset in both modes, `prefers-reduced-motion` and `prefers-contrast`
- [ ] Performance (§14): LCP < 2.0 s (4G mid-range mobile) on home, listing, detail; CLS < 0.05; INP < 200 ms; maps, globe, charts, lightbox, editors, PDF, confetti lazy-loaded with `next/dynamic`; only the hero image `priority`; responsive `sizes`; marketing first-load JS ≈ 180 KB gz; no layout shift from fonts or images
- [ ] SEO (§14): per-route metadata, canonical, hreflang (en / fa), dynamic OG images, JSON-LD (Organization, WebSite + SearchAction, BreadcrumbList, TouristTrip + Offer + AggregateRating, TouristDestination, Article, FAQPage), `sitemap.ts`, `robots.ts`, clean slugs, `noindex` for account / admin / checkout / auth, PWA manifest + offline page
- [ ] Anti-pattern sweep (§15): no generic blue SaaS look or untouched shadcn; no repeated section template; no grey placeholders / lorem / broken or hot-linked images; no dead links, `#`, or template wording ("Shadcn Studio", "free trial", "Menu Level"); no hard-coded KPIs or contradicting dates; no marketing header / footer in account or admin; no horizontal scroll on mobile; no text over images without a scrim; no low-contrast grey; no tiny targets; no animation that blocks interaction, loops endlessly or ignores reduced motion; RTL is not a CSS flip
- [ ] App mockup (§6.6): real Playwright screenshots of the account pages at mobile size inside the device frame, replacing P4a's hand-built screens
- [ ] `pnpm images:placeholders` / `images:restore` verified end to end

Deliverables (§17)
- [ ] All routes of §4.1 and §10.2 implemented with mock data and real photography, EN + FA, light + dark, mobile → desktop
- [ ] Every row of the §12 matrix implemented and ticked above
- [ ] The full demo journey works: search → tour detail → choose departure → checkout → success → booking visible in `/account/trips` and `/admin/bookings` → admin records a balance payment → traveler sees the updated payment status and documents
- [ ] `README.md`: features, stack, quick start, scripts, env vars (image API keys, map style URL, demo mode), folder structure, customization guides (brand, colours / presets, fonts, locales, adding a language, replacing mock adapters with a real API, swapping images), deployment notes; states the demo photos keep their own licences
- [ ] `docs/`: STACK, DECISIONS, CUSTOMIZATION, IMAGES, CREDITS; `.env.example`; `CHANGELOG.md`
- [ ] `marketing/screenshots/`: 16 polished 1440×900 shots (light + dark, EN + FA) by Playwright
- [ ] Clean build, typecheck, lint; no console errors; QA scripts passing
- [ ] Review server `pnpm start:lan` on :6600 in its own window; 6601 and 6602 free

---

## §12 component upgrade matrix — all 66 rows, plus the Shared DataTable

Tick a row in the phase that owns it, when its feature list above is done and looked at in both themes and both locales.
Row 28 is shared: the widget is P4b, the flow it hands off to is P5a. Row 65 and 66 are removals: their replacements are
the Demo Navigator (P3), `/design-system` (P1) and `docs/`.

| Done | Row | Reference component → Karvan upgrade | Phase |
|---|---|---|---|
| [x] | 1 | Two-row header exposing "Pages / User Pages / Admin" → single-row liquid-glass header, mega menus, scroll morph, hide-on-scroll, mobile sheet + bottom tabs | P3 |
| [x] | 2 | Small header search box → ⌘K palette with thumbnails, prices, actions, recents, "Ask Karvan AI" | P3 |
| [x] | 3 | Hero single search input → Trip Search Console (where / when / who / style & budget) | P3 |
| [x] | 4 | Two promo tiles → deals bento with countdowns, discount stamps, from-prices | P4a |
| [x] | 5 | Three country chips → quick-discovery chip rail | P4a |
| [x] | 6 | Hero world map + 3-image collage → cinematic hero with route line; 3D globe in the explorer | P4a |
| [x] | 7 | Destination card → Destination Card v2 | P4a |
| [x] | 8 | Continent tabs → region tabs with animated indicator synced to globe / map | P4a |
| [x] | 9 | Recommended masonry (no info) → tour rails with tabs | P4a |
| [x] | 10 | Listing package card → Tour Card v2 (grid, list, compact) | P4a |
| [x] | 11 | "Premium" gradient border → Signature tier (gold sheen + stamp) | P4a |
| [x] | 12 | Coupon card → ticket coupon with tear-off copy + confetti | P4a |
| [x] | 13 | Testimonial marquee → review wall | P4a |
| [x] | 14 | 2-column FAQ accordion → searchable, categorized FAQ + "still need help" card | P4a |
| [x] | 15 | App download banner → night band with device frame, QR, store badges | P4a |
| [x] | 16 | Thin footer with dead links → six-part rich footer, every link real | P3 |
| [x] | 17 | Giant language list modal → compact locale & currency popover | P3 |
| [x] | 18 | "Recently viewed" button → recently-viewed rail + palette section | P3 |
| [x] | 19 | Notifications popover → grouped, tabbed, actionable | P3 |
| [x] | 20 | Theme customizer → 6 presets, fonts, radius, density, mode, RTL preview, reset | P3 |
| [x] | 21 | Filters sidebar → faceted filters with counts, histogram, map split, mobile sheet, saved searches | P4b |
| [x] | 22 | Sort + grid/list toggle → sort + Grid / List / Map segmented control, URL-synced | P4b |
| [x] | 23 | Numbered pagination → infinite scroll + "Load more" + position restore | P4b |
| [x] | 24 | 4-photo gallery → gallery + lightbox + shared-element transition | P4b |
| [x] | 25 | Transfers / Stay / Meals tiles → key-facts grid + activity-level meter | P4b |
| [x] | 26 | Trip information bullets → highlights with photos + trip designer's note | P4b |
| [x] | 27 | Itinerary accordion + PDF → day timeline synced with animated route map + branded PDF | P4b |
| [x] | 28 | Booking form card → booking widget (P4b, done, hands off through `bookingHref`) handing off to checkout (P5a) | P4b, P5a |
| [x] | 29 | Reviews carousel → reviews module | P4b |
| [x] | 30 | Included / Excluded table → two-column checklist + optional extras | P4b |
| [x] | 31 | Info & policy accordions → know-before-you-go with climate chart + cancellation timeline | P4b |
| [x] | 32 | Auth split screens → distinct photo per page, quotes, social + magic link, demo autofill, OTP, onboarding | P5b |
| [x] | 33 | 404 page → editorial 404 + 500, maintenance, coming soon, offline | P5b |
| [ ] | 34 | User profile card + menu inside the marketing layout → dedicated account shell, tier card, mobile tabs | P6a |
| [ ] | 35 | User stat cards → next-trip countdown hero + readiness checklist + stat tiles | P6a |
| [ ] | 36 | Recent bookings table → trip cards with status, payment progress, next action | P6a |
| [ ] | 37 | Booking status stepper → boarding-pass summary + timestamped timeline | P6a |
| [x] | 38 | Saved cards grid → wallet with card visuals, default / expiry, add-card preview | P6b |
| [x] | 39 | Notification preferences → notification centre + matrix with Push and quiet hours | P6b |
| [x] | 40 | Profile form → Profile + Security (2FA, sessions) + Preferences + Privacy | P6b |
| [x] | 41 | Referral card → rewards hub | P6b |
| [x] | 42 | Admin KPI cards → KPIs with sparkline, period compare, drill-down | P7a |
| [x] | 43 | Weekly revenue chart → revenue & bookings combo, range tabs, previous-period ghost | P7a |
| [x] | 44 | Report mini-cards → action center | P7a |
| [x] | 45 | Booking funnel (wrong math) → correct conversion funnel with drop-offs | P7a |
| [x] | 46 | Booking target bars → departures seat-fill list + occupancy heatmap | P7a |
| [x] | 47 | Social media overview → channel performance | P7a |
| [x] | 48 | Top destinations by revenue → bubble map + ranked list | P7a |
| [x] | 49 | Dashboard package table → top tours table with occupancy | P7a |
| [ ] | 50 | Bookings month calendar → Month / Week / Timeline calendar with drag reschedule + Kanban board | P7b |
| [ ] | 51 | Create / Edit booking forms → wizard with live summary; diff review before save | P7b |
| [ ] | 52 | Booking detail → tabs + activity timeline + communication log + documents | P7b |
| [ ] | 53 | Customers list / profile → CRM with timeline, segments builder, tags, LTV, GDPR tools | P7d |
| [ ] | 54 | Create package form → tour builder wizard | P7c |
| [ ] | 55 | Destinations table → table + map + editor with climate data | P7c |
| [ ] | 56 | Package details card list → tour overview analytics page | P7c |
| [ ] | 57 | Coupons table / card view → promotions with rules-engine builder, ticket preview, performance | P7e |
| [ ] | 58 | Transactions table → ledger + refunds queue + supplier payouts + finance reports | P7e |
| [ ] | 59 | Create invoice / invoice view → invoice builder with live A4 preview, PDF, send, mark paid | P7e |
| [ ] | 60 | Store information → General + Branding (live preview) + Localization (Jalali) + Booking rules | P7g |
| [ ] | 61 | Members → team with invites, roles, last active, 2FA status | P7g |
| [ ] | 62 | Roles & permissions matrix → granular actions matrix, duplicate role, risk warnings | P7g |
| [ ] | 63 | Email templates preview → visual block editor with variables, EN / FA, device preview, send test | P7g |
| [ ] | 64 | Reviews & ratings table → moderation queue with sentiment, replies, feature toggle | P7d |
| [ ] | 65 | "Menu level" demo + docs link → removed; Demo Navigator + `/design-system` + `docs/` | P7g |
| [x] | 66 | Floating heartbeat "Buy Now" → removed; the "Get Karvan" link lives only in the Demo Navigator | P3 |
| [x] | DT | **Shared DataTable** (multi-sort, faceted filters, global search, column visibility / pinning / resizing, selection + floating bulk bar, saved views, density, CSV export, sticky header, virtualization > 200 rows, row actions, side peek, keyboard navigation, URL state, skeleton / empty / error, card mode < 768 px) | P7a |

Row 66 is the one row `docs/PHASES.md` does not list; it is placed in P3 with the Demo Navigator (DECISIONS).

---

## Coverage map: where each brief section lives

| Brief § | What | Phase(s) |
|---|---|---|
| 0 | Ground rules (service layer, bilingual, photography, no dead ends, matrix, original design, verify, PLAN) | all; §0.1 P2a, §0.3 P2b, §0.4 P8 `qa:links`, §0.8 this file |
| 1 | Reference audit and what is wrong with it | the floor and the don'ts for every phase; checked in P8 §15 sweep |
| 2 | Brand | P1 (logo, icons, motifs, favicons), P3 (footer story), P4d (About), P5b (OG image) |
| 3 | Stack | P0 `docs/STACK.md`, P1 installs |
| 4 | Architecture, mock persistence, relative dates, currency, Demo Navigator, route map | P1 (skeleton), P2a (persistence, dates, currency), P3 (Navigator), registry P0 |
| 5 | Design system | P1 (tokens, presets, type, shape, layout, motion, states, `/design-system`) |
| 6 | Photography and media | P2b; app mockup P4a → P8 |
| 7 | Global components | P3 |
| 8.1 | Home | P4a |
| 8.2–8.3 | Tours listing and detail | P4b |
| 8.4–8.9 | Destinations, styles, deals, plan, compare, track | P4c |
| 8.10–8.14 | Journal, about, contact, help, gift cards, partners, careers, legal, credits, sitemap | P4d |
| 8.15 | Checkout | P5a |
| 8.16–8.17 | Auth and system pages | P5b |
| 9 | My Karvan | P6a (shell, 9.1–9.3), P6b (9.4–9.11) |
| 10.1, 10.3 | Console shell and dashboard | P7a |
| 10.4–10.5 | Bookings, departures | P7b |
| 10.6 | Leads | P7f |
| 10.7–10.8 | Tours, destinations, extras, stays | P7c |
| 10.9–10.11 | Customers, reviews, support | P7d |
| 10.12 | Suppliers, guides, agents | P7f |
| 10.13–10.14 | Marketing, finance | P7e |
| 10.15 | Content | P7f |
| 10.16–10.17 | Reports, settings | P7g |
| 11 | Mock data | P2a (+ photo ids P2b) |
| 12 | Upgrade matrix + DataTable | rows by phase as listed above; DataTable P7a |
| 13 | i18n and RTL | P1 plumbing; every phase writes its strings in both locales; P8 RTL pass |
| 14 | Accessibility, performance, SEO | every phase on its routes; P8 passes and Lighthouse |
| 15 | Anti-patterns | every phase; P8 sweep |
| 16 | Execution plan, QA scripts | P0 registry, P8 scripts; each phase runs QA on its own routes |
| 17 | Deliverables | P8 |

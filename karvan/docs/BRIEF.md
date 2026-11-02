# KARVAN — Build Brief for a World-Class Travel & Tour Operator Template

> **From the Persian _kārvān_ (کاروان) — the word that gave the world "caravan".**
> Tagline: **"Journeys, beautifully orchestrated."**

You are a senior product designer + staff front-end engineer. Build **Karvan**: a complete, premium, sellable **Next.js template for travel agencies and tour operators** — a public booking website, a traveler account area, and an operations admin console — that looks like it was designed by a top studio in late 2026 and feels faster and more alive than anything currently on template marketplaces.

Read this entire file before writing any code. It is the single source of truth. When something is not specified, choose the option a world-class product team would ship, and record the decision in `docs/DECISIONS.md`.

---

## 0. Ground rules (read twice)

1. **Front-end template with mock data**, but **backend-ready**: every screen reads/writes through a typed service layer (`src/lib/api/*`) backed by an in-memory seeded mock database. Swapping to a real API must mean replacing adapters, not rewriting components.
2. **Bilingual from day one: English (LTR, default) + Persian/Farsi (RTL)**, architected so Arabic can be added by dropping in a messages file. RTL is not an afterthought: every component is built with logical properties (`ms-*`, `me-*`, `ps-*`, `start-*`, `end-*`, `text-start`), mirrored icons where directional, and verified in both directions.
3. **Real photography everywhere a travel product needs it** — heroes, destinations, packages, galleries, itinerary days, hotels, blog covers, auth screens, empty-state backdrops. Images are **downloaded from the internet into the repo** by a script (see §6), optimized, credited, and visually verified by you. No grey boxes, no `placeholder.svg`, no hot-linking at runtime.
4. **No dead ends.** Every link resolves to a real page. Every button does something (opens a dialog, mutates mock state, shows a toast, navigates). No `href="#"`. No "Coming soon" stubs except the dedicated Coming-Soon system page.
5. **Every component in the reference template must come back upgraded** — more useful, more beautiful, more delightful (see the upgrade matrix in §12). Matching the reference is failure; surpassing it is the job.
6. **Original design.** Use the reference only as an inventory of features. Do not copy its layout, colors, copy, or imagery.
7. **Verify visually.** You must screenshot your own work (Playwright) and look at the screenshots before declaring any phase done (see §16).
8. Keep a living `PLAN.md` checklist of every route and component in this brief; tick items as you finish them so work can resume across sessions.

---

## 1. What we audited (the reference we must beat)

The reference is an older shadcn/Next.js travel template ("Tourix"). Its full inventory — use it as the **minimum** feature floor:

### 1.1 Public site (reference)
- **Home**: two-row header; hero with headline + a single search input + 2 promo tiles (Weekend Getaways / Top Deals) + 3 country chips; a world-map backdrop with a 3-image collage; "Popular Destinations" grid (8 cards, continent tabs: All/Asia/Europe/Africa/Americas/Oceania, "from $X" price); "Highly Recommended Packages" masonry of 6 photos (no info visible until hover); "Special Offers & Coupons" (2 coupon cards with copy-code); testimonials (two infinite marquee rows); FAQ (2-column accordion, 10 Qs); "Your Next Adventure Starts Here" app-download banner with phone mock; footer.
- **Tour packages listing**: left filter panel (location search, All/Premium segmented, rating range, price range slider, duration chips 1–2/3–4/5–6/7–9/9–11/12+ days, theme chips Beach/Adventure/Cultural/Honeymoon/Wildlife), 3-column card grid (image, theme badge, rating + review count, title, location, duration, price/person, "View Details"), "Premium" gradient-border variant, sort select, grid/list toggle, numbered pagination.
- **Package detail**: 4-photo gallery; theme badge, title, location, rating; "8 Days / 7 Nights · 8-stop itinerary"; 3 feature tiles (Transfers/Stay/Meals); Trip Information bullets; Itinerary (Accordion View / Summary View toggle, Download PDF, Day 1…N); sticky booking form (name, email, phone with country, travel date, travelers max 30, special requests, price × travelers, "Proceed to Checkout"); Reviews carousel; Included/Excluded table; Important Information accordion (Passport & Visa, Packing, Health & Safety, Currency, Customs, Connectivity); Policies accordion (Confirmation, Refund, Cancellation, Payment).
- **Auth**: Login, Register, Forgot password, Reset password, Two-factor (6-digit OTP), Verify email — all split-screen (photo collage + form) with Google/Facebook buttons.
- **System**: Error page / 404 (beach photo + giant "404").
- **Header utilities**: global search with command palette (⌘K), language + currency modal (huge language list), "App" button, "Recently Viewed", notifications popover (4 items), theme customizer (preset, font, light/dark/system, radius), dark-mode toggle, avatar menu.

### 1.2 Traveler area (reference) — 7 pages
Overview (4 stat cards, Recent Bookings table, Recent Transactions table), My Bookings (2 booking cards with Cancel/Track/Review), My Favourites (empty state), Booking Status (5-step vertical timeline), Transactions & Cards (saved cards grid + history table), Notifications (preferences matrix Email/SMS/WhatsApp), Profile (avatar, personal info, password with strength checklist). Left profile card + menu + "Share joy & get rewarded" referral card.

### 1.3 Admin (reference) — 24 routes
- **Dashboard**: 4 KPI cards, "Travelers 42.4k" illustrated card, Weekly Revenue area chart, Report mini-cards (revenue/refunds/net profit), Monthly Booking Funnel, Booking Target bar chart, Social Media Overview, Top Destinations by Revenue (flags), package table with filters.
- **Bookings**: month calendar with mini-calendar and category toggles; Create / Detail / Edit booking (trip overview, travelers table, notes, customer card, price breakdown with coupon, payment method).
- **Customers**: list (KPIs, filters, import/export) and profile (account details, bookings, transactions, edit/delete/deactivate).
- **Tour Packages**: list (KPIs, filters, table), Create (upload, basics, pricing, rich-text description, itinerary "Add Day", inclusions/exclusions, premium + publish toggles), Destinations table, Package Details card list.
- **Commerce**: Coupons & Promotions (KPIs, table/card view, featured toggle), Transactions ledger, Create Invoice, Invoice view (download/print).
- **Settings**: Profile, Store Information (company, localization, social links), Members (invite), Roles & Permissions (5 roles × resources matrix), Email Templates (template picker + live HTML preview), Reviews & Ratings moderation.
- Misc: multi-level menu demo, documentation link, "Visit Website" card.

### 1.4 What is wrong with the reference (do NOT repeat)
- **Identity**: generic corporate blue on white with random pastel accents; no brand story; typography is plain; every section is "pill label → centered H2 → grey subtitle → grid", repeated monotonously; alternating white/grey bands.
- **Header**: two stacked bars wasting ~125px; the main nav exposes template internals ("Pages", "User Pages", "Admin") instead of a travel IA; on mobile an entire row is spent on an "Admin" button; search is a tiny input disconnected from trip search.
- **Footer**: two thin link columns, dead `#` links (Terms, Privacy), four social icons, a decorative outlined wordmark — no newsletter, contact, addresses, licenses/trust, payment methods, currency/language, app links, destinations SEO links.
- **Hero search**: one text field. No dates, no travelers, no trip style, no flexible dates.
- **Recommended packages**: images only — price, duration, rating are hidden.
- **Detail page**: no availability or departure dates, no price per date, no traveler types (adult/child/infant), no room/single supplement, no add-ons, no map/route, no hotel info, no guide, no Q&A, no similar tours, no section nav; "Proceed to Checkout" leads nowhere (there is no checkout).
- **Missing public pages**: checkout, confirmation, destinations index/detail, deals, custom-trip request, contact, blog/journal, help center, legal pages, gift cards, compare. "About Us" is an **empty placeholder rendered inside the admin shell**.
- **Traveler area** is rendered inside the marketing header + a giant app banner + footer; it is table-centric instead of trip-centric (no countdown, documents, e-tickets, checklist, payments schedule, co-travelers, messages, rewards).
- **Admin** lacks departures/inventory, availability & seasonal pricing, leads/custom-trip pipeline, CRM timeline, suppliers & guides, refunds, reports, CMS, support inbox, audit log, integrations; includes an irrelevant "Social Media Overview"; funnel percentages don't add up; demo data contradicts itself (rating "1.0" with 214 reviews, copy leaking "Sign in to Shadcn Studio", "30 days free trial" SaaS copy on a travel register page, "Thank you for registering!" on the login page, hard-coded expiry dates).
- A floating heartbeat "Buy Now" button overlaps content on every page.

---

## 2. Brand: Karvan

- **Name**: Karvan. Wordmark set in the display serif (see §5), with a custom monogram: a stylised **"K" formed by a route line with a waypoint dot**, drawn as an original SVG (`src/components/brand/logo.tsx`, variants: full, mark, mono, inverted). Generate favicon set, `apple-touch-icon`, maskable PWA icons, and a dynamic OG image via `next/og` (route title + hero photo + logo).
- **Story** (use on About + footer): the ancient caravans that crossed Persia and the Silk Road moved people, culture and wonder between worlds. Karvan carries that spirit: expert-designed journeys, handled end-to-end.
- **Voice**: warm, confident, specific, never salesy. Short sentences. Concrete details ("sunrise at Kinkaku-ji before the crowds") over adjectives ("amazing destinations"). No exclamation marks in UI copy except celebrations.
- **Signature motifs** (use tastefully, never all at once):
  - **Route lines**: dashed great-circle arcs with an animated traveling dot (SVG `stroke-dashoffset`), used in hero, section dividers, itinerary maps, loaders.
  - **Passport stamps**: circular/rectangular ink-stamp badges (rotated −6°…+8°, subtle texture) for achievements, visited countries, "Best seller", "New".
  - **Boarding-pass / ticket shapes** with perforation notches for coupons, e-tickets, vouchers, gift cards.
  - **Topographic contour texture** and fine film grain at 2–4% opacity on large color fields.
  - A very subtle **girih (Persian geometric) pattern** used only in the footer band and the 404 page.
- **Demo company**: "Karvan Journeys Ltd." — fictional address, phone, license numbers. Partner/press logos must be **fictional wordmarks you design** (no real brands).

---

## 3. Tech stack (verify versions before installing)

Before scaffolding, run `npm view <pkg> version` for each core package and use the **latest stable** releases (as of late 2026: Next.js 16.x, React 19.x, Tailwind CSS v4.x, shadcn/ui with **Base UI** primitives — the shadcn default since July 2026). Never use canary/beta. Record the exact versions in `docs/STACK.md`.

| Concern | Choice |
|---|---|
| Framework | **Next.js 16 App Router**, React 19, TypeScript `strict`, Turbopack, React Compiler on, typed routes, Cache Components where it helps |
| Package manager | pnpm |
| Styling | **Tailwind CSS v4** (CSS-first `@theme`, OKLCH tokens), `tailwind-merge`, `cva` |
| UI primitives | **shadcn/ui (Base UI)** — install every component you use via the CLI, then restyle to the Karvan tokens. Extend, don't fork blindly |
| Motion | `motion` (`motion/react`), CSS scroll-driven animations, View Transitions API for route/card→detail transitions (progressive enhancement) |
| Smooth scroll | `lenis` on marketing pages only, disabled with `prefers-reduced-motion` |
| Icons | `lucide-react` (UI) + a small set of custom duotone SVG travel icons you draw (`src/components/icons/travel/*`) |
| Forms | `react-hook-form` + `zod` (v4) + `@hookform/resolvers`; `react-phone-number-input` |
| Tables | `@tanstack/react-table` v8 + `@tanstack/react-virtual` |
| Data | `@tanstack/react-query` over the mock service layer (simulated latency 150–600 ms, random but seeded errors toggle for demoing error states) |
| URL state | `nuqs` (filters, sort, pagination, tabs, view modes are always in the URL) |
| Client state | `zustand` with `persist` (wishlist, compare tray, recently viewed, booking draft, currency, UI prefs) |
| i18n | `next-intl` with `[locale]` segment: `en` (default), `fa` (RTL). Arabic-ready |
| Dates | `date-fns` + `date-fns-jalali`; `react-day-picker` v9 (Gregorian for `en`, **Persian/Jalali calendar for `fa`**) |
| Charts | shadcn Charts (Recharts) — custom tooltips, gradients, tabular numbers |
| Maps | `maplibre-gl` + `react-map-gl/maplibre` with **OpenFreeMap** keyless vector tiles (style URL in env, swappable for MapTiler/Mapbox) |
| Globe | `cobe` (WebGL globe) for hero / destinations explorer |
| Carousels | `embla-carousel-react` (+ autoplay, class-names, wheel gestures) |
| Lightbox | `yet-another-react-lightbox` (zoom, thumbnails, captions, video) |
| Command palette | `cmdk` |
| Drawers / toasts | `vaul`, `sonner` |
| Drag & drop | `@dnd-kit/core` + `@dnd-kit/sortable` (itinerary builder, kanban, calendar reschedule) |
| Rich text | `@tiptap/react` (package descriptions, blog editor, email templates) |
| Uploads | `react-dropzone` (mock upload with progress) |
| PDF | `@react-pdf/renderer` (itinerary, invoice, e-ticket voucher) |
| QR | `qrcode.react` (e-tickets, check-in, referral) |
| Avatars | `@dicebear/core` + `@dicebear/collection` (generated locally — no real people's faces for fake testimonials/customers) |
| Flags | `flag-icons` (local SVG) |
| Confetti | `canvas-confetti` (booking success, coupon copied, tier up) |
| Images | `sharp` (build-time optimization script), `next/image` with blur placeholders |
| Mock data | `@faker-js/faker` with a fixed seed + hand-written hero content |
| Quality | ESLint (flat config) or Biome, Prettier (tailwind plugin), Playwright, `@axe-core/playwright`, `knip` |

---

## 4. Architecture

```
src/
  app/
    [locale]/
      (site)/            # marketing + booking: shared SiteHeader/SiteFooter
      (checkout)/        # focused checkout layout (minimal header, no footer links)
      (auth)/            # split-screen auth layout
      (account)/account/ # traveler app shell (own sidebar/topbar, NO marketing footer)
      (admin)/admin/     # ops console shell
      (system)/          # maintenance, coming-soon, offline
      not-found.tsx, error.tsx, global-error.tsx, loading.tsx
    api/                 # optional route handlers that proxy the mock layer (og images, ics, pdf)
  components/
    ui/                  # shadcn primitives (restyled)
    brand/ icons/ motion/
    site/  booking/  account/  admin/  charts/  maps/  data-table/  forms/  media/  feedback/
  features/              # feature folders: tours, destinations, checkout, bookings, crm, finance, cms ...
  lib/
    api/                 # typed services: tours.ts, bookings.ts ... each with mockAdapter + httpAdapter stub
    mock/                # seeded db, generators, fixtures (hero content), relative-date helpers
    schemas/             # zod schemas = single source for types (z.infer)
    i18n/ currency/ format/ seo/ pdf/ ai/
  stores/                # zustand stores
  styles/                # globals.css (@theme tokens), themes/*.css presets
messages/ en.json fa.json
public/images/**         # downloaded + optimized photography (see §6)
scripts/ images/ qa/ seed/
docs/ STACK.md DECISIONS.md CUSTOMIZATION.md IMAGES.md CREDITS.md
```

- **Server Components by default**; client components only where interactivity is needed. Streaming with `loading.tsx` + Suspense skeletons that match final layout (no layout shift).
- **Every list page**: loading skeleton, empty state (illustrated, with a primary action), error state (retry), and "no results for filters" state (with "clear filters" + suggestions).
- **Mock persistence**: mutations update the in-memory db and persist to `localStorage` so a buyer can click through a full booking → see it in the traveler area → see it in the admin. Provide a "Reset demo data" action in the demo navigator.
- **Relative demo dates**: all dates are generated relative to "today" so the demo never looks stale (departures in the next 12 months, bookings over the past 18 months).
- **Currency**: prices stored in USD minor units; display currency switchable (USD, EUR, GBP, AED, TRY, IRT) via a mock rates table; `fa` defaults to IRT with Persian digits.
- **Demo Navigator** (fixes the reference's leaking "Pages / User Pages / Admin" nav): a discreet floating pill (bottom-start) shown only when `NEXT_PUBLIC_DEMO_MODE=true`, opening a sheet that lists every route grouped (Site, Booking, Auth, Account, Admin, System), plus role switcher (Guest / Traveler / Admin), theme preset, locale, and "Reset demo data". The real header stays a clean travel IA.

### 4.1 Route map (all must exist)

**Site** — `/` · `/tours` · `/tours/[slug]` · `/destinations` · `/destinations/[slug]` · `/travel-styles/[slug]` (Adventure, Cultural, Beach, Honeymoon, Wildlife, Family, Wellness, Luxury) · `/deals` · `/plan-a-trip` (custom trip + AI planner) · `/compare` · `/track-booking` · `/journal` · `/journal/[slug]` · `/about` · `/contact` · `/help` · `/help/[category]/[article]` · `/gift-cards` · `/partners` (become an agent/affiliate) · `/careers` · `/legal/terms` · `/legal/privacy` · `/legal/cookies` · `/legal/booking-conditions` · `/credits` (image credits) · `/sitemap` (human sitemap)

**Booking** — `/checkout` (multi-step: `?step=travelers|extras|payment|review`) · `/checkout/success/[ref]` · `/checkout/failed`

**Auth** — `/login` · `/register` · `/forgot-password` · `/reset-password` · `/verify-email` · `/two-factor` · `/magic-link` (passwordless / OTP) · `/onboarding` (travel preferences, 3 steps)

**Account** (`/account`) — overview · `trips` · `trips/[ref]` · `wishlist` · `wishlist/[collection]` · `payments` · `rewards` · `reviews` · `travelers` · `messages` · `messages/[thread]` · `notifications` · `settings/profile` · `settings/security` · `settings/preferences` · `settings/privacy`

**Admin** (`/admin`) — see §10.2 for the full list (~65 routes)

**System** — `not-found` · `error` · `/maintenance` · `/coming-soon` · `/offline` (PWA fallback)

---

## 5. Design system — "Silk Road Modern"

Direction: **editorial travel magazine meets precise modern software.** Warm sand neutrals, Persian turquoise, saffron gold. Big confident serif headlines, crisp sans UI, generous whitespace, cinematic photography, tactile details (grain, stamps, tickets), and fluid motion. Think the polish of Linear/Vercel in the console and the emotion of a premium travel magazine on the site.

### 5.1 Color tokens
Define all tokens in `src/styles/globals.css` with Tailwind v4 `@theme`, written in **OKLCH** (convert from the hex anchors below; keep hex in comments). Use semantic names only in components (`bg-primary`, `text-muted-foreground`), never raw hex.

**Light — preset "Firouzeh" (default)**

| Token | Hex anchor | Use |
|---|---|---|
| `background` | `#FBF8F3` (sand-50) | page background |
| `card` / `popover` | `#FFFFFF` | surfaces |
| `muted` | `#F3EEE5` (sand-100) | subtle fills, table headers |
| `foreground` | `#0E1A22` (ink) | text |
| `muted-foreground` | `#5B6670` | secondary text (≥4.5:1 on background) |
| `border` / `input` | `#E6DED1` | hairlines |
| `primary` | `#0B7A75` (Firouzeh / Persian turquoise, deep) | primary actions, links, focus |
| `primary-foreground` | `#FFFFFF` | |
| `primary-soft` | `#E3F4F2` | tinted backgrounds, selected states |
| `accent` | `#F2A33A` (Saffron) | highlights, stars, "best seller", secondary CTA |
| `accent-foreground` | `#1C1206` | |
| `highlight` | `#E0473C` (Pomegranate) | deals, discounts, urgency (sparingly) |
| `lapis` | `#3B4FB8` (Lapis lazuli) | info, 3rd chart series |
| `success` / `warning` / `destructive` / `info` | `#1E9E6A` / `#D97706` / `#D83A34` / `#2F6FDE` | status |
| `night` | `#0B1620` | dark bands: footer, app CTA, immersive sections |
| `ring` | primary @ 40% | focus ring (2px + 2px offset, always visible on keyboard focus) |

**Dark — "Desert Night"**: background `#081118`, card `#0F1B24`, muted `#15232E`, foreground `#EEF2F1`, muted-foreground `#93A1AB`, border `#1F2F3B`, primary `#2BC4B8` (fg `#04211F`), accent `#F5B551`, highlight `#FF6B5E`. Photos get a 6% darkening overlay in dark mode; never pure black.

**Chart palette** (both modes, color-blind-checked): turquoise, saffron, lapis, pomegranate, sage `#7FA77A`, clay `#B07A4F`.

**Theme presets** for the customizer (each a CSS file overriding tokens, light + dark): **Firouzeh** (default), **Lapis & Gold**, **Sahara** (terracotta `#C2562B` + sand), **Fjord** (glacier blue + ice), **Jungle** (emerald + lime), **Noir Luxe** (near-black + champagne `#C8A75A`, for luxury operators). Switching presets must restyle charts, maps (marker colors), and illustrations too.

### 5.2 Typography
- **Display**: `Instrument Serif` (regular + italic) — hero and section headlines, large numbers on marketing pages. Use italic for one emphasized word per headline (e.g. "Journeys, *beautifully* orchestrated").
- **UI / body**: `Geist` (variable).
- **Mono**: `Geist Mono` — booking refs, coupon codes, invoice numbers, tabular figures.
- **Persian**: `Vazirmatn` (variable) for all `fa` text; headlines at 800–900 weight with tighter tracking, body 400–500, line-height +10% vs Latin. Persian digits in `fa`.
- Load with `next/font` (self-hosted, `display: swap`, subsets). Fluid scale with `clamp()`: display-2xl `clamp(3.25rem, 6.5vw, 7rem)`, display-xl, h1…h6, body-lg/md/sm, caption, overline (uppercase, +0.12em tracking). `font-variant-numeric: tabular-nums` for prices, stats, tables. `text-wrap: balance` on headings, `pretty` on paragraphs.

### 5.3 Shape, depth, texture
- Radius: base `14px`; cards `20px`; media `24px`; inputs/buttons `12px`; chips/pills full. Nested radius rule: inner = outer − padding.
- Elevation tokens `shadow-xs…xl`: layered soft shadows tinted with ink at low alpha; hover lifts cards by 2–4px with shadow growth.
- **Liquid glass** surfaces (header over hero, search console, floating map controls, media captions): `backdrop-blur-xl` + saturate 160% + 1px inner highlight + hairline border + subtle noise; solid fallback when `backdrop-filter` unsupported or contrast fails.
- Grain overlay utility (`.grain`) and topographic SVG background utility (`.topo`) at 2–4% opacity.
- Ticket shape utility (CSS mask with perforation notches) used by coupons, e-tickets, gift cards, boarding-pass style booking refs.

### 5.4 Layout
- Marketing container max `1320px`, 12-column grid, gutters 24/32px; section rhythm 112–144px desktop / 64–80px mobile. Full-bleed media sections break the grid deliberately.
- **Vary section compositions** — never two consecutive sections with the same "badge → centered title → grid" pattern. Mix: full-bleed cinematic, bento grids, split editorial, horizontal scroll rails, sticky scrollytelling, map-led sections.
- Console layouts: fluid width, 8px base spacing, compact/comfortable density toggle.
- Breakpoints: 360, 390, 640, 768, 1024, 1280, 1536. Mobile-first; touch targets ≥ 44px.

### 5.5 Motion
- Durations 150 / 250 / 400 / 700 ms; easing `cubic-bezier(0.2, 0.8, 0.2, 1)`; springs for drag/press (`stiffness 400, damping 30`).
- Signature moments: hero headline word-by-word reveal; route-line draw-on in hero and itinerary map; card → detail **shared-element** image transition (View Transitions); price ticker roll when currency/travelers change; heart "pop" with particle burst on save; coupon "tear-off" on copy; confetti on booking success; number count-ups on stats when in view; parallax ≤ 8% on hero media.
- Scroll reveals: fade + 12px rise, stagger 50ms, once. No animation loops competing for attention (max one ambient loop per viewport).
- Full `prefers-reduced-motion` support: replace movement with opacity, disable Lenis/parallax/marquee autoplay.

### 5.6 Component states (every interactive component)
default · hover · focus-visible · active/pressed · selected · disabled · loading (inline spinner/skeleton) · error · empty · success. Document them in the internal **`/design-system`** style-guide route (tokens, type scale, buttons, inputs, cards, badges, tables, charts, motion samples, RTL preview). This page is also a selling point — make it beautiful.

---

## 6. Photography & media pipeline (mandatory)

All imagery must be **real photography downloaded from the internet into the repository**, optimized at build time, credited, and **visually verified by you**.

### 6.1 Manifest
Create `scripts/images/manifest.ts` listing every image slot: `id`, `category`, `query` (specific, e.g. `"Fushimi Inari torii gates Kyoto morning"` not `"Japan"`), `fallbackQueries[]`, `orientation`, `minWidth`, `focalPoint` (for mobile crops), `alt` (en + fa). Minimum coverage:

| Category | Count | Notes |
|---|---|---|
| Home hero | 6 | cinematic, golden-hour, wide; one per hero slide + mobile-portrait crop |
| Destinations | 30 × 6 = 180 | 1 cover + 5 gallery each (landmark, street/culture, food, nature, aerial) — pool reused by packages & itinerary days |
| Travel styles | 8 | Adventure, Cultural, Beach, Honeymoon, Wildlife, Family, Wellness, Luxury |
| Hotels / stays | 24 | exteriors, rooms, pools, riads, ryokans, safari lodges |
| Activities / add-ons | 20 | diving, balloon ride, cooking class, safari drive, spa, transfers |
| Journal (blog) | 18 | covers + inline images |
| Auth screens | 6 | one distinct image per auth page |
| About / company | 6 | travel planning team at work, map table, guides in field (no identifiable close-up faces) |
| Deals / promo banners | 8 | seasonal (winter alps, summer islands, autumn Kyoto, spring tulips…) |
| Empty states & system pages | 6 | 404 desert dunes, maintenance compass/map, offline lighthouse… |
| Hero video (optional) | 1–2 | ≤ 8 MB, 1080p, muted loop + poster frame |

**Destinations (30, across 6 regions)** — include: Kyoto, Tokyo, Bali, Ha Long Bay, Maldives, Rajasthan (Jaipur), Kerala · Santorini, Amalfi Coast, Paris, Swiss Alps (Interlaken & Zermatt), Iceland, Norwegian Fjords, Istanbul, Cappadocia · Dubai, Isfahan, Shiraz, Yazd, Petra, Marrakech, Cairo & Giza · Maasai Mara, Cape Town, Zanzibar · Machu Picchu & Cusco, Patagonia, New York, Banff · Queenstown, Sydney. (Iranian destinations add relevance for the Persian locale.) Geography, coordinates, best months, currency, language and timezone must be **accurate**.

### 6.2 Fetch script — `pnpm images:fetch`
`scripts/images/fetch.ts` tries providers in order, per slot, until it gets enough good candidates:
1. **Unsplash API** (`UNSPLASH_ACCESS_KEY`) — `search/photos`, `orientation`, `content_filter=high`; call each photo's `download_location` endpoint as Unsplash's API guidelines require.
2. **Pexels API** (`PEXELS_API_KEY`) — photos and videos search.
3. **Openverse API** (no key) — `https://api.openverse.org/v1/images/?q=…&license_type=commercial,modification&size=large`.
4. **Wikimedia Commons API** (no key) — for specific landmarks; accept only CC0 / PD / CC BY / CC BY-SA and record attribution.

Put keys in `.env.local` (document in `.env.example`). If no provider works (no network / no keys), **stop and tell the user exactly which free keys to add** — never silently fall back to placeholders.

Store raw downloads in `.cache/images-raw/` (git-ignored). Write the chosen candidate per slot into `scripts/images/images.lock.json` for reproducible re-runs.

### 6.3 Selection & verification (you must look)
- Reject: watermarks, text overlays, collages, heavy HDR/over-saturation, wrong location, visible brand logos, identifiable close-up faces, low resolution (< 1600px, heroes < 2400px), anything unsafe.
- Keep a consistent **warm, natural, golden-hour grade**; ensure variety (no two covers that look alike; mix aerial / eye-level / detail).
- Generate labeled **contact sheets** (`pnpm images:sheets` → `.cache/contact-sheets/*.jpg`, 6×5 grids with slot ids) and **open and inspect every sheet yourself**. Replace mismatches by refining the query or taking the next candidate. Repeat until every slot is correct.

### 6.4 Processing — `pnpm images:build`
`sharp` → `public/images/<category>/<id>.{avif,webp}` (heroes max 2400w, others max 1600w, quality ~70), strip EXIF, compute `blurDataURL` (16px) + dominant color + dimensions into `src/lib/mock/image-meta.json`. A `<KarvanImage>` wrapper over `next/image` applies blur placeholder, correct `sizes`, focal-point `object-position`, dominant-color background while loading, and optional caption/credit overlay. Total image budget < 80 MB.

### 6.5 Credits & licensing
Auto-generate `docs/CREDITS.md` and the `/credits` page (photographer, source, license, link). README must state demo photos are for preview only. Provide `pnpm images:placeholders` to swap every photo for elegant branded placeholders (blurred gradient + route-line motif) for the distributable package; `pnpm images:restore` to undo.

### 6.6 Non-photo visuals
- **People avatars** (testimonials, customers, staff): DiceBear generated locally (a consistent, tasteful style), never real people's photos attached to fake names.
- **Empty-state & feature illustrations**: original SVG line-art in brand colors that you draw in code (suitcase, compass, passport, map pin, boarding pass, tent, camel caravan).
- **App mockup**: render real screenshots of the Karvan account pages at mobile size with Playwright and place them inside a device frame you build in CSS/SVG.
- **Flags**: `flag-icons`. **Card brands**: a payment-icons set for the checkout only.

---

## 7. Global site components

### 7.1 Header — single, smart, beautiful (replaces the reference's two-bar header)
- **One row, 72px** (64px when scrolled). Over the home hero it is **transparent liquid glass with white text**; after 40px scroll it morphs (animated) into a solid `background/80` blurred bar with hairline border and shadow. Hides on scroll-down, reveals on scroll-up (not on desktop pages with sticky subnav).
- Optional **announcement bar** above (dismissible, persisted): "Autumn in Kyoto — up to 20% off departures in Nov" with countdown, rotating messages.
- Left: Karvan logo. Center: primary nav — **Destinations ▾ · Tours ▾ · Travel Styles ▾ · Deals · Plan a Trip · Journal**.
- **Mega menus** (hover-intent with 120ms delay + click + keyboard arrows; animated height/opacity; one shared animated viewport):
  - *Destinations*: region tabs (Asia, Europe, Middle East & North Africa, Africa, Americas, Oceania) → 6–8 destination tiles with photo, name, "from" price, tour count; right column: "Trending now" list + a mini map or globe card + "View all destinations".
  - *Tours*: columns by duration (Weekend, 1 week, 2+ weeks), by budget, by group type (Small group, Private, Family) + a featured tour card with photo, rating and price + "Last-minute departures" list.
  - *Travel Styles*: 8 photo cards with icon + one-line description.
- Right utilities: **search trigger** (opens command palette with trip search), **currency & language** switcher (compact popover: flag + code; searchable; recent; shows Jalali/Gregorian calendar note for `fa`), **wishlist** (heart with count badge, popover preview), **compare** (count, opens tray), **Get the app** (popover with QR + store badges), **notifications** (only when signed in), **account** (avatar menu: My trips, Wishlist, Rewards tier chip, Settings, Admin console (if role), Sign out) or **Sign in** + primary **"Plan my trip"** button.
- **Mobile**: logo + search icon + menu button. Menu opens a full-height sheet with large type nav, accordion submenus with photos, quick links, currency/language, sign in, and contact/WhatsApp. **Bottom tab bar** on mobile for signed-in users (Explore, Trips, Wishlist, Messages, Account).

### 7.2 Hero Trip Search Console (replaces the single input)
A glass "console" with tabs **Tours · Experiences · Custom trip**:
- **Where to** — combobox with recent searches, popular destinations (photo thumbnails), regions, "Anywhere" and "Surprise me", keyboard navigation, highlight matches, mini map preview of the selected place.
- **When** — date-range picker (2 months side by side desktop, full-screen sheet mobile) with **flexible options**: exact dates, ±1/2/3 days, or "a month" chip picker (Jan…Dec), weekend/1 week/2 weeks length; prices or availability dots under dates; Jalali calendar in `fa`.
- **Travelers** — stepper for adults, children (with ages), infants; rooms; "Traveling with pets/accessibility needs" toggles.
- **Style & budget** (expandable) — travel style chips, budget range slider with histogram.
- Primary search button (morphs to compact pill in sticky header after scroll). Search writes to URL and navigates to `/tours`.

### 7.3 Command palette (⌘K / Ctrl K, `/` to focus)
Sections: Destinations, Tours, Travel styles, Help articles, Pages, Actions (switch currency, toggle theme, change language, open recently viewed). Shows thumbnails and prices, recent searches, keyboard hints, and "Ask Karvan AI" as the last row (opens concierge with the query).

### 7.4 Karvan AI Concierge (2026-grade, UI with mock brain)
Floating button (bottom-end) → side panel chat. Suggested prompts ("10 days in Japan in April under $3k", "Honeymoon with beaches and culture"). Mock streaming responses (typewriter) that render **rich blocks**: tour cards carousel, a draft day-by-day plan, a comparison table, quick-reply chips, "Turn into custom trip request" CTA. Interface in `src/lib/ai/` with a `MockAIProvider` so a real LLM can be plugged in later. Clearly labeled as AI; never blocks the UI.

### 7.5 Footer (replaces the reference's thin footer)
A rich, **night-colored** footer with girih texture and a route-line motif:
1. **Pre-footer CTA band**: "Not sure where to go? Talk to a travel designer" — photo of a planner's desk, two CTAs (Plan a trip / Book a call) + WhatsApp + phone, average response time.
2. **Newsletter**: inline email form with interests chips (Deals, Inspiration, New tours), double-opt-in success state, privacy note.
3. **Link grid (5 columns)**: Destinations (top 8 + all), Travel styles, Company (About, Careers, Press, Partners, Gift cards), Support (Help center, Track booking, Contact, Booking conditions, Travel insurance), Account (Sign in, My trips, Wishlist, Rewards).
4. **Contact & trust**: office address with mini map link, phone, email, hours; license/membership badges (fictional: "Licensed Tour Operator No. TO-2041", "Member — Global Association of Travel Designers"), secure payment note, rating summary ("4.9/5 from 12,480 reviews").
5. **App row**: App Store / Google Play badges + QR code.
6. **Bottom bar**: © year Karvan Journeys Ltd., legal links (Terms, Privacy, Cookies, Booking conditions, Sitemap), currency + language switchers, social icons (Instagram, YouTube, TikTok, X, Pinterest, WhatsApp) with hover tooltips, back-to-top.
All links real. Responsive: accordions on mobile.

### 7.6 Other global pieces
Recently viewed rail (persisted, shown on home/listing/detail and in palette) · Compare tray (up to 3 tours, slides up from bottom) · Wishlist with collections · Cookie consent (granular, privacy-first defaults) · Toasts (sonner, branded) · Back-to-top (appears after 2 screens, shows scroll progress ring) · Route progress bar · Offline banner · Skip-to-content link.

---

## 8. Public pages (spec per page)

### 8.1 Home `/`
1. **Hero** — full-bleed cinematic media (video with poster, or 5-image crossfade with slow Ken Burns), dark gradient scrim, headline in display serif ("Journeys, *beautifully* orchestrated" / fa equivalent), sub-copy, **Trip Search Console** (§7.2), trust row (rating stars + review count, "Licensed operator", "Flexible booking"), slide indicators that double as destination labels, an animated route line connecting two hero cities, scroll cue.
2. **Quick discovery strip** — horizontally scrollable chips with icons: travel styles + "Under $1,000", "Last minute", "Small groups", "Visa-free for you".
3. **Deals bento** — 1 large + 3 small tiles (Weekend Getaways, Early-bird 2027, Honeymoon offers, Last-minute), each with photo, discount stamp, countdown or "ends in" chip, price "from".
4. **Destination explorer** — split: left an interactive **3D globe** (cobe) or MapLibre map with markers per destination (hover → card preview, click → fly to); right a region tab bar + destination cards (photo, name, country flag, tours count, "from" price, best months chips). Mobile: tabs + horizontal rail.
5. **Trending tours** — smart rail with tabs (Trending, Best sellers, New, Last minute), **Tour Cards v2** (see §12) showing image carousel on hover, rating, duration, group size, next departure, price with strikethrough, save + compare.
6. **Why Karvan** — editorial split with large photo + 4 value props with custom icons and count-up stats (12k+ travelers, 4.9 rating, 140 local experts, 24/7 support).
7. **How it works** — 4-step horizontal scrollytelling (Choose → Customize → Book securely → Travel with support) with a route line that draws as you scroll.
8. **Travel styles** — 8 tall photo cards in a horizontal scroll with snap, hover reveals description + tour count.
9. **Signature experience** — immersive full-bleed section for one featured tour (parallax image, day highlights, CTA).
10. **Offers & coupons** — **ticket-shaped coupon cards** (perforation, stub with code, tear-off animation + confetti on copy, terms tooltip, expiry relative date, "applies to" chips).
11. **Testimonials** — rating summary (overall, breakdown bars, "verified traveler" badges), masonry wall mixing text reviews, **photo reviews**, and short video-review cards (poster + play), filter chips by destination; marquee only as an optional variant.
12. **From the Journal** — 1 feature + 3 articles (cover, category, read time, author avatar).
13. **FAQ** — searchable, categorized (Booking, Payments, Visas, Changes & Cancellation, On the trip) accordion + "Still need help?" contact card.
14. **App CTA** — night band, device mock with real screenshots, QR, store badges, feature bullets (offline itinerary, live updates, e-tickets).
15. **Press / partners** — fictional wordmarks marquee.

### 8.2 Tours listing `/tours`
- Header area with result count, breadcrumb, active filter chips (removable, "Clear all"), sort (Recommended, Price ↑↓, Rating, Duration, Soonest departure, Most popular), view toggle **Grid / List / Map split**.
- **Filters** (desktop sticky sidebar, mobile bottom sheet with "Show 42 tours" button): destination (multi-select with search, grouped by region), dates/departure month, duration range + quick presets (Weekend 1–2, 3–4, 5–6, 7–9, 10–13, 14+ days), price range **with histogram**, travel style, group type (small group/private/family), activity level (1–5 with icons), rating, accommodation level, inclusions (flights, meals, guide), language of guide, deals only, Signature (premium) only, instant confirmation, free cancellation. Counts next to options; URL-synced (nuqs).
- **Map split view**: list left, MapLibre right with clustered price markers; hovering a card highlights its marker and vice versa; "Search as I move the map".
- Infinite scroll with "Load more" fallback and page count; skeletons; "no results" with suggestions; **saved search / price alert** CTA; recently viewed rail; compare tray integration; quick-view dialog (gallery + key facts + book).

### 8.3 Tour detail `/tours/[slug]` (the money page — make it exceptional)
- **Gallery**: 1 large + 4 grid, "Show all 24 photos" → fullscreen lightbox (zoom, thumbnails, captions, video tab, map tab). Mobile: swipe carousel with counter. Save, share (copy link, WhatsApp, email), compare buttons overlay.
- **Sticky section nav** (Overview · Itinerary · Dates & prices · Stays · Inclusions · Reviews · FAQs · Policies) with scrollspy.
- **Overview**: title, location with flag, rating + review count (anchor), badges (Best seller, Small group, Free cancellation), key facts grid with icons (duration, group size, age range, activity level meter, guide language, start/end city, accommodation, meals), highlights list with photos, "Trip designer's note" with avatar.
- **Interactive itinerary**: left day timeline (Day cards with photo, title, meals icons, overnight stay, activities, optional extras), right **map with the route line** connecting day stops (animated draw), synced to scroll/selection. Toggles: Timeline / Compact summary. **Download itinerary PDF** (generated with @react-pdf/renderer, branded).
- **Dates & prices**: month tabs with a **departures table** (date range, status Guaranteed/Few seats/Sold out/Waitlist, seats left bar, price per person with deal strikethrough, "Select" button); price calendar heatmap alternative view.
- **Stays**: hotel cards per night range (photos, stars, room type, amenities).
- **What's included / not included**: two-column checklist with icons + "Optional extras" list with prices.
- **Reviews**: summary (score, distribution bars, category scores: Guide, Accommodation, Value, Itinerary), filters (rating, traveler type, with photos, language), sort, review cards with photos, "helpful" votes, operator replies, pagination; AI "What travelers say" summary chips.
- **Q&A**: questions from travelers with answers, "Ask a question" dialog.
- **Know before you go**: visa, health, currency, weather by month chart, packing list, local customs, connectivity & emergency contacts (accordion with icons).
- **Policies**: confirmation, deposit & payment schedule, cancellation tiers as a visual timeline (e.g., >60 days 90% refund…), changes, insurance.
- **Similar tours** rail + "Travelers also viewed" + recently viewed.
- **Booking widget** (sticky right column on desktop; sticky bottom bar on mobile that opens a sheet): selected departure (or date picker with availability), travelers by type (adult/child/infant with age rules), rooms & single-supplement, add-ons (insurance, transfers, upgrades), coupon field, **live price breakdown** (base × travelers, discounts, taxes, total, deposit due today vs balance later), currency switch, "Reserve now — pay deposit" primary + "Ask a travel designer" secondary, trust notes (secure payment, free cancellation until date), urgency only from data (seats left), WhatsApp button. Validation and disabled states for sold-out dates.

### 8.4 Destinations `/destinations` and `/destinations/[slug]`
- Index: region filter, search, map/globe, cards with best months and from-price, "Where to go by month" picker.
- Detail: cinematic hero with destination name in huge serif; quick facts (currency, language, timezone, visa note, flight time from user's city), **best time to visit** monthly climate chart (temp + rainfall) with crowd level; highlights gallery; tours in this destination (filters inline); local experiences; neighborhood/region map; guides from the Journal; FAQs; related destinations.

### 8.5 Travel styles `/travel-styles/[slug]`
Editorial landing per style: hero, what to expect, curated tours, destinations that fit, testimonials filtered to style, FAQ.

### 8.6 Deals `/deals`
Deal categories (Last minute, Early bird, Seasonal, Flash), countdown timers, coupon wallet (ticket cards), deal tour grid with discount stamps, newsletter "Deal alerts".

### 8.7 Plan a trip `/plan-a-trip`
Multi-step **custom trip request wizard** (destinations → dates/flexibility → travelers → style & pace → budget → accommodation level → interests → contact) with a live **summary card** and a progress route line; alternative "Plan with AI" tab that turns a prompt into a draft itinerary (mock) which can be submitted as a request. Success screen with expected response time and travel-designer card.

### 8.8 Compare `/compare`
Side-by-side for up to 3 tours: photos, price, duration, rating, group size, inclusions (✓/✗), itinerary highlights, next departures; highlight differences toggle; "Book" per column.

### 8.9 Track booking `/track-booking`
Booking ref + last name/email form → status page: boarding-pass style summary, status timeline (Requested → Confirmed → Deposit paid → Documents ready → Balance paid → Pre-trip briefing → Trip ready → Completed), next action, documents to download, contact coordinator.

### 8.10 Journal `/journal`, `/journal/[slug]`
Magazine index (featured story, categories, search, tags, author filter, pagination). Article: reading progress bar, hero image, author, read time, table of contents, rich typography (pull quotes, image galleries, embedded map, tour cards inline), share, related posts, newsletter CTA.

### 8.11 About `/about` (the reference left this empty — make it one of the best pages)
Story hero ("From kārvān to Karvan"), mission and values, timeline of milestones (route-line timeline), stats count-ups, "Meet our travel designers" grid (DiceBear avatars, specialties, languages), on-the-ground partners map, sustainability commitments, press quotes, awards (fictional), careers CTA.

### 8.12 Contact `/contact`
Contact options cards (call, WhatsApp, email, live chat, book a video call with time-slot picker), form with topic select and booking ref field, office locations with map and hours, FAQ shortcut, response-time indicator.

### 8.13 Help center `/help`
Search-first hero, category cards, popular articles, article page with breadcrumb, TOC, "Was this helpful?" feedback, related articles, contact fallback.

### 8.14 Gift cards, Partners, Careers, Legal, Credits, Sitemap
- Gift cards: design picker (ticket-shaped cards), amount chips/custom, message, delivery date, live preview, checkout.
- Partners: benefits, commission tiers table, application form.
- Careers: culture, open roles list with filters, role detail drawer.
- Legal pages: long-form typography with sticky TOC, last-updated date, print button.
- Credits: photo credits grid. Sitemap: human-readable list of all routes.

### 8.15 Checkout `/checkout` (did not exist in the reference)
Focused layout (logo, step indicator, secure badge, help link; no distractions). Persistent **order summary** (tour photo, dates, travelers, add-ons, coupon, price breakdown, deposit vs balance, cancellation-policy summary, hold timer "Your seats are held for 14:59").
1. **Travelers** — lead traveler (prefilled if signed in) + each traveler (title, name as in passport, gender, DOB, nationality, passport no. + expiry with warnings if < 6 months after return, dietary/accessibility), "Save to my travelers" checkbox, pick from saved travelers.
2. **Extras** — insurance tiers (comparison cards), airport transfers, room upgrades, pre/post-tour nights, activities — each with photo and price; live total update.
3. **Payment** — choose **deposit or full payment**; methods: card (beautiful mock card form with live card preview flip, brand detection), PayPal, Apple Pay / Google Pay buttons (mock), bank transfer (shows instructions), **USDT (TRC-20)** crypto option (QR + address + countdown, mock), "Pay in 3 installments" schedule preview; billing address; promo/gift card; terms acceptance.
4. **Review** — everything editable inline, final confirmation.
- **Success `/checkout/success/[ref]`**: confetti, boarding-pass style confirmation with **QR**, booking ref (mono), next steps checklist, add to calendar (.ics), download voucher/invoice PDF, share trip, create account prompt for guests, upsell rail.
- **Failed `/checkout/failed`**: reason, retry, alternative methods, contact support.
- The resulting booking must appear in `/account/trips` and `/admin/bookings` (shared mock db).

### 8.16 Auth (split-screen, distinct photo + quote per page, correct copy)
- Layout: left 55% full-bleed photo with caption location chip + rotating traveler quote + Karvan logo; right form panel with a "← Back to site" link at the top. Mobile: photo becomes a short header.
- **Login**: email/password, show/hide, remember me, Google / Apple / Facebook buttons, "Email me a sign-in link" (→ `/magic-link`), demo-credentials helper chip (Traveler / Admin) that autofills.
- **Register**: name, email, password with strength meter + rules checklist, country, marketing opt-in, terms; social sign-up; success → verify email.
- **Forgot / Reset password**, **Verify email** (resend with cooldown timer, open-mail-app buttons), **Two-factor** (6-digit OTP inputs with paste support, auto-submit, "use recovery code", "trust this device"), **Magic link / OTP**, **Onboarding** (3 steps: travel interests, typical budget & pace, home airport + currency/language → personalized home).
- All validation with zod; inline errors; loading states; success toasts; no SaaS copy ("free trial").

### 8.17 System pages
- **404**: desert dunes photo, huge serif "404", copy "This road leads nowhere — yet", search box, popular destinations chips, home button.
- **500 / error.tsx**: friendly message, retry, status link, error id (mono) to share with support.
- **Maintenance**: illustration + countdown + email notify form. **Coming soon**: launch countdown + newsletter. **Offline**: lighthouse illustration, cached itinerary link.

---

## 9. Traveler area — "My Karvan" `/account`

A real app shell — **not** wrapped in the marketing header/footer. Left sidebar (collapsible to icons; becomes bottom tab bar on mobile): Overview, My Trips, Wishlist, Payments, Rewards, Reviews, Travelers & Documents, Messages, Notifications, Settings. Top bar: search, currency/language, notifications, "Book a new trip" button, avatar menu. Sidebar footer: **tier card** (e.g., "Voyager · 2,340 pts · 660 to Nomad Elite" progress ring) and referral shortcut.

### 9.1 Overview
- **Next trip hero card**: destination photo, trip name, dates, **live countdown** (days/hours), weather forecast chips for the destination (mock), status pill, quick actions (View itinerary, Documents, Pay balance, Message coordinator).
- **Trip readiness checklist** with progress ring: passport valid ✓, visa applied, insurance added, balance paid (due date), documents uploaded, dietary info sent, packing list.
- Stats tiles with sparklines: trips taken, countries visited, nights traveled, reward points.
- **Passport stamps & travel map**: world map with visited countries filled + a grid of stylized stamps per completed trip.
- Recommendations rail ("Because you saved Kyoto…"), price-drop alerts from wishlist, recent activity feed, referral card ("Give $100, get $100").

### 9.2 My Trips `/account/trips`
Tabs: Upcoming · Past · Cancelled · Requests (custom trip requests with proposal status). Trip cards: photo, title, dates, travelers avatars, status, payment status bar (paid / balance), next action CTA. Filters, sort (soonest departure, recently booked, price) + search. Empty state with illustration + "Explore tours".

### 9.3 Trip detail `/account/trips/[ref]`
- Header: boarding-pass style summary (ref, route, dates, travelers, QR), status timeline (same steps as track-booking).
- Tabs: **Itinerary** (day timeline + map, hotel and meeting-point details, add to calendar per day), **Documents** (e-tickets with QR, vouchers, invoice, visa support letter, insurance policy — download PDF, offline-ready badge), **Travelers** (edit details, passport expiry warnings, add traveler with price change preview), **Payments** (schedule: deposit paid, balance due with countdown, "Pay now" → payment dialog, receipts, refunds), **Add-ons** (upsell extras), **Messages** (thread with assigned travel coordinator, attachments, typing indicator mock), **Manage** (change dates with fare difference calculator, request changes, **cancel flow** with refund calculator based on policy tiers + reason + confirmation).
- Post-trip: "Write a review" prompt with star categories and photo upload.

### 9.4 Wishlist `/account/wishlist`
Collections (boards) with cover mosaics ("Honeymoon ideas", "Japan 2027"), create/rename/share collection, move items, notes per item, **price-drop alerts** toggle, compare from wishlist, sort by price/date added.

### 9.5 Payments `/account/payments`
Saved methods (card visuals with brand, expiry warnings, set default, remove with confirm), add card dialog with live card preview, transaction history (TanStack table, filters, download receipt), invoices, refunds status tracker, gift-card & credit balance.

### 9.6 Rewards `/account/rewards`
Tier hero (Explorer → Voyager → Nomad Elite) with progress and benefits comparison, points history, ways to earn, redeem catalog (vouchers, upgrades), **referral** (unique link + QR, share buttons, invited friends list with statuses, rewards earned), gift cards owned.

### 9.7 Reviews `/account/reviews`
To-review list (completed trips) and published reviews (edit, delete, operator replies), review composer (overall + category stars, text with prompts, photos upload, traveler type, publish anonymously).

### 9.8 Travelers & Documents `/account/travelers`
Saved co-traveler profiles (family/friends): name, relationship, gender, DOB, nationality, passport number (masked), expiry with status chip, dietary/accessibility; document vault (passport scans, visas, vaccination) with expiry reminders.

### 9.9 Messages `/account/messages`
Inbox of threads (per booking + general support), unread states, search, thread view with attachments, quick replies, satisfaction rating when resolved.

### 9.10 Notifications `/account/notifications`
Notification center (All / Bookings / Payments / Deals / System, mark all read, grouped by day) + **preferences matrix** (rows: booking updates, payment reminders, price drops, trip tips, newsletters, security; columns: Email, SMS, WhatsApp, Push) with quiet hours.

### 9.11 Settings
- **Profile**: avatar upload with crop, personal info, home airport, bio.
- **Security**: password change with strength meter, **2FA setup** (QR + recovery codes), active sessions/devices list with sign-out, login history.
- **Preferences**: language, currency, calendar (Gregorian/Jalali), units, travel interests, dietary needs, seat/room preferences, marketing consent.
- **Privacy**: download my data, delete account (typed confirmation).

---

## 10. Operations console — "Karvan Ops" `/admin`

### 10.1 Shell
- **Sidebar** (collapsible to icon rail, resizable, remembers state; grouped with section labels; badges for counts like pending refunds; nested items animate open; keyboard navigable; search-in-menu field; workspace switcher at top: "Karvan Journeys — Istanbul office"; bottom: "View live site" card with site thumbnail, help, what's new, user card with role).
- **Top bar**: breadcrumbs, global search (⌘K across bookings/customers/tours/invoices with type filters and recent items), **Quick create** (+ menu: booking, tour, customer, coupon, invoice), date-range context picker (applies to analytics pages), notifications (tabs: All / Mentions / System; actionable items "Approve refund"), theme + locale + density toggles, avatar menu.
- **Keyboard shortcuts** dialog (`?`): `g d` dashboard, `g b` bookings, `c b` create booking, etc.
- Page header pattern: title, description, primary + secondary actions, optional tabs, last-updated + refresh. Consistent **DataTable** (see §12) across all list pages.
- RTL-perfect, dark mode first-class, responsive down to tablet (and usable on mobile with card layouts for tables).

### 10.2 Navigation & routes
**Overview** — `/admin` (dashboard), `/admin/reports` (analytics hub)

**Operations**
- `/admin/bookings` (list) · `/admin/bookings/calendar` · `/admin/bookings/board` (kanban by status) · `/admin/bookings/new` · `/admin/bookings/[ref]` · `/admin/bookings/[ref]/edit`
- `/admin/departures` (inventory list) · `/admin/departures/calendar` (availability heatmap) · `/admin/departures/[id]` (manifest, rooming list, guide, transport)
- `/admin/leads` (custom-trip requests pipeline) · `/admin/leads/[id]` (with proposal builder)

**Catalog**
- `/admin/tours` · `/admin/tours/new` (builder wizard) · `/admin/tours/[id]` (overview + analytics) · `/admin/tours/[id]/edit`
- `/admin/destinations` · `/admin/destinations/[id]`
- `/admin/extras` (add-ons & experiences) · `/admin/stays` (hotels/properties)

**Customers**
- `/admin/customers` · `/admin/customers/[id]` · `/admin/customers/segments`
- `/admin/reviews` (moderation)
- `/admin/support` (inbox) · `/admin/support/[ticket]`

**Partners**
- `/admin/suppliers` (hotels, transport, activity providers) · `/admin/suppliers/[id]`
- `/admin/guides` (guides & staff roster with availability calendar)
- `/admin/agents` (affiliates/agents & commissions)

**Marketing**
- `/admin/promotions` (coupons & campaigns) · `/admin/promotions/new` · `/admin/gift-cards` · `/admin/referrals` · `/admin/banners` (announcement bar + home deal tiles)

**Finance**
- `/admin/payments` (transactions ledger) · `/admin/refunds` (queue) · `/admin/invoices` · `/admin/invoices/new` · `/admin/invoices/[id]` · `/admin/payouts` (supplier payouts) · `/admin/finance/reports` (P&L by tour/departure)

**Content**
- `/admin/content/journal` · `/admin/content/journal/[id]` (editor) · `/admin/content/pages` · `/admin/content/faqs` · `/admin/content/media` (media library)

**Settings** (`/admin/settings/...`)
- `general` (company, contact, addresses, licenses) · `branding` (logo, theme preset, colors — live preview) · `localization` (languages, currencies & exchange rates, timezone, date format, Gregorian/Jalali) · `booking-rules` (deposit %, balance due days, hold timer, cancellation tiers editor, age bands) · `payments` (gateways: cards, PayPal, bank transfer, crypto — mock connect states) · `taxes` · `notifications` · `email-templates` (+ `[id]` visual editor) · `team` (members & invites) · `roles` (permissions matrix) · `integrations` (calendar, accounting, WhatsApp, analytics — cards with connect states) · `api` (API keys & webhooks with logs) · `audit-log` · `billing` (plan, usage, invoices) · `profile` · `security`

### 10.3 Dashboard `/admin` (replace the reference's widgets with ops-relevant ones)
Top: greeting + date-range picker + compare toggle (vs previous period) + "Export".
1. **KPI row** (6 cards): Gross bookings value, Net revenue, Bookings, Travelers, Avg. order value, Conversion rate — each with delta vs previous period, sparkline, tooltip with exact values, click-through to report.
2. **Revenue & bookings** combo chart (area revenue + bars bookings) with range tabs 7D/30D/90D/12M and previous-period ghost line.
3. **Departures this week** — list of upcoming departures with tour photo, date, guide avatar, **seat fill bar** (sold/capacity), payment completeness, status (Guaranteed/At risk), quick "Open manifest".
4. **Booking pipeline** — status donut (Pending, Confirmed, Deposit paid, Fully paid, Completed, Cancelled) + legend with counts.
5. **Conversion funnel** (correct math): Sessions → Tour views → Checkout started → Payment → Confirmed, with step conversion % and drop-off.
6. **Top destinations** — bubble map (MapLibre) + ranked list with flags, revenue, growth.
7. **Top tours** table (bookings, revenue, rating, occupancy %).
8. **Occupancy heatmap** (next 12 weeks × top tours).
9. **Action center** — pending refunds, unpaid balances due in 7 days, reviews awaiting moderation, leads with no reply > 24h, expiring passports on upcoming departures — each item actionable.
10. **Channel performance** (Direct, Organic, Paid, Agents, Referrals) — replaces "Social media overview".
11. **Recent activity feed** (who did what, with avatars) and **team on duty**.
Widgets: each card has menu (refresh, view report, hide), skeleton loading, empty/error states. Optional drag-to-rearrange layout persisted.

### 10.4 Bookings
- **List**: saved views as tabs (All, Needs action, Upcoming departures, Unpaid balance, Cancelled), faceted filters (status, payment status, tour, destination, departure date range, agent, channel), column visibility, density, row selection with bulk actions (send reminder, export, change status, assign), inline status chips, payment progress bar, traveler avatars, row click → **side peek drawer** with summary and quick actions, full page link.
- **Calendar**: Month / Week / **Timeline (resource rows = tours/departures)**; color by tour style; drag to reschedule with confirm; overflow "+3 more" popover; mini-calendar + filters sidebar (the reference had only month view).
- **Board**: kanban by status with drag-and-drop, column totals, WIP indicators.
- **Create booking** — multi-step wizard: customer (search existing / create inline) → tour & departure (availability shown) → travelers (by type) → extras → pricing (overrides, discounts, coupon, manual adjustment with reason) → payment (record deposit/full, method, send payment link) → review. Live summary panel.
- **Booking detail**: header with ref, status, quick actions (Send confirmation, Record payment, Refund, Cancel, Duplicate, Print); tabs: Overview (trip, customer, travelers, rooms), Payments (schedule, transactions, refunds), Documents (generate voucher/invoice/e-tickets), Communication (email/WhatsApp log + composer with templates), **Activity timeline** (audit of every change), Notes (internal, @mentions).
- **Edit**: same form as create with diff summary before save.

### 10.5 Departures & availability (missing in reference)
Departures list per tour with capacity, sold, held, waitlist, guaranteed threshold, guide, price overrides; availability calendar heatmap; bulk-create departures (recurrence rule: every Monday Apr–Oct); seasonal pricing; blackout dates; **departure manifest** page: traveler list with passport/dietary/medical flags, rooming list generator, transport assignment, export PDF/CSV, message all travelers.

### 10.6 Leads / custom trip requests (missing in reference)
Pipeline kanban (New → Contacted → Proposal sent → Negotiation → Won / Lost) with values and age; lead detail: request summary, conversation, **proposal builder** (assemble days from tour/itinerary blocks via drag-and-drop, price calculator with margin, send as branded PDF/web proposal), convert to booking.

### 10.7 Tours (catalog)
- **List**: table/grid toggle, KPIs (total, published, draft, premium), filters, bulk publish/unpublish, duplicate, quick edit price; row/card actions: view, edit, view on live site, publish/unpublish, duplicate, archive.
- **Tour builder wizard** (autosave drafts, step validation, side preview):
  1. Basics (name, slug, destinations multi-select, style, group type, activity level, languages, start/end city, max travelers per booking, Signature flag)
  2. Media (drag-drop gallery with reorder, set cover, focal point picker, alt text EN/FA, video URL)
  3. **Itinerary builder** — drag-and-drop day cards; per day: title, description (rich text), stops with map pin picker, meals, overnight stay (link to Stays), activities and optional extras, image from gallery; map preview drawing the route; templates & duplicate day
  4. Pricing — base price per person, traveler-type rules (child/infant %), single supplement, tour-level discount %, group discounts, seasonal price bands, deposit rule, currency preview
  5. Departures — create dates/recurrence, capacity, guaranteed threshold
  6. Inclusions/exclusions, Know-before-you-go, Policies (pick from templates)
  7. SEO & sharing (meta title/description with counters, OG preview card, schema preview)
  8. Review & publish (checklist of missing items, preview on site in new tab, schedule publish)
- **Tour overview page**: performance (views, conversion, revenue, occupancy, rating trend), upcoming departures, recent bookings, reviews.

### 10.8 Destinations, Extras, Stays
Destinations table + map with editor (hero, gallery, facts, best-time climate data, visa notes, SEO). Extras catalog (insurance, transfers, activities) with pricing rules. Stays/properties directory with photos, rating, contracts, room types.

### 10.9 Customers (CRM)
- List: KPIs (total, new this month, repeat rate, avg LTV), filters (tier, country, tags, last trip, spend), segments tabs, import (CSV with column mapping preview) / export.
- **Customer profile**: header (DiceBear avatar, name, tier, tags, contact buttons), tabs: Overview (LTV, trips, next trip, preferences, documents status), Trips, Payments, **Timeline** (bookings, emails, calls, notes, reviews), Notes, Documents; actions: email, WhatsApp, create booking, add note, merge duplicates, deactivate, GDPR export/delete.
- **Segments builder**: rule-based (e.g., "visited Japan AND spend > $5k AND last trip > 12 months") with live count.

### 10.10 Reviews moderation
Queue with filters, rating distribution, sentiment chips, approve/reject/feature, reply as operator (with templates), flag reasons, show on tour page toggle.

### 10.11 Support inbox
Three-pane inbox (filters/folders · thread list · conversation), assignment, priority, SLA timers, canned responses, booking context sidebar, internal notes, statuses.

### 10.12 Suppliers, Guides, Agents
Supplier directory (type, location, rating, contract dates, payment terms) and detail (contacts, rates, linked tours, documents, payouts). Guides roster with skills/languages, availability calendar, assignments, ratings. Agents/affiliates with commission tiers, referred bookings, payout status.

### 10.13 Marketing
- **Promotions**: list (table/cards), KPIs (active, redemptions, revenue influenced), **coupon builder** (code generator, % / fixed / free extra, min spend, eligible tours/destinations/styles, date window, usage limits per customer/total, stackability, first-booking only, channel), preview as ticket card, performance chart, and a "Feature on homepage" toggle (max 4, drag to order) that feeds the home Offers section.
- Gift cards (issue, balance, history), Referrals program settings and leaderboard, Banners/announcement manager with scheduling and live preview.

### 10.14 Finance
Transactions ledger (filters, status, method, currency, export), **Refunds queue** (approve/reject with policy calculator and notes), Invoices (list, **create** — start from a booking/transaction search that prefills billed-to and line items, or from blank — with line items, taxes, discounts, due date, notes, live A4 preview; **view** with Download PDF / Print / Send / Mark paid; payment status watermark), Supplier payouts, Finance reports (revenue by tour/departure/destination, margins, outstanding balances aging).

### 10.15 Content
Journal list + editor (Tiptap with image blocks, galleries, tour embeds, SEO panel, schedule), Pages, FAQs manager (drag reorder, categories), Media library (grid, filters, search, details panel with alt texts/credits, usage).

### 10.16 Reports hub `/admin/reports`
Tabs: Sales, Bookings, Occupancy, Destinations, Customers (cohort retention heatmap, repeat rate, LTV), Marketing (channel attribution, coupon ROI), Operations (on-time docs, support SLA). Every chart exportable (CSV/PNG), date-range + compare, saved reports.

### 10.17 Settings highlights
- **Roles & permissions**: role cards (Admin, Manager, Sales agent, Operations, Support, Finance, Content editor) + matrix of resources × actions (view/create/edit/delete/export/approve) with toggles, "duplicate role", member counts, warnings for risky permissions.
- **Email templates**: list (booking confirmation, payment reminder, balance due, pre-trip info, review request, cancellation, password reset, welcome) + **visual editor** with blocks, variables picker (`{{traveler.first_name}}`), desktop/mobile preview, EN/FA versions, send test, Active/Inactive toggle per template with KPIs (total / active / inactive).
- **Audit log**: filterable table of who changed what, with diff viewer.
- **Branding**: live theme preview of site + console as tokens change.
- **General**: company profile (name, tagline, support email/phone, street address, city/state/ZIP, country, description), license numbers, social links (Instagram, Facebook, X, YouTube, TikTok, WhatsApp) that feed the site footer.
- **Localization**: default currency, timezone, language, date format (e.g. DD/MM/YYYY, MM/DD/YYYY, Jalali), first day of week.
- **Team**: KPIs (total, active, pending invites, suspended), invite dialog (email, role, personal message), statuses Active / Invited / Suspended, resend/revoke invite, last active, 2FA status.
- **Profile & Security (signed-in staff user)**: avatar, name, job title, phone, gender (optional), timezone, language, bio; password change with strength rules; 2FA; active sessions; Danger zone (delete account with typed confirmation).
- **Reviews moderation KPIs**: average rating, total, published, pending.

---

## 11. Mock data (realistic, consistent, alive)

Single seeded database in `src/lib/mock/` (faker seed fixed + hand-written hero content for the 12 flagship tours and all 30 destinations). Types come from zod schemas in `src/lib/schemas/`.

| Entity | Volume | Notes |
|---|---|---|
| Destination | 30 | accurate coords, country, region, currency, language, timezone, best months, monthly climate (temp/rain), visa note, 6 images |
| Tour | 48 | 12 flagship (fully written, real landmarks per day) + 36 generated; styles, durations 3–16 days, group types, activity level, languages, highlights, itinerary days with stops/coords/meals/stays, inclusions, policies, SEO |
| Departure | ~600 | next 12 months, capacity 8–24, sold/held/waitlist, seasonal price bands, status |
| Stay / Extra | 40 / 25 | hotels with room types; insurance tiers, transfers, activities |
| Customer / Traveler | 150 / 320 | tiers, LTV, tags, preferences, passports (masked) with some expiring soon |
| Booking | 320 | past 18 months + upcoming; every status; payment schedules; channels; agents |
| Payment / Refund / Invoice | 520 / 30 / 320 | methods incl. card, PayPal, bank, USDT; currencies |
| Review | 900 | distributed realistically (mostly 4–5★), category scores, photos, operator replies; **review counts and averages are computed, never typed by hand** |
| Coupon / Gift card | 30 / 40 | active/expired/scheduled, rules |
| Lead | 60 | pipeline stages with values |
| Supplier / Guide / Agent / Staff | 25 / 18 / 12 / 14 | roles mapped to permissions |
| Ticket & messages / Notifications | 80 / 200 | threads tied to bookings |
| Journal posts / Help articles / FAQs | 18 / 30 / 40 | real, useful travel writing (EN + FA) |
| Audit events | 1,000 | for activity feeds and audit log |

Rules: all dates relative to today; prices coherent with duration and destination; totals always equal the sum of line items; KPIs computed from data (no hard-coded "42.4k"); demo users: **Traveler** "Sara Ahmadi" (rich history: 6 past trips, 1 upcoming in ~23 days, wishlist, rewards) and **Admin** "Daniel Rezaei" (Owner role). No lorem ipsum anywhere. Persian content must be natural, fluent Persian (not word-for-word translation).

---

## 12. Component upgrade matrix (every reference component, upgraded)

| # | Reference component | Karvan upgrade |
|---|---|---|
| 1 | Two-row header exposing "Pages / User Pages / Admin" | Single-row liquid-glass header with mega menus, scroll morph, hide-on-scroll, mobile sheet + bottom tab bar; demo routes moved to the Demo Navigator |
| 2 | Small header search box | ⌘K command palette with thumbnails, prices, actions, recent items, "Ask Karvan AI" |
| 3 | Hero single search input | Trip Search Console: where (rich combobox) / when (flexible dates, month picker, Jalali) / who (traveler types, rooms) / style & budget |
| 4 | Two promo tiles | Deals bento with countdowns, discount stamps, from-prices |
| 5 | Three country chips | Quick-discovery chip rail (styles, budget, last-minute, visa-free) |
| 6 | Hero world map + 3-image collage | Cinematic video/crossfade hero with animated route line; 3D globe in destination explorer |
| 7 | Destination card | Destination Card v2: flag, best-months chips, tours count, from-price, hover parallax, save |
| 8 | Continent tabs | Region tabs with animated indicator synced to globe/map, animated layout reflow |
| 9 | Recommended masonry (no info) | Tour rails with tabs (Trending / Best sellers / New / Last minute) using Tour Card v2 |
| 10 | Listing package card | **Tour Card v2** (grid + list + compact variants): hover image carousel, badges as stamps, rating, duration, group size, next departure, seats-left (from data), price with deal, save (heart pop), compare, quick view |
| 11 | "Premium" gradient border | Signature tier: subtle animated gold sheen + "Signature" stamp |
| 12 | Coupon card | Ticket coupon: perforation, code stub, tear-off copy animation + confetti, terms tooltip, relative expiry, eligibility chips |
| 13 | Testimonial marquee | Review wall: rating summary + distribution, photo & video reviews, filters, verified badges |
| 14 | 2-column FAQ accordion | Searchable, categorized FAQ + "still need help" card |
| 15 | App download banner | Night band with device frame showing real app screenshots, QR, store badges |
| 16 | Thin footer with dead links | Six-part rich footer (§7.5), every link real |
| 17 | Giant language list modal | Compact searchable locale & currency popover with suggested/recent, flags, calendar note |
| 18 | "Recently viewed" button | Recently-viewed rail on key pages + palette section |
| 19 | Notifications popover | Grouped, tabbed, actionable notifications, mark-all-read, link to preferences |
| 20 | Theme customizer | 6 brand presets, Latin + Persian font choice, radius, density, light/dark/system, LTR/RTL preview, reset |
| 21 | Filters sidebar | Faceted filters with counts, price histogram, map split view, mobile sheet with live result count, saved searches |
| 22 | Sort + grid/list toggle | Sort + Grid/List/Map segmented control, URL-synced |
| 23 | Numbered pagination | Infinite scroll + "Load more" + position restore |
| 24 | 4-photo gallery | Gallery + lightbox (zoom, captions, video & map tabs) + shared-element transition from cards |
| 25 | Transfers/Stay/Meals tiles | Key-facts grid + activity-level meter |
| 26 | Trip information bullets | Highlights with photos + trip designer's note |
| 27 | Itinerary accordion + PDF | Day timeline synced with animated route map + real branded PDF |
| 28 | Booking form card | Booking widget: departures, traveler types, rooms, extras, coupon, live breakdown, deposit/balance, sticky mobile bar |
| 29 | Reviews carousel | Reviews module: category scores, filters, photos, operator replies, AI summary |
| 30 | Included/Excluded table | Two-column checklist + optional extras with prices |
| 31 | Info & policy accordions | Know-before-you-go with climate chart + visual cancellation-tier timeline |
| 32 | Auth split screens | Distinct photo per page, rotating quotes, social + magic link, demo autofill, correct copy, OTP paste/auto-submit, onboarding |
| 33 | 404 page | Editorial 404 with search and suggestions; + 500, maintenance, coming soon, offline |
| 34 | User profile card + menu inside marketing layout | Dedicated account app shell, tier card, mobile bottom tabs |
| 35 | User stat cards | Next-trip countdown hero + readiness checklist + stat tiles with sparklines |
| 36 | Recent bookings table | Trip cards with status & payment progress and next action |
| 37 | Booking status stepper | Boarding-pass summary + timestamped status timeline + next action |
| 38 | Saved cards grid | Wallet with realistic card visuals, default/expiry, add-card live preview |
| 39 | Notification preferences | Notification center + matrix with Push and quiet hours |
| 40 | Profile form | Profile + Security (2FA, sessions) + Preferences + Privacy |
| 41 | Referral card | Rewards hub: tiers, points, referral link + QR, gift cards |
| 42 | Admin KPI cards | KPI cards with sparkline, period compare, drill-down |
| 43 | Weekly revenue chart | Revenue & bookings combo chart, range tabs, previous-period ghost |
| 44 | Report mini-cards | Action center with actionable items |
| 45 | Booking funnel (wrong math) | Correct conversion funnel with drop-offs |
| 46 | Booking target bars | Departures seat-fill list + occupancy heatmap |
| 47 | Social media overview | Channel performance |
| 48 | Top destinations by revenue | Bubble map + ranked list |
| 49 | Dashboard package table | Top tours table with occupancy |
| 50 | Bookings month calendar | Month / Week / Timeline calendar with drag reschedule + Kanban board |
| 51 | Create/Edit booking forms | Booking wizard with live summary; diff review before save |
| 52 | Booking detail | Tabs + activity timeline + communication log + documents |
| 53 | Customers list/profile | CRM with timeline, segments builder, tags, LTV, GDPR tools |
| 54 | Create package form | Tour builder wizard: drag-drop itinerary + map + pricing rules + departures + SEO + publish checklist |
| 55 | Destinations table | Table + map + destination editor with climate data |
| 56 | Package details card list | Tour overview analytics page |
| 57 | Coupons table/card view | Promotions with rules-engine coupon builder, ticket preview, performance |
| 58 | Transactions table | Ledger + refunds queue + supplier payouts + finance reports |
| 59 | Create invoice / invoice view | Invoice builder with live A4 preview, PDF, send, mark paid |
| 60 | Store information | General + Branding (live preview) + Localization (Jalali) + Booking rules |
| 61 | Members | Team with invites, roles, last active, 2FA status |
| 62 | Roles & permissions matrix | Granular actions matrix, duplicate role, risk warnings |
| 63 | Email templates preview | Visual block editor with variables, EN/FA, device preview, send test |
| 64 | Reviews & ratings table | Moderation queue with sentiment, replies, feature toggle |
| 65 | "Menu level" demo + docs link | Removed → Demo Navigator + `/design-system` + `docs/` |
| 66 | Floating heartbeat "Buy Now" | Removed (purchase link lives only inside the Demo Navigator) |

**Shared DataTable** (used by every admin list): multi-sort, faceted filters, global search, column visibility/pinning/resizing, row selection + floating bulk-action bar, saved views, density toggle, CSV export, sticky header, virtualization for >200 rows, row actions menu, side-peek drawer, keyboard navigation, URL-synced state, skeleton/empty/error states, responsive card mode under 768px.

---

## 13. Internationalization & RTL
- Every string in `messages/en.json` and `messages/fa.json` (namespaced). Zero hard-coded UI text. `<html lang dir>` set per locale; fonts switch automatically.
- Formatting via `Intl` (numbers, currency, plural rules, relative time); Persian digits and Jalali dates in `fa`; user can override calendar in preferences.
- RTL details: logical CSS properties only; mirror directional icons (chevrons, arrows, "next"), keep media/play/brand icons unmirrored; Embla `direction: 'rtl'`; marquee/rails reverse; charts mirror the x-axis in RTL; drawers/sheets open from the logical side; toasts position mirrors; number inputs and codes (`TRV-…`, card numbers, phone) stay LTR inside RTL via `dir="ltr"` spans.
- Locale switcher preserves the current route and query.

## 14. Accessibility, performance, SEO
- **A11y**: WCAG 2.2 AA. Semantic landmarks, skip link, visible focus on everything, full keyboard support (menus, comboboxes, date pickers, drag-and-drop alternatives), focus trapping in dialogs, `aria-live` for price updates and toasts, form errors linked to fields, alt text for every image (EN/FA), charts with accessible summaries and a "view as table" toggle, color contrast checked for **every** theme preset in light and dark, `prefers-reduced-motion` and `prefers-contrast` respected.
- **Performance**: LCP < 2.0s (4G, mid-range mobile) on home, listing, detail; CLS < 0.05; INP < 200ms. Lazy-load maps, globe, charts, lightbox, editors, PDF, confetti via `next/dynamic`. Only the hero image is `priority`. Responsive `sizes` everywhere. Marketing first-load JS budget ≈ 180 KB gz. No layout shift from fonts (size-adjust) or images (dimensions + blur).
- **SEO**: per-route metadata, canonical, hreflang (en/fa), dynamic OG images, JSON-LD (Organization, WebSite + SearchAction, BreadcrumbList, TouristTrip + Offer + AggregateRating for tours, TouristDestination, Article, FAQPage), `sitemap.ts`, `robots.ts`, clean slugs, `noindex` for account/admin/checkout/auth. PWA manifest + offline page.

## 15. Anti-patterns (instant rejection)
- Generic blue SaaS look, default shadcn styling left untouched, Inter-everywhere blandness.
- Repeating the same section template down the page; centered-everything layouts.
- Grey placeholders, lorem ipsum, broken images, hot-linked images, AI-looking stock clichés.
- Dead links or `#`, buttons without behavior, demo/template wording inside the product UI ("Shadcn Studio", "free trial", "Menu Level").
- Hard-coded KPIs or dates that contradict the data; ratings that don't match review counts.
- Marketing header/footer inside the account or admin areas.
- Horizontal scroll on mobile, text over images without a scrim, low-contrast grey text, tiny touch targets.
- Animations that block interaction, loop endlessly, or ignore reduced motion.
- RTL treated as "flip the whole page with CSS transform".

---

## 16. Execution plan & self-verification

Work in phases. **At the end of every phase**: `pnpm typecheck && pnpm lint && pnpm build` must pass with zero errors; run the screenshot QA; open and review the screenshots; fix issues; update `PLAN.md`; commit (`feat(phase-N): …`).

- **Phase 0 — Plan**: read this brief; create `PLAN.md` (checklist of every route, component and widget in this file); verify package versions; create `src/config/routes.ts` — a single route registry that also powers the Demo Navigator, sitemap, and QA scripts.
- **Phase 1 — Foundation**: scaffold, tokens & 6 presets, fonts (Latin + Persian), dark mode, i18n + RTL, motion primitives, shadcn components restyled, brand logo/icons, `/design-system` page.
- **Phase 2 — Data & media**: zod schemas, seeded mock db, service layer + React Query hooks, currency/format utils; run the image pipeline (§6) end-to-end and **visually verify every contact sheet**.
- **Phase 3 — Global shell**: header + mega menus + mobile nav, search console, command palette, AI concierge, footer, demo navigator, cookie consent, toasts, back-to-top.
- **Phase 4 — Public site**: home, tours listing, tour detail, destinations, styles, deals, plan-a-trip, compare, track booking, journal, about, contact, help, gift cards, partners, careers, legal, credits, sitemap.
- **Phase 5 — Booking & auth**: checkout flow, success/failed, PDFs (itinerary, voucher, invoice), auth pages, onboarding, system pages.
- **Phase 6 — Traveler area**: all `/account` pages.
- **Phase 7 — Ops console**: shell, dashboard, then modules in this order: bookings → departures → tours builder → customers → finance → promotions → leads → reviews/support → suppliers/guides/agents → content → reports → settings. (If you can run sub-agents, parallelize independent modules after the shared DataTable, forms and charts are done.)
- **Phase 8 — Polish & QA**: motion pass, empty/loading/error states everywhere, RTL pass, dark-mode pass, accessibility pass, performance pass, docs, marketplace screenshots.

### QA scripts (create them)
- `pnpm qa:screens` — Playwright visits every route in the registry. Key pages (home, listing, detail, checkout, account overview, trip detail, admin dashboard, bookings, tour builder) at **390 / 768 / 1440** × **light / dark** × **en / fa**; all other routes at 1440-light-en and 390-dark-fa. Saves to `.cache/qa/` and builds labeled contact sheets. **You must open the sheets and fix** overflow, clipping, broken RTL, missing images, contrast, misalignment, awkward empty space, inconsistent spacing.
- `pnpm qa:a11y` — axe on every route: zero serious/critical violations.
- `pnpm qa:links` — crawl all routes: no 404s, no `href="#"`, no console errors.
- Lighthouse (mobile) on `/`, `/tours`, a tour detail: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.

## 17. Deliverables & definition of done
- All routes in §4.1 and §10.2 implemented, populated with mock data and real photography, in EN + FA, light + dark, mobile → desktop.
- Every row of the upgrade matrix (§12) implemented and checked off in `PLAN.md`.
- A full demo journey works end-to-end: search → tour detail → choose departure → checkout → success → booking visible in `/account/trips` and `/admin/bookings` → admin records balance payment → traveler sees updated payment status and documents.
- `README.md`: features overview, stack, quick start, scripts, env vars (image API keys, map style URL, demo mode), folder structure, customization guides (brand, colors/presets, fonts, locales, adding a language, replacing mock adapters with a real API, swapping images), deployment notes.
- `docs/`: STACK, DECISIONS, CUSTOMIZATION, IMAGES, CREDITS. `.env.example`. `CHANGELOG.md`.
- `marketing/screenshots/`: 16 polished 1440×900 shots (light + dark, EN + FA) generated by Playwright for the marketplace listing.
- Clean build, typecheck, lint; no console errors; QA scripts passing.

**Do not stop at "good enough". The bar is: a buyer opens the demo and immediately feels it is the most complete and most beautiful travel template they have ever seen. Begin with Phase 0.**

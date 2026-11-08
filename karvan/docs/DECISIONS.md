# Karvan — decisions

Every choice the brief left open, and every place where it contradicts itself or `docs/BUILD-RULES.md` /
`docs/PHASES.md`. Phase sessions add to this file; they don't ask product questions. The brief is `docs/BRIEF.md`,
which BUILD-RULES overrides where they differ. Written in P0, 2026-11-02.

## A. Already decided by BUILD-RULES and PHASES (listed so nobody reopens them)

- Free, MIT, "UpFork (upfork.dev)" 2026. §12 row 66's purchase link is a "Get Karvan" link inside the Demo Navigator only.
- One config: `src/config/site.ts` writes the product name; `links.get` = `NEXT_PUBLIC_LANDING_URL` or the UpFork product page.
- Marketing container **1520 px**, not §5.4's 1320 px. Consoles stay fluid.
- Photos: one stored format (WebP), Wikimedia first, ≤ 60 MB in git, no hero video (replaces §6.4's AVIF + WebP and < 80 MB, and §6.1's optional hero video).
- TypeScript `~6.0` (not `latest` 7.x). The full `qa:*` matrix runs in P8; each phase runs it on its own routes.
- All companies, people, partners and press are invented; the reference template's name never appears (§0.6).

## B. Ambiguous or contradictory in the brief, and the choice made

**B1. Thirty destinations, but thirty-one named (§6.1, §11).** The "include" list in §6.1 names 7 + 8 + 7 + 3 + 4 + 2 = 31
places across the six regions; the count says 30. *Choice:* ship all 31 named places (the list is a "must include" and
dropping a place the Persian audience asked for, such as Isfahan, Shiraz or Yazd, costs more than one extra card).
Every doc says "30 destinations" for short; the seed has 31. P2b's manifest then has 31 × 6 = 186 destination slots and
about 288 images in all (6 hero + 186 + 8 + 24 + 20 + 18 + 6 + 6 + 8 + 6): about 210 KB each inside the 60 MB budget, so
P2b tunes quality per category rather than uniformly.

**B2. Tour durations "3–16 days" (§11) against the "Weekend 1–2" preset (§8.2), the "Weekend Getaways" deal tile (§8.1)
and the "Weekend" column of the Tours mega menu (§7.1).** *Choice:* of the 36 generated tours, about six are 1–2 day
weekend tours; the other 42 stay within 3–16 days. The search console's *Experiences* tab (§7.2) lists these weekend
tours together with the `Extra` records of type activity, as a filtered view of `/tours` (no extra route).

**B3. "Server Components by default" (§4) against an in-memory mock db persisted in `localStorage` (§0.1, §4).** The
server cannot see `localStorage`. *Choice:* public catalogue pages (tours, destinations, journal, help) render on the
server from the **seed** (metadata, JSON-LD, SEO need that), then the client overlays the persisted changes (seats sold,
a new review) through React Query. Anything the visitor mutates (bookings, wishlist, collections, the traveler
account, every admin list and detail) is read on the client through the service layer. The services expose the same
typed API to both. P2a builds this split; P4b/P5a/P6/P7 follow it.

**B4. "Relative to today" dates (§4, §11) against persisted data.** If the seed is regenerated each day, a booking saved
yesterday keeps yesterday's absolute dates. *Choice:* the seed is rebuilt on every load from today's date; the persisted
overlay stores only what the visitor created or changed, keyed by id, with absolute ISO dates for those records only;
"Reset demo data" clears it. Seeded record ids are stable across days.

**B5. The conversion funnel and KPIs need traffic data that §11's entity list doesn't contain** (Sessions, Tour views,
Checkout started; conversion rate; channel performance). *Choice:* P2a adds a daily `metrics` series for 18 months
(sessions, tour views, checkouts started, by channel), generated to agree with the booking count and channel mix, so the
funnel's steps always decrease and the conversion rate is computed, never typed (§10.3, §11, §15).

**B6. Records whose admin list has no detail page in §10.2** (promotions, payments, refunds, gift cards, banners, payouts,
extras, stays, guides, agents, reviews, FAQs, pages, media, segments, team, roles …). *Choice:* the route list stays
exactly the brief's. Such a row opens the DataTable's **side-peek drawer** (§12 Shared DataTable) with an edit form;
the coupon builder at `/admin/promotions/new` also serves editing through `?edit=<id>`, and the invoice builder through
`/admin/invoices/new?from=<id>`. BUILD-RULES' "clickable rows" applies to rows whose record has a page.

**B7. Parent URLs the sidebars need but §4.1/§10.2 don't list**: `/account/settings` and `/admin/settings`. *Choice:*
registry entries of kind `redirect` to `/account/settings/profile` and `/admin/settings/general`. They are not counted
as pages.

**B8. Where the error and 404 screens live.** `not-found.tsx` and `error.tsx` can't be opened by URL. *Choice:* the
registry has `/404` (a real unknown URL; the crawler expects 404) and `/500`, a preview route that renders the
`error.tsx` UI without throwing, so the Demo Navigator and `qa:screens` can show it. P5b may rename `/500`.

**B9. Who builds `sitemap.xml` and `robots.txt`.** §14 requires them; `docs/PHASES.md` names neither. *Choice:* P4d, next
to the human `/sitemap` page, from `sitemapRoutes()` in the registry. The manifest and the OG route stay in P5b as
PHASES says.

**B10. §12 row 66 isn't in any phase row of `docs/PHASES.md`.** *Choice:* P3, with the Demo Navigator, where the "Get
Karvan" link lives.

**B11. The app mockup (§6.6) wants real screenshots of the account pages, which exist only after P6.** *Choice:* P4a builds
the device frame and draws the app screens in code (HTML), so the home page ships complete (BUILD-RULES: no placeholder
boxes); P8 replaces them with Playwright captures.

**B12. Hero: "video with poster, or 5-image crossfade" (§8.1) and "6 hero photos, one per slide + a mobile-portrait crop"
(§6.1).** *Choice:* five landscape slides crossfade with Ken Burns; the sixth photo is spare/alternate, and the portrait
crop comes from sharp using each slot's `focalPoint` rather than from a separate download.

**B13. Social links in the footer must be real (§7.5: "all links real") for a fictional company.** *Choice:* the icons
link to the public front page of each service (`https://www.instagram.com/`, …), listed in `site.ts` and editable in
`/admin/settings/general`. A made-up handle could belong to a real person. Phone numbers are `+1 555-01xx` (the
reserved fictional range) though the operator sits in Istanbul (§10.1), for the same reason.

**B14. Payment-method marks at checkout.** BUILD-RULES allows real brand marks for "card brands at checkout". *Choice:*
that covers Visa, Mastercard, Amex, PayPal, Apple Pay, Google Pay and USDT/TRON in the payment step only.

**B15. `noindex` (§14 lists account, admin, checkout, auth).** *Choice:* the registry also marks the system screens
(`/404`, `/500`, `/maintenance`, `/coming-soon`, `/offline`) and `/design-system` as `noindex`. `/track-booking` and
`/compare` stay indexable, as §14 is read literally.

**B16. Locale URLs.** *Choice:* `localePrefix: "as-needed"` — English has no prefix (`/tours`), Persian is under `/fa`
(`/fa/tours`). Clean primary-market URLs, `hreflang` alternates on both. `withLocale` and `splitLocale` in
`routes.ts` implement it; changing it later means changing those two functions and next-intl's routing config only.
Handlers (`sitemap.xml`, `robots.txt`, manifest, `/api/og`) are never prefixed.

**B17. Booking reference format.** §13 hints at `TRV-…`. *Choice:* `TRV-` + 6 uppercase letters/digits without 0, O, 1, I.

**B18. Roles.** The reference had 5 roles; §10.17 lists 7 (Admin, Manager, Sales agent, Operations, Support, Finance,
Content editor). *Choice:* 7. The demo admin "Daniel Rezaei" is Owner, shown as the Admin role with all permissions.

## C. Technical choices

**C1. Package versions** are in `docs/STACK.md` (16 departures from the brief or from `latest`, each with its reason).
The two that change how code is written: TanStack Table **9** instead of 8, and the Persian calendar from
`@daypicker/persian` instead of `react-day-picker/persian`.

**C2. React Compiler on, Cache Components off.** The compiler is on as the brief says; P1 measures `next build` with and
without it on this laptop and turns it off, recording why, only if builds become unusable. Cache Components stay off:
the data layer is a client-side mock, so there is little server data to cache, and the feature changes how dynamic APIs
and `loading.tsx` behave (see the 404-becomes-200 trap, BUILD-RULES). P8 may revisit it for static marketing shells.

**C3. ESLint 10 + Prettier, no Biome** (§3 allows either): `eslint-config-next` carries the Next and React rules.

**C4. Fonts come from npm** (`geist`, `@fontsource/instrument-serif`, `@fontsource-variable/vazirmatn`), not from
`next/font/google`, so a build never depends on reaching Google from this network. P1 chooses `next/font/local` or
Fontsource CSS and adds a `size-adjust` fallback.

**C5. Registry design (`src/config/routes.ts`).**
- 129 entries: 121 pages, 2 boundaries, 2 redirects, 4 handlers (route totals per group are in `PLAN.md`). The brief's
  "about 125" counts pages and the two error screens.
- `id` is dotted (`site.tours.detail`); `labelKey` is derived and flat (`routes.siteToursDetail`) so a parent label never
  collides with a child's in nested JSON. P1 creates the `routes` namespace in `messages/*.json`; P3 fills it for all 129.
- `example` must name every dynamic segment of its `path` (a compile-time check). Only values known before the seed exist
  are filled: `kyoto` and the eight travel-style slugs. P2a fills the rest; `qaTargets()` reports unresolved dynamic routes
  in `skipped` instead of dropping them.
- Key pages are the nine of §16: home, `/tours`, `/tours/[slug]`, `/checkout`, `/account`, `/account/trips/[ref]`,
  `/admin`, `/admin/bookings`, `/admin/tours/new`. Their screenshot variants are 390/768/1440/**1600** × light/dark ×
  en/fa = 16 (§16 asks for the first three widths; BUILD-RULES adds 1600). Every other route: 1440-light-en and
  390-dark-fa. Handlers get none.
- `access` (public / traveler / admin) drives the Demo Navigator's role switcher; Account and Admin are never `public`.

**C6. Ports and gitignore.** Karvan's `.gitignore` adds `.cache/`, `.env*` except `.env.example`, Playwright output and
`/AGENTS.md`; the repo root already ignores `build/`, `dist/`, `out/`, `.next/`, `next-env.d.ts`: no source folder may be
named `build`, `dist` or `out`. `packageManager` is pinned to the installed pnpm (12.8.1); `version` is `0.1.0`.

## P1. Foundation (written in P1, 2026-11-02)

**P1.1 URLs.** `localePrefix: "as-needed"` as B16 says: `/design-system` is English, `/fa/design-system` is Persian, `/en/design-system` redirects to the bare path. **No language detection and no locale cookie** (`localeDetection: false`, `localeCookie: false`): the URL alone decides the language, so a shared link means the same page for everyone, pages stay static, and search engines see one version per URL. The switcher (P3) moves between them and keeps the route and query. `src/lib/i18n/routing.ts` and `withLocale`/`splitLocale` in the registry implement the same rule. next-intl 4.14.9 works from `src/proxy.ts` with a default export of `createMiddleware(routing)`; the build lists it as `ƒ Proxy (Middleware)`.

**P1.2 Root layout.** `src/app/[locale]/layout.tsx` is the root layout and renders `<html lang dir>`. There is no `src/app/layout.tsx`. Unknown URLs reach `[locale]/[...rest]/page.tsx`, which calls `notFound()`, so they answer a real 404 in the right language (checked in the e2e test). `global-error.tsx` stays at `src/app/`, as Next requires, and is the one file with inline strings: no provider exists when it renders.

**P1.3 No `loading.tsx` above a leaf.** §4 lists one under `[locale]`, but a parent `loading.tsx` turns every `notFound()` below it into a 200 (Meridian 7.1). Each leaf route adds its own; a dynamic route checks its param in its own `layout.tsx`.

**P1.4 Theme without a cookie.** A small boot script in `<head>` (`themeBootScript` in `src/config/theme.ts`) reads localStorage and sets `.dark` and `data-preset` before the first paint; `src/stores/theme.ts` (zustand `persist`) owns the state and `ThemeSync` applies changes and follows the OS. No `next-themes` (L-ZG08), no cookie, so every page stays static. `<html>` carries `suppressHydrationWarning` for this reason only.

**P1.5 Scoped themes.** `.light`, `.dark` and `data-preset` work on any element (`ThemeScope`): that is how `/design-system` shows both modes side by side. The `dark:` variant respects it. A `.light` panel needs `data-preset` too, or it gets Firouzeh.

**P1.6 Tokens are generated.** `scripts/themes/presets.mjs` holds hex anchors, `scripts/themes/build.mjs` derives tints and writes `src/styles/themes/*.css` in OKLCH with the hex in a comment. Six files, 85 tokens × 2 modes. Where the brief's anchors had to move so the measured contrast passes:

| Token | Brief | Karvan | Why |
|---|---|---|---|
| `highlight` (light) | `#E0473C` | `#D63F34` | white text on it measures 4.09:1; `#D63F34` measures 4.55:1, Firouzeh's lowest text pair |
| `destructive` (light) | `#D83A34` | `#D2352F` | not needed: white on the brief's colour measures 4.59:1, and the estimate that moved it was wrong (`docs/LESSONS.md` P1.14). Kept, as a small move that measures 4.89:1 |
| `ring` | primary @ 40% | primary, solid | at 40% it can't reach 3:1 (WCAG 2.2 focus); §5.1 and §14 disagree and §14 wins |
| `success`, `warning` (light) | white text implied | dark ink (`*-foreground`) | white measures 3.41:1 on `success`, 3.19:1 on `warning` |
| `accent`, `highlight` as text | not specified | `accent-text`, `highlight-text`, `primary-text` and the same for each status | saffron on sand can't carry text |
| chart series 3–6 | as listed | lightness adjusted per preset and mode | measured: pomegranate and clay collapsed under deuteranopia (ΔE 0.024–0.041); the floor is now 0.06 |

**P1.7 `accent` means Saffron.** In shadcn `accent` is the neutral hover fill; the brief makes it Saffron (§5.1). `scripts/restyle-shadcn.mjs` (`pnpm shadcn:restyle`) moves shadcn's hovers and highlights to `muted`, and focus to the brief's solid 2 px outline with a 2 px offset. Run it after every `shadcn add`. Radius: `rounded-lg` is the 12 px control, `rounded-xl` the 14 px base, plus `rounded-card` (20) and `rounded-media` (24).

**P1.8 Input borders.** The brief's `border`/`input` hairline can't reach 3:1. Text fields, selects and outline buttons use `input-strong` at 50–60% at rest and full on hover, with a solid focus ring; checkboxes, radios and an off switch use full `input-strong` (measured ≥ 3:1), because their state depends on seeing the outline.

**P1.9 Showing states.** `hover:`, `focus-visible:` and `active:` are redefined in `globals.css` to also match `data-force="hover|focus|active"`. The state grids in `/design-system` therefore use the real CSS rules, with no copies and no drift. No extra rules ship: it is one selector list.

**P1.10 RTL mechanics.** `rtl:` is an attribute-selector variant (L-8ETC) that holds for every nesting used here. `--dir` (1 or −1) and `--is-rtl` (0 or 1) inherit from the nearest `dir`, so an LTR island reads its own: `mirror-rtl` icons, the switch thumb, the ticket's tear line and the marquee all use them. `Ltr` (`bdi dir="ltr"`) keeps codes, cards and phones whole; `.ltr-field` right-aligns a phone or card input in an RTL form. `pnpm check:tokens` also fails on physical classes (`ml-4`, `text-left`, `border-r`).

**P1.11 Sheets and drawers.** `Sheet` has only logical sides: `start` and `end` (the physical `left`/`right` are gone), plus `top` and `bottom`. shadcn's `base-nova` Drawer is built on Base UI's own Drawer, not vaul. Karvan uses that one, so `vaul` stays installed from STACK.md but unused; P8 removes it if nothing needs it.

**P1.12 Fonts.** `next/font/local` from npm files. Instrument Serif and Geist get next/font's size-adjusted fallback. Vazirmatn uses only the Arabic-script file, so Latin letters in Persian fall through to Geist; it isn't preloaded, because next/font preloads per layout and English pages would pay for it. Its fallback `@font-face` (`Vazirmatn Fallback`) is measured against Segoe UI; figures in `docs/PROGRESS.md`.

**P1.13 Persian type.** Display at weight 850 and tracking −0.006em, which in Chrome only trims the word gaps, because letter-spacing doesn't move Persian letters there (`docs/LESSONS.md` P1.10; the first version of this note said tighter tracking would break the joins, untested and wrong for Chrome). Tightness comes from the weight. Body line height +10%, overline tracking 0. There is no Persian italic: the emphasised word (`*word*` in a message, `type-em`) goes to the heaviest weight in the brand colour instead.

**P1.14 Messages.** Typed against `messages/en.json` (`src/types/next-intl.d.ts`), so a wrong key fails `tsc`. The root layout's client provider carries only `common`; each route group wraps its client tree with its own namespaces through `pickMessages`. Only `/design-system` carries both dictionaries, to show both languages at once. `react/jsx-no-literals` fails on JSX text outside `src/components/ui`; `pnpm check:messages` compares keys and ICU arguments and looks for untranslated Persian. shadcn's own English strings (Close, Previous, More) moved to `common.ui`.

**P1.15 Packages beyond STACK.md.** `input-otp@1.5.0`, which shadcn's `input-otp` needs. `next-themes`, added by `shadcn add sonner`, was removed and `ui/sonner.tsx` reads the theme store. `recharts`, moved down to 3.8.0 by `shadcn add chart`, was restored to 3.10.1 (lesson P1.1).

**P1.16 Brand marks.** Social, sign-in and payment marks come from Simple Icons 15.22.0 (CC0) as single-colour paths in `src/components/icons/marks`. P2b records them in `docs/CREDITS.md`.

**P1.17 Illustration on this page.** `/design-system` uses a drawn dune scene made of tokens (`dunes.tsx`) wherever glass, scrims and parallax need something behind them, because photographs arrive in P2b. It restyles with every preset.

**P1.18 Command palette.** It always opens in a dialog: an inline `cmdk` list scrolls the whole window on mount (lesson P1.3).

**P1.19 React Compiler (C2).** Measured on the final P1 build: 40.8 s with it (compile 22.3 s), 25.2 s without (compile 7.5 s), one heavy route. It stays on. P8 measures again with all routes and turns it off only if builds become unusable.

## P2a. Data (written in P2a, 2026-11-02)

**P2a.1 One "today", and how every later phase uses it.** Static pages render at build time and the visitor's day is later, maybe in another zone, so a date from `new Date()` differs between the HTML and the browser: a hydration error, or a departure in the past on a long-lived build. The rule:

1. **`demoToday()` in `src/lib/clock.ts` is the only source.** It returns a calendar day as a string (`"2026-11-02"`), never a `Date`, and it's the **operator's** day (`Europe/Istanbul`, within half an hour of Iran's clock), not the machine's and not UTC: the same answer on any server and in any browser at the same moment. `NEXT_PUBLIC_DEMO_TODAY` freezes it. ESLint fails on `new Date()` and `Date.now()` anywhere else in `src/`.
2. **In a component, `useToday()`** (`src/lib/clock-react.tsx`). During hydration it returns the day the server rendered (`ClockProvider seedDay`, set in the root layout), so HTML and first render agree. Straight after, it returns the real day, and whatever depends on it re-renders. `useNow()` is null until then, for countdowns and "5 minutes ago".
3. **A public page that renders book data** sets `export const revalidate = 86_400`, computes on the server, and passes `seed={{ data, day: demoToday() }}` to its hook (`useSeededQuery`, `useTourDepartures`). If the visitor's day differs from the seed's, the hook re-reads through the service, keeping the seed on screen meanwhile: on a page rendered months ago, the past departures are gone right after hydration and the list runs its full 12 months. Tested with Chrome's clock at 2027-06-15 on a page rendered 2026-11-02.
4. **Formatting book dates goes through `src/lib/format`**, which pins the zone: a calendar day in UTC, an instant in the operator's zone. `formatDate` in `src/lib/i18n/format.ts` reads the machine's zone: don't use it for the book. Tested in Tehran, Kiritimati (UTC+14), Los Angeles and UTC, in both languages.

**P2a.2 The book is a pure function of the day.** `buildDb(day)` in `src/lib/mock/db.ts`, built once per day, 150–230 ms under Node here. Same day, same bytes, on any machine and in any zone (the test compares hashes across four zones and with Chrome). B4's "stable ids across days" is met like this:

- A **booking is a slot**: its reference, customer, tour, party, channel and status are fixed by its number and never change. Only its dates move as it's placed around today, so the past window stays full and the upcoming one never runs dry.
- **Draws come from named streams** (`createRng("booking-money", 42)`), never one shared stream: a shared one changed ids across days (lesson P2a.1). A decision that decides whether a row exists may not share a stream with one that depends on today.
- **Departures keep a real calendar.** A tour leaves on its weekday, in its season, and the date is in the id (`dep_07_20270305`): it never moves, so a booking a visitor saved stays valid forever, and a Kyoto autumn departure never falls in July. Yesterday's departure is just past today. Past departures exist only if a booking used them. An id can be rebuilt from itself (`restoreDeparture`), for a saved booking whose departure has left the seed's window.
- **One floating record:** `dep_03_sara` is always exactly 23 days out, because §11 promises Sara's next trip "in ~23 days" on every day, on a year-round tour. It's also the registry's stable departure example.

**P2a.3 The B3 split, its weight, and the rule.** Measured in installed Chrome through the fixture build, every script a page downloads, gzipped (`pnpm test:fixtures`, the `WEIGHT` line; the figures are in `docs/PROGRESS.md`). The rule:

1. **The server reads the seed; the client overlays changes.** Pages never touch `@/lib/mock/*` (ESLint fails it, outside the fixtures). The only door is `@/lib/api`.
2. **Importing a service or a hook costs about 10 KB gz, once. Calling one costs the book, about 125 KB gz, once, cached by its hash.** It loads through a dynamic `import()` at the moment a hook first fetches.
3. **A public page calls no hook on its first paint without a `seed`.** It renders on the server and passes data down. `/tours` sends its cards as props and filters in the browser with `src/lib/tour-cards.ts` (no book). Anything else on a public page that needs the book (the command palette, the wishlist popover, quick view) fetches **on intent**: `enabled: false` until opened or hovered.
4. **Send one language.** Call `localize(record, locale)` before handing anything from a server component to a client one: measured, the 48 tour cards are 22.2 KB gz in both languages and 12.9 (en) or 14.1 (fa) in one; a flagship's body is 6.6 KB gz and 3.3 or 3.7.
5. **Account and console pages are client pages:** hooks without seeds, skeletons on first paint. They pay for the book once. Fine.
6. **The heavy words aren't in the book.** Tour and destination bodies are one chunk per file, journal and help one each, loaded by their services.
7. **No zod on a public page or in the book.** Take lists from `src/lib/schemas/vocabulary.ts` and types with `import type`; only a form imports a schema for real. ESLint guards `lib/mock`, `lib/api` and `lib/*`; a fixture test checks the downloaded chunks.

Speed, because the book runs on the browser's main thread: `buildDb` about 180 ms in Chrome, once a day; the whole §10.3 dashboard 84 ms under Node. `pnpm seed:sweep` checks the invariants on any stretch of days.

**P2a.4 Volumes, as amended.** The table in §11 stands, with these. *Destinations* 31 (B1). *Departures:* about 600 upcoming as §11 says (633 today), **plus the past ones bookings used** (77 today), which §11 doesn't count: a past booking needs a departure. *Also seeded because the screens need them:* waitlist entries, wishlist collections, reward events, saved payment methods, payouts, banners, roles, e-mail templates, daily traffic (B5). *Reviews:* 150 completed trips can't write 900 reviews, so about 105 come from trips in the book and the rest are older than its 18 months, with no booking to point at. *Seats:* 317 seats on upcoming bookings can't fill 633 departures (7,930 seats of capacity), so they're placed where they show: the nearest departures of each tour first, the most paid nearest, agents' groups of 5 to 8, and a flagship's next departure closes when it's full. Far-off departures read as open, which is true of a real calendar. Today: 8 waitlisted, 9 few seats, 19 guaranteed, 43 at risk.

**P2a.5 No faker.** §11 and STACK.md name it. Dropped, and removed from `package.json`: every name comes from a hand-written pool in both scripts, because Persian names need an English and a Persian form that match, and the whole book has to run in a browser (faker's `dist` is 3.3 MB on disk). The PRNG is 60 lines (`lib/mock/rng.ts`, mulberry32, as Meridian).

**P2a.6 Seasons use real dates.** A coupon or banner that names a season runs on the calendar (`season` in `content/marketing.ts`), so "NOWRUZ18" is never on offer in August, and "Autumn in Kyoto" shows from September to November. Everything else keeps a window relative to today, so the demo always has something running, ended and coming. The four featured coupons are evergreen, since the home page shows them. (Lesson P2a.7.)

**P2a.7 Test runner.** STACK.md has none but Playwright, which runs plain Node tests too, as Meridian's did: `pnpm test:unit` (`playwright.unit.config.ts`). Nothing added.

**P2a.8 The fixture isn't in the production build.** Pages named `*.fixture.tsx` become pages only with `KARVAN_FIXTURES=1`, through `pageExtensions`, and build into `.next-fixtures`. `pnpm test:fixtures` builds them, runs `tests/fixtures/` in installed Chrome, and restores `tsconfig.json`, which Next rewrites for a custom `distDir`. A normal `next build` has no such route: its route list was checked.

**P2a.9 Generated text.** No template touches Persian grammar. A generated tour's day takes a stop's name and a whole hand-written sentence. Reviews and threads join whole sentences, each true of any trip, and live in one language: a review is written in Persian or in English, by that person, and shown as written (§8.3 filters by language). The only slots: `{ref}` (a code) in two notification titles, and «رسیدن به X», «خداحافظی با X», where a name can't change the grammar. Persian reviewers go by their full name; "Emma L." has no Persian equivalent.

**P2a.10 Who wrote the content.** Three Iranian destinations and the Persian Heartland tour by this session, as the standard. The other 28 destinations and 11 flagship tours by subagents on the same model. Journal, help, FAQs, stays, extras, people, the generated tours and the phrase banks by subagents on a cheaper model (BUILD-RULES). A sample of each was read here, and a lint runs over all of it (`tests/unit/content.spec.ts`): digits, Arabic letters, half-spaces, salesy words. Nobody has read all the Persian.

**P2a.11 Policies the content now promises, which nobody had decided.** The help articles needed specifics and their writer chose them, so later phases should honour these or change the text: seats held 15 minutes at checkout; a bank transfer holds seats 3 working days; the desk replies within 1 working day; refunds reviewed in 2 working days, banks show them in 5 to 10; a reset link lasts 1 hour; the trip pack arrives about 2 weeks before departure. Pricing's own rules are in `src/lib/pricing.ts`: 25% deposit, balance 60 days before, 8% taxes and fees, children to 11 at 75%, infants under 2 at 10%, and the cancellation tiers.

**P2a.12 Service layer.** Each service is an object of async functions passed to `service("tours", mock)` (`src/lib/api/client.ts`). `NEXT_PUBLIC_API_MODE=http` swaps it for a stub that posts `POST <url>/<service>/<method>` with the arguments as JSON. An RPC shape rather than REST, because it needs no route table to keep in step; a backend that prefers REST replaces that one function. Latency is 150–600 ms in the browser and none on the server or in tests; `configureNetwork({ errorRate })` is the Demo Navigator's switch for error states, seeded so a demo behaves the same way twice.

**P2a.13 The overlay.** `localStorage["karvan:demo-data"]`: `{ v, collections: { name: { created, patched, removed } } }`, read by a tiny module (`lib/api/overlay-store.ts`) that imports nothing heavy. Blocked or full storage: it carries on in memory and `useDemoDataIsPersistent()` turns false, which the Demo Navigator should show. Older or newer version, garbage, or the wrong shape: starts clean, never crashes. Another tab's change arrives through the `storage` event. Every other `persist` store should use `safeStorage` (`lib/safe-storage.ts`), because zustand's default takes the page down when storage is blocked (lesson P2a.3).

## P2b. Media (written in P2b, 2026-11-02)

**P2b.1 What the pipeline is.** `scripts/images/`: `manifest.ts` (the 284 slots and their queries), `fetch.ts` (`search`, `thumbs`, `full`), `sheets.ts` (contact sheets), `pick.ts` (my choices into `images.lock.json`), `build.ts` (sharp), `check.ts` (`pnpm images:check`), `placeholders.ts`. Everything it downloads is cached in `.cache/images/` (not `.cache/images-raw/` as PLAN.md said: search answers, 330 px thumbnails and the chosen full sizes live in one folder) and written through `.part` files, so a run that is cut off continues. `images.lock.json` is the single source of truth for a credit: it holds, per slot, the file, author, licence, links, focal point, crop and both alt texts, so the whole build can be redone from it with no cache.

**P2b.2 Only Wikimedia Commons ran.** Unsplash and Pexels (keys) and Openverse are implemented in `providers/others.ts` in the brief's order and are skipped without keys or after three failures, but none has been exercised against the live service from here: Unsplash and Pexels didn't connect, and one Openverse search took 38 s and returned an empty list. Their licences ("Unsplash License", "Pexels License") would be accepted by `images:check` only because the brief names those providers (§6.2); P2b's rules name CC0, PD, CC BY and CC BY-SA, so with no key set, nothing else is in the lock. Question for Ramin in PROGRESS.

**P2b.3 One stored format, and what quality means.** WebP, heroes at most 2400 px wide, the rest at most 1600. `next/image` serves AVIF to browsers that take it (`images.formats`), cached for a month. `images:build` starts at quality 62 and steps down by 4 until the folder is under 58 MB (the budget is 60; it ended at 58, 58.4 MB). The curve is flat (P2b.7 in `docs/LESSONS.md`), so quality is the last thing to give. No photograph is graded: the selection is the grade (see P2b.9).

**P2b.4 Two files for a picture, so no client bundle carries the text.** `image-lite.json` (client-safe, read by `lib/mock/photos.ts`) holds, per picture, `[width, height, dominant colour, 12 blur cells at 4 bits, focal x, focal y]`. `image-meta.json` (alt in both languages, the credit key) and `credits.json` are read only by `lib/api/photos.server.ts`, which starts with `import "server-only"`. A server component calls `resolvePhotoServer(id)` or `photoAlt(id, locale)` and passes the string down; a client component calls `resolvePhoto(id)` and gets size, colours and focal point but `alt: null`. `pnpm images:check --bundle` scans `.next/static` and fails if any alt text or author name is in a script a browser downloads. **Rule for later phases:** the alt text comes from the server, as a prop; a card whose title is next to the picture passes `alt=""`.

**P2b.5 The blur is a 4 x 3 grid, not a base64 picture.** 36 characters of hex per picture, drawn as a stretched SVG under a CSS blur: about 600 bytes of text at run time and nothing in the JSON. `next/image`'s `placeholder="blur"` wants a real data URL (about 300 characters of base64 for a 10 px picture, 8 times the data). The box also paints the photograph's dominant colour first. When the image hydrates and hasn't loaded, it waits at `data-state="pending"` and fades in; before hydration, and with no JavaScript, it is simply visible.

**P2b.6 `<KarvanImage>`.** `sizes` is required (a wrong guess costs a hero's weight on a card). `ratio="auto"` is the photo's own shape, a number or `"4 / 3"` a fixed one, `"fill"` leaves the size to the parent. `focal` overrides the picture's own focal point. `scrim` ("bottom", "top", "full") uses P1's eased `.scrim-bottom`, flipped for the top; `.photo-dim` gives the 6 % dark-mode darkening (brief §5.1, P1 already had the token). Text over a photo is `text-night-foreground` / `text-night-muted`: those are the same in light and dark, which is what text on a scrim needs. A slot with no picture draws the route-line motif with the page's own `border` colour.

**P2b.7 Reused pictures.** Three slots have no good picture of their own and reuse a strong one under a different crop: `about-1` (a crop of the desk globes), `about-2` (a crop of the two Inca Trail hikers), `activity-cooking-isfahan` (a crop of the copper pan of Isfahani beryani). Listed in `docs/PROGRESS.md`. Every other slot has its own photograph (281 of them).

**P2b.8 Alt text.** Written by me after looking at each picture, in English and in Persian, to say what the picture shows (the light, the subject, the place) and not only where it is. Where the picture is not exactly the place the slot names, the alt says what it is: the Yazd "desert night" is the Maranjab desert at dusk; the Zanzibar "diving" slot is a snorkeller.

**P2b.9 What was left out, on purpose.** Watermarks and signatures; collages, maps, posters and drawings (the search rejects titles and categories that say so); HDR and black-and-white; close-up faces and identifiable children (a distant figure, a silhouette or a hand is fine); flags; leaders and anything military; any readable hotel or brand name on a stay picture (the stay pictures are generic by type, so 40 invented hotels can share them). The licence filter drops NC and ND before a picture ever reaches a sheet.

**P2b.10 Avatars come from a route, not a pool.** `/api/avatar/<seed>.svg` draws Lorelei by Lisa Wischofsky (CC0, from `@dicebear/styles`) on the server and answers with `Cache-Control: immutable`. The style definition is 118 KB, so it never reaches a client bundle. 150 customers have 150 faces, and any seed works, so a new person added by a later phase gets a face with no build step. `<PersonAvatar seed name>` falls back to the initials.

**P2b.11 Illustrations are tokens.** Seven line drawings (`suitcase`, `compass`, `passport`, `map-pin`, `boarding-pass`, `tent`, `camel-caravan`) in `components/media/illustrations.tsx`: `fill-primary-soft`, `stroke-primary-text`, `fill-accent`, `fill-highlight` and so on, with no colour of their own, so they follow the theme and the preset.

**P2b.12 Placeholders.** `pnpm images:placeholders` writes a gradient of each picture's own dominant colour, with topographic rings and the route-line motif, over every `.webp` with the same name and shape, moves the originals to `.cache/images-originals/`, adds `public/images/.placeholders` and sets `credits.json` to `mode: "placeholders"`. `pnpm images:restore` puts them back, or says to run `images:fetch full` and `images:build` when that cache is gone. Nothing in the app changes between the two.

**P2b.13 Not done.** No hero video (P2b rules). No separate mobile-portrait crops of the six heroes: each carries its focal point and `object-position` does the crop. The "app mockup" in a device frame (§6.6) is a later phase's, since it needs the account pages.

## P3. Global shell (written in P3, 2026-11-02)

**P3.1 How a page sets the header over a photo.** `<HeaderOverPhoto />` (`components/site/header/header-tone.tsx`), first inside the page: a hidden `<span data-header-tone="photo">`, read by CSS with `body:has(…)`. The page slides under the header (`margin-block-end: calc(var(--header-h) * -1)`) and the header starts with light text over the scrim. No client code and no effect, so the first paint is right, with JavaScript off too, and leaving the page undoes it. `<HeaderPinned />` is the same for a page with a sticky subnav: the header doesn't hide (§7.1). The header's box never changes height: the bar and the row move by `transform`, and only opacity crosses over, so a scroll can't shift anything.

**P3.2 Strings and tours for on-intent panels come from static files, not the document and not the book.** Each panel is one `import()` plus one `GET /api/shell/<locale>/<name>` (`force-static`, one file per language), loaded together by `createLoader` in `components/site/lazy.tsx`, so a panel opens complete or not at all. A failed load forgets itself and shows a toast, and never reaches an error boundary. **This departs from P2a's handover**, which said the palette, wishlist popover and compare tray should call `useTourCards({ enabled: open })`: that costs the 125 KB book the moment someone presses Ctrl+K, and they only need names, prices and photo ids. `useTourIndex({ enabled })` reads a static index instead. The stores keep ids, as asked; cards are read through a hook, on intent. Figures in `docs/PROGRESS.md`, P3. The concierge and the notifications do load the book, on the first question or the first open: they answer from real records. The (site) layout passes `ShellData` as a prop (mega menus, footer, console): it's in the document, so menus open with no fetch.

**P3.3 The header's words.** "Trending now" is the most-reviewed destinations, computed. Region tiles fill the grid: a region with five or seven places gets an "All of …" tile, so there's no hole (BUILD-RULES). The destinations mini map is real coordinates over the `.topo` texture, in SVG: no tiles and no WebGL starting up while a menu opens. It stays LTR on a Persian page, since a map keeps east on the right.

**P3.4 Mega menus are a disclosure pattern, hand-written, not Base UI's NavigationMenu and not `role="menu"`.** This is site navigation, so Tab keeps working and the arrow keys are an addition: along the bar they follow reading direction, inside a panel they go by geometry (the nearest item that way on screen), which handles columns, grids and RTL with one rule. It also keeps Base UI's composite and floating-ui out of the first load. Regions are real tabs, activated on focus.

**P3.5 The utility row on narrow screens.** Below 1280 px the nav, language, compare, app and sign-in go into the menu sheet; search, wishlist (from 768) and the menu button stay. Above that everything is one row. The button that says "Plan my trip" stays primary at every width where it fits.

**P3.6 The dock.** Everything that floats is one grid (`.dock`), so tabs, tray, consent and corner buttons stack and can't overlap at any width. It measures itself into `--dock-h`; the footer's padding and the toasts' offset read that, which is how the footer's last link stays reachable with all of them showing. On a phone the consent card goes below the buttons and above the tabs; from 768 it sits at the start corner and the tray in the centre.

**P3.7 Signed-in state without a jump.** The boot script writes `data-role` on `<html>` from the role store before the first paint; CSS (`.when-guest`, `.when-member`) picks Sign in or the avatar, and the bottom tabs. The role is the Demo Navigator's until P5b replaces the store's source. A dismissed announcement works the same way: the boot script writes the id, and a `<style>` next to the bar hides that id.

**P3.8 Concierge.** A non-modal dialog: clicking the page doesn't close it (it never blocks the UI, §7.4), Escape does. That's the one panel that stays open on an outside click, on purpose. `AiProvider` in `lib/ai/types.ts` is the plug for a real model; `MockAIProvider` reads the sentence with `interpret.ts` (English and Persian, digits, Jalali months, tomans), asks the same services as the pages, and only says what the book says. When nothing fits it lets go of one wish at a time (month, then budget, then length) and says which. It labels itself a demo and says it can't book.

**P3.9 Customizer's fonts.** "Latin + Persian font choice" (§12 row 20) uses only fonts already in the template: headings in Instrument Serif or Geist, Persian in Vazirmatn or the system font. Offering a font would otherwise mean shipping it. It opens from the Demo Navigator, the palette and the footer's Appearance button.

**P3.10 Trip search URL.** `lib/site/trip-search.ts`: `dest`, `region`, `from`, `to`, `flex`, `dates=month`, `length`, `adults`, `ages`, `infants`, `rooms`, `pets`, `access`, `style`, `minPrice`, `maxPrice` (whole USD), `kind=experiences`. Dates are always strings written from the picker's local parts, with no `Date` and no `nuqs` in the console (UpFork L-VHAN cannot happen). `parseTripQuery` is the reverse, for P4b. A month chip writes that month's first and last day in the visitor's calendar, so a Jalali month works with no calendar code in the URL. `Surprise me` picks at the click.

**P3.11 Footer.** Server-rendered with no client code except the newsletter, the QR (when it comes near) and the language button. Its photo is a plain `<img>` from `getImageProps`, so `image-lite.json` isn't in the first load. Links use `prefetch={false}`. On a phone the columns are `<details>`; the wide layout is its own list, because a `<details>` at desktop would leave five tab stops that do nothing. Licence and member lines are fictional (B13). The rating is computed from the book, not the brief's "4.9/5 from 12,480": a typed number would contradict the data (§15).

## P4a. Home (written in P4a, 2026-11-03)

**P4a.1 The globe is cobe, not MapLibre, measured.** gzip of what each ships: cobe 5.8 KB (one file, its own land texture inside, no network). `maplibre-gl.mjs` 295.0 KB, plus its worker 147.2 KB, plus its CSS 10.2 KB, 452.4 KB, plus a style and tiles from a server the template doesn't have. The explorer needs a sphere and 31 dots, not streets. MapLibre stays for P4b's map view. cobe 2 has no loop of its own, so `globe-island.tsx` owns the only `requestAnimationFrame`: it runs in view and stops off-screen (draw calls per second: 121 in view, 0 off-screen, `scripts/qa/home-measure.mjs globe`). The canvas is the box times the device's ratio, capped at 2, anti-aliased. Without WebGL or under reduced motion there's no canvas: the server's still map stays, with the same pins and preview. The still map is `public/textures/world-dots.svg`, made from cobe's own texture by `scripts/build-world-dots.mjs`, drawn through a mask so it takes the page's colour in every preset. A phone gets tabs and a rail and never asks for the code: `lazyInView`'s `when`. The pins are for a mouse: `aria-hidden`, out of the tab order. Kyoto and Tokyo are 6 px apart on this globe, so no keyboard path or target size could work, and every place is a real link in the cards beside it.

**P4a.2 The hero holds on hover of its words, console and controls, and on keyboard focus anywhere in it, not on the bare photograph.** The brief says "pauses on hover". This hero fills the viewport, so at the top of the page a resting mouse is always over it: a hover on the whole section would mean it simply never moves for anyone with a mouse. So hover on what you came to read or use holds it. The pause button is the real control (WCAG 2.2.2). Written in CSS (`:has()`), so it needs no script.

**P4a.3 `motion` is not on the home page at all.** `SaveTourButton` brought it through `HeartButton`, and every card has a heart. It's now CSS keyframes, with the same pop and burst and the same API, so no phase pays for it through a card. The same goes for the home's other motion: the crossfade, tear, tabs and reveal are CSS, and the rest is a few lines of `requestAnimationFrame`. Baseline to home: +51.0 KB gzip of scripts, with no `motion` in it.

**P4a.4 What's in the first load and what comes in view.** First load: the hero's stage, the cards (`TourCard`, `DestinationCard`, `TicketCoupon`), tabs and rails, because they're in the server's HTML and React must hydrate them. In view, through `lazyInView` (`components/site/lazy-in-view.tsx`): the globe and its still pins, the review filter, the FAQ's search. On demand: `canvas-confetti` on the first copy, a card's second and third photo on the first hover. The scrollytelling, the reveals and the parallax have no script at all: they're CSS scroll timelines, which is also why they can't be blank after a fast scroll, an anchor jump or the back button.

**P4a.5 Enhancers work on the server's HTML.** A section like the FAQ or the review wall is plain HTML, and the code that arrives later only adds listeners to it and toggles `hidden`. Nothing remounts and nothing flashes, and the text isn't in the document a third time as a client component's props.

**P4a.6 A video review with no video.** The book has photographs and no video files, and it should stay honest. So a "video review" card (§8.1 row 11) is a **photo story**: it has the poster and the play button the brief asks for, and pressing play runs the traveler's own photographs one after another with a progress bar per photo, and pause works. Its tag says "Photo story · 3 photos", so nobody expects sound or a film. No stock footage and no dead button. A buyer with real clips replaces `StoryPlayer`'s body with a `<video>`: same box, same button.

**P4a.7 "Verified" means a booking in the book.** A review without `bookingId` isn't called verified, even though the summary counts it. The wall shows reviews rated 4 and 5 on flagship tours, most helpful first, each in the language it was written in and marked with `lang`, `dir` and a tag when it isn't the page's. The summary beside it shows the whole distribution, 1 to 5 stars, so the wall can't be read as the whole picture.

**P4a.8 The FAQ's categories.** The brief asks for Booking, Payments, Visas, Changes & Cancellation, On the trip. The book's 40 had no questions about visas or changes, and `general` and `safety` instead. I added eight (four each) in both languages, written from what the help articles already promise: 48 FAQs, `scripts/seed/volumes.ts` says so. `FAQ_TOPICS` gains `visas` and `changes`. The home shows those five topics, four questions each; `general` and `safety` wait for `/help` (P4d).

**P4a.9 "Visa-free for you".** Karvan doesn't know the visitor's passport, and the book's visa notes are sentences, not data, so a list of "visa-free" tours would be a guess at something that gets people turned back at a border. The chip asks instead ("Visa-free for you?", «بدون ویزا برای شما؟») and opens the help article that says how it works.

**P4a.10 A saved destination.** §12 row 7 asks for a save on Destination Card v2, and the wishlist store held tours. It now has `places` beside `ids`, so a guest can save either, the header's badge counts both, and the wishlist popover lists both. P6b's collections take them from the same store.

**P4a.11 `tourCard().nextDeparture` is now the next departure with seats.** Kyoto's next departure was full, and the card said "Next: Nov 9" beside "0 seats": an ad for a trip nobody can book. `tourStats().nextDeparture` is unchanged for the admin.

**P4a.12 Numbers on the page.** Travelers: everyone on a booking that wasn't cancelled (`customersApi.travelersCarried()`). Guides: `partnersApi.guides()`. Rating and reviews: `reviewsApi.summary()`, the same 4.5 from 880 as the footer. "New": the highest catalogue numbers, since the book has no launch dates. Trending: bookings made in the last 120 days (`toursApi.trending()`). 24/7 is a promise, not a count, so it's the one figure typed. A deal's seal is the saving on the tour whose price the tile quotes, and it ends when that tour's next departure leaves, because a sale price belongs to a departure.

**P4a.13 The signature section shows the Persian Heartland, on the Shiraz windows.** Chosen for what it does at full bleed, with the fallback of the most-reviewed signature tour if it ever has no seats. `SIGNATURE` in `lib/site/home-data.server.ts`.

**P4a.14 Isfahan's slide is the bridge at night (`dest-isfahan-landmark`), not `hero-4`.** The brief allows the swap if a photograph looks wrong on the page. `hero-4` is a good picture whose beauty is the lit arcades at its foot, and on this page the console sits on them, so what's left in the open is the scaffolding on the dome, large and in the middle. One line in `HERO_SLIDES` puts it back. The bridge is 1600 px wide against the heroes' 2400: a dark picture with little fine detail, so it holds up at 1600 CSS px, but it's softer on a 2x screen.

**P4a.15 Best months in Persian are Jalali.** The book's months are Gregorian. `bestMonthName` shows, in Persian, the Jalali month that covers most of that Gregorian month, so March reads «اسفند». A run reads «اسفند–اردیبهشت».

## P4b. Tours (written in P4b, 2026-11-03)

**P4b.1 The header hides on the tour page too.** §7.1 says it shouldn't on a desktop page with a sticky subnav, and P3 left `<HeaderPinned />` for that; the orchestrator's brief for this phase asks for a section nav "under a header that hides". At 1440 x 900 a pinned header plus the nav is 116 px, 13% of a screen, on the page people read longest. So it hides going down and comes back going up, and the nav moves under it with the header's own timing. One line to change: put `<HeaderPinned />` in `TourPageView`.

**P4b.2 `/tours` reads the URL on the server.** A static page with the filters resolved in the browser would paint all 48 tours and then jump to the filtered list, on every shared link and every link from a menu. So the page is dynamic: `await searchParams`, the client component reads the same words through nuqs while it renders on the server, and the first HTML is already the filtered list. A crawler gets it too, with `canonical` on the plain `/tours`. The cost is a server render per visit; the rows are computed once a day per language (`getListingData`) and the render took a few ms here. `/tours/[slug]` stays static, 96 pages built ahead, `revalidate = 86_400`, `dynamicParams = false`.

**P4b.3 URL words.** `lib/site/tour-listing-url.ts`: `q`, `dest`, `region`, `from`, `to`, `flex`, `dates=month`, `length`, `kind`, `minDays`, `maxDays`, `minPrice`, `maxPrice` (whole USD), `style`, `group`, `level`, `rating`, `stay`, `inc`, `lang`, `deals`, `signature`, `instant`, `free`, `area`, `sort`, `view`, and, carried for the widget and never filtered on, `adults`, `ages`, `infants`, `rooms`, `pets`, `access`. Lists are comma-separated. `length` and `kind=experiences` are shortcuts other pages link with: they read as ranges and leave the URL at the next change. Filter changes use `history: "replace"`, so Back leaves the list instead of walking through every checkbox. Dates are strings on both sides, with a parser of our own, not `parseAsIsoDate` (UpFork L-VHAN).

**P4b.4 What a count means.** The number beside an option is how many tours you'd see with it chosen and everything else unchanged. Places and regions add to each other, as do styles, group types, levels, stays and languages, so each group's own filter is left out of its counts. Inclusions and the four switches narrow, so their counts add the option. A count of zero can't be chosen, unless it's chosen already. `listingFacets` in `lib/site/tour-listing.ts`; `tests/unit/listing.spec.ts` checks every count against the list it promises and against P2a's `filterTours`.

**P4b.5 A month is a date range, and "leaves in" means a departure with seats.** A chip writes that month's first and last day in the visitor's calendar, Jalali in Persian, the way the console does, so the two agree. `seasonMonths` would have been lighter, and wrong: a tour can run in a month and have nothing left in it. Each row carries its open departures as day offsets, about 40 bytes a tour.

**P4b.6 The map.** OpenFreeMap's `positron` and `dark`, no key. Labels are rewritten to the page's language, `name:fa` or `name:en`, then `name:latin`, never the local script: without shaping that script comes out broken on an English map too. Persian pages ask for the RTL plugin (`public/maplibre/mapbox-gl-rtl-text.js`, BSD-2, 148 KB) lazily, so an English map never downloads it. MapLibre loads when someone opens the Map view or comes within 600 px of the itinerary on a wide screen. **On a phone the itinerary's map waits to be asked:** 452 KB and a tile server is a lot to spend unasked on a phone's data, above all from Iran. The still is the map until then.

**P4b.7 The still.** Under every live map there's a designed picture that's already there: for `/tours` the home's land-as-dots world with the same price pills, for the itinerary the route in SVG, from the book's coordinates in the same Web Mercator, with contours, a graticule, day numbers and labels. The live map fades in over it only after it has drawn real tiles. It gives up after 20 s, four tile errors with none loaded, a failed style, or no WebGL, and then the still stays, with one line saying so and a retry. Pills and day marks keep working.

**P4b.8 The price calendar is HTML, not SVG.** The brief says to draw it in SVG. It's a grid of real buttons with a colour from `color-mix`, because every cell is a thing you choose: focus, disabled, `aria-pressed` and a label come free, and text keeps its size at any width, which text in a scaled SVG doesn't. No chart library either way. The weather chart is SVG (`components/charts/climate-chart.tsx`, no client code, usable by P4c).

**P4b.9 No video tab.** The book has no video, and P4a.6 settled that a dead control is worse than none. The lightbox has Photos and Map. "Show all" says the tour's real count, 6 or 12.

**P4b.10 "Travelers also booked", not "also viewed".** The book has bookings, not page views. It counts customers who booked both, then fills from the best rated with a style in common.

**P4b.11 Rooms and single rooms.** The widget asks for rooms, not for a supplement: two adults share, so rooms run from half the adults up to one each, and a room with one adult in it pays the supplement (`singleRoomsFor`). Children share and change nothing; an infant takes a seat, as every booking in the book counts it. A day trip has no rooms. `priceBooking` in `lib/pricing.ts` is the one function; it wraps P2a's `quote` and `paymentSchedule`, so a seeded booking and a new one can't disagree. The currency's `shareForDisplay` makes the lines shown add up to the total shown (largest remainder).

**P4b.12 The hand-over to the checkout is the URL.** `bookingHref` writes `/checkout?tour=&departure=&adults=&children=&infants=&rooms=&extras=&coupon=`, `parseBookingHref` reads it. A reload or a shared link keeps the choice, and P5a re-prices from the book with `priceBooking`, so a tampered link can't change a price. It answers 404 until P5a.

**P4b.13 `pets` and `access`.** The console asks, and the book knows nothing about either, so a filter would be invented. The list says what you asked for, says it isn't filtered on, and tells you to confirm it with a designer before paying.

**P4b.14 A fully sold-out tour is a fixture, not a change to the book.** The book has none today (the tightest tours have one full date). Regenerating it to get one would move seeded numbers other phases rely on. `/fixtures/tour-sold-out` is the real page with the real tour and every seat taken.

**P4b.15 Questions and the waitlist go to the overlay.** A new collection, `tourQuestions`, empty in the seed. A visitor's question shows on the page as waiting, and survives a reload with no book on the page. The waitlist writes a `waitlist` row as the demo traveler (P5b replaces that). Nothing answers a question yet: P7d's inbox can read the collection.

**P4b.16 Emergency contacts.** The operator's desk and the trip pack, both already promised (P2a.11). No per-country emergency numbers: thirty-one sets of real phone numbers I can't check is exactly the wrong thing to get wrong.

**P4b.17 `activity-balloon-cappadocia`.** Now a crop of `hero-1`'s source, which Ramin has already approved, from inside the area that avoids its one brand: balloons over the valley, no writing on any. `pnpm images:check` green, credit updated by the build.

## P4c. Discover (written in P4c, 2026-11-03)

**P4c.1 A deal is one departure.** A sale price belongs to a departure, so every kind in `lib/site/deals.ts` picks one of a tour's sale departures, and a card's price, old price, date, seats and countdown all come from that one. The home's tiles read the same functions, so they changed: "last minute" went from 21 tours to the 10 that really have a sale in those 21 days (LESSONS P4c.1). A deal closes when its departure stops taking bookings, midnight at the start of that day on the operator's clock, which is what `createBooking` enforces.

**P4c.2 The kinds.** The brief's four and the home's two, all as tabs on one list. Last minute: on sale, leaving within 21 days. Flash: on sale, leaving within 7, so a subset of last minute, and sometimes empty. Early bird: on sale, 120 days away or more. Seasonal: a tour that runs six months of the year or fewer, on sale on one of its dates (not a named season: "this winter" means different weeks to a Persian and a Gregorian reader). `honeymoon` is shown as "For two" and `weekend` as "Short breaks" (five days or fewer, the home's rule): they're lenses on the same list, kept so no link from the home breaks. A kind with nothing today says so in its banner and shows every deal, so no link can land on an empty page. An unknown `kind` is all deals. `/deals` reads `kind` on the server, so the first paint of a tile's link is already that kind.

**P4c.3 Crowd level is derived and says so.** The book has no visitor counts. It does have `band` on every departure, set from a destination's best months: `crowdLevels` is that same rule, and a unit test holds it against every upcoming departure in the book. The page has a sentence saying it's our own reading and not a count. Busy, in between, quiet.

**P4c.4 A Persian year starts at Farvardin, and the month is the Gregorian month it mostly covers.** `monthOrder` is the one list: January first in English, April first in Persian, where it's called فروردین. `ClimateChart`, which P4b wrote January-first, now reads it, so its columns, the destination's month chips and the index's picker can't disagree: «مهر» is October's numbers everywhere and «اسفند» is March's. A sentence under the figures says so. The link to tours in that month is the real Jalali month's days (23 Sep to 22 Oct for Mehr), because that filter works on days. This changes the Persian chart on tour pages too.

**P4c.5 The visitor's city.** A list of 22 cities, chosen from a small select, kept through `safeStorage` (`useVisitorCity`, one key across pages: the wizard's contact step reads it too). No geolocation at all, on load or on request: a permission prompt is a high price for a rough flight time. Flight time is great-circle distance at 850 km/h plus 30 minutes, to the nearest half hour, called an estimate where it's shown. Under 300 km it says you'd rarely fly. The clock difference uses each zone's real offset on that day. A chosen city within 60 km of the place says you're already there, since "Rarely flown" from Kyoto to Kyoto is a wrong answer told politely.

**P4c.6 Local experiences and the region map are one section.** Activity extras exist for only 13 of 31 places, so the section's body is the book's `stops`, each with its own sentence and number, beside a map with the same numbers; a place's own extras sit above them when it has any. `RouteStill` and `RouteLive` gained `line={false}` and take their words as props, so neither needs the tour page's strings.

**P4c.7 Destination FAQs are built from the destination.** The book's FAQs are about bookings, not places. Each page asks four questions it can answer from its own record: best time, visa, money, how many days. So no place has none, and the code hides the section if one ever does.

**P4c.8 What the destination index sends.** Reads `?region=` and `?month=` on the server (dynamic, as P4b.2). The cards' data comes from `useShellData()`, already in the document; only best months, highs and taglines are added. Search matches the page's language and the slug, so a Latin name finds a place on a Persian page; a Persian name on an English page doesn't.

**P4c.9 The lead row.** `leadsApi.create` writes a row with `createRecord` in the seeded lead's shape: `stage: "new"`, `source: "direct"`, and the one lead a designer holds fewest of gets the owner. It adds one optional field, `brief`, with the answers word for word; `request` is the same thing as a sentence. P7f's lead page reads both. `destinationId` is `""` when someone is not sure yet, and `leadsApi.detail` already answers null for that. `valueCents` is the budget in USD, 0 when they didn't say.

**P4c.10 The wizard's words are kept as typed.** Count, days, budget and phone fields hold exactly what was typed, Persian digits included, and are read through `lib/digits` when they're checked or sent. A field that rewrote digits under someone's thumb would also lose the caret. Answers live in `karvan-plan-trip` through `safeStorage`; with storage blocked they hold for the session. Every step is a history entry (`?step=3`, `pushState`), so Back is the browser's. A deep link to a later step lands on the first step with something missing. A stop on the route goes back straight away, and forward only as far as the answers allow, stopping to show what's missing.

**P4c.11 The Next button is in the flow.** A pinned button goes behind a phone's keyboard, so it sits under the fields, and when the visual viewport shrinks an effect scrolls so the field and the button are both above the keyboard, or the field alone if they can't both fit. The dock's summary bar unmounts while the keyboard is up. Not tested on a real phone: the test stubs `visualViewport`.

**P4c.12 "Plan with AI" is a matcher and says so.** `draftFromPrompt` reads the sentence with the concierge's `interpret`, scores the real tours, and returns the best one's real days, naming what it understood and what it couldn't match. There's no streaming and no thinking animation, since those would claim something that isn't happening. The tab's name is the brief's; the draft's own tag says "Draft" and the sentence under it says no AI model wrote it. A sentence with nothing recognisable gets a line asking for a place, a style or a month, not a made-up plan. A draft goes in as the same lead row, with `via: "draft"`.

**P4c.13 Compare's URL.** `?tours=` holds slugs or ids. The tray's link already wrote ids, and the page writes slugs. A shared link wins until the visitor changes something, and then the store takes over; if they have a different list of their own, a line offers to go back to it. A fourth tour, from a link or the store, is refused with a sentence and the first three stay. Rows compare the raw values (`COMPARE_ROWS`), so two tours priced the same in dollars don't differ because of how tomans round.

**P4c.14 Compare's sticky heads are a second strip.** A `th` can't stick to the page from inside a horizontal scroller, because the scroller becomes its containing scroll box. So the real heads stay in the table for assistive tech, and a strip above the scroller, `aria-hidden` and with no focusable links, sticks to the page and follows the scroller by `translateX(-scrollLeft)`, right in both directions because RTL's scrollLeft is negative. The labels are a sticky `th` inside the scroller, which does work.

**P4c.15 Track booking keeps personal data out of the URL.** A found booking replaces the form in place with no navigation, so the address stays `/track-booking` and history doesn't grow. Reload: the reference and the name stay in `sessionStorage`, this tab only and gone when it closes, and the page comes back. With storage blocked a reload shows the form again. `?ref=` fills the reference field and nothing else, for a link in an e-mail, and is never written by the page. A wrong reference and a wrong name get one sentence, the same for both. `bookingsApi.track` is called from the browser, so the book loads on the first search and a booking made in this browser (P5a) can be found.

**P4c.16 The status line is derived, and the rules are here.** The book has a status, payments and dates, and no field for four of the brief's eight steps. Requested: always. Confirmed: any status but pending. Deposit paid: a payment went through, labelled the same for a booking paid in full at once. Documents ready: with the deposit, because that's when voucher and invoice have something to say. Balance paid: fully paid. Pre-trip briefing: fully paid and within 14 days of departure, P2a.11's trip pack. Trip ready: fully paid and within a day of departure. Completed: the status, or fully paid and the last day has passed. Each is done only if the one before it is, so a date can't tick a step past money nobody has paid. A cancelled booking isn't on the line at all: it gets its own panel, in four versions by refund.

**P4c.17 The samples' switch.** Refs from the seeded book appear on `/track-booking` only with `?samples=1`, or in demo mode (`NEXT_PUBLIC_DEMO_MODE`), and never with `NEXT_PUBLIC_API_MODE=http` or `NEXT_PUBLIC_TRACK_SAMPLES=off`, so a real deployment can't show them. On the plain page no reference is in the HTML or the page after it loads: an e2e test on the plain build says so. The list loads the book when it's asked for, not before: in demo mode by a button, because the first version loaded it on mount and a test caught it (LESSONS P4c.11); `?samples=1` counts as asking, on any build where the switch is open.

**P4c.18 Voucher and invoice before P5a.** The rows are there, each saying the coordinator sends it by e-mail with a real `mailto:` carrying the reference, marked in `track-status.tsx` for P5a to swap for a download. The itinerary is real: `/api/tours/<locale>/<slug>/pdf` gives the kit what it needs, with its three number strings as templates the browser fills with its own digits.

**P4c.19 Style pages' words and evidence.** `lib/mock/content/styles-editorial.ts`, by hand, a chunk of its own through `stylesApi.editorial`. One shape; each page has its own evidence from the book: how hard each adventure is, the guides who lead on history and food, a beach's best months, what two people pay with `priceBooking`, the months a wildlife trip runs, the youngest age per family trip, stays with a spa, stays of four stars and up. No figure is typed into the words except the pricing rules P2a.11 already states. Reviews are only of tours in the style, own language first, one per tour until each has had a turn.

**P4c.20 Sections moved.** `.link-arrow`, the globe's box, `.filter-chip`, `.review-card` and the FAQ's rules left `home.css` for `styles/sections.css`, so these pages don't load the home's stylesheet to get them. `FailureGate` is the shared version of P4b's `TourFailureGate`, which now only passes its words.

**P4c.21 The destinations index lives in a route group.** `destinations/(list)/` holds `page.tsx` and `loading.tsx`, because a `loading.tsx` wraps every route below it: without the group, a destination's document opened with the index's skeleton and jumped when its own marker arrived (LESSONS P4c.19). The URL doesn't change. Any later list with its own skeleton and a detail route under it does the same; a `<HeaderOverPhoto />` must be the first thing a page's skeleton renders, too.

**P4c.22 A page pulls itself up under the header; `<main>` doesn't move.** This changes how P3.1 works, not what it says to a page: `<HeaderOverPhoto />` still goes first. `.site-main > :has([data-header-tone="photo"])` and `.site-main > [data-header-tone="photo"] + *` take the negative margin, in place of the header's `margin-block-end`. The colours stay on `body:has()`. `.site-main` is `display: flow-root` and a screen tall, less the header, so the footer starts below the fold on a page of any length: a footer on screen is what a document's pause moved (LESSONS P4c.24). A short page has a little empty page under it now, and its footer one scroll away.

**P4c.23 A whole fixture run lives on one day.** `scripts/run-fixtures.mjs` sets `NEXT_PUBLIC_DEMO_TODAY` to the operator's day for the build and the run, and keeps it in `.next-fixtures/karvan-frozen-day`, which `--no-build` and `playwright.fixtures.config.ts` read, so the tests' own copy of the book reads that day however they were started. Anything that needs the day to move lives in `tests/e2e/earlier-day.spec.ts`, on the plain build (LESSONS P4c.25). The frozen day is only for the fixture build: nothing in `src/` changed for it. `useLiveDepartures` isn't touched, and its stale-day cost is P8's in `docs/PHASES.md`.

**P4c.24 A date that has left isn't offered, whatever file it came from.** `/compare` drops departures that aren't after `useToday()`, and a Tour Card that has no next date left says "Dates on request" until the page is rendered again. The API's file is made once a day and a card's date with the page, so both can be a day behind. The quick view reads the same field and wasn't changed, since it opens from a card a person has chosen and the tour page is one click away: a gap for P8 if it matters.

## P4d. Editorial (written in P4d, 2026-11-04)

**P4d.1 Words that aren't in the book live in `src/lib/content`.** About, careers, partners, gift cards and legal are typed data, read only by server components and handed down in one language, so `/about` can't grow the book a browser downloads. Journal and help stay in the mock's content, as P2a left them. The new journal blocks (`quote`, `gallery`, `map`, `tours`) are in the posts themselves, in `articleBlock`, because P7f's editor has to read them.

**P4d.2 Lists whose cards are HTML filter by `hidden`, not by rendering.** `/journal` and `/credits` render every card on the server, and a small client holds a row per post and sets `hidden`. The JS is a few KB, the words aren't sent twice, a hidden lazy picture isn't fetched, and with no script `/credits` shows all of it. `selectPosts` is pure, so the server's first paint and the browser's every change come from one function. `useUrlFilters` writes the address: chips and pages push, each letter of a search replaces, and it re-reads the address on mount, because Next restores the page's old props on Back.

**P4d.3 Read time is computed per language.** `readMinutes` left the posts. `readingMinutes(blocks, locale)`: 230 words a minute in English, 180 in Persian, plus 12 s for a gallery and 8 s for a map. These are the usual figures, not measured here. The home, a destination page, the index and the article all call it.

**P4d.4 Tags are new.** The book had categories and places only, and the brief asks for tags: eleven, in `content/journal-tags.ts`, a few per post.

**P4d.5 One source for the company's facts: `siteConfig.company`.** Hours became data (`hours: { days, open, close, zone }`) because the slots and the open-now line need them; the footer's sentence stays in messages, and the contact page prints that same message. `tursabLicense` and `iataNumber` are gone: they named real bodies in the config, and `TRSB-` read like one. The footer now says `KJ-20418`. A second office, the Isfahan trip desk, is new, because the brief asks for offices and About's story needs it.

**P4d.6 A contact message is a ticket; an application is its own row.** The contact form and the video slots write `threads` with `customerId: ""` and `guest: { name, email, phone, bookingRef }`, plus `callAt` for a call. P7d's inbox must read `guest` when `customer` is null. A matching reference links the booking and the customer. Partner and job applications write the new `applications` collection, empty in the seed (`kind: "agent" | "role"`), through `partnersApi.apply`, for P7f.

**P4d.7 Applying for a role is a form in the drawer.** Name, e-mail, a link and a note, written as an `applications` row and shown. No `mailto:`: it would lose the row, and the drawer is where the reader already is.

**P4d.8 A role's address is `/careers?role=<slug>`, read after hydration.** The page stays static, one file per language. Opening pushes an entry, so Back closes it. Esc goes back when the page pushed that entry and replaces when a link opened it, so Esc from a shared link can't leave the site.

**P4d.9 A gift card's amount is what the person chose, in their own currency.** Chips and limits are round numbers per currency (`GIFT_AMOUNTS`, `GIFT_LIMITS`), not conversions, and the card prints the amount as chosen. Changing currency in the header keeps the chip and clears a typed amount, since that was in the old currency. `cents` holds the USD value for the payment.

**P4d.10 The hand-over to checkout.** Continue writes the draft to this tab's session (`karvan-gift-draft`, memory if storage is blocked) and goes to `/checkout?gift=draft`. Names, e-mail and message never reach the address. It answers 404 until P5a; the tests allow exactly that. `GiftTicket` is the only card there is: the preview, and whatever P5a shows and sends, render the same component.

**P4d.11 The FAQ opens on one topic.** All 48 questions in the document, as the FAQPage data lists them, and the rest `hidden` until a chip asks: all at once ran to four screens at 1440. With no script every topic shows.

**P4d.12 The legal pages share one route, `legal/[slug]`.** The registry's four paths are unchanged. The refund, storage and third-party tables are drawn from the code, and `tests/unit/legal.spec.ts` fails if a storage key or a fetched host is missing from what they say.

**P4d.13 The code's refund edges win, and the help articles changed to match.** `refundPct(60)` gives 90%; the help article and FAQ said "more than 60" and "30 to 60". They now say "60 days or more" and "30 to 59", in both languages.

**P4d.14 `/about` shares the destination hero's frame.** `.dest-hero`, its one mask and its scrim, so the photograph fades into the page in either mode. Only the title's size and the crop are its own.

**P4d.15 `.dest-index-head` and `.dest-plan` moved to `sections.css`.** `<PageHead />` and the band are shared now, and these pages don't load `discover.css` otherwise.

**P4d.16 The consent card's words stay as P3 wrote them.** "Counts visits" and "Remembers your currency and language" describe what a site would do, and `/legal/cookies` says plainly that nothing reads those answers today. Whether the card should say so itself is under Open questions.

## P5a. Checkout (written in P5a, 2026-11-05)

**P5a.1 Where the booking lives.** Three places, and nothing else. The address holds the step, the party, the extras and the coupon, so Back, Forward and a reload land right and a link can be shared (P4b.12). This tab's session holds what a person typed: `karvan-booking-draft`, with memory when storage is blocked, and the page says so. The page's memory holds a card, which goes nowhere. `useSyncExternalStore` reads all three, with the server's copy of the address for the first paint, so there's no hydration difference and no effect that sets state.

**P5a.2 The server re-reads everything on each request.** `/checkout` reads `searchParams`, so it's dynamic: `getCheckoutState` reads the tour, the date and the seats from the book and answers a bad link with a designed state and a 200. The page carries one tour in one language, so the book isn't fetched to show a step. Once this browser has made a booking the server can't see it, so a browser with overlay changes asks the book for this one date's seats.

**P5a.3 What the hold does to the book: nothing.** Nobody competes for seats in the demo, and a seat count that dropped for fifteen minutes would have to come back by itself on every page. The hold is one moment per departure in `karvan-checkout-hold` (local, so a second tab agrees, and nothing about a person is in it). At zero a notice floats over the page, moving nothing under it; `/api/checkout/seats/<id>` reads the date again (not `router.refresh()`, which remounts the page and loses a card held in memory: LESSONS P5a.6), and it offers another fifteen minutes; if the date can't be had any more, it says so and offers other dates. Confirm waits meanwhile. Nothing typed is lost. A hold more than an hour past its end is forgotten, so someone coming back tomorrow starts fresh. A real backend reserves in `holdFor`.

**P5a.4 Money at checkout is exact.** Dollars keep their cents and tomans go by the thousand, on the summary, the review, success, tracking, the invoice and the voucher, through `exactShares` for a booking's lines and `exactParts` for parts paid in turn. `payment.chargedAmount` is that same figure, so it's no longer always whole: the schema relaxed from `int()`. The tour page's widget stays rounded, since nobody pays that number. `/track-booking` moved to exact money too, seeded bookings included.

**P5a.5 The charge is in the currency on screen.** Prices are set in dollars (Booking conditions) and charged in the visitor's currency at the fixed rate, and the payment step says which, with the rate. `booking.currency` records it. USDT is the exception: 1 USDT = 1 dollar in this demo, and it says so.

**P5a.6 Three plans.** `paymentSchedule` takes `deposit`, `installments` or `full`, and it's the only place a schedule's rounding happens. Three payments are new: equal, whatever a division leaves going on the first, due today, midway, and on the balance date. They need 90 days (`INSTALLMENT_MIN_DAYS`), so the third lands at least 30 days after the first. `scheduleItem` and `payment.kind` gain `installment`. After the first of three a booking is `deposit_paid`, the nearest word the status list has: P6a and P7b may want to word that.

**P5a.7 What each method writes.** Card, PayPal and wallets: `pay` is `deposit` or `full`, a `succeeded` payment, and a paid status. Bank transfer and USDT: `pay: "none"`, a `pending` payment row in the seed's shape, status `pending`, seats held, nothing in the ledger, and no voucher or e-ticket until the money comes. `PAYMENT_METHODS` gains `wallet`, since an Apple Pay payment isn't honestly "card"; the reference says which. A card's payment says "Visa •••• 4242" and nothing more. `recordPayment` closes a checkout booking to the cent.

**P5a.8 A coupon and a gift card together.** A coupon comes off the price before tax. A gift card is money, not a discount: it pays first, up to what's due today, and whatever is left stays on the card, even with a balance still to come. Both at once are fine, and the code box says so. A total reaching zero today needs no method: `method: "gift_card"`.

**P5a.9 A gift card sold isn't in the ledger.** It's a row in `giftCards` with `purchase` beside it, and no row in `payments`: a card sold is trips owed, not revenue. The ledger sees it when it's spent, as a `gift_card` payment on a booking, which is how the seed's cards work. P7e's list reads `purchase`. It's sold only by methods that pay at once, because it's sent as soon as it's paid; the others stay on screen and say why.

**P5a.10 A guest becomes a customer at confirmation.** `createCheckoutBooking` writes a `customers` row (matched by e-mail to an earlier guest of this browser, never to the seed), so tracking finds it with no change. A traveler row keeps a passport's last four and its expiry: **the whole number stops at the mutation.** `bookingOnly` marks a traveler who wasn't saved, and `accountApi.travelers` skips them. A saved traveler picked at checkout is reused.

**P5a.11 Who's signed in, in one small function.** `loadCurrentCustomer(role)` in `lib/site/checkout.ts`: the demo's role, `/api/checkout/me` for its traveler, and this browser's overlay for what's been saved since, with no book. P5b replaces the role and the route answers from a real session. Prefilling fills only what's empty, and never a passport's number.

**P5a.12 Ages and passports.** Fares go by age on the day the tour starts: under 2, up to 11, then adult. A mismatch says so and offers the fix, which moves that person to the right fare with what's typed intact, unless the party then couldn't travel, when it says what to change instead. The lead must be 18 on the day (a new promise). A passport expired today blocks. One running out before six months after the return only warns, since conditions let a number be corrected free at any time.

**P5a.13 The phone field isn't the library's component.** It uses `react-phone-number-input/min`'s functions, with the country in the checkout's themed list. The component can only arrive with its metadata, so loading it on intent would swap the input under someone's fingers. This input is there from the start and never changes, and the library arrives on the first reach for it.

**P5a.14 What's in the focused layout.** Logo, steps, badge, help, the consent card, the Demo Navigator's pill and error switch, and the page's own bar in P3's dock, through `dock-parts.tsx`. **No concierge:** it floats over a form someone is filling in and loads the book on its first question, and help is one link away in another tab. No back-to-top, no palette, no Lenis, no announcement. Each page brings its own header, because only the page knows its steps.

**P5a.15 The review edits in place.** Each part opens the same form you filled in, where it stands. So Confirm checks everything again, since anything may have changed, and says what's unfinished.

**P5a.16 Wallets are our own step.** PayPal, Apple Pay and Google Pay open a dialog of ours that says what a live site would do and lets the demo say yes or no. No third-party script, and P1's single-colour marks, so nothing wears their livery. The approval is kept in the session as "this method said yes", and nothing else. A refusal goes to `/checkout/failed`.

**P5a.17 Sample payment details.** `siteConfig.payment`: a TRC-20 address and an IBAN that each fail their own checksum, proved in `tests/unit/checkout.spec.ts`, with each shown beside a "Sample" chip and a sentence saying why. The QR holds the same address.

**P5a.18 Documents.** Voucher, invoice and e-ticket come from one module, `lib/pdf/booking-docs.tsx`, on a click, from the book's rows and `/api/shell/<locale>/documents`. The invoice exists from the start; the voucher and e-ticket wait for the first payment, on the success page and on `/track-booking`, whose two `mailto:` rows they replace. `downloadPdf` registers our two font families afresh for each document, since the second document in a tab lost letters on the first's (LESSONS P5a.8, and P5a.9 for what not to use).

**P5a.19 The success page reads what it can without the book.** A seeded booking comes from the server. One made in this browser is read from the overlay, with its tour from `/api/checkout/<locale>/after/<tourId>`. A reference that can't be one is a true 404, from the layout, before anything streams (UpFork L-PTR0). A well-formed one this browser hasn't got is a designed 200, because the server can't know. A gift card's code shows only in the browser that bought it.

**P5a.20 Nights before and after are extras of a new type.** The book had none and the brief asks for them. `ext-night-before` and `ext-night-after`, type `night`, are offered by any tour with a night in it through `offeredExtraIds`, without touching each tour's `extraIds`, so the seed's bookings are unchanged. The tour page's widget offers them too. Their words and $85 a night are new.

**P5a.21 "Secure" says only what's true.** The badge reads "Your details stay in this tab", which is what the code does. No seal, no standard, no body. Under Open questions in PROGRESS.

## P5b. Sign-in and system pages (written in P5b, 2026-11-06)

**P5b.1 The session is P3's role store, finished.** `useRoleStore` in `stores/shell.ts` now holds `{ role, account, until }`: a customer id for a traveler, a staff id for an admin, and when it ends. The key stays `karvan-role` and in localStorage, because the legal pages promise no cookies and a test (`legal.spec.ts`) holds the code to it: so there's no cookie, and no server-side guard. The boot script reads the same key and skips an ended session. The store moves `data-role` on `<html>` itself when the role changes, and a `storage` event in another tab rehydrates it, so the Demo Navigator, sign-in and sign-out don't each set it. An older `{ role }` with no person reads as the demo's own person for that role, so earlier tests that seed `{ role: "traveler" }` still work.

**P5b.2 Accounts live in the overlay, as hashes.** A registered account is a row in the overlay's `accounts` collection, which the book ignores and "Reset demo data" clears: e-mail, customer id, a 16-byte salt and a PBKDF2-SHA-256 hash, 100,000 rounds (OWASP's 2023 figure is 600,000; a real site hashes on its server with Argon2id, and `docs/CUSTOMIZATION.md` says so). Web Crypto where it exists; the same algorithm in JavaScript on a page without `crypto.subtle` (LESSONS P5b.2). The password is never stored, never in a URL, and the field is uncontrolled so it's never in the page's HTML either.

**P5b.3 The demo accounts accept the password their chip fills in.** Traveler `sara.ahmadi@example.com` / `travel-demo-2026` (the book's Sara), Admin `daniel@karvan.example` / `staff-demo-2026` (the operations lead). A demo's sign-in has to be public: the chip prints nothing, but the strings are in the code, and the reset page says the shared accounts keep their passwords instead of pretending to change them. They're compared in memory and stored nowhere. Persian or Arabic digits, ي and ك are read the same way at sign-up and sign-in (`normalizePassword`), so a Persian keyboard's digits work.

**P5b.4 Who needs the second step.** The admin account always, unless "Trust this device" was ticked in the last 30 days (`karvan-trusted-device`). Travelers don't, until P6b's security settings let them turn it on (the `twoFactor` flag is on the account row). The code stands in for an authenticator app's: six digits, five minutes, five wrong tries spend it, and the demo inbox shows it with a recovery code (six fixed codes for the demo admin, each once).

**P5b.5 Social sign-in is our own step.** Google, Apple and Facebook are our buttons with only their marks, in each brand's sign-in colours: Google's four-colour "G" (its guidelines require it), Facebook's blue, Apple's in the text colour. Each opens a dialog that says what a live site would do and signs in as the demo traveler. No script, no SDK, nothing that looks like their pages.

**P5b.6 What a real site would e-mail is shown in a demo inbox.** Magic link (a link and a six-digit code, 15 minutes), reset link (30 minutes), verification code (15 minutes). Each is single-use, only the latest of a kind works, and only a fingerprint is stored (`karvan-auth-tokens`), so a link works in another tab like one from an e-mail. For an address nobody uses, the page reads exactly the same and the inbox says a real site would send nothing. An e-mail never goes in a URL: it waits in this tab's `karvan-auth-flow`.

**P5b.7 "Keep me signed in"** means 30 days; unticked, 12 hours. Without cookies a session can't end when the browser closes, so the hint under the box says what it really does.

**P5b.8 Guards.** `GUARDS` in `lib/auth/guard.ts`: `/account` and `/onboarding` need a traveler (an admin passes too), `/admin` needs an admin. `RouteGuard` hides a private page's body by CSS from the boot script's `data-role` until the session is read, sends a guest to `/login?next=<path>` and shows a traveler at the console a designed answer. While `/account` and `/admin` aren't built, the 404 runs the same guard (`GuardedNotFound`), so a guest is sent to sign in and comes back to the address. `safeNext` takes only a path on this site, decoded up to four times, and drops the locale. Signing in without `next` lands on the home until P6a and P7a build their overview (`LANDING`, held by a unit test).

**P5b.9 What onboarding changes on the home.** A "Picked for you" band between the hero's strip and the recently viewed rail: the traveler's first name, what they chose (styles, budget, pace, home airport) and up to eight tours ranked by style, then budget, then pace, loosening budget and pace in turn when fewer than three fit, and saying so. Also the site's currency and, if chosen, the language. The answers are the customer's own `preferences` (`budget`, `pace`, `homeCity` added as optional fields) and `currency`, `locale`, through the overlay, so P6b's Preferences page edits the same record. The home reads them without the book; the tour index gained `styles` and `level` for it. The home city also becomes the visitor city the destination pages use for flight times.

**P5b.10 A distinct photograph and place per page.** Six auth photos came from P2b, but two had no place anyone could name (a misty forest, a desert at dusk): a location chip must be true, so forgot-password uses Arashiyama's bamboo and two-factor the desert outside Dubai from the destination library, and magic link and onboarding take Ha Long Bay and Kirkjufell. Quotes are the book's own five-star reviews in the page's language, three per page, never repeated between pages. The 404 keeps its dunes clear of pattern; the girih motif is on maintenance and offline, which have no photograph (they load nothing the network might not give them), and the error page has the misty road (`system-500`) faded into the page by a mask.

**P5b.11 `/500` keeps its name.** It's the number people look for, the Demo Navigator links to it beside the error switch, and B8 named it. It renders the same `ErrorView` as `error.tsx`, whose words moved to `common.error` so a thrown page always has them. The status link shows only when `NEXT_PUBLIC_STATUS_URL` names a real status page.

**P5b.12 One manifest for both languages.** `app/manifest.ts`: the Latin name a home screen shows in both languages, P1's icons (maskable included), and `translations.fa` with the Persian name for a browser that reads manifest translations; others ignore it.

**P5b.13 Maintenance ends on the hour.** The demo counts down to two hours after the current hour on the visitor's clock (a whole second, no hydration difference); `NEXT_PUBLIC_MAINTENANCE_UNTIL` sets a real moment. Coming soon counts to 21 days from the book's today at 09:00 Istanbul, or `NEXT_PUBLIC_LAUNCH_AT`.

**P5b.14 No service worker.** A worker would sit in front of every request, where Playwright's `page.route` can't see what it answers, and a cached page can outlive a deploy. So `/offline` is the page a PWA would show, and it says plainly that nothing is saved for offline use: the itinerary card points to the PDFs a traveler downloaded, and My trips waits for the connection. Adding a worker is in `docs/CUSTOMIZATION.md`.

**P5b.15 Field styles are shared.** The checkout's label, hint, error, warning, note and alert moved from `checkout.css` to `forms.css`, loaded by both layouts; `FieldError`, `TextField` and `CountryPicker` take an `errorScope` so the sign-in pages word their own problems.

**P5b.16 Forms in the browser use `zod/mini`.** The same rules and messages as zod's classic API, written as functions (`z.string().check(z.minLength(1, "emailRequired"))`), so only what a form uses is shipped. Shared helpers (`readTyped`, `isEmail`) live in `lib/digits.ts`, never beside a schema, so a page that only cleans text doesn't carry the library (LESSONS P5b.13). The mock API's schemas in `lib/schemas` stay on the classic API: they don't reach the browser's first load.

## P6a. My Karvan I (written in P6a, 2026-11-06)

**P6a.1 The account pages read the traveler's own file, not the book.** P2a's plan had account pages load the book on mount (DECISIONS P2a.3). The book is about 103 KB gzipped of JavaScript (P4c's measure), more than the whole budget of any of these pages, so they read what a real backend's `/me` would send: `/api/account/me`, a static file of the demo traveler's seeded rows (bookings, payments, refunds, invoices, travelers, threads, reviews, reward rows, collections, notifications, requests), asked for only when the session is that traveler's, exactly as `/api/checkout/me` is (P5b). An account made in the browser has no file. Either way `accountRows` lays the overlay on top with the book's own `applyCollection` (moved to `lib/mock/apply.ts`) and keeps only the rows whose customer is the session's: that filter is the one door, and `tests/unit/account.spec.ts` feeds it a leaky file and an overlay with someone else's booking. Money and points come from `lib/mock/selectors/money.ts` (`bookingMoney`, `ledger`, `rewardStanding`, moved out of `core.ts`, which re-exports them), so the console and the account count the same way. Public facts trips are drawn with come from `/api/account/<locale>/catalog` (tours, places, coordinators) and `/api/tours/<locale>/<slug>/trip` (days, stays, dates, extras, climate, packing), static files of what the tour pages already show. Writes (pay, cancel, change dates, add a traveler or an extra, message, review) go through the book's mutations on the press, like the checkout's confirm. Figures in PROGRESS, P6a, "Weight".

**P6a.2 What an admin sees in My Karvan.** The guard lets an admin in (P5b.8). Every account page then shows one designed notice: My Karvan is a traveler's space and shows no customer's trips to staff; "Open the console" and "View as the demo traveler" (the Demo Navigator's own role switch). An admin's session carries a staff id, and `useAccount` answers `staff` before any rows are read, so no customer's trip can appear by accident, whatever the address.

**P6a.3 A trip reference that isn't yours, or doesn't exist: one answer, status 200.** A booking made in this browser exists only in the browser, so the server can't know whether `/account/trips/TRV-XXXXXX` is someone's. Any well-formed reference gets the same page with status 200 and `noindex`; whether the trip is the session's is decided in the browser, after the session's rows are read, and "not yours" and "no such trip" are the same branch (`trip === null`), with the same words ("We can't find that trip in your account") and the same two ways on. Nothing keyed by the reference is fetched before that branch: the tour's files are asked for only for a trip the session owns. A reference that can't be one (not `TRV-` and six of its letters) is a 404 from the server, which says nothing about anyone's bookings. A real backend answers the same way: 404 to anyone for a malformed id, and the same "not in your account" for any id that isn't the session's.

**P6a.4 The phone's five tabs.** Home (overview), Trips, Saved (wishlist), Messages, More. Trips and messages are what a traveler on the road reaches for; the wishlist is the one place a phone visitor plans; everything else (payments, rewards, reviews, travelers and documents, notifications, settings) is under More, a bottom sheet with the tier card, language and currency, and "Book a new trip". Persian labels are short words: «خانه»، «سفرها»، «پسندها»، «پیام‌ها»، «بیشتر», where the sidebar says «نمای کلی» and «علاقه‌مندی‌ها». Measured at 390 px: each tab is 77.6 px wide and these take 19 to 33 px; «علاقه‌مندی‌ها» would take 57.4 and fit, but reads as a sentence beside four short words, so the bar uses one word of about the same length for each. The bar sits in the focused dock with the consent card and the Demo Navigator's pill (P5a), so nothing lands on anything, with the home indicator's inset under it.

**P6a.5 The sidebar.** Ten places in the brief's order. From 1280 px it folds to icons on a button and remembers it (`karvan-account-rail`, listed in the storage notice), read by the boot script before the first paint, so a reload never jumps; from 768 to 1279 it's the icon rail, with names on hover and focus; under 768 the tab bar. The words fold by their own width (`max-inline-size`), so the icons never move and nothing is clipped at the sidebar's edge.

**P6a.6 The readiness checklist, item by item.** Passports: every named traveler's passport valid six months past the trip's end (P6a.9). Every traveler named: named rows as many as seats. Dietary needs on file: they come with each named row, so it's done when every seat is named, and it says how many have a need. Insurance: an insurance extra on the booking. Balance paid: nothing due, else its due date. Voucher and tickets: the status line's documents step (with the first payment, P4c.16). Packing list: the status line's briefing step, the trip pack 14 days before (P2a.11). The ring is done over seven. "Visa applied" isn't an item: the book has no visa field, and a tick there would be a claim nobody checked; the visa support letter is in Documents, with the first payment.

**P6a.7 The weather chips are climate normals.** The tour's first place's high, low and rain for the trip's month, from the climate table the tour page charts, labelled "Typical December in Istanbul: averages, not a forecast".

**P6a.8 The travel map is an SVG, not MapLibre.** Natural Earth's 1:110m countries from `world-atlas` (`scripts/build-world-map.mjs`): 110 KB, 32 KB gzipped, a static file fetched when the map is a screen away. Visited countries filled in the brand colour, the next trip's outlined and dashed, a dot on each place (the Maldives are too small for this scale and are only a dot). No tiles and no WebGL to fail from Iran. North up in both languages.

**P6a.9 The passport rule.** A passport should be valid six months after the trip ends (`EXPIRY_WARN_MONTHS`, the checkout's own rule). It's the common rule, not every country's, and the Travelers tab says so in a sentence.

**P6a.10 Re-pricing a booked trip.** `requote` reads the booking's own lines back into `quote` and changes one thing: a date's seat price (its sale price if it has one), a traveler more at the fare of their age, or an extra. A coupon's discount stays the amount it was when booked, and taxes follow the new subtotal. With no change it gives each of the book's 320 bookings its own total back to the cent (unit test). `amendSchedule` keeps paid parts, puts a dearer difference on the last open part (or due today when nothing is open, and never on a day that has passed) and takes a cheaper one off the open parts, last first; when what's been paid is more than the new price, the schedule is the price paid at once and the rest is a pending refund. The tabs preview with the same two functions the book then applies.

**P6a.11 Attachments and review photos stay in the browser.** Up to three files of 5 MB on a message, six photos of 8 MB on a review; refused with a sentence over that. They're shown on this page and never sent: a message's row carries its words, and a review's `photoIds` is empty. Both composers say so.

**P6a.12 Pay now is the checkout's card step.** P5a's `CardForm`, its demo cards and `cardVerdict`, and `recordPayment` through `payOwn`, which first checks the trip is the session's. The choice is the next part or everything due. Card only: a transfer or USDT means waiting, which a trip page doesn't need for a balance.

**P6a.13 Changing dates.** Any later date of the same tour that isn't cancelled and has a seat for every traveler, eight at most, each showing its fare difference. No fee of our own: the difference is all (an open question).

**P6a.14 The cancel flow.** A reason (five, and an optional note) → the sum and a confirmation → what happened. The refund is `cancelQuote`: `refundPct` and the policy tiers on today's date, rounded as `cancelBooking` rounds it, which `cancelOwnBooking` then calls. The calculator draws `refundTiers` with "today" marked.

**P6a.15 Messages.** A trip's first message starts a thread with the booking's own coordinator (`startBookingThread`); later ones join it. After sending, the coordinator shows as typing for 2.6 s, standing for delivery, then the page says the reply usually comes within one working day (P2a.11's promise). No reply is invented.

**P6a.16 Requests are leads matched by e-mail.** A lead has no customer id, so the Requests tab shows the leads with the customer's e-mail, as a real CRM would link them, with the lead's stage as the proposal's status. The demo traveler has none in the seed; a request she makes in /plan-a-trip with her e-mail appears.

**P6a.17 Where a traveler lands.** `LANDING.traveler` is `/account`. Onboarding still ends on the home's "Picked for you" (P5b.9).

**P6a.18 Money on the account pages** is in the visitor's display currency, through `exactMoney` and `exactPartsText` (P5a.6), as `/track-booking` does; a receipt adds what was charged in its own currency when that differs; the payments tab says which currency the trip was booked in.

**P6a.19 One insurance per booking.** With a level on the trip, the Add-ons tab shows the other levels with "Your trip already has insurance" and no button: two policies for one trip would pay twice for one cover. Changing level is a request through the coordinator.

**P6a.20 What the account pages fetch.** Every page: `/api/account/<locale>/catalog` (preloaded by the layout; 24.8 KB, 5.6 KB gzipped) and, for the demo traveler, `/api/account/me`; the overview adds the tour index (the site's own static file), the next trip's `/api/tours/<locale>/<slug>/trip` for its weather, and, a screen before the map, `public/maps/world.json`; a trip's page adds its tour's `trip` file. None is JavaScript.

## P6b. My Karvan II (written in P6b, 2026-11-07)

**P6b.1 A guest's saved trips, after signing in.** Nothing moves and nothing is lost. The hearts are this browser's list (`karvan-wishlist`, `ids` and `places`), and the wishlist page shows the ones no board holds yet as "Saved on this device", with "Move to…" or "Start a collection" on each, and the saved places as chips. A board is the account's (`collections` rows); moving a heart onto a board keeps the heart, so the tour page's heart stays filled. Taking a trip off a board leaves it in "Saved on this device". A live site would merge the device's hearts into the account at sign-in, on its server; the demo has none to merge on, and copying them silently into a board would decide for the traveler where they belong.

**P6b.2 "Share" a collection.** There's no server in the demo to hold a public page of a board, so Share sends what is public: the board's name and each trip's own address, through the Web Share API where the browser has it, and the clipboard otherwise. The page says so under the button ("A page for the collection itself needs the live site's server"). No third-party script, and no link that pretends to be a shared board.

**P6b.3 Compare from the wishlist** fills the site's own compare store (up to three, P4c's `/compare`), never a second compare page. Sort is by the day saved (hearts have no day, only their order, newest first) or by today's price from the tour index; a price drop is P6a's rule, two real prices compared.

**P6b.4 One review composer.** The reviews page writes and edits with P6a's `ReviewPrompt` (`existing` and `onDone` added), the same `reviews` rows. "Publish without my name" sets `anonymous: true` on the row, which keeps the name for the console (P7d); every public reader goes through `publicAuthor` (`lib/site/review-author.ts`): "A Karvan traveler" and a neutral avatar seed, the country kept. A review written in My Karvan earns 150 points through a reward row keyed by its booking (`rwd-rev-b<ref>`, the seed's own form), so deleting it and writing it again earns nothing more; a deleted review's points stay. In the demo the tour pages show their seeded reviews only (rendered from the seed on the server), and the thanks says so instead of claiming the review is on the tour page.

**P6b.5 The transaction table.** A plain table that sorts by date or amount (dates newest first, amounts largest first on the first press), filters by status, method and trip from the address (the filters load on intent), opens a row's trip, and turns into one card per payment under 48rem. Not TanStack Table: a traveler has a few dozen rows, and P7a's console DataTable (virtualising, pinning, bulk actions, saved views) is the general one. All P7a might take from it is the phone layout's CSS (`.tx-table` in `account-mine.css`) for its card mode.

**P6b.6 Files stay in the browser.** Vault scans live in this browser's IndexedDB (`karvan-files`), keyed by the document's id, never uploaded; with storage blocked they live in memory for the page view and the page says that instead. Limits are P6a.11's: 5 MB, a photo or a PDF. A kept file's name is `passport.pdf` or `visa.jpg`, never the file's own name, which may carry a passport number. The profile photo is cropped on a canvas to 256 px and kept as a JPEG data URL under `karvan-avatar`, from at most 8 MB. Both keys are in the storage notice.

**P6b.7 Co-travelers and the passport rule.** A saved traveler is a `travelers` row without `bookingOnly`, edited and added with the checkout's fields and `travelerProblems` (today's date in place of a trip's); a passport number is typed and only `•••• 1234` kept. The chip is P6a's rule, checked against the next trip the traveler is booked on, or against six months from today when there's none; a visa or certificate is flagged 30 days before it ends. Removing a traveler who is on a booking only takes them off the saved list (`bookingOnly`), so no trip loses a name.

**P6b.8 How far the calendar reaches.** The traveler's choice (Gregorian or Jalali, `preferences.calendar`) changes `intlTag` for every date on every account page, P6a's included: `AccountGate` sets it before a page draws its rows, which happens only after the session is read, so nothing the server rendered disagrees. Leaving the account pages puts the language's own calendar back (the site's pages are rendered on the server in it). Persian digits stay in Persian either way.

**P6b.9 One preferences record.** Onboarding (P5b.9) and the Preferences and Profile pages write the same `customer.preferences`: interests are its `styles`, budget and pace are its own, the home airport is its `homeCity`. New optional fields: `calendar`, `units`, `dietary`, `seat`, `room`, `bio` and `notify` (the matrix and quiet hours); `savePreferences` now keeps them when onboarding saves again. Marketing consent is the `newsletter` tag the register form already sets. Every choice saves as it's made: no page here needs a second click to submit.

**P6b.10 A traveler's two-step sign-in is real TOTP.** RFC 6238 over HMAC-SHA1 in plain JavaScript (`lib/auth/totp.ts`, checked against the RFC's vectors), because `crypto.subtle` is missing on the LAN review server (P5b.2). Setup: scan the `otpauth://` QR (or type the key), prove the app has it with one code, keep ten recovery codes shown once and stored only as fingerprints; nothing changes until the code matches. A code works once per 30-second step, one step either side. Sign-in asks for it from then on (`whoIs` reads `security.ts`), and the two-step page's demo inbox shows "what your app shows now" so a visitor without an app can go on; the traveler's own recovery codes work once each. Turning it off asks for the password. The secret lives in this browser's overlay (`security` rows); a live site keeps it on its server.

**P6b.11 Devices and sign-ins.** "This browser" is real (named from its user agent), and so is every sign-in made in it (`signIns` rows, written by `finishSignIn`). The other three devices and their sign-ins are examples, labelled "Example", and "Sign out other devices" marks them signed out: a demo act the page explains. History is kept 90 days (an open question).

**P6b.12 Points, what they buy, and referrals.** A point is worth 10 cents, because the book earns one per $10 of a finished trip: 1% back. The catalog: $25, $50 and $100 of travel credit (250, 500 and 1,000 points), a private airport transfer (800) and a room upgrade on the next trip (1,500). Travel credit becomes a gift card in the traveler's name, so the checkout's gift card field takes it and Payments lists it; a transfer or an upgrade is a voucher code sent to the coordinator. A redemption carries a request id made when "Redeem" asks once, so a double click or a retry is one redemption, and the book refuses one the balance can't pay, so points never go below zero. Spending never lowers a tier (tiers follow points ever earned, P2a's rule). "Give $100, get $100": the seed's referral reward rows were 500 points, worth $50; they're 1,000 now (`REFERRAL_POINTS`), worth the $100 P6a's card promises, paid when the friend is back from a first trip. Invited friends are the inviter's own `referrals` rows with a first name only. The referral link is `/register?ref=<code>`, the code a hash of the customer id: it names nobody.

**P6b.13 What "Delete my account" does.** Three steps: what goes and what stays, a typed word (DELETE or «حذف»), then one red button. For an account made in this browser: its sign-in row is deleted (the address can register again); the customer is kept as "Former traveler" with no e-mail or phone and `deactivated`, because bookings, payments and invoices stay for the operator's records; saved travelers not on a booking, documents and their files, collections, cards, notifications, invitations, two-step and sign-ins go; reviews stay without a name. For the shared demo traveler: she can't be deleted for the next visitor, so it takes back everything this browser changed for her (her rows' overlay entries, her settings, photo and files) and nothing else. Either way it signs out, and no other customer's rows change (unit and browser tests compare the overlay before and after).

**P6b.14 The data download** is the session's rows from `useAccount()` as one JSON file, `karvan-my-data-<day>.json`, with two-step's on or off and its date but not its secret or fingerprints, documents' records but not their files, and a gift card sent to someone without the recipient's e-mail.

**P6b.15 Notifications.** The centre groups by day in the reader's own time zone and calendar, newest first, fifteen at a time; opening one marks it read. The matrix is six topics by four channels, saved as each switch moves; security by e-mail can't be turned off; quiet hours hold texts, WhatsApp and push, never security. The first sentence of the section says the demo sends nothing at all.

**P6b.16 What the P6b pages fetch and carry.** Nothing new on the first load beyond P6a's two files; the tour index (wishlist) and the book (on a write, as P6a's pages do) come on intent. Each page's own words come through `PageMessages` (`components/account/page-messages.tsx`), merged over the layout's, so the layout no longer sends P6b's namespaces to every account page.

## P7a. Ops: shell and kit (written in P7a, 2026-11-07)

**P7a.1 Links to pages a later phase builds.** The console lists every §10.2 page from the start: the sidebar, Quick create, the shortcuts, ⌘K's results and the widgets' "View report" all name a registry route id, never a typed path, and an unbuilt one answers 404 until its phase flips it to `built`. The allowance in `tests/fixtures/admin.spec.ts` is `PLANNED`, every admin route whose registry status is `planned`, read from `ROUTES` at run time: a link may answer 404 only while its route is in it, and a built page that 404s fails the test. Each later phase's flip of its own pages takes them out with no edit to the test; `tests/unit/admin.spec.ts` also checks that every console target is an admin route and that every planned one belongs to P7b–P7g.

**P7a.2 One shell mechanism, shared.** `components/account/shell.tsx` isn't forked. What both shells need moved out and is now shared: the fold (`createRail` in `lib/shell/rail.ts`, which My Karvan now uses too) and the width (`createSidebarWidth`), both set on <html> by the boot script from `karvan-admin-rail` and `karvan-admin-width` before the first paint; `PopoverButton` and `Badge` as they were, with a console popover name loading the console's own chunk (`popoverLoaderOf`); the popover's frame (`PopoverFrame`, which the site's `UtilityPopovers` now uses); `PanelsHost` with a `palette` prop, so ⌘K opens the console's palette with P3.11's key buffer; `BottomTabs` for the phone's five; the dock's corners from the page's edge, not the window's (`html:has(.admin-app) .dock-corners`, P6b.8's rule), and the dock's page-bar slot centred in the content column for the bulk bar. The console's sidebar has its own look and parts (groups, nested pages, the menu's search, resizing), which My Karvan doesn't.

**P7a.3 ⌘K over the book.** Bookings, customers, tours and invoices come from `searchIndex` (the book, overlay applied), loaded with the palette's first open. Matching is ours (`searchConsole`, every word in the row's folded text, both languages and the ids), not cmdk's: about 840 records in two scripts. A customer's e-mail finds them but is never shown, and every hit opens by its id. Type filters show each kind's count; "All" shows five of each. The last six records opened are kept as kind and id (`karvan-admin-recent`), never a name.

**P7a.4 The console's notifications.** All lists the staff member's own `notifications` rows and, at the top, the refund requests waiting on a decision: those are the `refunds` rows themselves (`staffInbox`), so "Approve refund" is `decideRefund`, the same row P7e's queue and the traveler's tracker (P6b) read, and the bell's count (unread plus decisions), the sidebar's Refunds badge and the action center drop together. Mentions are colleagues' notes on bookings that name the person as `@First`; the seed writes none, so the tab shows its designed empty state until P7b's notes add some. System is the `system` kind.

**P7a.5 The DataTable's state.** In the address, through nuqs: the sort (`sort=total.desc,start.desc`), the facets (`f=status~pending|confirmed`), the view and the peek (`peek=<id>`), ids and codes only, so a reload and Back keep them. The search box's words are not in the address (they are often a person's name or e-mail, and addresses end up in history, logs and referrers): they stay for the tab in `karvan-table-search`. Saved views, density, hidden and pinned columns and widths stay in this browser under `karvan-tables`. A page with two tables gives one a `urlKey` prefix. Rows become cards when the table's own width is under 720 px (by default), which beside the rail at 768 it is. A table given `maxHeight` (a box on a page of other things) keeps its cards in that box; a list page lets the window scroll them (LESSONS P7a.16).

**P7a.6 The CSV.** For a spreadsheet first: UTF-8 with a byte-order mark (Excel reads Persian as mojibake without it), CRLF, RFC 4180 quoting. Headers in the reader's language, as on screen; money in the book's currency with it in the header ("Total (USD)") and two decimals; Latin digits, a dot for decimals, ISO days; a status in the reader's words. A text cell starting with `= + - @` or a tab gets an apostrophe (OWASP CSV injection). The rows are what the table shows, or the chosen rows when some are chosen; the columns are the visible ones. Named `karvan-<table>-<operator's day>.csv`.

**P7a.7 Money in the console** is the book's own currency, US dollars, in both languages and whatever the site's display currency: a report converted at the site's display rates would disagree with its own ledger. Persian shows it with Persian digits.

**P7a.8 The date-range context.** One choice for the whole console (`stores/console.ts`, kept in this browser): 7, 30 or 90 days, 12 months (365 days) ending today, or days picked on P3's calendar (Gregorian or Jalali, days as calendar strings, never through `toISOString`: L-VHAN). "Compare" shows the deltas and the previous period's dashed line; the period before is as long and ends the day before, as the selectors compute it. The revenue chart's 7D/30D/90D/12M tabs are its own and start from the context's preset.

**P7a.9 The dashboard's widgets.** Each is its own query (`reportsApi.part`), so one fails, empties or refreshes on its own, and a range change keeps the last answer on screen until the next arrives. Hide is reversible from the line under the head; order and hidden cards are kept in this browser (`karvan-admin-layout`); "Reset layout" puts them back. Drag uses dnd-kit, loaded when "Edit layout" is pressed, with its keyboard sensor and a Move up / Move down pair on every card (§14). Grid columns come from the content column (12, 2 or 1). The Recharts drawings and the top-tours table load as their cards come within 320 px of the screen (`Near` in `near.tsx`), each holding its own box, and every skeleton has its content's height, so nothing moves (CLS 0); Recharts still loads with the first view at 1440, where the revenue chart is (PROGRESS, "Weight").

**P7a.10 The workspace switcher** lists the company's offices from `siteConfig.company.offices` under the operator's name (`siteConfig.company.shortName`, "Karvan Journeys"): "Istanbul, head office" and "Isfahan, trip desk". The demo keeps one book for both, and choosing the other says so instead of pretending its numbers changed.

**P7a.11 The sidebar's counts** come from `consoleBadges`: refunds is `actionCenter().pendingRefunds.length`; reviews and leads are the action center's lists; support is the open conversations unread by staff; bookings is `bookingsNeedingAction` (awaiting payment, or a balance due within seven days), which P7b's "Needs action" view should reuse.

**P7a.12 TanStack Table 9, kept.** The DataTable is on `useTable` with thirteen features registered once at module scope, as v9 asks. The component reads the instance through small local types (`RowApi`, `TableApi`, `ColumnApi` in `data-table.tsx`) and passes the options once, cast, so a list page never meets v9's feature-typed generics. No fallback to 8.21.3 was needed.

**P7a.13 The form kit.** react-hook-form with zod/mini (the browser's zod, P5b.16) and the site's own fields (`TextField`, `PhoneField`, `CountryPicker`, `DateField`, the themed `Select`), with problems worded under `admin.form.errors` (a new `ErrorScope`). The stepper checks one step's fields; autosave keeps a draft in this browser (`karvan-form-drafts`); the diff review lists each change before an edit is saved; Tiptap and the dropzone load when someone reaches for them. Files stay in the browser, under P6a.11's limits (three files of 5 MB, a photo or a PDF).

**P7a.14 The destinations map.** A still first, drawn from P6a's world outlines (`components/maps/world.ts`, now shared) with a bubble per place; MapLibre fades in over it when the card reaches the screen on a wide one, and on a phone when asked. The live map's bounds go the short way round (across the Pacific when that box is narrower). A blocked tile server leaves the still and a line with a retry.

**P7a.15 The keyboard.** `g` then d, b, p, t, c, i, r, a or s goes to a page; `c` then b, t, c, p or i creates; `?` lists them, `[` folds the menu, Shift+D switches light and dark, Ctrl K or `/` searches. None fires in a field, a dialog, a menu or a list, or with Ctrl, Alt or the meta key held.

## P7b. Ops: bookings and departures (written in P7b, 2026-11-08)

**P7b.1 Every console action is one of the book's mutations, and reuses its sums.** Rescheduling is P6a's `moveBookingDates`, now with a staff path (`customerId` null: any open booking, audited `booking.rescheduled` as the staff member), re-priced by `requote` with the schedule by `amendSchedule`; a cheaper date leaves a pending refund. Its confirm reads `previewMove`, the same `moveQuote` and `priceChange` written nowhere, so the numbers on the dialog are the numbers written. Cancelling is `cancelBooking` with the policy's `refundPct`, or a share staff choose (all, nothing), the audit keeping both. A refund by hand is a `refunds` row waiting for its decision (`requestRefund`), at most what's paid less refunds out and waiting. Recording a payment is `recordPayment`, which moves the status by what's paid. Status changes go through the status machine (P7b.3), assignment is `assignBookings`, notes `addBookingNote` (now audited), messages `sendBookingMessages` (P7b.10). A new or duplicated booking is `createConsoleBooking`, the checkout's `createBooking` with its own `draftId` (`adm-…`, made at the first press of Create) and staff's pricing inputs (P7b.8). An edit is `editBooking`: `requote` from the booking's own lines with what changed, so an edit that changes only the date is exactly the move. Departures: `createDepartures` by `planDepartures`, `updateDeparture`, `applySeasonPrice` by `planSeasonPrice`, `addBlackout`/`removeBlackout`, `messageDeparture`. Every write has its audit event, with a `detail` (codes and numbers, a reason as typed) that the Activity tab words.

**P7b.2 On the bookings list a press on a row opens the side peek, not the page.** §10.4 asks for it ("row click → side peek drawer with summary and quick actions, full page link"), and it is Ramin's own prompt for this page; BUILD-RULES' clickable rows is kept in spirit: the whole row answers, the reference in it is a real link to the page, Ctrl or ⌘ opens the page in a new tab, and the peek's foot is the full-page link. The DataTable gained `rowOpens="peek"`; every other table still opens its record's page. Open question.

**P7b.3 The status machine** (`lib/admin/booking-flow.ts`, `judgeMove`), the board's drops, the bulk "Change status" and the server's `moveBookingStatus` all ask it:
- Pending → Confirmed: allowed (a label: the seats are confirmed).
- → Deposit paid, → Fully paid: never a label. If the money isn't there, the move opens Record payment with what's missing (the first part less what's paid, or everything due); the payment moves the status. If it is there already, allowed.
- → Cancelled: opens Cancel, with its refund.
- → Pending: refused ("a booking doesn't go back to pending").
- Fully or deposit paid → Confirmed, Fully paid → Deposit paid: refused ("money received doesn't un-pay: refund it instead").
- → Completed: only once the trip has ended and nothing is owed.
- From Completed or Cancelled: refused (final).
The bulk change offers only the label moves (Confirmed, Completed) and counts what it couldn't move.

**P7b.4 The saved views are selectors.** All, Needs action (`bookingsNeedingAction`: awaiting payment, or a balance due within seven days: the sidebar's count), Upcoming departures (leaving within 30 days, open), Unpaid balance (owing money, neither cancelled nor completed) and Cancelled, in `bookingQueues`. Each row carries its queues, filtered by hidden facets the toolbar doesn't show (`facet.hidden`), and each tab's count is `bookingQueueCounts`, the selector's length, never a count of what's drawn.

**P7b.5 The address holds ids and codes only.** The views, facets (status, payment status, tour, destination, departure range, agent, channel), the sort and the peek are in it; the departure range is a code (already left, within 7 days, 8–30, 31–90, later), not a date, so no date is written to the address either (UpFork L-VHAN). A booking's tab and a manifest's tab are `?tab=`, replaced in place.

**P7b.6 A tour's colour on the calendars is its first style's chart token.** P1's six series tokens are the ones checked under deuteranopia, protanopia and tritanopia in every theme (P1.18); eight styles share them in pairs that read together (beach with wellness, honeymoon with luxury). Colour is never alone: every bar names its tour, a pending booking is hatched, the legend is the filter.

**P7b.7 The calendar.** Month, Week and Timeline (rows are tours, 42 days across). A booking moves only to another date of its own tour with room for its party: while it's held, those dates light up and every other cell is disabled, so the arrow keys go straight from one valid date to the next (`jumpCoordinates`, by geometry, no RTL branch: P3.19). Space lifts, Space or Enter drops, Escape puts back; Enter on a booking opens its card, whose "Move to another date" lists the same dates as buttons (the way without dnd-kit). A click within 400 ms of a drop is ignored (UpFork L-GNKE). In Persian the month is a Jalali month and weeks start on Saturday; in English weeks start on Monday; the grid's direction runs them right to left. Days are the demo's ISO days throughout. On a phone the month is dots and a day's list under it, the week an agenda.

**P7b.8 Staff's pricing is the site's quote with more inputs, never a second calculator.** `quote` takes `adjustments`: a share off (after any coupon) and an amount either way, each a line of kind `adjustment` before tax, its reason in the label ("Adjustment: Returning traveler"); a seat price by hand replaces the departure's. One reason covers them all and is required. The booking keeps the inputs as typed (`pricing`) for the edit to show; once booked an adjustment is an amount, as a coupon's discount is (P6a.10). The wizard's live summary runs `quote` with exactly the inputs `createBooking` passes, so its total is the booking's, and with no inputs it is the checkout's `priceBooking` to the cent (unit test and spec).

**P7b.9 An unknown reference or departure id gets a designed answer; a malformed one is a 404** (P6a.3's rule): a booking or departure made in this browser exists only in this browser, so the server can only tell the shape.

**P7b.10 Nothing is sent.** A confirmation, a reminder, a payment link, a composer message or a departure note is a staff message in the booking's conversation (a `threads` row, `channel` e-mail or WhatsApp, `template`), a notification for the traveler and an audit event: Sara reads it on her messages page. Every place that sends says so ("Nothing leaves the demo"). A reminder or a payment link skips a booking that owes nothing, and says how many. "Send a payment link" makes the booking with no payment row (it waits as pending) and writes the link to the traveler's trip page.

**P7b.11 Does a departure made or changed in the console reach `/tours/[slug]`? Yes, for the browser that made it.** The tour page renders its dates from the seed on the server, and its booking widget and dates table (`useLiveDepartures` in `booking-store.tsx`) read the book through the API, with this browser's overlay, as soon as the visitor has any change, which a console change is. So a date added, re-priced or filled from the console shows there with its seats and price in the same browser; another browser sees the seed (the server never sees an overlay), as with every demo change. Unlike P6b.4's reviews, nothing here waits for a backend. A real backend serves one book to everyone.

**P7b.12 Departures.** Bulk-create takes weekdays, a window and every one to four weeks (at most 120 dates); its preview and its writing are `planDepartures`, which leaves out the past, dates already on sale, blackout days and days outside the tour's season (`seasonMonths`, the book's rule), each said so. A new date is built as the seed builds one (its band's price, its guide), with the capacity typed. Seasonal pricing sets a window's upcoming dates to the tour's base price plus a share (−30% to +50%), a date on offer keeping its share off. Blackouts are a new collection (`blackouts`), seeded with the two office closures at their next date (Nowruz, year end); a date already on sale inside one stays and is listed. Capacity can't go below the seats taken; a date with travelers can't be cancelled. Transport is set on the departure (`transport`).

**P7b.13 The manifest.** A passport is what the book keeps, its last four; one valid less than six months after the trip's last day is flagged (the action center's rule). "Message all travelers" writes one message per booking, to the traveler who booked for the others (a traveler has no address of their own in the book), and marks each of that booking's travelers as messaged. The rooming list is worked out from each booking's party each time and stored nowhere (`lib/admin/rooming.ts`): rooms paid for alone are singles, couples (a spouse) doubles, other pairs twins, an adult left over a twin share for the guide to match, children in the party's first room (triple, family), a cot for an infant; never across bookings; names as on the passport.

**P7b.14 The board** shows every open booking; Completed and Cancelled hold the last 30 days. A column shows 24 cards and "Show more". WIP limits on the two columns where work waits: Pending 12, Confirmed 15 (open question). Cards are dragged by a handle, so the reference stays a link.

**P7b.15 Each page sends only its own words** (`ConsoleMessages`): `adminBookings` to the list, calendar, board and a booking's page; `adminWizard` with it to new and edit; `adminDepartures` with the shared actions to the three departure pages.

## D. Open questions for Ramin

Nothing blocks the build. Two things are only his:

1. **The name.** "Karvan" comes from the brief. I did not search trademarks or existing travel brands with that name, so
   check that before the template is listed publicly.
2. **Reading the Persian.** Whether the `fa` copy is natural, fluent Persian is something only he can judge. The
   hand-written flagship tours and destinations arrived in P2a; he can spot-check them now
   (`src/lib/mock/content/destinations/body/iran.ts`, `tours/body/persian-heartland.ts`), or wait for the P8 review
   link. Default if he says nothing: P8.
3. **Visa lines for Iranian passports.** The Persian visa notes were written from memory and general sources, and kept
   deliberately loose (`visaNote` in each destination, some tour FAQs). A reader who knows these rules may want to check them
   before listing. They're demo copy for an invented company, but an Iranian will read them.

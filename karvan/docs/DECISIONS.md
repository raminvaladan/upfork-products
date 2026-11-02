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

## D. Open questions for Ramin

Nothing blocks the build. Two things are only his:

1. **The name.** "Karvan" comes from the brief. I did not search trademarks or existing travel brands with that name, so
   check that before the template is listed publicly.
2. **Reading the Persian.** Whether the `fa` copy is natural, fluent Persian is something only he can judge. The
   hand-written flagship tours and destinations arrive in P2a; he can spot-check them then, or wait for the P8 review
   link. Default if he says nothing: P8.

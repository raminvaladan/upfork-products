# Karvan — build log

One section per phase, newest last, each ending with the handover for the next phase. The brief is `docs/BRIEF.md`; how
it is built is `docs/BUILD-RULES.md`; the phase map is `docs/PHASES.md`. Lessons go to `docs/LESSONS.md`, choices to
`docs/DECISIONS.md`, the checklist is `PLAN.md`.

---

## P0 — Plan (2026-11-02)

### What was built

- `package.json` (name `karvan`, private, `packageManager` pnpm 12.8.1, `engines.node >=22`, empty `scripts` for P1),
  `.gitignore` (adds `.cache/`, `.env*` except `.env.example`, Playwright output, `/AGENTS.md`), `LICENSE` (MIT, UpFork 2026,
  with the demo-photo, fictional-data, font and icon notes).
- `docs/STACK.md`: every §3 package with its exact version, 16 departures from the brief or from `latest` explained,
  two ready-to-copy dependency blocks, the `pnpm-workspace.yaml` to use, and notes on the risky ones.
- `PLAN.md`: 450 checkbox lines plus a 67-row matrix table — all 129 registry routes (generated from the registry,
  grouped by phase), every §7 global component, the 15 home sections, the 11 dashboard widgets, all 66 rows of the §12
  matrix plus the Shared DataTable, every §17 deliverable, and a coverage map from each brief section to its phase(s).
- `src/config/routes.ts`: the typed registry (129 entries) with helpers for the Demo Navigator (`groupedRoutes`,
  `accessibleTo`), the sitemap (`sitemapRoutes`), links (`hrefFor`, `exampleHref`, `withLocale`, `splitLocale`,
  `matchRoute`) and QA (`qaVariants`, `qaTargets`, `keyRoutes`, `plannedRoutes`), plus `summarize()` and `validateRegistry()`.
- `docs/DECISIONS.md` (18 ambiguities with the choice made, 6 technical choices), `docs/PROGRESS.md` (this file),
  `docs/LESSONS.md` (6 lessons). `docs/BRIEF.md`, `docs/BUILD-RULES.md`, `docs/PHASES.md` committed as the orchestrator left them.

### Route totals

| Group | Pages | Other | Entries |
|---|---|---|---|
| Site | 25 | — | 25 |
| Booking | 3 | — | 3 |
| Auth | 8 | — | 8 |
| Account | 16 | 1 redirect (`/account/settings`) | 17 |
| Admin | 65 | 1 redirect (`/admin/settings`) | 66 |
| System | 4 (`/maintenance`, `/coming-soon`, `/offline`, `/design-system`) | 2 boundaries (`/404`, `/500`), 4 handlers (`sitemap.xml`, `robots.txt`, manifest, `/api/og`) | 10 |
| **Total** | **121** | **12** | **129** |

About 125 was the brief's figure: 121 pages plus the two error screens is 123, so the registry matches it. The Admin
count is the "~65 routes" of §10.2 exactly. 22 routes are dynamic; 9 are key pages. Per phase: P1 1 · P4a 1 · P4b 2 · P4c 7 ·
P4d 17 · P5a 3 · P5b 15 · P6a 3 · P6b 14 · P7a 1 · P7b 9 · P7c 8 · P7d 6 · P7e 12 · P7f 11 · P7g 19.

### Checks (no app exists yet, so "Finish" step 1 is the registry's type-check and the `package.json` parse)

| Check | Result |
|---|---|
| `pnpm dlx --package=typescript@~6.0 tsc --noEmit --strict src/config/routes.ts` (TypeScript 6.0.3) | exit 0, no diagnostics |
| `JSON.parse(package.json)` / name / private / packageManager | parses; `karvan`, `true`, `pnpm@12.8.1` |
| `validateRegistry()` | `[]` (no duplicate id or path, redirects resolve, examples complete, Account and Admin paths inside their prefix) |
| Run of the helpers with Node 22.23.1's built-in type stripping | 129 entries; `matchRoute` resolves static before dynamic (`/admin/bookings/new` vs `/admin/bookings/[ref]`) and strips `/fa`; `hrefFor` throws on a missing param; `qaVariants` gives 16 for a key page, 2 for others, 0 for handlers; guest sees 45, traveler 63, admin 129; sitemap 20 static + 5 dynamic patterns; `qaTargets` resolves 105 and reports 20 dynamic routes as skipped |
| Brief cross-check: paths in §4.1 and §10.2 parsed from `BRIEF.md` against the registry | 117 of 117 present; extras are the 2 redirects and the 10 system entries |
| Registry against `PLAN.md` | all 129 paths appear in PLAN.md; §12 rows 1–66 and the DataTable row all present |
| STACK set resolved: `pnpm install --lockfile-only --ignore-scripts` in a scratch project with the two dependency blocks | exit 0 in 2 min 56 s; no peer warning; no `minimumReleaseAgeExclude` written |
| `pnpm peers check` on that lockfile | `No peer dependency issues found` |
| OpenFreeMap style URL from this network | `https://tiles.openfreemap.org/styles/liberty` → HTTP 200 in 0.69 s (curl) |

Not checked, and said plainly: nothing was imported or built (there is no app), so peer ranges and resolution are proven,
run-time behaviour of the new majors (TanStack Table 9, react-day-picker 10 + `@daypicker/persian`, cobe 2, DiceBear 10,
lucide 1) is not. `pnpm dlx tsx` timed out at 200 s on this network; the helpers were run with `node file.ts` instead.

### Departures from the brief and why

See `docs/STACK.md` §1 (versions and renamed packages) and `docs/DECISIONS.md` §B (contradictions). The ones that matter
most: 31 destinations instead of 30 (B1), a handful of weekend tours although §11 says 3–16 days (B2), server-rendered
catalogue + client-read mutable data (B3), TanStack Table 9, Jalali picker from `@daypicker/persian`.

`next` and `eslint-config-next` are pinned to 16.4.3, not `latest` 16.4.4, because 16.4.4 was published on the day of P0
(age 0 h). `@types/node` is 22.20.5 because this machine runs Node 22.23.1.

### Known gaps

- Dynamic route `example` values are filled only for destinations and travel styles; P2a fills the rest.
- Nothing in P0 can verify the `routes.*` labels: `messages/*.json` don't exist until P1.
- `registry status` is `planned` for all 129; no route is built.

### Open questions for Ramin

Two, neither blocking (full text in `docs/DECISIONS.md` §D): check the name "Karvan" against existing travel brands
before listing (I did not search), and say when he wants to read the Persian copy (default: P8).

### UpFork lessons (preflight)

`preflight` was called with the task sentence and the STACK.md versions. It returned ten lessons for the packages; used
as follows.

| Lesson | Rule (short) | Used in P0 | Held? |
|---|---|---|---|
| L-VHAN | nuqs `parseAsIsoDate` stores react-day-picker dates a day early east of UTC | noted in STACK.md (nuqs row) and PLAN P4b for P4b/P3 | not exercised (no code) |
| L-ZWCJ | pnpm refuses or auto-excludes releases under a day old: pin the one before | pinned next 16.4.3 (16.4.4 was 0 h old), react-virtual 3.14.24, cn 0.5.1 | held: the resolution wrote no exclusion entries |
| L-MS62 | shadcn sidebar `Math.random` fails eslint-config-next 16 | noted for P1/P6a/P7a | not exercised |
| L-ZG08 | next-themes script is reported by React 19: boot script in head | `next-themes` left out of the install list | not exercised |
| L-B0WD | maplibre-gl 6: namespace import + worker served from `public/` | noted in STACK.md (Maps row) for P3/P4a/P4b | not exercised |
| L-F3CX | maplibre CSS outranks Tailwind layers: map box 0 high | noted in STACK.md | not exercised |
| L-KFMB | shadcn on Base UI can't rely on a buyer's Radix `components/ui` | noted: the template owns its `components/ui` | not exercised |
| L-DVXR | Base UI Checkbox has no indeterminate icon | for P1/P7a | not exercised |
| L-0JVR | `shadcn init` 4.23 asks for a preset, never new-york | for P1 | not exercised |
| L-NWEE | shadcn's `shimmer` merges with your own `@utility shimmer` | for P1 | not exercised |

Also applied from Meridian: 0.1 (TypeScript ~6.0.3 resolves; `peers check` clean), 0.2 (as L-ZWCJ), 0.8 (ESLint 10
`peerDependencyRules` were in the scratch workspace file when `peers check` passed; not tested without them).

### Lessons recorded

Six, `P0.1`–`P0.6` in `docs/LESSONS.md`: `pnpm dlx … tsc` needs `--package=`; date-fns-jalali has only `-0` versions;
react-day-picker 10 moved Persian to `@daypicker/persian`; lucide-react 1.x has no brand icons; DiceBear core 10 vs
collection 9; react-map-gl 8.1.3 is a shim over `@vis.gl/react-maplibre`. All were run or read from the registry on 2026-11-02.

### Handover for P1 (Foundation)

- **Install from `docs/STACK.md` §3**: two JSON blocks of exact versions, plus the `pnpm-workspace.yaml`. Copy them into
  `package.json` and run `pnpm install` in the background: on this network the registry answers in 10–64 s per package
  and the lockfile alone took 2 min 56 s (Meridian's full install took 17 min 34 s). The `package.json` P0 left has no
  dependencies and no scripts; its `packageManager` is `pnpm@12.8.1`.
- **Do not add**: `next-themes`, `date-fns-jalali`, `react-map-gl`, `@dicebear/collection`, `@dnd-kit/react`. Reasons in STACK.md §3.
- **`src/config/routes.ts` is import-free** so it can run under plain Node and stay in `tsc --noEmit` alone. Keep it that way
  (no `@/` aliases). Create the `routes` namespace in `messages/en.json` and `messages/fa.json` with one key per entry
  (`toLabelKey(id)`), or at least make P3's Demo Navigator test fail until they exist. There are 129.
- **Locale prefix is `as-needed`** (DECISIONS B16): configure next-intl's routing to match `withLocale`/`splitLocale`.
  Next 16 renamed `middleware.ts` to `proxy.ts`; check what next-intl 4.14.9 expects.
- **Ports**: dev 6601, tests 6602, review 6600 (P8). Never 5470 or 4700.
- **Gitignore**: the repo root ignores `build/`, `dist/`, `out/` and `.env*` at any depth; Karvan's own adds `.cache/`.
- **Things to decide and write down in DECISIONS during P1**: how fonts reach the page (STACK.md, Fonts), React Compiler
  build-time check (DECISIONS C2), how the shadcn `Calendar` wrapper switches to `@daypicker/persian` for `fa` (STACK.md §4;
  needs a locale-aware wrapper, lazily loaded).
- **Own SVG marks needed from P1's icon work**: Instagram, YouTube, TikTok, X, Pinterest, WhatsApp (lucide 1.x has none;
  P0.4), plus Google, Apple and Facebook for the sign-in buttons, and the payment marks for P5a.
- **For P8 / the listing**: Meridian keeps UpFork's own files out of the buyer's ZIP with a `.gitattributes` of
  `export-ignore` lines (brief, build log, lessons, listing kit) and builds the ZIP with `core.eol=lf` (its lessons 9.4, 9.5).
  `core.autocrlf` is `true` on this machine, so git warns "LF will be replaced by CRLF" when staging: the repo itself holds LF.
  Karvan has no `.gitattributes` yet; add it when the ZIP is prepared.
- **Run order for checking the registry from any phase**: `node` can import `src/config/routes.ts` directly (Node 22.23 strips
  types); `validateRegistry()` must return `[]`. Flip a route's `status` to `"built"` in the same commit that finishes it,
  and tick its line in `PLAN.md`.

---

## P1 — Foundation (2026-11-02)

### What was built

- **Scaffold:** Next.js 16.4.3 with Turbopack, TypeScript strict, React Compiler and typed routes on; the exact STACK.md pins plus `input-otp`; ESLint flat config, Prettier with the Tailwind plugin, knip, Playwright on the installed Chrome; the folder skeleton of §4; `src/config/site.ts`, `.env.example`. A holding `/` that links to `/design-system` until P4a, and a plain 404 and error screen until P5b.
- **Tokens:** `scripts/themes/` generates six preset files, 85 OKLCH tokens × light and dark, hex in comments. `pnpm check:contrast` measures all 12 themes and simulates colour blindness on the chart palette; `pnpm check:tokens` fails on raw colours and physical direction classes.
- **i18n + RTL:** next-intl with `[locale]`, `en` with no prefix, `fa` under `/fa`, Arabic addable by a messages file; `<html lang dir>` per locale; fonts, line height and heading weight switch by language; Persian digits and Jalali dates through `Intl`; `--dir` for anything that must read the nearest direction; `Ltr` islands; typed messages; `pnpm check:messages`; `react/jsx-no-literals` in lint.
- **Brand:** the route-line K in full, mark, mono and inverted, with an optical small size; favicon.ico, icon.svg, apple-touch-icon and any-purpose and maskable PWA icons (`pnpm icons:build`); 24 duotone travel icons; 16 brand marks; `Stamp`, `Ticket`, `RouteLine`; `.grain`, `.topo` (real contour lines, marched), `.girih`, `.ticket`, `.glass` with its solid fallback, `.band-night`, `.scrim-bottom` (eased mask), `.photo-dim`.
- **Motion:** `Reveal`, `WordReveal`, `RouteLine`, `CountUp`, `PriceTicker`, `HeartButton`, `CouponTear`, `fireConfetti`, `Parallax`, `SmoothScroll` (Lenis), `withViewTransition`, `Marquee`, all honouring reduced motion.
- **Components:** 46 shadcn components on Base UI through the CLI, restyled by `pnpm shadcn:restyle` and by hand (sizes, radii, 44 px targets, states), plus `DatePicker` and the Persian calendar. Their English strings moved to messages.
- **`/design-system`** and `/fa/design-system`, 11 sections: brand, colour, type, shape, layout, motion, every state of §5.6 for 14 kinds of component, layers and feedback, tables and charts, icons, and one composition in both themes and both directions side by side. Preset, mode and language switches at the top.

### Checks (final build)

| Check | Result |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | 0 problems |
| `pnpm build` | exit 0, 35.3 s; both routes static (●) |
| `pnpm check:contrast` | 960 pairs in 12 themes, 0 below their minimum. Lowest text pair 4.55:1 (Firouzeh light, `highlight-foreground` on `highlight`). Chart palettes: lowest ΔE 0.062 under simulated colour blindness, floor 0.06 |
| `pnpm check:tokens` | 115 files, no raw colours, no physical direction classes |
| `pnpm check:messages` | 634 keys in `en` and `fa`, same keys and ICU arguments. `routes` namespace 2 of 129: P3 fills it |
| `pnpm peers check` | No peer dependency issues found |
| `validateRegistry()` | `[]`; `/design-system` is `built` |
| Playwright e2e (`pnpm test`, installed Chrome) | 22 of 22: 19 in the full run (1.7 min), then the 3 added last (11 s). Covers lang and dir, console, links, preset and mode with reload, language switch, Jalali, Persian digits, LTR islands, sheet sides, Escape, clickable row, numeric sort, opens at the top, 404 in both languages, `/en` redirect, RTL slider and switch, reduced motion |
| axe, WCAG 2.2 A and AA tags | 0 serious or critical on both routes, light and dark |
| `pnpm qa:design-system` | 21 variants: 390/768/1440/1600 × light/dark × en/fa, plus Sahara, Lapis, Noir, Jungle and Fjord. 0 console errors or warnings, 0 failed requests, 0 px sideways overflow, 11 min |
| `scripts/qa/design-system-overlays.mjs` | 14 shots of dialog, sheet, date picker, menu, palette, toast and coupon in en-light and fa-dark, 0 console problems |
| Layout shift, cold context at 390 px | CLS 0 on `/design-system` and `/fa/design-system` |
| Build with and without the React Compiler (C2) | With: 40.8 s (compile 22.3 s). Without: 25.2 s (compile 7.5 s). Measured with this one heavy route. Kept on; P8 measures again with all routes |
| knip | 3 unused dependencies, 23 unused exports, 1 unused type. Most are primitives later phases use; not cleaned yet |

Contact sheets were opened for 1440-light-en, 390-dark-fa (parts 1, 4, 5, 8, 9), 1600-light-fa, 1440-dark-en, 1440-dark-fa-lapis, 390-dark-en-noir and 768-light-fa, plus the overlays sheet. **Not opened:** the other sheets of the matrix. For those there are only the automated numbers above.

The page's document is 82.5 KB gzipped, because it carries both dictionaries. That is this route only.

### Fixed after looking

Cards with `h-full` running over the next heading; the display font and emphasis colour following the page's language instead of the panel's; a phone field aligned to the wrong side in an LTR panel on a Persian page; the mobile top bar taking three rows; the "Confirmed" badge invisible on a selected row; the page opening 34,000 px down (lesson P1.3); `Back to the start` label and five other axe findings.

### Departures from the brief and why

All in `docs/DECISIONS.md` section P1. The ones that change something visible: `highlight` and `destructive` slightly darker, and a solid focus ring instead of primary at 40%, all for measured contrast; chart series lightened or darkened to survive colour blindness; no `loading.tsx` at `[locale]`; `Sheet` has `start` and `end` instead of `left` and `right`; the Drawer is Base UI's, so `vaul` is installed but unused; the command palette only in a dialog.

### Known gaps

- **Phone input with a country picker is not built.** The LTR phone field is shown; the themed country select on `react-phone-number-input` belongs to the form kit (P5a or P7a). Its default is a native `<select>`, which BUILD-RULES forbids.
- **No upload state row.** `react-dropzone` arrives with the form kit in P7a.
- Some state tiles are absent on purpose, and the page says so: a state a component can't have isn't shown.
- Popups opened from the Persian panels on the English page (and the reverse) use the page's direction, because they portal to `<body>`. Only the side-by-side panels on this page can do that.
- The Persian copy is mine and hasn't been read by Ramin (DECISIONS §D).
- Not tested on a real phone, in Safari or in Firefox: installed Chrome only.
- The stand-in for `Vazirmatn Fallback` is measured against Segoe UI (96.5%); on other systems the same value is an approximation.
- Stale images remain in `.cache/qa/p1` (gitignored): `1440-light-en.png` from the old full-page capture, and sheets numbered above each variant's real count from a broken run. An `rm` was refused by a safety check, and I left it. Opening one of those would show a wrong picture.

### Open questions for Ramin

None new. The two in DECISIONS §D stand.

### UpFork lessons (preflight)

`preflight` was called at the start with the exact versions and again at the end. Used:

| Lesson | Used | Held? |
|---|---|---|
| L-ZG08 next-themes script | boot script in `<head>`; removed the `next-themes` the CLI added | held: 0 console errors |
| L-AJE7 oklch becomes lab() | `parseColor` reads lab; `tokenToRgb` paints a pixel | held: live ratios on the page match |
| L-8ETC `:dir()` rewritten | attribute-selector `rtl:` variant | held: LTR islands keep their arrows and switch |
| L-DVXR indeterminate checkbox | its own minus icon | held |
| L-NWEE `shimmer` clash | named mine `shine` | held: skeletons visible |
| L-1VDG, L-GATW `cn` | `createCn` aliased in tsconfig | held |
| L-0JVR `shadcn init` asks a preset | wrote `components.json` by hand, `base-nova`, `rtl: true` | held: classes came out logical |
| L-TV0A scripted `add` | `--yes --overwrite`, checked every file arrived: 46 | held |
| L-8DYB AGENTS.md | `agentRules: false` | not exercised (no `next dev`) |
| L-GPEG ESLint 10 | `peerDependencyRules` | held |
| L-5TKJ classes from docs | `@source not` for docs, scripts, tests, public, PLAN.md | held: no palette class in the built CSS |
| L-5E2P, L-WY8E Persian in mono, middle dot beside Persian digits | placeholder rule; `•` in sample codes | held |
| L-PTR0 `loading.tsx` and 404 | none at `[locale]` | held: 404 in both languages |
| L-MS62 sidebar, L-VHAN nuqs dates, L-X6NA, L-7BZ4 | noted for P6a, P4b, P7a | not exercised |

### Lessons recorded

Nine, `P1.1`–`P1.9` in `docs/LESSONS.md`: the shadcn CLI rewriting pins; pnpm's `ERR_PNPM_IGNORED_BUILDS` after a full install; cmdk scrolling the window on mount; Chrome's full-page screenshot wrapping at 16,384 px; netstat missing a live server; a theme variable fixed at `:root`; redefining `hover:` to show states; shadcn's carousel failing lint; Base UI's slider needing its name on the thumb.

### Handover for P2a (Data)

- **Providers:** add `QueryClientProvider` in `src/components/providers.tsx`. It already holds direction, tooltip, theme sync and toasts.
- **Formatting:** `src/lib/i18n/format.ts` has `formatNumber`, `formatDate`, `formatRelative`, `formatList`, `pluralCategory` and `digitsOf`, in the locale's digits and calendar. Build `lib/format` and `lib/currency` on them. `PriceTicker` takes a number plus a `prefix` or `suffix`, so money formatting should be able to give the symbol separately.
- **Messages:** new namespaces go in both files; `pnpm check:messages` catches a miss, and `tsc` catches a wrong key. Client trees get their namespaces with `pickMessages`; the root provider carries only `common`.
- **Copy to take from:** `/design-system` for how a thing looks, and `src/components/design-system/*` for how it's used. `Ltr` is in `primitives.tsx`: move it to `components/ui` when a page outside this guide first needs it (P2a's references, P3's phone numbers).
- **Sample records here are invented and local** to `section-data.tsx`. P2a's seed replaces nothing on this page.
- **New shadcn component:** `pnpm exec shadcn add <name> --yes --overwrite`, then `pnpm shadcn:restyle`, then compare `package.json` (P1.1). `sidebar` isn't installed: L-MS62 applies when P6a or P7a adds it.
- **Commands:** `pnpm typecheck` runs `next typegen` first, because `LayoutProps` and `PageProps` come from it. Look at pages with `pnpm build` and `next start -p 6602`. **To stop a server, match its command line, not the port** (P1.5).
- **Credits:** record Simple Icons (CC0) in `docs/CREDITS.md` in P2b.
- **Not installed yet in practice:** `react-hook-form`, `zod`, TanStack and others are in `package.json` but unused until their phase; `knip.json` lists them.
- **Registry:** `/` is still `planned`, though a holding page answers there. Flip it in P4a.

---

## P2a — Data (2026-11-02)

### What was built

- **One seeded book** (`src/lib/mock/db.ts`, `gen/`): a pure function of the day, every §11 entity at its volume, plus what the screens need (daily traffic, waitlist, wishlist boards, reward events, saved cards, payouts, banners, roles). 150–230 ms to build under Node.
- **Everything computed** (`selectors/core.ts`, `selectors/dashboard.ts`, `selectors/catalog.ts`): seats from bookings, ratings from reviews, all money from one ledger, funnel, KPIs with deltas and sparklines, top tours and destinations, occupancy heatmap, action center, channels, LTV, tiers, coupon uses, gift-card balances, commissions.
- **Service layer** (`src/lib/api/`): `tours`, `destinations`, `styles`, `extras`, `departures`, `bookings`, `finance`, `reviews`, `customers`, `partners`, `account`, `reports`, `marketing`, `leads`, `support`, `content`. Async, typed, each a mock adapter with an HTTP stub behind one `service()` call, with configurable latency and simulated errors.
- **React Query** (`lib/api/hooks.ts`, 57 hooks; `query-provider.tsx`, added to `Providers`). `useSeededQuery` is the public-page rule in code.
- **The overlay** (`lib/api/overlay-store.ts`, `lib/mock/overlay.ts`, `mutations.ts`): bookings, payments, cancellations with the policy's refund, reviews, messages, generic create/update/remove, all into `localStorage`, with "Reset demo data", cross-tab sync, and survival of blocked or full storage and of old, new or garbled payloads.
- **"Today"** (`lib/clock.ts`, `lib/clock-react.tsx`): DECISIONS P2a.1. ESLint fails on `new Date()` and `Date.now()` elsewhere.
- **`lib/format`, `lib/currency`, `lib/pricing.ts`, `lib/tour-cards.ts`, `lib/i18n/localize.ts`, `lib/safe-storage.ts`, `lib/schemas/`**: all without the book or zod, so a public client component can take them directly (schemas with `import type`, lists from `vocabulary.ts`).
- **Hand-written content in EN + FA** (`lib/mock/content/`): 31 destinations with 173 real stops, 12 flagship tours (100 days), 36 generated tours, 40 stays, 25 extras, 18 journal posts, 30 help articles, 40 FAQs, 8 e-mail templates, 40 support conversations, 198 review sentences in each language, all the small phrases. Who wrote what: DECISIONS P2a.10.
- **Registry:** `example` on every dynamic route. `validateRegistry()` returns `[]`, `qaTargets()` resolves 125 and skips none, and a test proves each example is a real record.
- **Photos:** ids only, resolved by the stub `resolvePhoto` in `lib/mock/photos.ts`.

### Checks

| Check | Result |
|---|---|
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | 0 problems |
| `pnpm build` | exit 0; `/design-system` static; no `fixtures` route in `routes-manifest.json` or `app-path-routes-manifest.json` (0 matches) |
| `pnpm check:tokens` / `check:messages` / `check:contrast` | clean / 634 keys, same in `en` and `fa` / 960 pairs, 0 below minimum |
| `pnpm seed:check` | every §11 volume matches; "Every number agrees" |
| `pnpm seed:sweep` | 105 days, one a week for two years: every number agrees on all of them, in 33 s |
| `pnpm test:unit` (Playwright in Node, DECISIONS P2a.7) | 95 passed: invariants on 3 days and across a year, every record against its zod schema, determinism across days and four time zones, the overlay, formats, pricing, the Persian lint, the spelling glossary |
| `pnpm test:fixtures` (installed Chrome) | 21 passed: hydration in 4 zones × 2 languages, a page rendered months ago, hooks of every kind, the book in Chrome hashing the same as in Node, simulated errors, overlay persist / reload / other tab / reset, blocked storage, old / new / garbage payloads, and the weight below |
| `pnpm test` (`/design-system`) | 22 of 22, with the new provider. Axe alone, `--repeat-each=4`: 16 of 16 |
| Drift test | a typed total, a moved booking, a fake payment, a review on the wrong tour, an overfilled departure, an oversized refund and a stranger on a booking each fail the invariants |

**The client's bill.** Every script a page downloads, in installed Chrome through the fixture build:

| | raw | gzip |
|---|---|---|
| A blank client page (React, Next, the root providers) | 863.0 KB | **245.9 KB** |
| Of that, React Query, added by this phase | 19.1 KB | 6.1 KB |
| **Importing a hook and every service, not calling them** | +32.7 KB | **+10.3 KB** |
| **The first hook that fetches: the book, three chunks** (one 313 KB, of mostly text) | +400.6 KB | **+125.0 KB** |
| A seeded public page (the fixture), JS | 900.3 KB | 258.2 KB; book not downloaded, no zod |
| Its HTML, with 14 departures | 24.8 KB | 5.6 KB |
| 48 tour cards as JSON, both languages / en / fa | 87.9 / 59.9 / 68.6 KB | 22.2 / 12.9 / 14.1 KB |
| One flagship's body, both / en / fa | 17.7 / 8.6 / 11.4 KB | 6.6 / 3.3 / 3.7 KB |

`buildDb` in Chrome: 56 ms on a quiet machine, 182 ms on a loaded one. First read through a hook: about 900 ms, including the chunk and the simulated latency. The whole §10.3 dashboard: 84 ms under Node.

**The rule for later phases** is DECISIONS P2a.3. In short: importing costs 10 KB and is fine anywhere; a hook that fetches costs 125 KB once, so a public page passes server data as a `seed` and fetches anything else on intent; account and console pages just use the hooks; call `localize()` before crossing to a client component; no zod on a public page.

**Numbers for the eye** on 2026-11-02: 633 upcoming departures (8 waitlisted, 9 few seats, 19 guaranteed, 43 at risk) and 77 past. 320 bookings: 150 completed, 52 fully paid, 52 deposit paid, 14 confirmed, 12 pending, 40 cancelled. Ratings per tour 3.8 to 5.0, 7 to 47 reviews. Last 30 days: gross $320,498, 40 bookings, 87 travelers, conversion 0.61%, funnel 7,155 > 2,583 > 236 > 43 > 42. Action center: 5 refunds, 30 balances, 11 reviews, 7 silent leads, 12 passports.

### Bugs the checks caught (fixed)

An agent's group too big for a private tour's departure. A refund of $0. Sara's trips overlapping on 20 of 105 days; a trip booked after it left on 18; a deposit due after the start on 4 (P2a.11). Ids changing across days (P2a.1). The dashboard taking 3.9 s (P2a.2). Blocked storage taking the page down, through P1's theme store (P2a.3). A stale `isPersistent()` (P2a.4). Zod in the book (P2a.5). Seasonal copy that would lie for most of the year (P2a.7). Six competing Persian spellings (P2a.10). A flaky axe test on `/design-system` (P2a.14).

### Departures from the brief and why

All in `docs/DECISIONS.md` section P2a. The ones that change something: no faker (§11, STACK.md), dropped from `package.json`; past departures and extra entities beyond §11's table; most reviews have no booking, because 150 trips can't write 900; services are RPC-shaped, not REST.

### Known gaps

- **Nobody has read all the Persian.** I wrote the Iranian pages and read samples of the rest, and a lint runs over it. Writers flagged what they were unsure of: visa lines for Iranian passports (kept loose), some approximate coordinates (Mara River, Musiara, Talek, Grey Glacier, French Valley), Machu Picchu's circuit details, Petra's ticket price, several Persian spellings with no standard form.
- **Far-off departures read as empty:** 597 of 633 are simply "available". True of a real calendar, and the only way 317 seats make sense (DECISIONS P2a.4). A few departures this week show 0 sold and read as at risk.
- **Two itinerary shortcuts,** forced by the 40 stays: Iceland day 4's night in Höfn has `stayId: null` (the text names the guesthouse), and all five W Trek nights point at one refuge (the text says which).
- **The HTTP adapter is untested:** there's no server to test it against. It fails with `not_configured` when `NEXT_PUBLIC_API_URL` is unset.
- **No display labels** for audit actions, statuses or amenities: those are UI strings for the phases that show them.
- **A blank page is already 246 KB gz** before P3 adds anything, mostly React DOM (72), Next (46 + 45) and P1's root providers. This phase added 6. Not mine to fix here; P8 should look.
- The book could shed about 25 KB gz by loading the 40 support conversations separately. Left, since only account and console pages pay it.
- Safari, Firefox and real phones: not tested. Installed Chrome only.

### Open questions for Ramin

Nothing blocks. In `docs/DECISIONS.md` §D: read the Persian (now possible: start with `destinations/body/iran.ts` and `tours/body/persian-heartland.ts`); check the visa lines before listing. Also worth a glance: the policies the help articles now promise (P2a.11), and the mock rate of 115,000 tomans to the dollar.

### UpFork lessons (preflight)

`preflight` was called at the start with the phase's packages, and `search_lessons` on seeds, hydration and dates.

| Lesson | Used | Held? |
|---|---|---|
| L-E1RZ seed anchored to now changes ids | stable slots, date in the departure's id | held; a different road to the same trap still happened (P2a.1) |
| L-F8TB Intl in a hot loop | read it, then did it anyway | held exactly: 92 µs a call, 3.9 s (P2a.2) |
| L-SYR7 seeding at boot took seconds | measured instead: 56–182 ms in Chrome | no worker needed here |
| L-EDC0 useSyncExternalStore with a server snapshot | `useToday`, `useNow`, overlay flags | held: 0 hydration errors in 4 zones |
| L-WJHH plain data module beside `"use client"` | services and schemas have no directive | held: the server reads them |
| L-VPZW big seeds time tests out | 60 s per test | held; slowest under 22 s on a loaded machine |
| P1.5 netstat misses a live server | runner matches the command line | held, and caught one live: a server no port listing showed |
| Meridian 6.1 `build/` is gitignored | folder is `gen/`, checked with `git ls-files` | held |
| BUILD-RULES: heredocs mangle `\n` and `\` | hit it twice before believing it: `\\n` became a newline, `\v` a vertical tab | held |

### Lessons recorded

Fifteen, `P2a.1`–`P2a.15` in `docs/LESSONS.md`. Four `kind: design`: seasonal copy against rolling dates, volumes that can't all be true, a funnel that can't go up, and Persian needing different facts. The rest: testing on many days, streams, Intl, zustand's blocked storage, React Compiler caching a bare call, zod through a constant, `\b` in Persian, "today" on a static page, a fixture out of the production build, Base UI's scroll viewport against axe, and a check that printed nothing because it had failed.

### Handover for P2b (Media)

**Fetch exactly these 252 ids** (also `scripts/seed/photo-slots.json`, rewritten by `pnpm seed:check`, so it can't go stale unnoticed), plus the non-seed slots of §6.1.

*Convention:* `dest-<slug>-<cover|landmark|street|food|nature|aerial>`, `style-<travel style>`, `stay-<type>-<n>`, `activity-<name>`, `journal-<post slug>`. Not referenced by the seed yet, so name them this way for later phases: `hero-1`…`hero-6`, `auth-<login|register|forgot-password|reset-password|verify-email|two-factor>`, `about-1`…`about-6`, `deal-1`…`deal-8`, `system-<404|maintenance|offline|…>`.

- **Destinations, 186** (31 × the 6 slots): amalfi-coast bali banff cairo-giza cape-town cappadocia dubai ha-long-bay iceland isfahan istanbul kerala kyoto maasai-mara machu-picchu maldives marrakech new-york norwegian-fjords paris patagonia petra queenstown rajasthan santorini shiraz swiss-alps sydney tokyo yazd zanzibar. Each destination's stops, in `content/destinations/body/*.ts`, name real places to search for.
- **Stays, 24:** stay-boutique-1…4, stay-camp-1…2, stay-cruise-1…3, stay-guesthouse-1…2, stay-hotel-1…3, stay-lodge-1…3, stay-resort-1…3, stay-riad-1…2, stay-ryokan-1…2. Generic by type: 40 invented hotels share them, so no real hotel's name should show.
- **Activities, 16** (§6.1's 20 is a minimum you may fill with these reused): activity-balloon-cappadocia, -balloon-mara, -cooking-isfahan, -desert-night-yazd, -diving-zanzibar, -felucca-aswan, -glacier-hike-iceland, -huayna-picchu, -insurance, -paragliding-interlaken, -perito-moreno-patagonia, -spa-bali, -sunset-cruise-santorini, -tea-ceremony-kyoto, -transfer, -upgrade.
- **Styles, 8:** style-adventure, -beach, -cultural, -family, -honeymoon, -luxury, -wellness, -wildlife.
- **Journal, 18:** journal-a-day-in-petra, -applying-for-a-schengen-visa, -cappadocia-balloons-honestly, -eating-in-istanbul-by-neighbourhood, -great-migration-month-by-month, -how-to-read-a-cancellation-policy, -iceland-winter-or-summer, -inca-trail-and-altitude-packing, -kyoto-autumn-colours-and-when-to-see-them, -maldives-on-a-sensible-budget, -small-group-or-private, -street-food-in-marrakech, -swiss-alps-with-children, -the-first-hour-after-landing, -the-persian-table-in-shiraz, -three-days-in-isfahan, -what-a-tour-designer-does, -yazd-qanats-and-the-desert-city.

*Where it plugs in:* replace the body of `resolvePhoto` in `src/lib/mock/photos.ts` with a lookup in `image-meta.json`; it returns `{ id, src, width, height, blurDataURL, dominant, alt, ready }`, and nothing else has to change. `photos.ts` imports nothing heavy, and is the one file under `lib/mock` that client components may import (ESLint allows it). If `image-meta.json` gets large, keep it out of client bundles: it should reach a page through the server, per photo.

### Handover for P3 (Global shell) and P4a (Home)

- **In a server component:** `import { toursApi } from "@/lib/api/catalog"`, `await` it, then `localize(data, locale)` before passing it to a client component. No latency on the server. Set `export const revalidate = 86_400` on anything that shows book data. A dynamic route's `[slug]` page checks `await toursApi.bySlug(slug)` in its `layout.tsx`, not behind a `loading.tsx` (DECISIONS P1.3).
- **In a client component:** hooks from `@/lib/api/hooks`, `useToday()` and `useNow()` from `@/lib/clock-react`. For dates and money: `formatDay`, `formatDayRange`, `formatRelativeDay`, `formatDays`, `formatNights`, `monthName` from `@/lib/format`; `formatMoney`, `moneyParts` (symbol apart, for `PriceTicker`), `defaultCurrency`, `CURRENCIES`, `currencySymbol` from `@/lib/currency`. Never `new Date()`: lint fails it.
- **P3:**
  - Mega menus and footer: `destinationsApi.cards(region)`, `destinationsApi.regions()`, `stylesApi.list()`, `toursApi.cards()`, `toursApi.lastMinute()`, on the server, passed down localized.
  - Announcement bar: `marketingApi.activeBanner()`.
  - Command palette, wishlist popover, compare tray: `useTourCards({ enabled: open })`, on intent. Don't fetch on mount: that's the 125 KB.
  - Stores (wishlist, compare, recently viewed, currency): **`storage: createJSONStorage(() => safeStorage)` on every `persist`**, or blocked storage takes the page down. Keep ids; cards come from the hook.
  - Demo Navigator: `resetDemoData()` from `@/lib/api/operations`, `useDemoDataIsPersistent()` to warn when changes won't last, `configureNetwork({ errorRate, latency })` from `@/lib/api/client` for the error-state switch, `exampleHref` from the registry, which now resolves every route.
  - The signed-in traveler is `DEMO_TRAVELER_ID` in `@/lib/api/people` until P5b; the admin is `DANIEL_ID` in `@/lib/mock/ids`.
- **P4a:**
  - Tour cards: `toursApi.cards()` gives every field Tour Card v2 needs, computed: `rating`, `reviewCount`, `fromPriceCents`, `wasPriceCents`, `nextDeparture`, `nextSeatsLeft`, `bestSeller`, `signature`, `photoIds`. Filter and sort with `filterTours`, `tourFacets` from `@/lib/tour-cards`, in the browser, with no book.
  - Destination Card v2: `destinationsApi.cards()`. Deals: `toursApi.deals()`. Offers: `marketingApi.featuredCoupons()`, always four running. Review wall: `reviewsApi.list({ filter: { status: "published", rating: 5 }, pageSize: 24 })`; show a review in its own language, marked by `language`, never translated.
  - Numbers on the page (travelers, tours, countries) come from the same services: nothing typed.
  - Stories: `contentApi.journal()`. Photo ids from the records, through `resolvePhoto`, until P2b's `<KarvanImage>` takes them.
- **P4b, P5a:** `quote()` from `@/lib/pricing` is the live price breakdown, without the book; `useCreateBooking()` lands the booking in the shared book, with its payment, invoice, audit line and notification; its error's `code` is `sold_out`, `invalid` or `not_found`, so show the right state. `useTourDepartures(tourId, seed)` is the dates table.
- **New shapes:** add a collection to `Db` in `lib/mock/db.ts` and it works with `updateRecord`, `createRecord` and `removeRecord`. Add a rule to `scripts/seed/invariants.ts` for anything that can drift.
- **After changing the generators:** `pnpm seed:check`, `pnpm seed:sweep` (33 s), `pnpm test:unit`. `pnpm test:fixtures` needs port 6602 free, and leaves it free.

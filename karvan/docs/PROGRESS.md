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

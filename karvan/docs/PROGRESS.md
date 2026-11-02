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

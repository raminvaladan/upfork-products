# Meridian — build log

The brief is `docs/BRIEF.md` (palette study: `docs/palette-preview.png`). It is built in the nine phases of §15,
one session per phase. Lessons go to `docs/LESSONS.md`. The §17 acceptance checklist is at the end of this file.

---

## Phase 0 — Scaffold (2026-10-28)

### What was built

- Next.js 16.4.3 App Router project in `src/`, TypeScript strict, Tailwind CSS v4 (CSS-first, `@tailwindcss/postcss`),
  shadcn/ui on Radix primitives (`components.json`: style `new-york`, `cssVariables: true`, base color `neutral`,
  icon library lucide), Geist Sans + Geist Mono from the `geist` package (CSS variables `--font-geist-sans` /
  `--font-geist-mono`, mapped to `--font-sans` / `--font-mono` in `@theme inline`).
- Every §3 dependency installed (list under "Versions").
- `src/lib/site-config.ts`: `siteConfig.name = "Meridian"` (the only place the name is written), `description`,
  `version: "1.0.0"`, `links.landing` (default `https://upfork.dev`, overridable with `NEXT_PUBLIC_LANDING_URL`).
  Root layout builds `<title>` from it (`%s · Meridian`).
- `src/app/page.tsx` redirects to `/dashboard/finance`; a placeholder page there (h1 "Finance overview").
- The §3.1 folder skeleton: `src/app/(app)/` (pass-through `layout.tsx` until the shell lands in phase 2),
  `src/components/{ui,shell,kit,charts,data-table}`, `src/features`, `src/lib/{data,queries}`, `src/hooks`,
  `src/types`, `tests/e2e`, `qa/` (empty folders hold a `.gitkeep`).
- `src/components/ui/button.tsx` (shadcn new-york-v4) and `src/lib/utils.ts` (`export { cn } from "cn"`).
- `src/app/icon.svg`: the brand monogram ("M" on a sapphire→violet rounded square, as §10.1 describes the org logo).
- Scripts: `dev` (6501), `build`, `start` (6500, the review port), `start:lan`, `start:test` (6502), `lint`,
  `typecheck`, `test`, `test:smoke`, `test:a11y`.
- Playwright: `playwright.config.ts` uses the installed Chrome (`channel: "chrome"`, no browser download) against
  `next start -p 6502`. `tests/e2e/smoke.spec.ts` covers the routes built so far (`/` redirect; `/dashboard/finance`
  at 1440 and 390 px, no console errors, h1 visible, full-page screenshot to `qa/`).
- ESLint 10 flat config: Next core-web-vitals + TypeScript rules, `no-console` (warn/error allowed), and
  `eslint-plugin-tailwindcss` 4 (Tailwind v4 aware) on our own code; shadcn's generated `components/ui` is left as
  upstream wrote it.
- `LICENSE` (MIT, UpFork (upfork.dev), 2026), short `README.md`, `.gitignore` (node_modules, .next, `qa/*` except
  `qa/README.md`, test-results, playwright-report), `.gitattributes` keeping `docs/BRIEF.md`, the palette picture,
  this log and the lessons out of the release ZIP.
- Launch entry `meridian` in `irinlayer/.claude/launch.json` (uncommitted there, as intended):
  `pnpm --dir C:/Ramin/irinlayer/upfork-products/meridian dev` on port 6501.

### Versions (latest stable on 2026-10-28 unless noted)

| Package | Version | Note |
| --- | --- | --- |
| next | 16.4.3 | pinned; ≥ 16.4.3 required |
| react / react-dom | 19.3.1 | pinned |
| typescript | ~6.0.3 | latest is 7.0.2, but typescript-eslint 8.72 peers `<6.1.0` (lesson 0.1) |
| tailwindcss / @tailwindcss/postcss | 4.3.3 | |
| tw-animate-css | 1.4.0 | |
| shadcn (CLI) | 4.23.0 via `pnpm dlx`; devDependency 4.22.2 | the devDependency provides `shadcn/tailwind.css` |
| radix-ui | 1.8.1 | |
| cn | 0.5.0 | shadcn's class merger; replaces clsx + tailwind-merge (lesson 0.4) |
| class-variance-authority | 0.7.1 | |
| lucide-react | 1.63.0 | |
| recharts | 3.10.1 | |
| @tanstack/react-table | 8.21.3 | brief says v8; latest is 9.3.1 (open question 1) |
| @tanstack/react-query | 5.105.0 | |
| nuqs | 2.10.2 | |
| react-hook-form / zod / @hookform/resolvers | 7.91.0 / 4.6.7 / 6.0.2 | |
| motion | 14.7.1 | |
| cmdk / sonner / vaul | 1.1.1 / 2.0.8 / 1.1.2 | |
| date-fns | 4.4.0 | |
| next-themes | 0.4.6 | |
| geist | 1.8.2 | |
| eslint / eslint-config-next | 10.13.0 / 16.4.3 | three bundled plugins peer ≤ 9; allowed in pnpm-workspace.yaml (lesson 0.8) |
| eslint-plugin-tailwindcss | 4.4.0 | compatible with Tailwind v4, so included as §14.1 asks |
| @playwright/test / @axe-core/playwright | 1.64.1 / 4.14.0 | |
| @types/node | 22.20.5 | matches the Node 22 runtime (latest @types/node is 26) |
| pnpm / Node | 12.8.1 / 22.23.1 | |

### Departures from the brief (and why)

1. **shadcn init → presets.** The current CLI's `init` asks for a preset (Nova, Vega, Maia, …) and has no
   "new-york" choice (lesson 0.3). To keep the brief's exact config, `components.json` was written by hand (style
   `new-york`, Radix, neutral, CSS variables) and the style was applied with `shadcn add index`, which is what init
   used to do. Vega would have been the nearest preset ("the classic look") but it also forces the Inter font.
2. **`cn` package instead of clsx + tailwind-merge.** shadcn's registry now imports `cn` from the npm package `cn`
   (lesson 0.4). `src/lib/utils.ts` re-exports it, so `@/lib/utils` (brief §3.1) and `"cn"` are the same function.
3. **TypeScript 6.0.3, not 7.0.2**, and **ESLint 10 with a peer-range override** — see the versions table.
4. **Vazirmatn** (optional in §3, RTL only) is not installed; add it when RTL is built.
5. **globals.css** holds shadcn's neutral defaults plus the Geist font mapping. The §6 tokens are phase 1's job.
   Note: new-york-v4's radius scale is multiplicative (`calc(var(--radius) * 0.6)`); §6's is subtractive and
   replaces it.
6. **Launch entry** uses `runtimeArgs: ["--dir", <folder>, "dev"]` instead of `cwd`: the preview refuses a `cwd`
   outside its project (lesson 0.7).
7. Added a favicon (`src/app/icon.svg`) — without it Chrome's `/favicon.ico` 404 fails the smoke test's
   no-console-errors check (lesson 0.9).

### Checks run

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems |
| `pnpm build` | exit 0; static routes `/`, `/_not-found`, `/dashboard/finance`, `/icon.svg` |
| `pnpm dev` (6501, built-in browser) | Ready in 1624 ms; `GET / 307` → `GET /dashboard/finance 200`; title "Finance overview · Meridian"; body font GeistSans; `--font-geist-mono` set; no console errors; server stopped afterwards |
| `pnpm test` (Chrome 156, `next start -p 6502`) | 3 passed (12.3 s); screenshots `qa/dashboard-finance-light-{1440,390}.png` |
| `pnpm peers check` | No peer dependency issues found |
| Ports 6500–6502 after the run | nothing listening |

### Known gaps (by design — later phases)

- No design tokens, theme provider or dark mode yet (phase 1); the placeholder page uses shadcn's neutral defaults.
- No shell, kit, charts, data layer or real pages (phases 2–7). No `not-found.tsx` / `error.tsx` yet (phase 7).
- `test:a11y` has no spec yet (`tests/e2e/a11y.spec.ts`, phase 3 or later); the smoke test is light-only.
- No `scripts/check-tokens.mjs` token guard yet (§14.1) — add with the tokens in phase 1.
- `pnpm-workspace.yaml` carries `minimumReleaseAgeExclude` entries pnpm wrote for packages published the same day
  (lesson 0.2); they are harmless and can be removed before listing.

### Open questions for Ramin

1. **TanStack Table v8 or v9?** The brief names v8; v9 (9.3.1) is the latest stable and changes the API. I kept
   8.21.3 (matches the brief and shadcn's data-table guide). Say if you want v9.
2. **Release ZIP contents.** `.gitattributes` keeps `docs/BRIEF.md` (it names the reference template and real
   brands), the palette picture, PROGRESS.md and LESSONS.md out of the buyer's ZIP. Confirm in phase 8.
3. **Demo e-mail domain.** The brief uses `alex.morgan@meridian.app` and `f•••@meridian.app`; `meridian.app` may be
   someone's real domain. Default for phase 2 unless you say otherwise: keep the brief's address, but build it from
   one `siteConfig` constant so a switch to a reserved domain (e.g. `meridian.example`) is a one-line change.

House-rule substitutions later phases must make (not questions — Ramin's standing rules): every real name in the
brief becomes an invented one — banks and lenders (the brief's examples in §10.4/§12), funds and ETFs, merchants,
card networks, people (the brief's sample people names), tickers and coins — and "logos for well-known brands"
(§13) become neutral `EntityLogo` monograms. Never "Finora".

### Handover notes for phase 1

- Run shadcn non-interactively: `pnpm dlx shadcn@4.23.0 add <names> --yes` from the project folder. A y/N
  overwrite prompt is silently answered "no" when stdin is closed (lesson 0.5); pass `--overwrite` only when you
  mean to replace a file. New components import `cn` from `"cn"`; our own code can use `@/lib/utils`.
- When pasting §6 into `globals.css`, keep `@import "shadcn/tailwind.css";` (shadcn's keyframes and `data-*`
  variants) and the Geist `--font-sans` / `--font-mono` lines.
- Prefer theme utilities over arbitrary values: the Tailwind lint plugin flags `max-w-[1440px]` (use `max-w-360`).
- §10.5's extra fonts (Inter, IBM Plex Sans): `next/font/google` downloads at build time, and the link here is slow.
  Consider bundling them (e.g. `@fontsource-variable/*` or `next/font/local`).
- Network: a full install took 17 min 34 s; adding one package takes about a minute (pnpm 12 verifies the
  lockfile against supply-chain policies first, 46 s for 785 entries). Run installs in the background.
- Extend `routes` in `tests/e2e/smoke.spec.ts` as pages land; add dark mode once the theme provider exists.

### Experience notes

- **Hand-writing the scaffold beat `create-next-app` here.** With ~50 KiB/s tarball downloads, one install was
  the only affordable one, so `package.json` (all §3 dependencies at checked versions), `tsconfig`, Next/PostCSS
  config and the app files were written first, then one `pnpm install` (507 packages, 17 min 34 s, `next` alone
  43.6 MB with one connection reset and retry).
- **"Latest stable" needs a peer-range check, not just `pnpm view <pkg> version`.** Two latest majors didn't fit
  the toolchain on paper: TypeScript 7 (outside typescript-eslint's peer range) and ESLint 10 (outside three
  plugins' peer ranges). The first was ruled out from the range; the second was tested with a probe file that
  breaks one rule per plugin, and every rule fired — so ESLint 10 stayed, with the mismatch declared instead of
  ignored.
- **shadcn moved under the brief.** The brief (written for the classic CLI) says "new-york"; the 4.23 CLI speaks in
  presets and ships `cn` as a package. Reading the CLI's bundled code and the registry JSON
  (`/r/styles/new-york-v4/index.json`, `button.json`, `utils.json`) showed what `init` would have done, so it could be
  reproduced exactly with `add index`.
- **Measurements:** first `next build` 1 min 05 s wall (Turbopack compile 28.2 s, TypeScript 9.4 s); dev server
  ready in 1.6 s, first route compile 2.8 s; Playwright 3 tests in 12.3 s on the installed Chrome.
- **Slip, caught:** a backup `cp` with a wrong relative path wrote a stray `globals.css` into `C:/Ramin/`; the
  folder's timestamp showed it was a new file (not an overwrite) and it was deleted at once.

### Lessons recorded: 9 (`docs/LESSONS.md` 0.1–0.9)

---

## Phase 1 — Tokens, themes, format utils (2026-10-28)

### What was built

- **`src/app/globals.css`**: the §6 tokens (light + dark), §6.1 presets, §6.2 `surface-hero`, `privacy-blur`, the
  base layer. Additions: `--destructive-foreground`, `--hero-tint` / `--hero-strength` (the aurora per preset),
  `--money-minor-opacity`, and customizer tokens `--font-ui`, `--row-height`, `--card-padding`, `--content-max`, exposed
  as utilities `font-sans`, `h-row`, `p-card` (and `px-card` …), `max-w-content`; `inset-shadow-highlight` (the card's
  `--highlight`); the §7.4 type scale as `text-display`, `text-h1`, `text-h2`, `text-card-title`, `text-kpi`,
  `text-body`, `text-body-strong`, `text-small`, `text-caption`, `text-overline` (size + line height + weight +
  tracking); §6 motion curves replace Tailwind's `ease-out` / `ease-in-out`. Variants `dark:`, `density-compact:`,
  `privacy:`. A visible `:focus-visible` outline on every interactive element by default.
- **Presets** Meridian · Midnight · Graphite · Aurum. They swap only the brand group. Selectors are not tied to
  `<html>`, so `<span data-preset="aurum" class="bg-primary">` previews any preset anywhere (the customizer's swatches).
- **Theme provider** (`src/components/theme/theme-customizer-provider.tsx`): next-themes (class strategy, storage key
  `meridian-theme`, system mode) + the ThemeCustomizer context: `useThemeCustomizer()` →
  `{ appearance, resolvedMode, setAppearance(key, value), setMode, reset }`. State = preset, font (Geist · Inter · IBM
  Plex Sans), mode, content layout, scale (SM 14 · MD 15 · LG 16 px root, as % of the browser default), density,
  sidebar. Saved to localStorage **and** the cookie `meridian-appearance` (JSON, validated field by field with zod in
  `src/lib/appearance.ts`); the root layout reads it and renders `<html class="dark" data-preset data-font
  data-layout data-scale data-density data-sidebar>`, so the first paint is right. A small external store
  (`src/lib/persisted-store.ts`) + `useSyncExternalStore` keeps server and first client render identical and syncs
  tabs through the `storage` event.
- **Privacy context** (`src/components/theme/privacy-provider.tsx`): `usePrivacy()` → `{ hidden, setHidden, toggle }`,
  cookie `meridian-privacy` + localStorage, `<html data-privacy="on|off">`.
- **Fonts**: Inter and IBM Plex Sans bundled with `@fontsource-variable/inter` and `@fontsource-variable/ibm-plex-sans`
  5.3.0 (imported in the root layout; their files download only when chosen). Geist stays the default.
- **`src/lib/format.ts`** (§9.1–§9.2): `formatMoney` (compact, sign, precision incl. `"auto"` adaptive price precision),
  `formatMoneyParts`, `formatPrice` (with `$0.0₄121` subscript), `formatNumber`, `formatPercent` (percent units),
  `formatQuantity`, `formatDate` (`short` · `medium` · `relative`, `past: "overdue"`), `daysFromNow`, `maskAccount`,
  `maskCard`, `maskEmail`, `formatIban`. True minus U+2212 everywhere; cached Intl formatters; workspace defaults
  en-US · USD · America/New_York (the Settings default). Date-only strings are calendar days (never shifted by a time
  zone). `src/lib/data/clock.ts` `today()` with `NEXT_PUBLIC_DEMO_TODAY` (needed by relative dates, created early).
- **`src/lib/intent.ts`** (§9.3): `Intent`, the metric → intent table, `intentOf`, `deltaTone` (judged on the displayed,
  rounded value). **`src/lib/status.ts`** (§9.4): every status with tone, icon and label; tone classes.
- **`src/lib/colors.ts`** (§8.2–§8.5): `chartSlots`, `seriesColors` (fixed slots, 7th+ → Other), `foldToOther`,
  `flowColors`, `budgetColors`, `benchmarkColors`, `sequentialSteps`, `heatColor`, `ordinalSteps` / `ordinalColors`
  (seq-2…7, best first), `polarityColors`, `statusMarkColors` — all `var(--token)` strings.
- **Kit pieces the tokens page needs** (`src/components/kit/`): `<Money>` (symbol and cents smaller/lighter in kpi and
  display sizes, compact with full value in the tooltip, privacy blur), `<Delta>`, `<StatusBadge>`.
- **`src/lib/utils.ts`**: `cn` built with `createCn` from `cn/config`, taught the new type/spacing/width names;
  tsconfig maps the bare `"cn"` import (used by every shadcn component) to it (lesson 1.1).
- **`src/lib/contrast.ts`** (WCAG maths; parses oklch, oklab, lab, rgb, hex) and **`scripts/check-contrast.mjs`**
  (`pnpm check:contrast`): reads globals.css, checks 204 required pairs (text ≥ 4.5:1, focus ring ≥ 3:1) across 2
  modes × 4 presets, including composites (`muted/60` over card, the hero's tinted corner, `<Money>`'s translucent
  cents), exits 1 on any failure; `--all` prints chart-mark ratios for information.
- **`scripts/check-tokens.mjs`** (`pnpm check:tokens`, §14.1): fails on hex, colour functions
  (oklch/oklab/lab/lch/rgb/hsl/hwb) or Tailwind palette classes (`bg-green-500`, `text-white` …) in any `.ts/.tsx/.js/
  .mdx` under `src/` (stricter than the brief's components + features); `src/lib/contrast.ts` is the one exception.
- **`/dev/tokens`** (`src/app/dev/tokens/`): every surface/text/brand/gold/semantic token with its live value, a live
  contrast table (measured in the browser for the current mode and preset), all 37 status chips, 11 delta cases,
  Money/number/price/date/identifier samples, the type scale, radii/elevation/density, the chart palette (slots +
  Other, donut, 100% bar, inflow/outflow, budget ghost, benchmarks, sequential ramp + heatmap, ordinal ratings,
  polarity bars, status marks) and the signature surface; a control row for mode, preset, font, scale, density,
  layout, sidebar and privacy.
- **Dev-only gate** (`src/app/dev/layout.tsx`): `next dev` serves `/dev/*`; a production server answers **404** unless
  it runs with `MERIDIAN_DEV_PAGES=1`, read per request. `playwright.config.ts` sets it for the test server only.
- **Tests**: `tests/e2e/smoke.spec.ts` (both routes × light/dark × 1440/390: no console errors, h1, html class matches
  the mode, no horizontal page scroll, screenshot `qa/{route}-{mode}-{width}.png`), `tests/e2e/appearance.spec.ts`
  (server renders the saved appearance; broken cookie falls back field by field; system mode; choices survive reload
  and reach the server; compact rows are 40px; privacy blurs every amount and persists; the cn alias; every live
  contrast row passes in all 8 mode × preset combinations), `tests/unit/format.spec.ts` (money, prices, percent,
  quantities, dates incl. time zones, masking, delta tone, chart colours, cookie parsing, contrast maths).
  Scripts `test:unit`, `check:tokens`, `check:contrast`.
- `siteConfig.emailDomain = "meridian.example"` (orchestrator's decision; resolves phase 0 question 3).

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems |
| `pnpm build` | exit 0 (compile 2.7–12.1 s, TypeScript 8.4–16.3 s); routes `/`, `/_not-found`, `/dashboard/finance`, `/dev/tokens` all ƒ (dynamic: the root layout reads the cookie), `/icon.svg` static |
| `node scripts/check-tokens.mjs` | "Token guard: 25 files under src/, no raw colours." (a probe file with 7 violations was caught, then deleted) |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA. Lowest text pair: light · graphite muted-foreground on primary/hero over card 4.55:1." |
| `pnpm test` (Chrome 156, `next start -p 6502`) | **33 passed** (42.4 s): 9 smoke, 7 appearance, 17 unit |
| `/dev/tokens` on a plain `next start` (no env) | **404**; `/dashboard/finance` 200 |
| dev server (6501, built-in browser) | no console errors on `/dev/tokens` (only Chrome's font-preload warnings for Geist) |
| Ports 6500–6502 after the run | nothing listening |

Screenshots (gitignored, local): `qa/dev-tokens-light-1440.png`, `qa/dev-tokens-dark-1440.png`,
`qa/dev-tokens-light-390.png`, `qa/dev-tokens-dark-390.png`, plus `qa/dashboard-finance-{light,dark}-{1440,390}.png`.

### Measured contrast (WCAG 2.2, `scripts/check-contrast.mjs`, same values live on /dev/tokens)

| Pair | Light | Dark |
| --- | --- | --- |
| muted-foreground on card / muted / muted-60-over-card | 5.28 / 4.77 / 4.97 | 7.45 / 6.72 / 7.03 |
| chart-axis (tick labels) on card | 4.85 (brief's value: 3.64) | 5.07 |
| positive / warning / negative / info text on its soft | 4.76 / 5.04 / 5.52 / 5.40 | 8.09 / 8.87 / 6.49 / 8.40 |
| gold-foreground on gold-soft | 5.62 | 9.21 |
| destructive-foreground on destructive | 5.00 | 5.00 (brief's value: 4.20) |
| `<Money>` cents (foreground at 65%) on card | 5.63 | 7.50 |

| Preset | primary-fg on primary (L / D) | soft-fg on soft (L / D) | ring on page (L / D) | muted text on hero corner (L / D) |
| --- | --- | --- | --- | --- |
| Meridian | 5.38 / 4.72 | 7.06 / 8.38 | 3.61 / 6.13 | 4.72 / 6.54 |
| Midnight | 8.36 / 4.78 | 7.66 / 8.64 | 4.71 / 6.73 | 4.65 / 6.53 |
| Graphite | 14.19 / 14.30 | 11.79 / 10.83 | 5.75 / 8.79 | 4.55 / 5.26 |
| Aurum | 5.96 / 8.98 | 6.30 / 9.23 | 4.20 / 8.39 | 4.72 / 5.81 |

### Departures from the brief (and why)

1. **Four token values changed, each because it measured below AA**: light `--chart-axis` 0.62 → 0.55 L (tick labels
   3.64 → 4.85:1); dark `--destructive` 0.6 → 0.56 L (white text 4.20 → 5.00:1); Midnight dark primary 0.62 → 0.55 L
   (white text 3.58 → 4.78:1, as §6.1 allows); Aurum light ring 0.62 → 0.58 L (3.56 → 4.20:1, non-text).
2. **Hero tint 8% in light mode** (brief: 14%): at 14% the hero's top-left corner, where its label sits, takes muted
   text to 4.04–4.33:1 depending on the preset. Dark keeps 14%. Token `--hero-strength`.
3. **`<Money>` cents and symbol at 65% opacity** (brief: 60%): 60% gave 4.32–4.43:1 on the hero. Token
   `--money-minor-opacity`. Compact amounts ($1.1M) keep their decimal full size (it is significant there).
4. **Added tokens**: `--destructive-foreground` (shadcn v4 dropped it; the solid confirm button needs it), `--hero-tint`
   per preset (the brief's violet for Meridian; my picks: steel blue for Midnight, neutral for Graphite, copper for
   Aurum), the customizer tokens and the typography utilities listed above.
5. **shadcn Button's destructive variant** edited: `text-white` → `text-destructive-foreground`, `dark:bg-destructive/60`
   removed (the guard bans `text-white`; the 60% fill would have cut contrast). The rest of the primitive is phase 3's.
6. **Token guard is stricter** than §14.1: all of `src/` and every file type, plus `text-white`/`black` and
   rgb/hsl/lab — it also scans comments, so don't quote banned classes in source comments.
7. **`.num`** uses `font-variant-numeric: tabular-nums` only (the brief also sets `font-feature-settings: "tnum"`, which
   would wipe the body's `ss01`/`cv11` inside numbers).
8. **Privacy mode blurs the real figure in place** (`aria-hidden`, plus "Amount hidden" for screen readers, no tooltip)
   rather than swapping in dots, so nothing shifts when it is toggled — my reading of §9.1's wording. See question 2.
9. **Scale** is set as a share of the browser's default size (87.5 / 93.75 / 100%), not fixed px, so a reader who
   enlarged their browser font keeps it. Default **LG** (16px): see question 1.
10. **Status icons** use lucide's current names (`CircleCheck`, `TriangleAlert`, `CircleX`, `LoaderCircle`,
    `CircleMinus`); Syncing uses `RefreshCw` (the brief names an icon only for Processing).
11. **Relative dates** use `Intl.RelativeTimeFormat` ("In 4 days", "3 days ago", localisable); "3 days overdue" is an
    English phrase in format.ts.

### Known gaps (by design — later phases)

- The visible Theme Customizer sheet, header theme toggle, privacy toggle and its `⌘.` shortcut are the shell
  (phase 2); the state behind them is done.
- shadcn primitives are not themed to §7.2 yet (phase 3). Two contrast traps there: shadcn uses `text-destructive`
  as text (in dark that's a fill colour) — use `text-negative-text`; the link variant uses `text-primary`, 3.81:1 on a
  dark card — add `dark:text-primary-soft-foreground` (done on /dev/tokens).
- Locale / currency / time zone come from `formatDefaults` constants; Settings (phase 7) and the entity switcher
  (phase 2) will pass their own. No RTL / Vazirmatn yet.
- No axe spec yet (`test:a11y`, phase 3+).
- `/dev/tokens` is compiled into the production build (gated to 404). Removing `src/app/dev` from the buyer's ZIP is
  question 3.
- The fontsource CSS adds `@font-face` rules for every subset of two fonts to the global stylesheet (no downloads
  unless used); measure in the phase 8 performance pass.

### Open questions for Ramin

1. **Default scale**: LG (16px root — the brief's px values exactly) is the default; SM/MD shrink. Or should MD (15px)
   be the default, as its name suggests?
2. **Privacy mode**: blur the real figure in place (current; layout never moves) or replace it with `••••` (the value
   is then not in the page at all, but widths change)?
3. **Release ZIP**: drop `src/app/dev` (the dev-only pages) from the buyer's copy in phase 8, or ship them as a living
   style guide (they 404 in production either way)?
4. **Preset hero tints** for Midnight / Graphite / Aurum are my choices (the brief defines only Meridian's violet).

Resolved by the orchestrator: TanStack Table stays on v8 (phase 0 question 1); demo e-mails use `meridian.example`
(phase 0 question 3, now `siteConfig.emailDomain`); customizer fonts are bundled.

### Handover notes for phase 2

- State: `useThemeCustomizer()` and `usePrivacy()` (client hooks). Theme toggle / customizer must call `setMode`, not
  next-themes' `setTheme` directly (an effect syncs it anyway). `appearance.sidebar` (`"expanded" | "rail"`) and
  `<html data-sidebar>` are ready for the sidebar; collapsible-group memory is separate (localStorage).
- Layout tokens: content `mx-auto max-w-content`; cards `rounded-xl border bg-card p-card shadow-xs
  inset-shadow-highlight`; table rows `h-row`; type `text-h1`, `text-card-title`, `text-caption` … Any new custom
  font size / spacing name must be added to `createCn` in `src/lib/utils.ts` too (lesson 1.1).
- Customizer swatches: `<span data-preset="midnight" class="bg-primary">`; font samples:
  `<span data-font="inter" class="font-sans">Aa</span>`; presets/fonts/scales and labels in `src/lib/appearance.ts`.
- Links in dark mode: `dark:text-primary-soft-foreground` (§7.2). Status chips: `<StatusBadge status="pending" />`.
  Amounts: `<Money value compact size="kpi" />`. Changes: `<Delta value intent={intentOf("expenses")} />`.
- User e-mail: `` `alex.morgan@${siteConfig.emailDomain}` ``; masked with `maskEmail`.
- `shadcn add` keeps working unchanged: its `import { cn } from "cn"` resolves to the configured merger via tsconfig.
- Tests: add each new route to `routes` in `smoke.spec.ts` (it already runs light/dark × 1440/390); `setAppearance()`
  in `tests/e2e/helpers.ts` sets the mode by cookie. A `next start` left on 6502 is reused by Playwright — stop it by
  port before rebuilding.
- After any colour token change run `pnpm check:contrast` (add new text pairs to its lists); `pnpm check:tokens`
  before committing.
- Every route is dynamic now (cookie read in the root layout). That is the brief's no-flash design; keep page data
  fetching client-side (TanStack Query) as planned.

### Experience notes

- **Measuring changed the palette in four places.** The brief says its values "were computed and checked", and most
  are (muted text 5.28:1 exactly as written), but tick labels, dark destructive, one preset and the hero corner did
  not reach AA once measured, and the hero problem only shows when you composite the gradient's strongest point under
  the label. Writing the checker first (OKLCH → sRGB → WCAG, then compositing translucent layers) made each fix a
  one-line token change with a number attached.
- **The browser and the source disagree on colour format.** I wrote oklch; Chrome reports lab() because the CSS build
  rewrites it (lesson 1.2). The live contrast table on /dev/tokens and the Node script over globals.css now agree to
  two decimals in every mode and preset, which is the cross-check that the maths is right.
- **The UpFork lesson L-ZG08 (next-themes' script reported by React 19) did not reproduce here**: next-themes 0.4.6,
  React 19.3.1, Next 16.4.3, provider in the root layout — no "Encountered a script tag" on the dev server, and zero
  console errors in all production smoke tests. It likely needs a client-side remount of the provider. Worth a
  "didn't reproduce" note on that lesson; I kept next-themes, as the brief asks.
- **Cookie + localStorage without hydration warnings** came down to `useSyncExternalStore` with the server's cookie
  value as the server snapshot: no setState in effects (the React Compiler lint forbids it), and a cleared cookie
  still self-heals right after hydration.
- **The visual review found real problems the tests didn't**: two solid primary buttons in one region (§7.3), a
  `.1` in "$1.1M" shrunk as if it were cents, delta suffixes wrapping on phones, token names breaking mid-word, a
  half-empty card, and the dark-mode link contrast. All fixed and re-shot.
- **Measurements**: font install 26.5 s (2 packages); `next build` 45 s wall the first time (compile 12.1 s,
  TypeScript 16.3 s), rebuilds compiled in 2.7–3.7 s with TypeScript 8.4–8.7 s; 33 Playwright tests in 42–47 s; dev
  server ready in 6.3 s.

### Lessons recorded: 3 (`docs/LESSONS.md` 1.1–1.3)

---

## §17 Final acceptance checklist

**Shell**

- [ ] entity switcher
- [ ] search/⌘K
- [ ] grouped nav with badges
- [ ] collapsible groups
- [ ] icon rail
- [ ] resources (incl. Landing page link)
- [ ] user card
- [ ] breadcrumb
- [ ] period picker
- [ ] privacy toggle
- [ ] Ask Meridian
- [ ] notifications (All/Approvals/Alerts with approve/decline)
- [ ] theme toggle
- [ ] theme customizer (preset, font, mode, layout, scale, density, sidebar)
- [ ] avatar menu
- [ ] footer
- [ ] scroll-to-top

**Pages (22)**

- [ ] Finance
- [ ] Cash flow
- [ ] Net worth
- [ ] Transactions (+ add sheet, detail sheet)
- [ ] Monthly analytics
- [ ] Budget
- [ ] Accounts (+ add dialog, detail sheet)
- [ ] Cards
- [ ] Equities
- [ ] F&O
- [ ] Crypto
- [ ] Mutual funds
- [ ] Bonds & T-Bills
- [ ] Insurance premiums
- [ ] Loans & EMIs (+ simulator)
- [ ] Invoices
- [ ] Invoice detail
- [ ] Create invoice
- [ ] Recurring invoices
- [ ] Invoice reminders
- [ ] Settings (7 tabs)
- [ ] 404/error/loading

**Defects**

- [ ] D1–D32 each verified fixed (note the screenshot that proves it)

**Quality**

- [ ] typecheck
- [ ] lint
- [ ] build
- [ ] smoke (light/dark × desktop/mobile)
- [ ] axe 0 serious
- [ ] token grep guard
- [ ] reduced motion
- [ ] keyboard focus visible
- [ ] AA contrast

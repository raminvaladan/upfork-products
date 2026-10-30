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

## Phase 2 — App shell (2026-10-28)

### What was built

- **Inset shell** (`src/components/shell/app-shell.tsx`, `src/app/(app)/layout.tsx`): the body is `bg-sidebar`, the sidebar
  sits on it, every page lives in a `bg-background` panel (`m-2 rounded-2xl border shadow-xs`, border only in dark) that
  **scrolls on its own** (`ShellScroller`; the document never scrolls) under a sticky 56px header and above the footer.
  Skip-to-content link, `main#main`, route enter animation (fade + 6px rise, 200ms, `(app)/template.tsx`).
- **Sidebar** (`app-sidebar.tsx`, `nav-main.tsx`, `entity-switcher.tsx`; shadcn `Sidebar variant="inset"
  collapsible="icon"`): entity switcher (gradient "M" org mark, *Meridian Holdings Inc.*, *USD · FY2026*, 3 entities +
  Add entity), quick search (`Ctrl K` / `⌘ K` kbd, opens the palette), the seven §10.1 groups with their icons and
  routes, badges as worded chips (*3 pending* warning, *1 over* negative, *2 due* warning, *1 overdue* negative, *2 today*
  primary-soft; a tone dot on the rail, the count in the tooltip), Investments and Invoicing collapsible and remembered
  (localStorage + cookie `meridian-nav`, read by the (app) layout so a closed group paints closed; landing on a page in a
  closed group opens it), the §7.2 active state (card + ring + shadow, primary icon, 2px primary indicator; indicator only
  on the rail), tooltips on the rail, and a footer with Resources (Documentation, Changelog dialog, **Landing page ↗**
  from `siteConfig.links.landing`, Keyboard shortcuts), Settings and the user card (same menu as the header avatar).
- **Sidebar states (§7.5)**: from 1280px expanded or rail as the customizer's *Sidebar* says (⌘B / Ctrl+B flips and saves
  it); 1024–1279px rail, ⌘B pins it open for the visit; below 1024px an off-canvas sheet that closes on navigation,
  Escape and an outside click. The rail never animates on load (transitions switch on one frame after hydration,
  `data-motion`).
- **Header** (`app-header.tsx`): sidebar trigger · separator · breadcrumb (Group / Page; Invoicing / Invoices / #5099;
  Workspace / Settings / tab; phones keep the page only) · period picker · privacy toggle (`⌘.`) · Ask Meridian ·
  notifications (count dot) · theme toggle (icon turns on change) · Appearance · avatar. Blurred background + border once
  the panel scrolls. Below 768px: period as an icon button, the bell, a `…` menu (privacy, Ask Meridian, theme,
  Appearance) and the avatar.
- **Period picker** (`period-picker.tsx`): This month · Last month · QTD · YTD · Last 12 months · Custom… (range calendar,
  two months from 640px, nothing after today), stored in `?period=` (+ `?from=&to=` for custom) through nuqs.
- **Global URL state** (`src/hooks/use-workspace.ts`): `useWorkspace()` → `{ period, range, entityId, currency,
  setPeriod, setCustomRange, setEntity }`; `useWorkspaceHref()` builds in-app links that keep period/entity/currency
  (sidebar, breadcrumbs, palette and menus use it). Defaults stay out of the URL. `?currency=` overrides the entity's
  base currency. `CurrencyProvider` makes every `<Money>` without a `currency` prop format in the entity's currency (EUR
  for the Europe entity).
- **Command palette** (`command-menu.tsx`, ⌘K / Ctrl+K): Recent (last 5 pages, localStorage), Navigate (every page and
  settings tab, group hint, `G X` keys), Actions (the 10 of §10.3; they open the owning page with `?sheet=new`, Export
  current table dispatches `meridian:export-table`), Records (once you type: invoices, transactions, holdings by name or
  ID, "Open invoice #5099"), Preferences (theme, privacy, switch entity, Appearance, Ask Meridian, shortcuts), an empty
  state with tips and a key-hint footer.
- **Notification center** (`notification-center.tsx`, `src/lib/notification-store.ts`): 400px popover (bottom drawer on
  phones); header with the "5 new" chip, Mark all read and a settings gear (→ /settings/notifications); tabs All ·
  Approvals · Alerts with counts; Today / Earlier; rows with a tone icon chip, the title with its amount as `<Money>`
  (privacy hides it), detail, time · category, unread dot, dismiss × (with Undo); Approve (primary) / Decline (secondary)
  → Approved / Declined chip + Undo + toast; Pay now / Reconnect actions; rows lead to their record. Finance items only
  (D29).
- **Theme Customizer sheet** (`theme-customizer.tsx`, 360px): preset swatch cards (each previews its own colours through
  `data-preset`), font cards, colour mode (segmented, with icons), content layout (mini diagrams), scale, density,
  sidebar, Reset — all on phase 1's `useThemeCustomizer()` (localStorage + cookie).
- **Ask Meridian** (`assistant-sheet.tsx`, 420px, `src/lib/data/assistant.ts`): Beta chip, 4 suggested questions, a short
  "looking at your workspace" then a 15ms/char typewriter (instant with reduced motion), inline tables and page links,
  a polite fallback for free questions, ⌘↵ / Ctrl+↵ to send, the disclaimer line. Amounts are `<Money>` (privacy applies).
- **Avatar menu** (`user-menu.tsx`): avatar, name, e-mail, role chip; My accounts · My cards · Monthly analytics ·
  Settings · Keyboard shortcuts (?) · Switch theme (submenu) · Appearance… · Sign out (negative text, demo toast).
- **Shortcuts** (`shell-provider.tsx`): ⌘K/Ctrl+K palette (also closes it), ⌘./Ctrl+. privacy (with a toast), ⌘B/Ctrl+B
  sidebar, `?` shortcuts dialog, `G` then F/C/N/T/B/A/E/I; single keys never fire in inputs, menus or dialogs. Labels
  show ⌘ on macOS and Ctrl elsewhere (`useModKey`).
- **Footer and scroll-to-top** (`app-footer.tsx`): © year Meridian · v1.0.0 · "All systems normal" dot · Privacy (→
  /settings/privacy), Terms, Support; a 36px ghost button bottom-right of the panel after 600px.
- **Placeholder pages** for every §12 route (h1 + one muted line from `src/lib/navigation.ts`), `/invoices/view/[id]`
  (title from the id) and `/settings/[[...tab]]` (7 tabs; an unknown tab is a 404). Nav model, breadcrumbs, page titles
  and jump keys all come from `src/lib/navigation.ts`.
- **Small typed fixtures** (phase 3 absorbs them): `lib/data/entities.ts` (named from `siteConfig.name`),
  `lib/data/notifications.ts` (§13 `notifications`, times relative to the app clock), `lib/data/shell.ts` (current user,
  nav badge counts, palette records), `lib/data/assistant.ts`; types in `src/types/entity.ts` and `notification.ts`.
- **Kit pieces needed now**: `EntityLogo` (neutral monogram; `brand` tone for the org mark), `SegmentedControl`,
  `CurrencyProvider`. Utilities: `scroll-fade` + `useScrollFade` (soft list ends), `formatTimeAgo` (format.ts),
  `lib/period.ts`, `useMediaQuery`, `useIsMac` / `useModKey`; an `--overlay` token for scrims (shadcn's `bg-black/50`).
- **shadcn primitives added**: sidebar, sheet, dialog, drawer (vaul), dropdown-menu, popover, command (cmdk), breadcrumb,
  tabs, avatar, collapsible, scroll-area, sonner, textarea, kbd, separator, tooltip, input, skeleton, calendar
  (react-day-picker 10.0.2, the one new dependency). Light theming: overlays → `bg-overlay`; sheets slide in 240ms;
  popovers and menus scale 0.98 → 1 in 160ms with a 12px radius; sidebar breakpoint 1024px, width 17rem, inset panel per
  §7.2; command rows 36px.

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems |
| `pnpm build` | exit 0 (57.1 s wall: compile 21.9 s, TypeScript 14.2 s); 24 routes, all ƒ (dynamic), plus `○ /icon.svg` |
| `pnpm check:tokens` | "Token guard: 103 files under src/, no raw colours." |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." (the only new colour token is the `--overlay` scrim) |
| `pnpm test` (Chrome 156, `next start -p 6502`) | **174 passed** (5.0 min, 4 workers): 89 smoke, 33 shell, 28 shell-visual, 7 appearance, 17 unit |
| Ports 6500–6502 after the run | nothing listening |

Tests: `tests/e2e/smoke.spec.ts` covers all 21 §12 routes + /dev/tokens × light/dark × 1440/390 (h1, breadcrumb page,
footer, no console errors, no horizontal scroll, full-length screenshot). `tests/e2e/shell.spec.ts`: the active nav item
per route; ⌘K/Ctrl+K opens, navigates, finds #5099, closes; ⌘B/Ctrl+B rail with its tooltip, saved across a reload;
⌘./Ctrl+. privacy blurs amounts; notifications tabs, approve, decline, undo, mark all read, row link; the customizer's
seven options applied, saved, rendered by the server, Reset; phone drawer open / Escape / closes on navigation, the `…`
menu, the notification drawer; G-then-letter jumps and `?`; period and entity in the URL, kept across navigation, EUR
formatting; a custom range stored as the days picked; Ask Meridian streams, falls back, its links close the sheet;
collapsible groups remembered from the first paint; panel scroll, header border and scroll-to-top.
`tests/e2e/shell-visual.spec.ts`: 14 overlays × light/dark → `qa/shell-*.png`.

Screenshots (local, gitignored): `qa/shell-shell-{light,dark}-1440.png`, `qa/shell-rail-*`, `qa/shell-palette-*`,
`qa/shell-palette-search-*`, `qa/shell-notifications-*`, `qa/shell-customizer-*`, `qa/shell-assistant-*`,
`qa/shell-avatar-menu-*`, `qa/shell-entity-switcher-*`, `qa/shell-period-*`, `qa/shell-phone-{light,dark}-390.png`,
`qa/shell-phone-drawer-*`, `qa/shell-phone-notifications-*`, `qa/shell-phone-menu-*`, and every route as
`qa/{route}-{mode}-{width}.png`.

### Departures from the brief (and why)

1. **Invented names** (house rule): the persona is *Avery Lund*, Finance Admin, `avery.lund@meridian.example` (brief:
   Alex Morgan); notifications use *Ines Calloway* and *Mateo Brandt* (requesters), *Northgate Auto Finance* / *Northgate
   Bank* (brief: a real bank), *Halcyon Total Market ETF* (brief: a real fund and index), *Kestrel Robotics* viewing
   #5099 (brief: a person) and *Orbisoft Systems* (vendor). Entity names follow `siteConfig.name`.
2. **Badges are worded chips** ("3 pending", "1 over", "2 due", "1 overdue", "2 today"), not bare numbers: a chip is never
   colour-only (§9.4). Counts are fixture values until phase 3 derives them.
3. **Tablet rail (1024–1279px)**: ⌘B or the trigger pins it open for the visit; no hover-to-expand (§7.5 says "expandable
   on hover/pin"). Hover expansion over content tends to fire by accident; question 2.
4. **Sidebar 17rem** (shadcn: 16rem) so "Meridian Holdings Inc." fits beside the org mark.
5. **Unread dot on the icon chip's corner**, not at the row's right edge, where phones show the dismiss ×.
6. **Notifications on phones are a bottom drawer** (vaul, the brief's mobile drawer) rather than a side sheet.
7. **Changelog** opens an in-app "What's new" dialog; Documentation and Terms go to `siteConfig.links.docs` / `.terms`
   (default upfork.dev), Support to `mailto:support@meridian.example` (question 1).
8. **Privacy toggle** also confirms with a short toast ("Amounts hidden"): the change is subtle on pages with few figures.
9. **"Add entity" and "Sign out"** show explanatory toasts: the brief has no flows for them.
10. **Palette actions** open the page that owns them with `?sheet=new` (phases 4–7 open their create sheets from it);
    Create invoice goes to `/invoices/create`.
11. **shadcn primitives edited** (marked "Meridian:" in the code): sidebar (sheet below 1024px, 17rem, inset panel per
    §7.2, no `sidebar_state` cookie, rail labels `invisible` — lesson 2.6, skeleton width from useId — lesson 2.2),
    overlays, sheet/popover/menu timings, command row height. `use-mobile.ts` rewritten on useSyncExternalStore with a
    breakpoint parameter.
12. **Token guard**: a four-digit `#NNNN` is a record number, not a colour (lesson 2.3).

### Known gaps (by design — later phases)

- Pages are placeholders (h1 + one line); phases 4–7 build them. The kit (§11), charts, DataTable and data layer are
  phase 3; badge counts, notifications, palette records and assistant figures are small fixtures until then.
- No axe spec yet (§14.1, phase 3+); the shell is keyboard-reachable with a visible focus ring.
- At 1440×900 the expanded sidebar scrolls (19 items in 7 groups + footer): Obligations and Invoicing sit below the fold
  until Investments is collapsed. The list fades at its edges while it overflows; the scrollbar is Chrome's overlay one.
- `?currency=` has no picker (there are no FX rates to convert amounts); question 3.
- `src/app/dev` still ships in the build (404 in production); phase 8 decides.
- Every page view prefetches the sidebar links in view (20 RSC requests for 10 links, each a dynamic render). Fine for
  placeholders; phase 8 should measure it with real pages and consider `prefetch={false}` on nav links.

### Open questions for Ramin

1. **Resources and footer links**: Documentation and Terms point to upfork.dev, Support to `support@meridian.example`,
   Changelog is an in-app dialog. Where should Documentation, Terms and Support go?
2. **Tablet sidebar (1024–1279px)**: rail with ⌘B to pin it open (current), or also expand on hover as §7.5 mentions?
3. **Reporting currency**: switching entity switches the currency (Europe → EUR). Do you want a separate reporting-currency
   switch (USD/EUR/GBP)? It needs FX rates in the phase 3 data layer to convert amounts honestly.
4. **Persona name**: the brief's *Alex Morgan* became *Avery Lund* under the invented-names rule. Keep it?

Still open from phase 1: the release ZIP and `src/app/dev` (phase 8).

### Handover notes for phase 3

- **Replace the fixtures, keep the shapes**: `src/lib/data/shell.ts` (`currentUser`; `navBadges` → derive pending
  transactions, budgets over 100%, cards due, overdue loans, reminders due today; `searchRecords` → search the real
  fixtures), `src/lib/data/notifications.ts` (§13 `notifications`: derive the overdue EMI, the budget, invoice #5099 …),
  `src/lib/data/assistant.ts` (compute its figures with selectors so they reconcile with the pages). Keep
  `src/lib/data/entities.ts` (ids `holdings` · `europe` · `capital`; key accounts, transactions and invoices to them).
- **Names already on screen** (reuse them in the data layer): lender *Northgate Auto Finance* (EMI $610, 4 days overdue)
  and bank *Northgate Bank* (account *Reserve Fund*, needs re-auth); fund *Halcyon Total Market ETF* (HLTM, dividend
  +$164.90); equity *Quantara Health* (QTRH); *Treasury Note 2031* (4.25%); vendor *Orbisoft Systems* (€2,480 approval,
  Europe); clients *Kestrel Robotics* #5099 ($3,200, unpaid, due in 3 days), *Lumen Atelier* #5098 (paid), *Brightwater
  Clinics* #5097 ($4,860, 12 days overdue), *Osprey Logistics* #5093 ($1,940, due in 6 days); people *Ines Calloway*,
  *Mateo Brandt*; corporate card •••• 4418 (statement $2,318.40 due in 5 days).
- **Global state**: pages read `useWorkspace().range` (the period) and `entityId`; links go through `useWorkspaceHref()`.
  Read the URL through nuqs, never Next's `useSearchParams` (nuqs updates shallowly). Calendar dates in the URL use
  `parseAsCalendarDate` (lesson 2.4). `<Money>` formats in the entity's currency unless given one.
- **Hooks for pages**: create sheets open on `?sheet=new`; the DataTable listens for `meridian:export-table`
  (`EXPORT_TABLE_EVENT` in `command-menu.tsx`) and sets `event.detail.handled = true` when it exports.
- `useShell().open("assistant", { prompt })` opens Ask Meridian with a question already asked (InsightCard's "Why?").
- **Kit**: extend `components/kit/segmented-control.tsx` and `entity-logo.tsx` rather than duplicating them; long lists
  use `scroll-fade` + `useScrollFade()`; shell overlays use `bg-popover`.
- **Tests**: `shellRoutes` and `shellReady(page)` live in `tests/e2e/helpers.ts`; take page screenshots with
  `screenshotFullPage(page, path)` — the panel scrolls itself, so Playwright's `fullPage` alone stops at the viewport.
  `shell-visual.spec.ts` uses reduced motion so sheets are fully open in the shot. Long multi-step tests use `test.slow()`.
- Ctrl+K inside cmdk is preventDefault-ed by its vim bindings (lesson 2.5): keep the palette toggle ahead of any
  `defaultPrevented` check.

### Experience notes

- **One source of truth for the sidebar**: the customizer's `appearance.sidebar` drives the SidebarProvider (controlled),
  so ⌘B, the trigger and the customizer agree and the server renders the right width from the cookie; shadcn's own
  `sidebar_state` cookie was dropped. The nav groups' open state uses the same cookie pattern, so nothing pops on load.
  Notification decisions stay in memory, so the demo resets on reload.
- **The panel scrolls itself** — the brief's look — at two costs: Next's scroll-to-top on navigation acts on the window,
  so `ShellScroller` resets itself on each pathname; and full-page screenshots need the capture helper.
- **What the screenshots caught that tests didn't**: the entity name truncating at 16rem; the notification list cut by a
  hard edge; the customizer's check badge sitting on the swatch (and then wrapping the mood lines); a cramped four-column
  assistant table; 44px palette rows; the custom-range calendar opening on a wholly disabled future month. All fixed and
  re-shot.
- **What the tests caught that the eye didn't**: the rail's invisible group labels stealing clicks (lesson 2.6), Ctrl+K
  not closing the palette on Windows (lesson 2.5), and a custom range stored a day early in this time zone (lesson 2.4 —
  it only shows east of UTC: on this machine, not on a UTC CI runner).
- **Load sensitivity**: one full run had 7 nav tests time out because a page took 7.9 s to load and 22 s to hydrate while
  other sessions loaded the machine; earlier full runs each lost one test to time (a 14 s page load, a 200ms sheet exit still running after 5 s) while the machine was busy — the same tests pass alone and 12/12 in parallel. Playwright now allows 60 s per test and 10 s per assertion, the shell spec waits for load + hydration instead of network idle, and the final run passed 174/174. Part of the load is ours: a page view prefetches the visible sidebar links, 20 RSC requests for 10 links (each fetched twice), each a dynamic render — a phase 8 performance item.
- **Measurements**: `shadcn add` of 17 components 42.7 s, then 9.3 s and 46 s for the reruns (with the react-day-picker
  install); `next build` 50.5 s – 1 min 46 s wall (compile 13.8–45 s, TypeScript 22–33 s) depending on machine load; the
  shell spec alone 32 tests in 1.9 min; the full suite 174 tests in 5.0–8.5 min.

### Lessons recorded: 6 (`docs/LESSONS.md` 2.1–2.6)

---

## Phase 3 — Data layer, kit, chart kit, DataTable (2026-10-28)

### What was built

**Data layer (§13)** — `src/lib/data/`, types in `src/types/finance.ts`:

- `seed.ts` (mulberry32 + FNV seeds, money in cents: `sumMoney`, `splitMoney`, `share`, `change`), `dates.ts` (ISO calendar days
  in the workspace time zone, month helpers, `previousRange`), `finance-math.ts` (annuity principal, outstanding balance,
  interest, payoff schedule for the phase 7 simulator, IBAN mod-97 build/validate, SWIFT check), `categories.ts` (30
  categories with group, cash-flow kind, revenue stream, neutral icon; the six budgeted "team spend" ones).
- `build/*` — one builder per domain, all seeded, every date relative to the app clock's day: institutions, accounts, cards
  (`banking.ts`); loans, policies (`obligations.ts`); equities, crypto, funds, bonds, F&O, watchlists, OI changes
  (`investments.ts`); clients, invoices, recurring schedules, reminders (`invoicing.ts`); budgets, subscriptions, bills, goals
  (`spending.ts`); the team (25, shared), payment-processing days, counterparties, approval requests (`team.ts`); and the
  **ledger** (`ledger.ts`): 25 months of transactions generated *from* the other records (bills, payroll with its funding
  transfer, loan instalments, premiums, subscriptions, invoice payments, dividends, goal contributions, card statements,
  surplus sweeps) plus seeded day-to-day activity. One balancing row per month (a consulting payment, a wholesale order)
  steers income and expenses to their targets; team spend is generated day by day and scaled per category.
- `workspace.ts` — `buildEntityData(entityId, now)` → every collection for one entity (`EntityData`); `getEntityData`
  caches one book per entity per day (mutations change it in place); the ledger is built on first read (lazy getter), so a
  view that only needs another entity's approvals never pays for its 2,000 rows. `getTeam()`.
- Entities: **Holdings** is the book the brief's §12 figures describe (scale 1); **Europe** (EUR, 0.42) and **Capital**
  (USD, 0.64) have their own accounts, institutions, card numbers, record numbers (#3075–3099, #7075–7099) and noise, in
  their own base currency, no FX (orchestrator's decision).
- `selectors/` (re-exported from `@/lib/data/selectors`) — every KPI derived: cash totals with changes, flows by
  week/month/year, category totals, revenue streams, profit summary, net profit 12M, monthly burn, runway; accounts summary,
  balance history (backwards from today's balance through the ledger, so it always ends on the balance shown), balance by
  institution, credit utilisation, cards due; team spend by category, trend, daily heatmap, streaks, recent expenses;
  budget status (pace, projection, health ok/watch/at-risk/over) and history; subscriptions, upcoming bills, goal progress;
  loan status (amortised outstanding, paid share, interest, tenure share, payoff date) and summary; policy status and
  insurance summary; positions for every book (invested, value, P&L, day P&L, weight), movers, distributions, dividends TTM,
  fund XIRR, bond ladder/ratings/payouts, F&O views; net worth (assets − liabilities from those records), 12 complete
  weeks (D9) and 12-month growth; invoice view (lines = hours × rate, discount, tax as a labelled amount, balance, credit),
  invoices summary and aging, recurring MRR, reminders due today; insights (each with the question its "Why?" asks);
  processing summary.
- `store.ts` — mutations (`addTransaction`, `removeTransactions` returning an undo, `updateTransactions`, `setCardStatus`,
  `setBudgetLimit`) and `useDataVersion()`.
- **Shell fixtures replaced, shapes kept**: `shell.ts` (`navBadgesFor(data)` — pending transactions, budgets over 100%,
  cards due within 7 days, overdue loans, reminders due today; `searchRecordsFor(entity)` — every invoice, the latest 40
  transactions, every holding), `notifications.ts` (same 8 items, ids, kinds and read flags; titles and amounts from the
  records: Holdings' payroll approval and Europe's Orbisoft one, the overdue Northgate instalment, the busiest budget, the
  invoice viewed today, yesterday's Halcyon dividend, the Northgate Bank re-auth, the card statement due), `assistant.ts`
  (`buildAssistantAnswers(entity)`: the four suggestions plus an answer for every insight's "Why?", computed with the page
  selectors, in the entity's currency). The sidebar, palette and Ask Meridian now follow the selected entity.

**Queries** — `src/lib/queries/`: `client.tsx` (QueryProvider in `components/providers.tsx`, 250–600 ms simulated
latency, `NEXT_PUBLIC_DEMO_FAST=1` for none, `useEntityQuery(domain, params, select)` keyed
`["workspace", entityId, domain, …params]`, `usePeriodRange()`; any mutation invalidates the workspace queries), and
hooks per domain: `cash.ts` (`useTransactions`, `useCashTotals`, `useCashFlow`, `useCategoryTotals`, `useTopFlowSources`,
`useRevenueStreams`, `useProfitSummary`, `useInsights`, `useProcessing`, `useAddTransaction`), `accounts.ts`
(`useAccounts`, `useAccountHistory`, `useCards`, `useSetCardStatus`), `spending.ts` (`useTeamSpend`, `useBudgets`,
`useSetBudgetLimit`, `useSubscriptions`, `useUpcomingBills`, `useGoals`), `investments.ts` (`useEquities`, `useCrypto`,
`useFunds`, `useBonds`, `useFno`, `useWatchlist`), `obligations.ts` (`useLoans`, `usePolicies`, `useNetWorth`),
`invoicing.ts` (`useInvoices`, `useInvoice(number)`, `useClients`, `useRecurringInvoices`, `useReminders`, `useTeam`).
Period-aware hooks default to `useWorkspace().range`.

**Kit (§11)** — `src/components/kit/`: `PageHeader` + `AlertBanner`; `StatCard` (default · hero · alert · interactive with
pressed state · loading) + `KpiStrip`; `SectionCard` + `CardFooterLink`; `IconChip`; `ListRow`, `RankedBarRow`,
`TimelineRow` (relative chip: warning ≤ 3 days, negative overdue); `Meter` (limit colours 75/90/over-100 with stripes,
goal tone, ticks, segments) and `Ring` (≤ 120px); `InsightCard` (+ skeleton; "Why?" → `useShell().open("assistant",
{ prompt })`); `EmptyState`, `ErrorState` (digest + copy), `Skeleton`, `SkeletonLines`; `SearchInput` (200 ms debounce,
Escape clears) + `FilterBar`; `CopyButton`; `KeyboardShortcut`; `Combobox` (icons, second line, "Create …");
`MoneyInput` (currency prefix, grouping while typing with the caret kept, 28px `lg`); `DatePicker` (presets, ISO days);
`FormSheet` (480px sheet / phone drawer, sticky footer submitting the form by id); `ConfirmDialog` (type-to-confirm).
Extended: `SegmentedControl` (`size="sm"`), `EntityLogo` (`lg`, optional bundled `src`).

**Chart kit (§8.7)** — `src/components/charts/`: `ChartCard` (title, description, actions, … menu with View as table ·
Download CSV · Download PNG · Full screen; loading silhouettes bars/line/donut/heatmap/list; empty with "Adjust filters"
at the same height; error with retry), `ChartTooltipContent`, `ChartLegend` (toggling chips, values), `ChartTableView`,
`ChartValue`, `useChartColors`, `useValueFormatter` (compact ticks, "•••" in privacy mode), `axisWidth`/`measureText`
(Y axis as wide as its longest label, D5), first-draw-only animation off under reduced motion. Presets on Recharts 3
through shadcn's `ChartContainer`: `TimeSeriesArea` (+ dashed step line, low/high markers), `MultiLine` (benchmarks
1.5px, end labels), `GroupedBars` (+ net line, budget ghost overlapped bullet-style with a negative cap when over,
horizontal layout), `StackedBars` (2px gaps, total row), `DivergingBars` (zero line, symmetric nice ticks), `MiniArea`;
HTML: `Donut` (68%, centre total / hovered slice, legend with value and share), `RankedBars`, `SplitBar`, `DivergingList`;
`Sparkline`, `MiniBars`, `CalendarHeatmap` (one CSS grid, fluid square cells, month and weekday labels, tooltip, legend).

**DataTable (§11.6)** — `src/components/data-table/`: saved views with counts, debounced search, faceted filters with counts
and Clear, sortable headers (shift adds a sort; `aria-sort`), column visibility, density toggle (its own
`data-table-density`), page size 10/25/50 with "Showing 1–10 of 240" and page numbers (current in primary-soft), row
selection with an indeterminate header and the floating bulk bar, sticky header and sticky first column(s) with an edge
shadow when scrolled sideways, clickable rows (click, Enter, Space; inner controls stop propagation), row `…` menus,
skeleton (8 rows) / empty (Clear filters) / error (retry) states, phone cards via `renderCard`, CSV export of the filtered
rows from the toolbar and from the palette's `meridian:export-table` (`EXPORT_TABLE_EVENT` now lives in `src/lib/events.ts`,
re-exported by `command-menu.tsx`; the first table that hears it sets `detail.handled`).

**shadcn primitives** — added chart, form, checkbox, select, table, alert-dialog, switch, label, radio-group, card (written
from the registry JSON, lesson 3.1). Themed to §7.2: Button (primary with highlight and 6%/10% darker hover/active via
`--primary-hover`/`--primary-active`; secondary = bordered card; destructive = negative outline; `destructive-solid` for
confirm dialogs only; link in primary-soft-foreground in dark; 2px offset focus ring), Input/Textarea/Select (card surface,
2px ring/40), Checkbox (5px, indeterminate dash — lesson 3.5), alert dialog (scrim, popover timing), form messages and
dropdown destructive items in `negative-text`, chart container without Recharts' default-colour selectors.

**/dev/kit** (`src/app/dev/kit/`, 404 in production like /dev/tokens): appearance and entity controls, then page anatomy,
KPIs, insights, lists, meters & rings, states, forms & overlays (add-transaction sheet with react-hook-form + zod that
really books a transaction with Undo; a field gallery; type-to-confirm dialog), 13 chart cards on real data, chart states,
the transactions DataTable (240 newest rows, 5 views, 4 facets, bulk actions, detail sheet), Team & access (25 members,
5 per page) and loading/empty tables. It wraps itself in `ShellProvider` + `AssistantSheet` so "Why?" works there.

**Tests** — `tests/unit/data.spec.ts` (16: the brief's figures for Holdings on 28 Oct, and for each entity on three dates —
the reference day, an early-month day and a February day — determinism, sorted ledger, no future rows, sign by group,
totals = sum of parts, balance histories ending on balances, shares summing to 100 ± 0.1, upcoming lists sorted and in the
future unless overdue, line totals = hours × rate, valid IBANs, 12 complete weeks, every insight answerable);
`playwright.unit.config.ts` runs unit tests without a server (`pnpm test:unit`). `tests/e2e/kit.spec.ts` (10: render,
sorting, views + facets + search, selection + bulk bar, row click / Enter / … menu, export event + CSV contents, chart menu
incl. PNG and full screen, privacy on charts, InsightCard → Ask Meridian, form validation + add with create-new);
`tests/e2e/a11y.spec.ts` (22: axe WCAG 2.2 A/AA + best-practice over the kit, the kit with the sheet open, with rows selected
and a chart as a table, /dev/tokens, three shell routes and the shell with notifications, palette, Ask Meridian and the
customizer — light and dark); `tests/e2e/kit-visual.spec.ts` (20 focused shots); smoke now includes /dev/kit (light/dark ×
1440/390). Helper `kitReady(page)`.

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems |
| `pnpm build` | exit 0; 25 dynamic routes (now with `/dev/kit`) + `○ /icon.svg`; last build compiled in 8.4 s, TypeScript 10.6 s (the phase's first: 61 s wall) |
| `pnpm check:tokens` | "Token guard: 175 files under src/, no raw colours." |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." (new tokens `--primary-hover`, `--primary-active`, `--shadow-edge` are no text pairs) |
| `pnpm test:unit` | 33 passed (16 data + 17 format), 11.2 s on a quiet machine, 55.5 s on a busy one |
| `pnpm test` (Chrome 156, `next start -p 6502`, 4 workers) | **246 passed** in 13.2 min (13 min 22 s wall), exit 0 |
| Earlier full runs this phase | 237 passed / 9 failed in 15.6 min (kit tests over 60 s under load, two `h1`s on /dev/kit) → budgets raised, demo heading made an h2; 246 passed in 16.2 min (the build before the last two visual fixes); 244 passed / 2 failed in 13.2 min (the kit axe check over 300 s at the run's start; Chrome's "Network service crashed" at one launch) → both passed on re-run (40.5 s, 13.3 s), kit axe budget 600 s; 244 passed / 2 failed in 14.4 min (two kit screenshot tests: `kitReady` took the table's skeleton rows for loaded rows and gave the data 10 s; it now waits up to 60 s for a real row) |
| Ports 6500–6502 after the runs | nothing listening |

Suite: 33 unit · 93 smoke (23 routes incl. /dev/kit × light/dark × 1440/390, plus the redirect) · 33 shell · 28
shell-visual · 7 appearance · 10 kit · 22 axe · 20 kit-visual = 246.

Screenshots (local, gitignored): `qa/dev-kit-{light,dark}-{1440,390}.png` (full page) and `qa/kit-{kpis,lists-meters,charts,
chart-tooltip,table-bulk,table-facet,detail-sheet,form-sheet,privacy}-{light,dark}-1440.png`,
`qa/kit-phone-table-{light,dark}-390.png`.

### What Holdings' data reproduces, and what it derives differently

On 28 Oct 2026 (the brief's "today"), exactly: income this month $34,600 and expenses $26,180 (+12.2% / −8.4% vs
September's $30,838 / $28,581); team spend $1,023.64 split as §12.6 (Food $260.60 … Miscellaneous $72.70), September
$1,016.53 (+0.7%), May–Aug as the trend; budget $1,990, remaining $966.36, 3 days left, Entertainment 68%; busiest day
Oct 7 · $151.41 · 6 purchases; accounts $286,986.85, liquid (not frozen) $210,486.85, 4 bank + 2 wallets; credit $11,270
of $48,000 (23.5%), 2 statements due; equities $106.65K → $119.61K, day −$1.09K; crypto $72.59K → $108.81K, +$1.95K
(SHIB-style coin at $0.0000121); funds $430.07K → $469.73K, +$1.73K; bonds $207,492 in 10 securities, AAA/AA/BBB/BB;
monthly EMI $4,205 on 5 active loans, the vehicle loan 4 days overdue; insurance $6,315 a year, $1.99M cover, 5 live, one 3
days overdue, 3 of 5 on autopay; 25 invoices, 25 clients, 8 overdue, #5099 = $3,120 + Tax (15%) $468 = $3,588; one
"Credit $78.00"; bills due in 30 days $8,692; badges 3 pending · 2 due · 1 overdue · 2 today.

Derived and different from the brief's numbers (the brief's own figures contradict each other; one ledger can't satisfy
them all, so the more specific page wins and the summaries follow): net worth **$857,213** (brief $787,079 — the brief's
total leaves the frozen Reserve Fund out of assets); liabilities $337,280 (brief $336.4K); loans outstanding **$326,010**
from the amortisation of the brief's own instalments, rates and terms (brief $283.97K; home loan $296.9K, 7.9% repaid at
month 36 of 240); education loan 95% of principal repaid, 97% of tenure (the brief's "97%"); runway **7.9 months** =
liquid cash ÷ average monthly expenses of the last six months (brief 14.2); net profit 12M $60,977 (+5.7%); invoices paid
$22,942.50 / unpaid $48,898 (brief $23.3K / $50.07K); MRR $14,324 (brief $13.3K); bonds value $209,357, weighted yield
4.76% at realistic yields (brief 7.27%), average maturity 2.26 years (brief 1.8); fund XIRR 3.0% (brief 9.8%; holdings
bought up to 4.4 years ago); F&O margin + premium $1.35M, day +$93.7K, overall +$236.4K (brief $21.36M / +$85.85K /
+$110.13K); payments this month 20,651 (−8.2%), volume $154.5K, processed in 4 months 87,356 (+22.3%) (brief 23.02K /
$175K / 155K). Phase 4–7 pages show these derived values unless Ramin wants the fixtures re-tuned (question 2).

### Departures from the brief (and why)

1. **"Revenue this month" = cash income** ($34.6K, +12.2%) — the brief's Finance figure ($42.5K, −22%) and Cash-flow figure
   ($34.6K, +12.2%) can't both come from one ledger; revenue streams (Products · Services · Interest & other) are the income
   categories. The Transactions page's money in/out will equal Cash flow's (brief: $7.3K / $8.4K from a different sample).
2. **"This month vs last month"** compares month-to-date with the whole previous month (that is what reproduces the brief's
   +12.2% / −8.4% and its "Expenses fell 8.4% vs September" insight). Year to date compares with the same days last year,
   whole months with the months before, last-12-months shifts by 12. Early in a month this reads as a big drop
   (question 1).
3. **Team spend** (Food, Bills, Shopping, Transport, Entertainment, Miscellaneous — the brief's Monthly analytics and Budget
   categories) is a part of the business ledger, on the corporate and team cards; subscriptions are inside it.
4. **Budget "1 over" badge** is derived and therefore hidden: no category is over 100% in the brief's own October figures.
   Badges with a count of 0 show nothing.
5. **Notification amounts carry their entity's currency** (Holdings' payroll stays $6,400.00 under Europe; Orbisoft is
   €2,480.00). The phase 2 shell test that expected "€6,400.00" now checks the Ask Meridian answer turning into euros and
   the two notification currencies.
6. **Europe and Capital** are scaled books of the same business (own accounts, institutions, IBANs, card numbers, record
   numbers and noise; client, holding and lender names shared) — question 4.
7. **Invented names everywhere**: banks Larkspur, Corvane, Northgate, Altmark, Brenner; wallets Quillpay, Cartwise; card
   networks Arcus, Corda, Lumio, Tessera; lenders Cedarview, Northgate Auto Finance, Kindred, Scholar Mutual, Arcus Card
   Instalments, Tamarind; insurers Lindenwell, Stonebridge, Roadstar, Hearthstone, Wayfarer, Cypress; 19 equities (Quantara
   Health QTRH, Halcyon Total Market ETF HLTM …), 18 coins (Basalt, Prism, Pupcoin …), 18 funds (Halcyon, Ferngrove,
   Bramblewood, Tidewell, Cobaltline, Marrow & Pike), indices CORE50 / BANKX / FINX, 25 clients (Kestrel Robotics #5099,
   Lumen Atelier #5098, Brightwater Clinics #5097, Osprey Logistics #5093 …) at `.example` domains with 555-01xx phones,
   25 team members on `meridian.example`. Bills, approvals and notifications keep phase 2's names (Ines Calloway, Mateo
   Brandt, Orbisoft Systems, •••• 4418).
8. **Invoice #5099 totals $3,588.00** (the brief's invoice view: $3,120 + 15% tax); phase 2's assistant said $3,200 — now
   derived, it says $3,588.
9. **Budget vs actual** draws the budget ghost *behind* the actual bar (bullet style: Other at 50% with a dashed outline,
   the actual over it, a 2px negative cap when over) instead of two bars side by side — thin side-by-side bars were
   unreadable at six categories (screenshot).
10. **Skeletons shimmer with `skeleton-shimmer`**, not a `shimmer` utility: shadcn's `tailwind.css` (imported by
    globals.css) already defines `shimmer` as a text effect, and the two merged into invisible boxes (lesson 3.6).
11. **Heatmap** has 27 week columns (partial weeks at both ends), not a fixed 26.
12. **DataTable's sticky header** sticks inside the table's own scroll region (`max-h-[70svh]`): a horizontally scrolling
    table can't also stick to the page's scroller. 10 rows fit without inner scrolling at 900px.
13. **Shell (phase 2) fixed for axe**: the entity switcher, the sidebar user card and the header avatar used `aria-label`s
    that replaced their visible text (label-content-name-mismatch, serious — UpFork lesson L-FTSH); they now keep the
    visible text and add `sr-only` details.
14. **React Compiler**: not enabled in this project; DataTable and the parts that receive the table instance carry
    "use no memo" so turning it on later can't freeze them (lesson 3.4).
15. **shadcn chart and friends written from the registry JSON** rather than `shadcn add`, because chart.json pins
    `recharts@3.8.0` (the project has 3.10.1) — lesson 3.1.

### Known gaps (by design — later phases)

- `useLiveQuotes` (3s ticking, flashes) and the holding detail sheets are phase 6; quotes are base prices with seeded
  intraday paths. The prepayment simulator's maths (`payoffSchedule`) is ready for phase 7.
- Pages are still placeholders; the kit shows every component on their data. Day-grouped transaction rows with sticky
  day headers (§12.4) are phase 5's (DataTable takes them as a renderer).
- Charts in the kit animate on first draw only; route-level motion polish is phase 8.
- Download PNG works for the Recharts charts; HTML charts (heatmap, ranked/split bars, diverging list) offer table and CSV
  only.
- The data book is rebuilt per day: a mutation made just before midnight is lost when the day changes.

### Open questions for Ramin

1. **"vs last month"**: month-to-date vs the whole previous month (current; matches the brief's figures, but early in a
   month expenses look like they collapsed) — or the same days of the previous month (always fair, figures differ slightly
   from the brief)?
2. **Brief figures the data can't all meet** (net worth $787K, loans outstanding $283.97K, runway 14.2, Finance revenue
   $42.5K, bond yield 7.27%, F&O $21.36M): keep the derived values (consistent across pages), or re-tune fixtures toward
   particular ones?
3. **Runway**: liquid cash ÷ average monthly expenses (gross burn, 7.9 months) — or net burn (expenses − income), which is
   negative here and would read "no burn"?
4. **Europe / Capital**: scaled copies of the same business (shared client and holding names) — fine for a template, or
   should they get their own names?

Resolved by the orchestrator (phase 2's questions): Resources and footer links stay on `siteConfig.links` (the buyer edits
them; the phase 8 README will say so); the tablet rail stays ⌘B-to-pin; no separate reporting-currency switch — each
entity reports in its own base currency, no FX in the data layer; the persona stays Avery Lund.

### Handover notes for phase 4 (Finance, Cash flow, Net worth)

- **Finance**: `useInsights("finance")` → three `InsightCard`s; KPIs from `useProfitSummary()` (income/expense/profit for the
  period, `.twelveMonths` net profit with change, `.runway`) and `useProcessing()` (`processed`/`processedChange` for
  "Transactions processed", `volume`/`volumeChange`/`volumeDays` for payment volume + `Sparkline`, `channels` for the
  payment-channels `SplitBar`, `counterparties` with `change`). Revenue this month = `useCashTotals()` income; mini bars from
  `useRevenueStreams("12m")` (see the KPI demo in `kit-basics.tsx`). Yearly report → `useRevenueStreams("ytd" | "12m")` +
  `StackedBars` + `ChartLegend` toggles (copy `RevenueByStream` in `chart-sections.tsx`). Top revenue sources →
  `useCategoryTotals("income")` + `RankedBarRow`. Team & access → `useTeam()` + `DataTable` (copy `TeamTable` in
  `table-sections.tsx`).
- **Cash flow**: `useCashTotals()` (this month, changes vs last month), `useCashFlow("week" | "month" | "year")` →
  `GroupedBars` with `line` = net; income/expense sparklines from `useCashFlow("month")`; `useGoals()` → `Ring` + `Meter`
  milestones (demo in `kit-basics.tsx`); `useTopFlowSources()` → `DivergingList` with `flowColors`; `useUpcomingBills(30)` →
  `TimelineRow` + total; recent activity → `useTransactions()` filtered to non-transfers; cash movements → `DataTable`.
- **Net worth**: `useNetWorth()` → `value` (hero `StatCard` / `Money size="display"`), `weeks` (`TimeSeriesArea` with
  `markers`), `growth` (`DivergingBars`), `assets` (`Donut`, slots 1–5 in order), `liabilities` (`RankedBarRow` with
  `meterTone="goal"` on `paidShare`), `liquid`/`liquidShare` (`Meter` with a tick at 20), `debtToAssets` (`SplitBar` assets
  vs `chartChrome.other`), `debtPaidShare`, `monthlyDebtPayments`, `debtFree`. Top holdings per class: the four book hooks.
- Hooks return `{ data, isPending, error, refetch }`; pass `isPending` to `StatCard loading`, `ChartCard loading` and
  `DataTable loading`. Every page should keep one `surface-hero` (StatCard `variant="hero"`).
- Numeric DataTable columns sort largest first on the first click (TanStack's default for numbers). Give each column a
  `meta.label` (menus, CSV) and `meta.align: "right"` for figures; ids must match `facets[].columnId`.
- In tests, wait for data like `kitReady` does (rows visible, no skeleton left) — the simulated latency is real.
- **For phase 8 (performance)**: /dev/kit's data has taken more than 10 s to arrive under load (four test workers on a
  busy machine; the simulated latency is only 250–600 ms, the rest is the client building the ledger and rendering 13
  charts) — measure first-data time on the real pages before deciding on code-splitting, a lighter first query or
  building the book off the main thread.

### Experience notes

- **Designing the data was the phase.** The brief's §12 figures come from a reference template whose pages never agreed
  with each other (Finance revenue $42.5K −22% vs Cash-flow income $34.6K +12.2%; net worth $787K; loans $283.97K; runway
  14.2 months). The ledger is generated *from* the other records, and one balancing row per month (a consulting payment,
  a wholesale order) lands income and expenses on target, so the specific pages' figures come out exactly on 28 Oct and
  the roll-ups (net worth, runway, profit) are whatever the records add up to. The unit test pins both: the brief's
  figures on the reference day, and the invariants on three dates for all three entities — the February run is what
  caught a balancing row turning into its opposite (a negative "wholesale order" early in a month) before any page used it.
- **What the screenshots caught that tests didn't**: the "This month" expense delta read +11.0% instead of −8.4% (the
  comparison window was the 28 days before, not September); the net-worth markers ran off the plot and onto the axis;
  non-nice ticks (+3.5% / +0.5% / $787.7K); budget-vs-actual bars too thin to read side by side (now a bullet overlap); the
  heatmap's weekday labels drifting from their rows and "May May"; the select-all box showing a full tick for a partial
  selection (lesson 3.5); every skeleton invisible — first blamed on muted-on-card contrast, then traced to shadcn's own
  `shimmer` utility (lesson 3.6); on phones, the Team table's search squeezed to "Sear" by its actions and chart titles
  squeezed into three lines by their range controls; a truncated search placeholder.
- **What the tests caught that the eye didn't**: CSV export with only a header (lesson 3.2), the combobox's "Create …"
  row never appearing (lesson 3.3), TanStack sorting numbers largest-first on the first click (documented; my
  assumption), axe label-in-name on three phase 2 shell triggers and an unfocusable scrollable table view, two `h1`s on
  /dev/kit (the PageHeader demo), and locators that matched twice ("Status" facet vs header, "Cash flow" vs "Top cash flow
  sources").
- **Load**: the kit is by far the heaviest page (13 charts, two tables, the whole ledger on the client). In the first full
  run 4 kit tests and 1 smoke test passed the 60 s limit with four workers (each passes alone in 15–30 s); the kit specs
  and the kit's smoke shots now have 180 s, the axe spec 300 s (axe alone takes 27–53 s on the kit page with 2 workers).
- **Measurements**: Holdings' book 2,151 transactions (Europe 2,185), built in 234 ms in Node on a quiet machine and
  4.3 s while the suite ran alongside; 33 unit tests in 11.2 s; `next build` 61 s wall the first time (compile 22.8 s,
  TypeScript 25 s), 40–60 s later (compile 8.4–22.8 s, TypeScript 10.6–28.4 s); full suite: 237 passed / 9 failed in
  15.6 min, 246 passed in 16.2 min, 244 / 2 twice (load), and the final 246 passed in 13.2 min (checks table).
- **Avoided**: `shadcn add chart` (its registry item pins recharts@3.8.0 over the installed 3.10.1) — the files were
  written from the registry JSON instead, which needed the import rewrite of lesson 3.1. UpFork's library had no recharts
  or TanStack Table lessons (`search_lessons`, `preflight` on the stack); L-FTSH (axe label-in-name) and L-DVXR (Base UI
  checkbox) applied and are cited.

### Lessons recorded: 6 (`docs/LESSONS.md` 3.1–3.6)

---

## Phase 4 — Finance, Cash flow, Net worth (2026-10-28)

### What was built

**Same-days comparisons (orchestrator's decision)** — `previousRange` (src/lib/data/dates.ts) now always compares the
same days: a month so far with the same days of the month before (Oct 1–28 vs Sep 1–28, clamped: Mar 1–30 vs Feb 1–28),
a quarter or year so far with the same days of the previous quarter / last year, whole months with as many whole months
before, last 12 months with the 12 before, anything else with as many days just before. `comparisonLabel(range)` says
what a delta is against ("vs Sep 1–28", "vs September", "vs same days last quarter", "vs same days last year",
"vs prior 12 months", "vs prior 14 days"); `useComparisonLabel()` gives it for the global period. The insights and Ask
Meridian's expenses answer compare the same way ("Expenses fell 7.4% vs Sep 1–28, led by Taxes & fees."). Unit tests
pin September's whole-month figures ($30,838 / $28,581), the same-days ones ($30,838 / $28,269.61 → +12.2% / −7.4%) and
nine range shapes with their labels.

**/dashboard/finance** (§12.1, `src/features/finance/`): PageHeader (description follows the period — "for this
month", "for this quarter so far", a custom range's dates; "Updated just now" + refresh; Export ▾ PDF report / CSV;
New transaction → the add-transaction sheet). Insights strip (3 InsightCards from the records; on phones a snapping
rail). KPI strip: Revenue for the period (the page's `surface-hero`, mini bars this year vs the same days last year,
links to income transactions), Net profit (12M), Transactions processed (last 4 months), Payment volume for the period
(daily sparkline). Revenue by stream (StackedBars, 3 named series with YTD totals in legend chips that toggle, YTD | 12M,
table / CSV / PNG / full screen; fixes D4) beside the Report summary (monthly average income, income / expense / profit
= income − expense with intent deltas and share-of-income meters; fixes D3; follows the same YTD | 12M switch) whose
"Open full report" opens a Profit & loss sheet (every income and expense category, totals, net profit). Payment
channels (total with delta, 100% split bar Card / Bank transfer / Digital wallet in slots 1–3, share, count and delta
per channel, volume, average ticket, busiest day; Details → channel sheet; fixes D1/D2), Top revenue sources (income
categories for the period, ranked bars, rows → `/transactions?category=…`), Top counterparties by volume (rows open a
counterparty sheet). Team & access (DataTable: select, member, role, entity, approval limit, 2FA, status, last active,
… View / Edit permissions / Reset 2FA / Suspend; facets Role / Entity / Status; 5 per page; rows open a member sheet
with a themed role select; bulk Export / Suspend; Invite member → a validated sheet that adds an Invited member).

**/dashboard/cash-flow** (§12.2, `src/features/cash-flow/`): KPI strip for the period — Total inflow, Total outflow
(both link to their transactions), Net cash flow (`surface-hero`, money delta), Runway ("7.9 months · At current spend
· $26.5K/mo": liquid cash ÷ average monthly expenses). Cash flow chart (grouped bars Inflow chart-1 / Outflow chart-2 +
Net line, Weekly | Monthly | Yearly, legend totals that toggle, measured Y axis — D5). Income and Expense this month
(always the calendar month; delta by intent — D6; the comparison figure; 12-month sparklines). Savings goal (96px ring,
saved of target, this month, projected month, milestones with gold dots, recent contributions; Add funds and … Edit
goal sheets that change the goal — D7). Top cash flow sources (diverging list, rows → their transactions, in / out /
net footer). Upcoming bills (soonest first — D8; Pay when due within 3 days, Schedule turns on auto-pay, Review opens
the payroll approval; both with Undo; total due in 30 days). Recent activity (8 rows → transaction sheet) and Cash
movements (DataTable of the period: counterparty with account, category, amount, status, …; facets Category / Status;
8 per page; rows → transaction sheet; cards on phones).

**/dashboard/net-worth** (§12.3, `src/features/net-worth/`): the hero (`ChartCard variant="hero"`: total net worth
counting up once, delta vs last month, 12W · 6M · 1Y · All, low / high markers, the change over the span in a
sentence; W1–W12 complete — D9) beside Breakdown (total assets / total liabilities open the register on that view,
liquid cash → Accounts), Assets vs liabilities (split bar, debt-to-asset ratio) and Liquidity snapshot (meter with the
20% policy tick). Asset allocation (donut, slots 1–5 in class order, "Other assets" neutral when added — D12), Top
holdings (the four books and the largest account, largest first — D10, rows → their pages), Liabilities (5 largest
with paid-off meters, lender and monthly payment, rows → Loans & EMIs / Cards). Net worth growth rate (diverging bars
around a zero line, positive / negative tokens — D11). Debt payoff progress (share of loan principal repaid, remaining
balance, monthly payments, projected debt-free, next payoff milestone with a gold dot). Assets & liabilities register
(DataTable with All · Assets · Liabilities views, Asset = primary-soft chip, Liability = outline; assets "+" in
positive-text, liabilities "−" in foreground; rows open their page). Add asset / Add liability → a validated sheet; the
item counts in net worth, allocation and the register from today, with Undo; hand-added rows can be removed.

**Shared changes** (kit / charts / table / data — `/dev/kit` uses them unchanged):
- `src/features/transactions/` — `AddTransactionSheet`, `TransactionSheet`, `TransactionAmount`, `useAccountNames`,
  `useAccountName` moved out of the kit page so pages share them.
- Kit: `UpdatedMeta` (newest answer of the entity's queries, refetch-all button), `ExportMenu` (PDF via print, CSV built
  on demand; on phones the header's "…" menu holding the page's secondary actions), `KpiStrip` 2 × 2 on phones
  (StatCard drops its neutral chip and sparkline below 640px, `Delta` wraps its comparison), PageHeader's separator hidden
  on phones, `useCountUp` (700ms, first value only, off under reduced motion), `periodPhrase()`.
- Charts: `ChartCard variant="hero"` + `headline` (the aurora runs behind the plot — no card-coloured box; PNG export
  takes the first opaque background behind the plot), `DivergingList` items can link.
- DataTable: controlled saved view (`view` / `onViewChange`, page reset when it changes from outside).
- Data: `revenueYearOverYear`, `processingSummary(data, range)` (null comparisons where the 300 days of processing data
  don't reach), `busiest` day and average ticket; net worth from one weekly path for every span (`netWorthHistory`,
  `netWorthSeries`, `netWorthChange`, `netWorthVsLastMonth`, `netWorthGrowth` from the same path), `netWorthRegister`,
  `topHoldings`, hand-added items (`ManualItem`, `EntityData.manual`); mutations `payBill`, `setBillAutopay`,
  `addGoalContribution`, `setGoalTarget`, `addManualItem` / `removeManualItem`, `inviteMember`, `updateMembers`.
- Queries: within one entity a new period / range / bucket keeps the old figures until the new ones arrive (no
  skeleton flash; §7.5); a new entity shows skeletons (another currency). `useTeam` returns a copy (invites change the
  shared list in place). New hooks `useRevenueYearOverYear`, `useNetWorthSeries`, `useNetWorthRegister`.
- `globals.css`: print rules for Export → PDF report (sidebar, header, footer and `data-print="hide"` left out).
- Tests: `tests/e2e/overview.spec.ts` (16), `tests/e2e/overview-visual.spec.ts` (12), `pageReady()` and `overviewPages`
  in helpers, the axe spec's Finance target now waits for data and gains Cash flow, Net worth and Net worth with the
  add-asset sheet, smoke waits for data on the three pages.

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems |
| `pnpm build` | exit 0; 25 dynamic routes + `○ /icon.svg`; final build compiled in 17.6 s, TypeScript 24.1 s, 67.6 s wall (the phase's first: 28.3 s / 21.1 s / 68.1 s) |
| `pnpm check:tokens` | "Token guard: 194 files under src/, no raw colours." |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." |
| `pnpm test:unit` | 35 passed (18 data + 17 format) in 11.6 s |
| `tests/e2e/overview.spec.ts` (new) | first run 14 passed / 2 failed — both my test's mistakes: `locator("main")` matched two elements (lesson 4.1) and Finance has exactly 20 `<Money>` figures, not more than 20; fixed, both passed alone (10.4 s, 14.7 s); the helper changed, so the whole spec ran once more: **16 passed** in 1.5 min |
| `tests/e2e/overview-visual.spec.ts` (new) | **12 passed** in 1.7 min (final build) |
| `tests/e2e/smoke.spec.ts` | 92 passed / 1 failed in 9.0 min — `/dev/kit renders in dark at 1440px`: the kit's 8th chart wasn't drawn within 10 s with four workers; alone it passed in 11.6 s → **load-caused** |
| `tests/e2e/a11y.spec.ts -g "finance\|cash.flow\|net.worth"` | **8 passed** in 2.8 min (Finance, Cash flow, Net worth, Net worth with the add-asset sheet × light/dark; 0 serious/critical) |
| `tests/e2e/kit.spec.ts` (shared kit changed) | **10 passed** in 2.8 min |
| `tests/e2e/kit-visual.spec.ts` | **20 passed** in 3.5 min |
| `tests/e2e/shell.spec.ts` (shell's main page is Finance) | 30 passed / 3 failed in 5.2 min — "phones get a navigation drawer…" (60 s test timeout), "G then a letter jumps…" (`g i` didn't reach /invoices/list within 10 s), "the period and entity live in the URL…" (notifications trigger not clickable within 60 s); alone they passed in 14.7 s, 11.8 s and 16.9 s → **load-caused** |
| Customizer | Cash flow shot with Midnight · compact · SM · full in dark: preset, density, scale and full width all apply, no overflow, no console errors |
| Ports 6500–6502 after the runs | nothing listening |

Tests run this phase: 35 unit + 16 overview + 12 overview-visual + 93 smoke + 8 axe + 10 kit + 20 kit-visual + 33 shell
(≈ 26 min of runs, each once; the full suite waits for phase 8).

**Time to first data** (production build, `next start`, installed Chrome, fresh context at 1440, route rendered once
before, quiet machine; navigation start → no busy section or skeleton left in `#main`): **Finance 2.2 s** (DOMContentLoaded
0.37 s, load 0.99 s), **Cash flow 1.8 s** (0.20 / 0.54 s), **Net worth 1.8 s** (0.15 / 0.44 s). The rest is the ledger
built on the client, the 250–600 ms simulated latency and the first render — input for phase 8.

Screenshots (local, gitignored): `qa/page-{finance,cash-flow,net-worth}-{light,dark}-{1440,390}.png` (full page, data
loaded), plus the smoke's `qa/dashboard-*-{mode}-{width}.png`. Defects shown fixed: D1 / D2 (Finance payment channels
and counterparties), D3 / D4 (report summary, revenue by stream) in `page-finance-light-1440.png`; D5 / D6 / D7 / D8
(cash-flow axis, expense delta in positive, goal card, bills soonest first) in `page-cash-flow-light-1440.png`; D9 /
D10 / D11 / D12 (W1–W12, holdings largest first, growth bars around zero, allocation slots) in
`page-net-worth-light-1440.png`.

### Departures from the brief (and why)

1. **Comparisons use the same days** (orchestrator): Holdings' October expenses read **−7.4% vs Sep 1–28** (brief
   −8.4% vs the whole of September); income stays +12.2% (September's income all landed by the 28th).
2. **Report summary follows the yearly report's YTD | 12M switch**, not the global period: a "monthly average" needs
   months. The KPI strip, payments, revenue sources, cash-flow KPIs, sources and tables follow the global period.
3. **Net worth history is one weekly path** for 12W / 6M / 1Y / All, the growth bars and "vs last month" (phase 3 had
   two unrelated seeded paths). Derived: 12 weeks +$48.4K (+6.0%) to $857,213, +3.6% vs last month, 3 down months in
   12 (brief: +$81.1K, +2.3%).
4. **One `surface-hero` per page**: the brief names it only for Net worth; Finance's is the Revenue KPI, Cash flow's the
   Net cash flow KPI (each page's headline figure).
5. **Cash flow row 4 is [4] | [8]** (brief [5] | [7]): at 7/12 of a 1440 layout the Cash movements table clipped its
   Status column into a sideways scroll. **Recent activity shows 8 rows** (brief 5) so it sits beside the 8-row table
   without a third of the card empty.
6. **Cash movements**: the counterparty's second line is its account (the brief's "email" — vendors and clients in the
   ledger have none); Account and Date are in the Columns menu, hidden by default, so the table fits beside the list.
7. **Upcoming bills' actions**: Pay (due within 3 days), Schedule (turns on auto-pay), none on bills already on auto-pay
   (the subtitle says so), Review on the payroll batch that waits for approval (opens the notification centre).
8. **Liabilities shows the 5 largest of 6** with "+1 more in the register"; the brief's five names were one sample.
9. **Export → PDF report prints the page** (print stylesheet without the shell); no PDF library added.
10. **The Net worth hero is a ChartCard** (`variant="hero"`), not a StatCard: it needs the menu, table view and CSV.
11. **Phones**: KPIs in pairs, insights in a snapping rail, header secondary actions in "…" (§14.2 #7), tables as cards.
12. **Transactions processed stays "last 4 months"** and **Net profit stays 12M** whatever the period (they say so).

### Known gaps

- The links into Transactions (`?group=income|expense`, `?category=<id>`) land on the phase 5 page, which must read them.
- The PDF report's pages weren't looked at as a PDF (no renderer here); the print rules were checked as computed styles
  (sidebar, header, footer `display: none`) and Chrome's `page.pdf()` of Net worth produced a 596 KB A4 file.
- The shell has two `<main>` landmarks (shadcn's SidebarInset and the page's `#main`, lesson 4.1) — for phase 8's a11y
  pass; axe at serious / critical doesn't flag it.
- Invites, paid bills, goal funds and hand-added items live in the in-memory book (a reload resets them — by design).
- The counterparty sheet is a summary (no counterparty page exists).

### Open questions for Ramin

1. **Heroes on Finance and Cash flow**: Revenue KPI and Net cash flow KPI wear the aurora — or should those pages have
   none (the brief only names Net worth's)?
2. **Cash flow row 4 at [4] | [8] with 8 activity rows** (instead of [5] | [7] with 5) — keep?
3. **PDF report = browser print** — enough, or a generated PDF document (a new dependency)?

### Handover notes for phase 5

- Reuse `src/features/transactions/*` for the Transactions page (add sheet, detail sheet, amount, account names) and
  read `?group=` and `?category=` there — Finance and Cash flow link with them (through `useWorkspaceHref`, so period
  and entity ride along).
- Budget (§12.6) has the same Upcoming bills card: `UpcomingBills` (features/cash-flow/goal-sources-bills.tsx) with
  `payBill` / `setBillAutopay` is ready to move to a shared place.
- Page pattern: PageHeader + `UpdatedMeta` + `ExportMenu csv={…} more={…}` + primary action; sections are SectionCard /
  ChartCard with loading / empty / error each; use `useComparisonLabel()` for every "vs …"; `periodPhrase()` for copy.
- In tests use `pageReady(page, path)` and scope to `#main` (there are two `main` elements, lesson 4.1).
- Rows in a [4] card fit ~180px of title beside a value; put actions in the row only when they can't be the row click.

### Experience notes

- **What the screenshots caught**: five cards with a quarter or more of blank space under their content (Payment
  channels, Top counterparties, Savings goal, Top cash flow sources, and the Net worth hero beside its three stacked
  cards) — filled with real content (volume, average ticket, busiest day; a total line; recent contributions; in / out
  / net) or a taller plot, never stretched; the Cash movements table clipping its Status column at 7/12 of a 1440
  layout (→ [4] | [8]); bill titles truncated by a button on every row (→ a button only where there is something to
  do); Recent activity titled by category ("Food") instead of merchant; the milestone line split into two columns; on
  phones the Net worth header wrapping onto two rows (→ "…" menu) and a dangling "·"; and a 710 px-wide phone
  screenshot (lesson 4.2).
- **What the tests caught**: the shell's two `<main>` elements (lesson 4.1) and my own wrong count of `<Money>` figures.
  Lint caught `Date.now()` during render and a `setState` in an effect in "Updated just now" (react-hooks 7) — it now
  reads TanStack's query cache and a 30-second clock through `useSyncExternalStore`.
- **Harder than expected**: the net-worth history. 12W, 6M, 1Y, All, the growth bars and "vs last month" only agree if
  they come from one path; phase 3's path climbed 0.9% a week (two years back would have been less than half today)
  and left one down month in twelve, too few to show D11's declines. A two-speed path (the last 12 weeks faster than
  the two years before) gives 3 down months and an honest All view. Second: making every row of three cards share a
  height with content rather than empty space took most of the screenshot rounds.
- **Tooling**: the in-app browser pane refused localhost, so every look was a Playwright script in the installed
  Chrome (the house rule anyway); Git Bash rewrote `/dashboard/finance` arguments into Windows paths
  (`MSYS_NO_PATHCONV=1`); a cold `next dev` took 89.5 s to the first data on Finance, 6–9 s per page afterwards.
- **Cadence**: one run per spec (≈ 26 min in all) instead of phase 3's repeated 13–16 min full suites; four tests
  failed only under four workers and passed alone (checks table).

### Lessons recorded: 2 (`docs/LESSONS.md` 4.1–4.2)

---

## Phase 5 — Transactions, Monthly analytics, Budget, Accounts, Cards (2026-10-29)

### What was built

**/transactions** (§12.4, `src/features/transactions/`): PageHeader (Import CSV · Add transaction with its `N` key hint;
"Updated …" meta). KPI strip for the global period — Money in and Money out (click toggles the Income / Expenses view,
pressed state), Net (the page's `surface-hero`, money delta), Upcoming · next 7 days (bills, team subscriptions, loan
instalments, premiums and card statements due within a week, with a "N scheduled" chip). The table (DataTable): saved
views All · Income · Expenses · Pending · Flagged with counts, search over merchant / description / account / note /
category / tags, facets Group · Category · Status · Account · Method (Method column in the Columns menu), the date
range at the right end of the views row (it *is* the global period picker), columns select · Date (and time) · Merchant
(logo, name, description, a flag icon when flagged) · Group chip · Category · Account (name + masked mono) · Method ·
Amount (signed per §7.2) · Status chip · `…` (View details, Edit, Split, Flag, Delete). Rows sorted date desc and
grouped by day under sticky day headers ("Today", "Yesterday", "Mon, Oct 26") with the day's count and net; headers
disappear when another column leads the sort. Bulk bar: Categorize (searchable category menu, rows of another kind keep
theirs, Undo), Flag (Undo), Export (CSV of the selection), Delete (confirm, Undo). Phones: cards under the same day
headers. URL: `?group=income|expense` → the view (Finance / Cash flow links), `?view=`, `?category=` and `?account=` ↔
the Category / Account facets (Cards' "Transactions"), `?sheet=new` ↔ the add sheet (the palette's "New transaction").
- **Add transaction sheet** (upgraded, shared): direction, amount, category filtered by direction, date (today by
  default, never later), counterparty (the ledger's 40 most frequent + "Create …"), account *or card* with balances /
  free credit (the method follows the source), method, note, **receipt** (drop zone: image or PDF ≤ 10 MB); toast with
  Undo; the new row arrives highlighted for 1 s (switching to All if the view would hide it). `scope="team"` is
  Budget's "Add spend" (budgeted categories only, the default card).
- **Detail sheet** (upgraded, shared with Cash flow and /dev/kit): display amount, status chips, the status timeline
  Created → Authorized → Settled (pending: "Expected …"; failed: Declined), the counterparty with its 90-day count and
  total, date / account / method, **editable category** (combobox, toast with Undo), tags (add with Enter, remove),
  note (saved on blur), receipt drop zone, similar transactions (same counterparty, else same category) that open in
  the same sheet, Flag / Remove flag.
- **Split sheet** (row action): 2–5 parts with categories that must add up to the amount; replaces the row, Undo.
- **Import CSV sheet**: account, a CSV (date, merchant, amount, optional category / note; ISO or M/D/YYYY dates, quoted
  fields), a template download, preview and skipped-line list; rows tagged "imported", Undo.

**/money-management/monthly-analytics** (§12.5, `src/features/monthly-analytics/`): month picker (‹ October 2026 › with a
month grid; `?month=`; without it, the month the global period ends in) · Export. KPIs: Team spend ($1,023.64, the
hero; vs the same days of the month before), Average day, Savings rate (net ÷ income of the whole entity, points vs
before), Top category (Food $260.60 · 25%). Insights (current month). Spend trend (6 months, the chosen month at full
strength, the rest 55%, dashed 6-month average with its value in the legend, nice ticks from $0, 2px minimum bars —
D13). Spend by category (donut, slots 1–5 by category identity, Miscellaneous as neutral Other, centre total — D12).
Top categories (ranked, share meters, rows → that month's transactions). Recent expenses (7 newest team purchases →
detail sheet; footer → the month's team spend in Transactions). Spending streaks (current / longest no-spend, the
busiest day, and the month on a weekday grid in the heatmap ramp, days to come hollow). Income vs expense (the
entity's income / expense / net with deltas, the two bars, a savings-rate ring in the header, where the expenses went:
the three biggest operating costs, team spend, the rest). Subscriptions ($96.45 / month · 6 active, by next renewal,
"In 2 days" warning chip, `…` Cancel reminder / Mark as business, a row opens a sheet with switches and recent charges).
Daily spend heatmap (180 days to the month's last day, fluid, legend — D14).

**/money-management/budget** (§12.6, `src/features/budget/`): month picker (6 months: the budget history) · Edit budgets
· Export · Add spend. KPIs: Total budgeted $1,990.00, Spent so far $1,023.64 (51% of the budget), Remaining $966.36 (the
hero; "+$856.68 left at today's pace"), Days left 3 (until Oct 31). Budget by category (spent of limit, threshold
meter with today's-pace tick, pencil → inline limit popover with Undo; rows → that category's transactions). Budgeted vs
actual (horizontal bullet bars, ghost budget, negative cap over limit). Total budget used (51%, 8px meter with pace tick;
Projected savings, Ideal pace $64.19/day, Actual pace $36.56/day with On track / Over pace). Budget adherence history
(spend bars + dashed step budget line on one axis, a negative marker over months over budget and "Over budget" in the
tooltip — D15). Needs attention (by share used, Over budget / At risk / Watch / OK chips, projected month-end spend,
rows → transactions). Upcoming bills (content height; Vaultbox Storage $2.99 on Oct 30 as a TimelineRow, then a designed
"No other bills due this month" line and "View all bills →" — D16). Earlier months are read-only.

**/accounts** (§12.7, `src/features/accounts/`): Transfer · Export · Add account. KPIs: Total balance ($287K, the hero,
30-day change, liquid and frozen), Bank accounts 4 (at 3 banks), Digital wallets 2, Net change over the global period
(with a delta vs the same days before). Balance by institution (100% bar, slots 1–5, values and shares — a share under
10% keeps a decimal). Segmented All · Bank accounts · Digital wallets with counts; account cards (logo, name,
institution, Primary gold / status chips, balance, 30-day sparkline, masked number or e-mail, "Synced …" or Needs
re-auth, `…` Transfer · Statements (last month as CSV) · Details · Freeze/Unfreeze · Set as primary; hover lift; the
card opens the **account sheet**: balance and chips, 90-day balance chart with table/CSV, recent transactions, details
with copy buttons for number, IBAN and SWIFT, Freeze and Transfer). **Add account dialog**: step 1 search + institution
grid, step 2 type / nickname / currency / primary, then a success state (Undo, Add another, Done). **Transfer sheet**:
between active accounts, not more than the source holds, today or earlier, Undo.

**/cards** (§12.8, `src/features/cards/`): Export · Add card. KPIs: Total cards 6, Credit 4, Debit 2, Due soon 2 (alert
variant, statements and next date). Credit utilization (the hero surface: $11.3K of $48K · 23.5%, an 8px meter in
per-card segments, slots 1–4, a 30% tick "Healthy < 30%", legend per card). Card panels [6][6]: card art (1.586, matte
gradients by tier from tokens, grain, sheen on hover, invented network marks Arcus / Corda / Lumio / Tessera, outline chip,
contactless, masked mono number, holder, expiry; frozen = frosted overlay with a snowflake) and details (type ·
network, Default / Due soon / status chips, owed of limit meter, statement and minimum, spent this month; debit: draws
on, spent, expiry) and one row of controls: Freeze switch, Set limit (popover, not below what's owed), Transactions
(→ `?account=`), Reveal (confirm, then an invented full number and CVC for 30 s with a countdown and Hide).
**Add card sheet** with a live art preview.

**Shared changes** (kit / charts / table / shell / data — `/dev/kit` and the phase 4 pages use them unchanged):
- DataTable: `groups` (header rows between groups, sticky under the column header, only while that column leads the
  sort; cards get them on phones), controlled `columnFilters`, `highlightRowId` (1 s `row-arrive`), `viewsAside`.
- FilterBar actions top-aligned when the filters wrap. PeriodPicker `showRange` / `align`. `ownsKeys` exported from the
  shell. Shortcuts dialog lists `N`. `useWorkspaceHref(href, overrides)`.
- Charts: `TrendBars` (D13), GroupedBars `flag` markers (D15), the Donut centre compact only from 10K, SplitBar shares
  under 10% with one decimal.
- Kit: `MonthPicker`; statuses `watch`, `at-risk`, `ok`.
- `features/bills/upcoming-bills.tsx`: Cash flow's `UpcomingBills` moved here (Pay / Schedule / Review unchanged) and
  `BudgetBills`.
- Data: selectors `monthRange`, `monthlyAnalytics`, month-aware `budgetStatus` / `budgetHistory` / `spendTrend` /
  `dailySpend` / `spendStreaks` / `recentExpenses`, `budgetBills`, `upcomingPayments`, `totalBalanceHistory`,
  `accountsChange`, `cardSpend`; hooks `useMonthlyAnalytics`, `useBudgets(month)`, `useUpcomingPayments`,
  `useAccountsOverview`, `useMerchants`; mutations `splitTransaction`, `transfer`, `setAccountStatus`,
  `setPrimaryAccount`, `addAccount`, `setCardLimit`, `setDefaultCard`, `addCard`, `updateSubscription`,
  `setBudgetLimits`. **Booking or removing a transaction now moves the account (or card) balance** — balances, net
  worth and liquid cash follow the ledger after any add, delete, transfer or paid bill. Transactions gained `receipt`,
  subscriptions `reminder`.
- `globals.css`: card-art tokens and the `card-art` utility, `row-arrive`.
- `next.config.ts`: `agentRules: false` (lesson 5.1).

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems (21 warnings on the way: a CSS class the Tailwind plugin didn't know → `@utility card-art`, unused imports after the bills move, shorthand classes) |
| `pnpm build` | exit 0; 25 dynamic routes + `○ /icon.svg`; final build compiled in 31.1 s, TypeScript 15.9 s, 88 s wall (the phase's first: 82 s / 92 s / 240 s on a loaded machine; one in between 12.4 s / 12.4 s / 39 s) |
| `pnpm check:tokens` | "Token guard: 212 files under src/, no raw colours." (card art colours are tokens in globals.css) |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." |
| `pnpm test:unit` | **42 passed** (35 + 7 new in `tests/unit/pages-data.spec.ts`) in 20.5 s |
| `tests/e2e/money.spec.ts` (new, 16) | run 1: 2 failures — the highlight bug (fixed in the page) and a heading locator of mine; the list reporter's output stopped after 8 lines, so the run was repeated with a JSON report: 12 passed / 4 failed, all my locators (3× the badge is the link's sibling, 1× `getByText` matched twice) → fixed; run 3: **16 passed** in 2.5 min |
| `tests/e2e/money-visual.spec.ts` (new, 28) | **28 passed** in 2.8 min (5 pages + 2 sheets × light/dark × 1440/390); after the last layout fixes the Transactions and Budget shots were re-shot: **8 passed** in 0.7 min (one worker) |
| `tests/e2e/a11y.spec.ts -g "transactions\|monthly analytics\|budget\|accounts\|cards"` | **14 passed** in 2.7 min (5 pages + Transactions with the add sheet (validation shown) and the detail sheet × light/dark; 0 serious/critical) |
| `tests/e2e/overview.spec.ts` (shared data / table / bills changed) | **16 passed** in 2.0 min |
| `tests/e2e/overview-visual.spec.ts` | **12 passed** in 1.5 min |
| `tests/e2e/kit.spec.ts` | **10 passed** in 2.1 min |
| `tests/e2e/kit-visual.spec.ts` | 18 passed / 2 failed in 3.9 min — `chart-tooltip in light` and `in dark` (the tooltip didn't show within 10 s of the hover, 29 s each); alone, one worker: **2 passed** in 0.4 min → **load-caused** |
| `tests/e2e/shell.spec.ts` | 29 passed / 4 failed in 5.4 min — the first four tests the four workers started together (`/dashboard/finance`, `/dashboard/cash-flow`, `/dashboard/net-worth`, `/transactions` "lights up its nav item and nothing else", 60 s timeouts at 73–74 s); alone (`-g "lights up its nav item"`, one worker): **21 passed** in 1.4 min → **load-caused** |
| `tests/e2e/smoke.spec.ts` | the first run was stopped by a teammate session at 37 of 93 (all 37 passed; Ramin's laptop at 100% CPU); one worker: **93 passed** in 5.4 min |
| Ports 6500–6502 after the runs | nothing listening |

Tests run this phase: 42 unit + 16 money + 28 money-visual + 14 axe + 16 overview + 12 overview-visual + 10 kit + 20
kit-visual + 33 shell + 93 smoke, each once, failures rerun alone (the full suite waits for phase 8).

**Time to first data** (production build, `next start`, installed Chrome, fresh context at 1440, route rendered once
before; navigation start → no busy section or skeleton left in `#main`): **Transactions 2.9 s** (DOMContentLoaded 0.43 s, load 1.04 s), **Monthly analytics 2.6 s** (0.23 / 0.70 s), **Budget 2.8 s** (0.64 / 0.83 s), **Accounts 2.6 s** (0.27 / 0.63 s), **Cards 1.8 s** (0.20 / 0.53 s) — measured while the Bench shared the machine (CPU at 37% right after); phase 4's pages took 1.8–2.2 s on a quiet one. The rest is the ledger built on the client, the 250–600 ms simulated latency and the first render — input for phase 8.

Screenshots (local, gitignored): `qa/page-{transactions,monthly-analytics,budget,accounts,cards}-{light,dark}-{1440,390}.png`
(full page, data loaded) and `qa/sheet-{add-transaction,transaction-detail}-{light,dark}-{1440,390}.png`. Defects shown
fixed: D17 / D28 (newest first, status chips) in `page-transactions-light-1440.png`; D13 / D12 / D14 (trend bars from
$0 with nice ticks, donut slots, the fluid heatmap) in `page-monthly-analytics-light-1440.png`; D15 / D16 (the budget
step line and over-budget marker, the content-height bills card) in `page-budget-light-1440.png`.

### Departures from the brief (and why)

1. **Derived figures, not the brief's samples** (orchestrator's rule). Holdings on Oct 28: Transactions Money in /
   out / Net = Cash flow's $34.6K / $26.2K / +$8.4K (brief $7.3K / $8.4K / −$1.1K); Upcoming next 7 days $9K, 10
   scheduled (brief $2.68K, 4); Accounts' month change +$9.6K (brief −$1.4K); team spend vs the same days of September
   +4.4% (brief +0.7% vs the whole month); Avg day $36.56 (brief $33.02).
2. **Monthly analytics' Income vs expense and Savings rate are the whole entity's** — $34,600 / $26,180 / +$8,420,
   24.3% (the same figures as Cash flow) — not the brief's $7,792 / $1,023.64 / 86.9%, which compared a person's salary
   with the team's card spend. Team spend stays the page's subject (KPI, trend, categories, streaks, heatmap) and is
   shown as 3.9% of the entity's expenses.
3. **Month pages have their own month** (`?month=`, the brief's month picker); without one they show the month the
   global period ends in (Last month → September). Budget's picker covers the 6 months the budget history holds;
   earlier months are read-only (no Edit budgets / Add spend / inline limits).
4. **Budget's Upcoming bills = the team subscriptions still to renew this month** (Vaultbox Storage $2.99 on Oct 30 —
   the brief's iCloud+) — they are what charges the budget; operating bills (rent, payroll) stay on Cash flow, whose
   card moved to `features/bills` unchanged. Subscriptions charge the card by themselves, so they have no Pay button.
5. **Projected savings = limit − month-end spend at today's pace** ($856.68), not today's remaining ($966.36, which
   is the Remaining KPI).
6. **Pending and Flagged are open items**: those two views list them from any date (so the sidebar's "3 pending"
   always matches the tab); All / Income / Expenses follow the period.
7. **Method column in the Columns menu by default** so the table fits 1440 without sideways scroll; the date range is
   the global period picker at the right end of the views row (one source of truth for the KPIs and the rows).
8. **Day headers count the whole day** (its rows on the next page too), so the net is the day's.
9. **Monthly analytics row 3 is [6] | [6]** (brief [7] | [5]): at 5/12 the donut legend cut category names to "Fo…".
   **Recent expenses shows 7 rows** (brief 5) to sit beside the 6 ranked categories without a blank third.
10. **The trend's average lives in the legend** ("6-month average $1,005.79"); as a label on the plot it covered the
    current month's bar.
11. **Heroes**: Transactions — Net KPI; Monthly analytics — Team spend; Budget — Remaining; Accounts — Total balance
    (StatCard hero, as the brief allows); Cards — the Credit utilization card.
12. **Spending streaks adds the month on a weekday grid** and Income vs expense a "where the expenses went" list — real
    figures instead of empty space beside the 6-row Subscriptions card.
13. **Cards**: networks are invented (Arcus, Corda, Lumio, Tessera) with their own marks; Reveal shows an invented full
    number and CVC; holder AVERY LUND (the persona), not the brief's name. Set limit can't go below what is owed.
14. **Add-transaction date can't be after today**; the account select also lists active cards (team spend is on cards).
15. **Accounts' "This month" KPI follows the global period** ("Net change · this month").
16. Status map gained `watch`, `at-risk` and `ok` (Needs attention: Watch / At risk / OK, OK in neutral as the brief says).

### Known gaps

- Imported rows, receipts, tags, splits, new accounts and cards live in the in-memory book (a reload resets them — by
  design); a receipt keeps only the file's name, size and type.
- A brand-new account starts at $0 with no history (its sparkline is flat until transactions land on it).
- Statements download last month's rows as CSV (no PDF statement).
- The FormSheet's phone drawer centres its title (phase 3 kit; shadcn's drawer header centres bottom drawers) — for the
  phase 8 polish pass.
- Insights on Monthly analytics exist for the current month only (the insight selector is this month's); an earlier
  month shows none.
- The palette's transaction records still open the Transactions page, not the row's sheet.

### Open questions for Ramin

1. **Income vs expense / Savings rate on Monthly analytics**: the whole entity (current, 24.3%, consistent with Cash
   flow) — or something team-scoped (there is no "team income" in a business ledger)?
2. **Budget's Upcoming bills**: team subscriptions due this month (current) — or the operating bills as on Cash flow?
3. **`agentRules: false`** in next.config: keep (the template ships no AGENTS.md) — or let Next.js write its agent
   rules for buyers who use AI agents?

### Handover notes for phase 6 (Equities, F&O, Crypto, Mutual funds, Bonds)

- Page pattern as before (PageHeader + `UpdatedMeta` + `ExportMenu` + primary; SectionCard / ChartCard with loading /
  empty / error; one hero). New shared pieces: `MonthPicker`, `TrendBars`, GroupedBars `flag`, DataTable `groups` /
  controlled `columnFilters` / `highlightRowId` / `viewsAside`, `useWorkspaceHref(href, overrides)` for links that set
  their own period, `usePageMonth` for month pages.
- **Booking a transaction moves balances now** (`moveBalances` in store.ts): an "Add investment" that pays from an
  account should book the payment through `dataActions.addTransaction` (category `investment`, a transfer) so cash and
  net worth stay consistent.
- Transactions understands `?account=<id>` and `?category=<id>` (arrays, comma-separated) and `?view=`; the "Add
  investment" / "Add position" palette actions go to `?sheet=new` on Equities / F&O.
- Tests: `moneyPages` in helpers; badges live beside the nav link — address them through
  `[data-slot="sidebar-menu-item"]` (see `sidebarLink` in money.spec.ts); scope sheet headings with `exact: true`
  (a "Similar transactions with …" heading also matches a merchant's name).

### Experience notes

- **What the screenshots caught**: the Transactions toolbar wrapping onto two rows with its actions floating between
  them (→ the date range moved to the views row, one toolbar row at 1440); "$1K" for a $1,023.64 team spend and in the
  donut's centre (compact formatting rounds small totals away → compact only from 10K there); the 6-month average's
  label sitting on the October bar; donut names cut to "Fo…" at 5/12; blank bands under Recent expenses, Spending
  streaks, Income vs expense, Total budget used and Budget by category (filled with real content — 7 purchases, the
  month on a weekday grid, where the expenses went, a category-health row — or shorter charts, never stretched); the
  Accounts hero's footnote squeezed into a 50px column by its sparkline; "0%" for an institution holding 0.4%; Primary +
  Active chips truncating "Business Checking"; card controls wrapping unevenly (→ one full-width row); the Tessera mark
  (four squares in a 2×2 grid) too close to a well-known logo (→ a diamond); and a day header cut off at the bottom of
  the table's 70svh scroll region (grouped tables get more height).
- **What the tests caught**: the new row's 1 s highlight had already expired when the refetched row arrived on a busy
  machine (the timer started when the sheet closed; it now starts when the row is in the data). The rest were my test
  mistakes: badges are the nav link's sibling, a "Similar transactions with Saffron Kitchen" heading matched the
  merchant's name, `getByText` matched a description and a heading.
- **Harder than expected**: making the brief's numbers mean something in a business ledger — Monthly analytics and
  Budget are about team spend, but "income vs expense" and "savings rate" only make sense for the whole entity, and
  "Upcoming bills" on Budget only for what charges the budget (questions 1–2). And the sidebar's "3 pending" vs a
  period-filtered table: pending and flagged became open items.
- **Data**: booking a transaction now moves the balance it was booked on — before, a paid bill or an added payment
  changed Cash flow but not Accounts or Net worth. A unit test pins add / remove / split / transfer / limits.
- **Tooling**: Bash heredocs broke two Python patch scripts on quoting (scripts written with the Write tool instead);
  one 500 in `next dev` right after adding a hook ("useAccountsOverview is not a function" — hot reload served the old
  module; a fresh load was fine); the first `money.spec` run, `--reporter=list` redirected to a file, ended after 8 lines
  with exit 1 and no summary — every later run also wrote a JSON report; `next dev` wrote an AGENTS.md (lesson 5.1).
- **Cadence**: about 2.5 hours (23:45–02:10); one run per spec, failures rerun alone (four tests were load-caused).
- **Load**: a teammate session stopped my spec chain while smoke ran — Ramin's laptop was at 100% CPU with the Bench
  running; everything after that ran with `--workers=1`. Builds took 240 s (compile 82 s, TypeScript 92 s) under that
  load, 39–88 s otherwise.

### Lessons recorded: 1 (`docs/LESSONS.md` 5.1)

---

## Phase 6 — Equities, F&O, Crypto, Mutual funds, Bonds & T-Bills, live quotes (2026-10-29 → 2026-10-30)

The run was cut off at 02:47 on Oct 29 (the laptop went off) with the shared layer and Equities written, nothing
committed; it resumed from that working tree on Oct 30 and built the other four pages here, one after another (no forks).

### What was built

**Live quotes (§13)** — `src/lib/live-quotes.ts` (framework-free, unit-tested with a fake clock) and
`src/hooks/use-live-quotes.ts`. A seeded random walk: every 3 s each symbol trades with a 60% chance and moves by up to
±0.4% (`walkStep(symbol, tick)`, mulberry32 over the symbol and the tick, so the same symbol moves the same way in every
entity); a step that would leave ±3% of the opening price is reflected (`nextPrice`). The timer runs only while a live
component is on screen and the tab is visible: `visibilitychange` pauses it (status "paused"), the last listener leaving
stops it. Each quote exposes `{ price, prevPrice, changedAt }` (+ the tick of the change). Hooks: `useLiveQuotes(items)`
(registers quotes, returns id → live price, recomputed per tick), `useLiveQuote(id)`, `useFeedStatus()`,
`useFeedTicks()`, `livePrice(id, fallback)` for one-off reads (CSV exports, sheets). Tests and screenshots freeze it:
`window.__meridianFreezeQuotes = true` (helper `freezeQuotes(context)`) stops the timer and exposes
`window.__meridianQuotes.tick()`.

**The live layer of the pages** — `src/features/investments/live.tsx`: `useLiveBook(book, positions, derive)` reprices the
snapshot positions with the live quotes (`repricePositions`) and rebuilds the figures with the same function the data
layer uses (`equityBook`, `cryptoBook`, `fundBook`, `fnoBook`), so the KPI strip, the chart header, distributions,
movers and the table are one set of numbers (fixes D19). It is called inside each section, never at page level: a tick
re-renders the sections that show prices, not the page. `LiveIndicator` ("● Live · prices delayed 15 min", soft pulsing
ring, "Paused" while hidden, `data-state` / `data-ticks`), `LiveFlash` (600 ms wash in positive-soft / negative-soft
fading out, only for changes after the cell mounted, none under reduced motion; `live-flash-up/-down` and `live-pulse`
utilities in globals.css). Each new price is written into the data book (`dataActions.setQuote`, no refresh), and when the
last live component leaves after prices moved the cached figures refresh once (`quotesSettled`), so Net worth values the
investments at the prices last shown.

**Shared investment sections** (`src/features/investments/`): `BookKpis` (Invested · Current value — the hero, with its
gain over the global period · Day's P&L · Overall P&L in semantic tones with the % beside the amount), `PerformanceCard`
(value as an area + invested capital as a dashed step line on the same axis; ranges 1D 1W 1M 1Y All — funds 1M 6M 1Y All;
Equities adds "Comparison": portfolio vs two invented benchmarks indexed to 100 with end labels; header mini-stats
Invested / Current value / Gain over the global period with the same days before, `useComparisonLabel()`; max 6 date ticks
on desktop, 3 on phones), `DistributionCard` (ranked bars or donut, never radar — D30; optional footer), `Concentration`
(top 5 positions' share of the book), `MoversCard` (sorted, return in semantic text with a meter against the largest),
`WatchlistCard` (live price with flash, day-change pill, 1D sparkline 64×24, "+ Add symbol" dialog; a row opens the add
sheet for that symbol), `HoldingsTable` (logo + name + ticker, sortable figures right-aligned, Weight with a 40px meter,
1D/24h return pill, total return signed in semantic text, Sector/Category facet, search "name, symbol", `…` Edit · Buy
more · Sell · Set alert · Remove — funds: Edit SIP · Pause SIP · Invest more · Redeem; the row opens the detail sheet; a new
holding is highlighted and the table turns to its page), `HoldingSheet` (live value with 24h/day and total return, price
1Y from the same path the portfolio chart is built from, position figures, buys / sells / dividends, Buy more · Sell · Set
alert), `TradeSheet` (Add investment / Add new fund, Buy more, Sell / Redeem, Edit — react-hook-form + zod; instrument
picker over holdings, watchlist and "Create …"; new instruments get ticker / sector / country or fund house / category /
sector in themed selects; quantity (funds: amount at NAV), price with adaptive decimals, trade date ≤ today, Pay from /
Pay into an account with balances; a total line "You pay $X · <account> falls to $Y"; can't spend more than the account
holds or sell more than held; toast with Undo), `AlertDialog` (above / below a price, from the header or a row),
`SipSheet` (Start SIP from the header or `?sheet=sip`, Edit SIP, Stop SIP), `useHoldingControls` (the overlays and
`?sheet=new` for the three quantity × price pages).

**/investments/equities** (§12.10): header with the live indicator, Set alert · Export · Add investment. KPIs. Performance
& benchmarks [8] | Sectorial distribution [4] (Bars | Donut + concentration). Geographical distribution [4] (100% bar in
slots 1–4 + Other, countries with ISO code chips — no flag emoji, they don't render on Windows) | Dividends [8] (stacked
bars, last 12 months by payer, $ axis, TTM $412.60 · yield, next expected payout chip). Watchlist | Top gainers | Top
losers. Holdings (19).

**/investments/fno** (§12.11): live indicator · "Next expiry: Oct 31, 2026 (tomorrow)" warning chip (only within two
days) · Export · Add position. KPIs (open positions with how many were opened in the global period, total invested split
into premium and margin, day's P&L, overall P&L — the hero). Top call / put positions [6][6], Top OI gainers / losers
[6][6] (meters in the semantic tone at 70%), Commodities positions [6] | Positions expiring soon [6] — all compact list
rows, no inner table or scrollbar (D20); expiry chips warning only within two days, P&L in semantic tokens (D21).
Current positions table: # · Contract · Direction (Long primary-soft ↗ / Short outline ↘) · Avg. price · Qty (lots × lot
size) · LTP (live flash) · Expiry (relative + date) · Day return · Total return · `…` Edit · Roll over · Set stop-loss ·
Square off; views All · Options · Futures · Expiring this week; Segment facet. Add position sheet (underlying combobox
with create, segment, option / future, CE / PE, strike, expiry, long / short, lots, lot size, premium or price, pay from
— premium for options, 12% margin for futures). Position sheet (P&L, today's LTP path, the figures, Set stop-loss ·
Roll over · Square off). Square off pays the premium or margin plus the P&L into the primary account.

**/investments/crypto** (§12.12): live indicator "24/7". KPIs (24h P&L). Portfolio performance [8] (24-hour 1D) |
Allocation distribution [4] (donut by category; the centre shows the hovered slice and its coin count). Coin distribution
[6] (the four largest + Other as logo rows with identity-coloured meters, + concentration) | Watchlist [6]. Top gainers |
Top losers [6][6]. Holdings (18) with adaptive price precision — Pupcoin's average price $0.0000121 (D18).

**/investments/mutual-funds** (§12.13): "NAV as of <the previous working day>" · Start SIP · Export · Add new fund. KPIs
(XIRR under Overall P&L). Portfolio performance [8] | Upcoming recurring investments [4] (SIP instalments by date with
amount, NAV and a Monthly chip; due in the next 30 days). Sector allocation [6] | Investment allocation [6] (donuts with
their tables beside them; "Other" last). Top gainers | Top losers | Watchlist [4][4][4]. Holdings (18) with the recurring
amount ("$500 /mo" chip, "paused" when paused).

**/investments/bonds-and-treasury-bills** (§12.14): "Marked at clean prices · today" · Export · Add investment. KPIs
(Invested — the hero, with market value and unrealised P&L; average maturity; securities with issuers and ratings;
weighted yield with the coupons received in the global period). Investment weight [4] (donut, four largest + Other,
names truncated with the full name on hover) | Investment by rating [4] (ordinal 100% bar and the whole scale AAA → AA → A
→ BBB → BB, each rating on its fixed step of the sapphire ramp, A shown as "None held", "Investment grade 90.9%" /
"High yield 9.1%" warning chip — D22) | Investment by security type [4]. Maturity ladder [7] (principal per year
2026 → 2033 with empty years, the securities in the tooltip) | Upcoming payouts [5] (coupons and redemptions; today's in a
primary-soft "Today" chip). Holdings (10): # · Security · Invested · Market value · Yield ("implied" for discount
instruments) · Units · Payout chip · Type · Rating chip · Maturity · `…`. Add investment sheet (security, issuer, type,
rating, coupon schedule, face value, price per 100, coupon, yield, maturity, pay from); bond sheet (terms, coupons
received, Sell at market value into the primary account).

**Money moves with the trades** — `dataActions.trade` (buy / sell / open a holding; average cost; a holding sold to zero
leaves the book), `addBond` / `sellBond`, `addPosition` / `squareOff` all book the cash leg through
`dataActions.addTransaction` (category `investment`, a transfer, with `holdingId`), so the account's balance, Accounts,
Transactions and Net worth move with the book. Also `editHolding`, `removeHolding` (stops tracking, no money),
`setAlert`, `setSip`, `editPosition`, `rollOver`, `setStopLoss`, `addWatch`, `setQuote`, `quotesSettled`.

**Data** — selectors: `repricePositions`, `summarise`, `equityBook` / `cryptoBook` / `fundBook` / `fnoBook`, `tradesOf`,
`bookPath` (a seeded Brownian bridge per holding in log price from its first buy to yesterday's close, then today's
price; value = Σ quantity held × close, invested = average cost replayed day by day; `equityPath`, `cryptoPath`,
`fundPath`), `intradayPath`, `benchmarks` / `benchmarkLevels`, `periodGain` (Modified Dietz over the global period),
`dividendSummary` (12 months by payer, next expected), `pastCoupons`, `bondIncome`, `bondSummary.ratingScale` /
`weights` / ladder with empty years, `fnoView(position, today, ltp)`. Types: `Trade`, `PriceAlert`, `trades` / `alert` on
holdings, `sip.paused`, F&O `openedOn` / `stopLoss`. Builder: F&O positions get `openedOn`; equities' average cost and
funds' average NAV keep six decimals (invested reads $46,000.00, not $46,000.03). Queries: `useBookPath`,
`useBondIncome`, `useHoldingActivity`; `useWatchlist` adds the previous close.

**Shared changes** (kit / charts / table — /dev/kit and phases 4–5 use them unchanged): chart `ValueKind` "price"
(adaptive precision, compact from 1,000 on axes), `TimeSeriesArea` / `MultiLine` `maxXTicks`; `MoneyInput` `decimals`;
`ConfirmDialog` `tone="default"` (sell and square off aren't destructive); `StatCard` `data-slot="stat-card"`, its chart
hidden below 640px for the hero too; DataTable turns to the page of a highlighted row once it is in the data. Net worth's
Asset allocation says "investments at the latest quotes".

**Repo** — `meridian/.gitignore` un-ignores `src/lib/data/build/`: the repo root's `build/` rule had kept the eight data
builders out of git since phase 3 (lesson 6.1); they are committed now.

**Tests** — `tests/unit/investments.spec.ts` (10: the walk seeded, bounded and pausing — fake clock; frozen feed; a quote
registered again keeps its price, the same symbol moves alike in every entity; D19 sums at any price and the path ending on
the KPIs; crypto / funds totals and D18; F&O direction; D22 order and shares; buy / sell / bond / square off moving cash and
net worth). `tests/e2e/investments.spec.ts` (13), `tests/e2e/investments-visual.spec.ts` (28), the axe spec gains the five
pages, Equities with the add sheet and Crypto with the holding sheet (14). Helpers: `investmentPages`, `freezeQuotes`,
`parseMoney`.

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems (on the way: 6 errors react-hooks/preserve-manual-memoization — lesson 6.3 — and class-order warnings, fixed) |
| `pnpm build` | exit 0; the five investment routes `ƒ`; first build of the phase compiled in 35.6 s, TypeScript 52 s, 125 s wall; the later ones 12–94 s wall |
| `pnpm check:tokens` | "Token guard: 229 files under src/, no raw colours." |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." |
| `pnpm test:unit` | **52 passed** (42 + 10 new in `tests/unit/investments.spec.ts`) in 11.4 s. The new spec's first run: 8 passed, 2 failed — my test's mistakes: `sumBy` rounds each weight to cents (sum 100.03), and 160,000 `expect` calls in the walk test (lesson 6.4); fixed, 10 passed in 7.0 s |
| `tests/e2e/investments.spec.ts` (new, 13) | run 1: 10 passed / 3 failed — the holding sheet test read the logo's initials as the name and the D20 check counted truncated text as scrolling (my tests), and the quantity field had no label (QuantityInput didn't forward FormControl's id — lesson 6.2, fixed in the page); then the new holding sat on page 2 (DataTable now turns to a highlighted row's page) and "Invested" matched "on invested" in another tile (my locator); each fixed and rerun alone; the whole spec once more: **13 passed** in 1.5 min, and on the final build **13 passed** in 1.8 min |
| `tests/e2e/investments-visual.spec.ts` (new, 28) | **28 passed** in 1.6 min (5 pages + the add-investment and holding sheets × light/dark × 1440/390) |
| `tests/e2e/a11y.spec.ts` (investment targets, 14) | 12 passed / 2 failed — F&O in light and dark: label-content-name-mismatch (serious) on the call/put rows, whose `aria-label` replaced their visible text; the labels were removed; alone: **14 passed** in 1.3 min |
| `tests/e2e/smoke.spec.ts` | **93 passed** in 4.0 min |
| `tests/e2e/kit.spec.ts` (shared kit / charts / table changed) | **10 passed** in 1.1 min |
| `tests/e2e/kit-visual.spec.ts` | **20 passed** in 1.4 min |
| `tests/e2e/shell.spec.ts` | **33 passed** in 2.1 min |
| `tests/e2e/overview.spec.ts` | **16 passed** in 1.1 min |
| `tests/e2e/money.spec.ts` | **16 passed** in 1.2 min |
| Ports 6500–6502 after the runs | nothing listening |
| `git status --short --ignored meridian` | nothing ignored under src/, tests/, scripts/ or public/ |

Tests run this phase: 52 unit + 13 investments + 28 investments-visual + 14 axe + 93 smoke + 10 kit + 20 kit-visual + 33
shell + 16 overview + 16 money, each once (workers 2), failures fixed and rerun alone; no failure was load-caused. The full
suite waits for phase 8.

**Time to first data** (production build, `next start`, installed Chrome, fresh context at 1440, route rendered once
before; navigation start → no busy section or skeleton left in `#main`): **Equities 2.5 s** (DOMContentLoaded 0.25 s,
load 0.67 s), **F&O 2.1 s** (0.25 / 0.64 s), **Crypto 2.6 s** (0.29 / 0.77 s), **Mutual funds 2.3 s** (0.25 / 0.57 s),
**Bonds 2.4 s** (0.23 / 0.68 s) on the final build; on the build an hour earlier (before the flash and pulse CSS changed)
the same script measured 2.1 / 2.0 / 1.9 / 2.1 / 1.9 s — the spread is the machine.

Screenshots (local, gitignored): `qa/page-{equities,fno,crypto,mutual-funds,bonds}-{light,dark}-{1440,390}.png` (full page,
quotes frozen) and `qa/sheet-{add-investment,holding-detail}-{light,dark}-{1440,390}.png`. Defects shown fixed: D19 and
D30 in `page-equities-light-1440.png` (the performance header = the KPIs; sectors as ranked bars) and
`page-crypto-light-1440.png` (D18 too: Pupcoin's average price $0.0000121 in the holdings); D20 / D21 in
`page-fno-light-1440.png` (compact rows, "Tomorrow" in warning only, P&L in semantic tokens); D22 in
`page-bonds-light-1440.png` (AAA → AA → A → BBB → BB on the ramp); D32 — every page has its PageHeader.

### Departures from the brief (and why)

1. **Mutual funds and Bonds don't tick.** A fund prices once a day at its NAV (§12.13's own header says "NAV as of …"), a
   bond is marked once a day; ticking them would show prices that don't exist. They use the same position maths and pages
   (`live={false}`). Equities, F&O and Crypto tick (question 1).
2. **Net worth follows the live prices** (the phase brief let this phase choose that or "last close"): the feed writes each new quote into the data
   book and Net worth reads the book, so at load the numbers are identical and after a visit to an investment page Net
   worth shows the prices last seen there (it refreshes once when the live page closes). Net worth itself doesn't tick —
   that would re-render its whole history chart every 3 s; its Asset allocation says "investments at the latest quotes".
3. **The walk** is ±0.4% per tick as specified, plus two rules the brief doesn't state: 60% of symbols trade in a tick (a
   screen where every price flashes every 3 s is noise), and a ±3% band around the opening price.
4. **Derived figures** (orchestrator's rule): F&O total invested $1.3M (premium $313K + margin $1M; brief $21.36M), day
   +$93.7K, overall +$236.4K (brief +$85.85K / +$110.13K); bonds weighted yield 4.76% and average maturity 2.3 years
   (brief 7.27% / 1.8); fund XIRR 3.0% (brief 9.8%) — as phase 3 recorded. Equities, crypto and funds reproduce the
   brief's invested / current / day figures for Holdings.
5. **Invented names**: benchmarks "Northstar 500" and "Northstar Tech 100" (brief: two real indices); watchlist symbols,
   coins, funds, issuers and F&O underlyings from phase 3 or new invented ones; logos are neutral monograms (coins
   included, so none resembles a real one).
6. **A performance chart on Mutual funds** (§12.9 says every investment page has one; §12.13 lists none) with 1M 6M 1Y All;
   **F&O and Bonds follow their own sections** (§12.11 / §12.14 list no performance chart).
7. **Mutual funds layout**: [8] performance | [4] SIPs, [6] sector | [6] investment allocation, [4][4][4] gainers /
   losers / watchlist (brief: [6][6] rows) — at [6] the SIP list left a third of the card empty beside the sector donut.
   The holdings table keeps the brief's columns; Current value is in the Columns menu (with it the table scrolled
   sideways at 1440).
8. **Heroes**: Current value KPI (Equities, Crypto, Mutual funds), Overall P&L KPI (F&O), Invested KPI (Bonds). On phones
   the hero figure uses the KPI size (at display size "$119.6K" was cut to "$119.…" in half a phone's width).
9. **Period, entity, privacy**: the hero's change and the performance header's gain follow the global period with the same
   days before; F&O counts positions opened in the period; Bonds shows coupons received in the period. Entities have their
   own books and currency (no FX).
10. **F&O positions table shows 10 rows a page** (17 rows overflowed the table's own scroll region at 900px).
11. **Bond rating colours are fixed per rating** (AAA seq-7, AA seq-6, A seq-5, BBB seq-4, BB seq-3) so a rating keeps its
    colour whatever is held; the brief's four held ratings used seq-7 … seq-4.
12. **Watchlist "+ Add symbol"** follows a symbol with a seeded quote (the demo has no market to ask); funds' watchlist has
    no 1D sparkline (NAVs move once a day).
13. **Remove** stops tracking a holding without moving money; Sell / Redeem / Square off book the proceeds. Square off and
    selling a bond pay into the primary account (the confirmation names it).
14. **Equities geography** uses ISO code chips, not flag emoji (Windows renders flags as letter pairs).
15. **File name**: `hooks/use-live-quotes.ts` exporting `useLiveQuotes` (the project's kebab-case convention), not
    `hooks/useLiveQuotes.ts`.

### Known gaps

- Price alerts and stop-losses are stored and shown, but nothing fires (no notification, no automatic square-off).
- Performance paths are seeded (a bridge from each purchase price to today's close); the 1D path is seeded too, with only
  its last point live — ticks don't accumulate into the 1D chart.
- F&O and bond sheets have no year of history (an intraday LTP path / the coupon list instead).
- With live data the holdings table re-sorts on a tick when two values sorted by a live column cross (rare; no jumping
  otherwise).
- Trades, alerts, SIPs, positions and watchlist additions live in the in-memory book (a reload resets them — by design).
- Phase 8 items noted earlier stay open (`src/app/dev` in the ZIP, the two `<main>` landmarks, sidebar prefetching,
  first-data time).

### Open questions for Ramin

1. **Mutual funds and Bonds without ticking** (NAV / marked once a day) — keep, or tick them like the brief's §12.9?
2. **Net worth at the latest quotes** (refreshed after leaving an investment page, not ticking itself) — keep, or should
   Net worth use the last close?
3. **Benchmark names** "Northstar 500" / "Northstar Tech 100" — fine?
4. **F&O positions at 10 a page** (pagination) rather than all 17 at once?
5. **The sidebar's Crypto icon** is lucide's `Bitcoin` glyph (₿, since phase 2) — a real coin's symbol; swap it for a
   generic one (`Coins`)?

### Handover notes for phase 7 (Insurance, Loans & EMIs, Invoices, Settings, system pages)

- Paying from an account: copy the trade sheet's "Pay from" select + total line, and book through
  `dataActions.addTransaction` (balances move — premiums, EMIs and prepayments should).
- Any custom input inside `<FormControl>` must spread `id` / `aria-*` onto the real input (lesson 6.2); build form
  defaults as plain functions with primitive inputs (lesson 6.3); a sheet opened from `?sheet=new` before its data arrives
  should fill defaults when it does (see the `primaryId` effect in trade-sheet.tsx).
- New shared pieces: ConfirmDialog `tone="default"`, MoneyInput `decimals`, chart kind "price", `maxXTicks` (use 3 on
  phones via `useIsMobile()`), DataTable turning to a highlighted row's page, `StatCard data-slot="stat-card"`,
  `QuantityInput` (trade-sheet.tsx), `DistributionCard` / `Concentration` (sections.tsx).
- Tests: `freezeQuotes(context)` for any page with a live indicator; match KPI tiles by an anchored label
  (`tile(page, label)` in investments.spec.ts — "Invested" also matches "on invested"); keep `expect` out of hot loops
  (lesson 6.4).
- Before committing, `git status --short --ignored meridian` must show nothing under src/, tests/, scripts/ or public/.

### Experience notes

- **What the 3 s ticking costs** (final production build, installed Chrome at 1440, 30 s per run = 10 ticks; components
  counted with a DevTools-style hook as those whose props or state changed in a commit; CPU from Chrome's performance
  metrics). Frozen, nothing happens (1 commit, 4 components, 0.05 s of task time per 30 s). Live: **Equities ≈ 1,460
  components re-rendered per tick in 2 commits, 174 DOM mutations, ~40–55 ms of script per tick**; Crypto ≈ 1,330 /
  3 commits / 169 mutations / ~36 ms; F&O ≈ 840 / 1 commit / 95 mutations / ~19 ms. The page around the sections never
  re-renders (`useLiveBook` lives in each section); most of the count is the Recharts tree of the performance chart and
  the holdings table's cells. Task time per 30 s live: Equities 2.6 s (0.86 s with reduced motion), Crypto 2.0 s
  (0.70 s), F&O 0.95 s (0.41 s) — under 10% of one core with motion, 1–3% without.
- **Jank found and fixed while measuring**: the first measurement showed 6.2 s of task time per 30 s on Equities against
  0.37 s of script — the live dot's pulse animated `box-shadow` (a repaint every frame) and the flash animated
  `background-color` in every cell that moved. The pulse is now a pseudo-element animating transform + opacity and the
  flash a pseudo-element fading its opacity, both run by the compositor: 6.2 s → 2.9 s → 2.6 s (F&O 5.3 s → 0.95 s). What
  is left with motion on is mostly the meters' and ranked bars' 500 ms width transitions on every tick (layout 0.26 s vs
  0.05 s under reduced motion) — input for phase 8 (`transform: scaleX` meters). No dropped frames were measured as such;
  a 40–55 ms script task every 3 s can cost one frame at 60 fps.
- **What the screenshots caught**: hero figures cut to "$119.…" and "+$236…" in a phone's half-width KPI tile and the hero
  sparkline lying over "this month" (→ KPI size on phones, hero chart hidden below 640px like the other tiles); six date
  ticks overlapping at 390px (→ three on phones); the Mutual funds holdings table scrolling sideways at 1440 and a third
  of the Sector allocation card empty beside the SIP list (→ Current value in the Columns menu, SIPs beside the chart, the
  two donuts side by side); empty bands under Top gainers / losers beside the watchlist (→ relative-return meters), under
  Sectorial distribution (→ concentration footer), Allocation (→ summary footer) and the maturity ladder (→ taller plot);
  "$46,000.03" invested (average cost rounded to 3 decimals in the builder → 6); "$100,000.00" on a price axis (→ compact
  from 1,000); the add sheet opened from `?sheet=new` with no account chosen (accounts arrived after the form reset); the
  F&O table cut by its own scroll region at 25 rows (→ 10 a page); "$0.00 in coupons this month" (→ "No coupons received
  this month").
- **What the tests caught that the eye didn't**: the quantity field had no accessible name (lesson 6.2); axe's
  label-in-name on F&O rows whose `aria-label` hid their visible text (the same trap as phase 3's L-FTSH — custom row
  labels are gone); a newly bought holding sorted onto page 2, so its highlight was never seen (DataTable now turns to the
  row's page).
- **Found on the way, outside the pages**: the data builders had never been committed (lesson 6.1) — every check since
  phase 3 ran on a working tree a fresh clone doesn't have.
- **Harder than expected**: making "live" cheap and consistent at once. One repricing function per book used by every
  section keeps the numbers identical (D19) without lifting state to the page; writing the last quote into the data book
  is what lets Net worth agree without ticking itself.
- **Tooling**: Bash heredocs broke one Python patch on quoting (scripts written with the Write tool instead, as in phase
  5); twice I rebuilt while the measurement server still ran, because Windows `netstat` printed its listener in a state
  column my filter didn't match — both times the server was killed by PID (`Get-NetTCPConnection` found it) and the build
  redone clean before measuring.
- **Cadence**: about half an hour on Oct 29 (from the end of phase 5 until the laptop went off at 02:47) and about
  2¼ hours on Oct 30 (10:16 → commit). One run per spec (workers 2), failures fixed and rerun alone.

### Lessons recorded: 4 (`docs/LESSONS.md` 6.1–6.4)

---

## Phase 7 — Insurance, Loans & EMIs, Invoices, Settings, system pages (2026-10-30)

One session on Oct 30, started right after phase 6 (12:20). The five Invoices screens were committed and pushed as a
checkpoint (91bf89c, 13:03) once typecheck, lint, build, tokens and contrast were green; the rest followed.

### What was built

**Data layer** — new `dataActions`, each returning an Undo:
- Obligations: `payPremium` (due date moves one period), `setPolicyAutopay` (account + day), `addPolicy`, `payEmi`
  (one more month paid, due date a month on), `prepayLoan`, `addLoan` (principal rebuilt from the EMI so the schedule is
  exact).
- Invoicing: `addClient`, `addInvoice` (numbered after the newest), `updateInvoice`, `sendInvoice`,
  `recordInvoicePayment`, `voidInvoice`, `deleteInvoices` (with their reminders); `addRecurring`, `updateRecurring`,
  `setRecurringStatus`, `runRecurring` (issues the invoice, moves the next run past today, stops at the schedule's end),
  `deleteRecurring`; `sendReminders` (logged on the invoice's activity), `addReminder`, `updateReminder`,
  `deleteReminders`, `setReminderRules`.
- Settings: `setInstitutionAutoSync`, `reconnectInstitution`, `clearTransactionHistory` (rows go, today's balances stay).
- **Every payment books through `addTransaction`**: premium → Insurance (`policyId`), EMI and prepayment → Loan
  repayments (`loanId`), client payment → the invoice's revenue category (`invoiceId`). Balances, Accounts,
  Transactions, Finance's revenue and Net worth move with them; the sidebar's overdue badge clears.

Types: `Loan.prepayments`, `Policy.autopayDay`, `Invoice.voided` / `billTo`, `RecurringInvoice` (`Custom` frequency with
`interval`, `end`, `terms`, `templateNumber`, `runs`), `ReminderRuleConfig`, `EntityData.reminderRules`, `Entity.address`
/ `phone` (the invoice letterhead).

Selectors:
- `loanStatus` follows prepayments: month by month when prepaid; the closed form, unchanged since phase 3, otherwise.
  Adds `monthsSaved` and `prepaid`.
- `simulatePrepayment` — before = the loan's own schedule, so the page and the sheet agree; after = the balance less the
  one-time amount, paid at EMI + extra; balance paths for both.
- `premiumPayments`, `loanPayments`; invoice state `void`.
- Recurring: `intervalOf`, `frequencyLabel`, `advanceRun`, `runDates`, `recurringRun` (scheduled · overdue · paused ·
  none, D27), `pastRuns`, `recurringBilled`, `monthlyAmount` for any interval, `recurringSummary.overdue`.
- finance-math: `emiFor`, `balancePath`; `payoffSchedule` settles a residue of cents with the last instalment instead of
  adding a month.

Builder: RINV-1003 (Brightwater, quarterly, auto-send off) was due two days ago and waits for Run now — the list's one
"Overdue run". Four reminder rules (7 and 3 days before, on the day, 3 days after by SMS).

Queries: `useInvoiceSetup`, `useInvoice` (+ lifetime billed, payee), `useRecurringInvoices` (+ billed over the period),
`useReminders` (+ rules, open invoices), `useLoansPage` / `useInsurancePage` (+ paid over the period vs the same days
before), `usePremiumPayments`, `useLoanPayments`.

**Shared pieces**:
- `PaySheet` (features/payments): the phase 6 trade sheet's "Pay from" select and total line, used for every payment —
  Pay premium, Pay EMI, Prepay, Mark as paid, Record payment. Also `AccountSelect`, `usePayingAccounts`.
- Kit: `NumberInput` (moved from trade-sheet.tsx; `QuantityInput` is re-exported there), `StatusBadge` takes a node as
  its label, `DatePicker base` (Net 15 / 30 / 60 from the issue date), `useFormatMoney` (toasts and labels in the
  entity's currency), `formatMonthYear`.
- `ui/slider` (shadcn, themed, labelled thumbs).
- Statuses: `awaiting` ("Sent" in lists / "Unpaid" on the invoice, info, Send icon), `credit`, `void`.
- `AppearanceControls`, extracted from the customizer.
- `lib/settings-store.ts` + `useCurrentUser`: the sidebar card, the header avatar and its menu read the saved profile
  and photo.
- `notificationActions.clearAll`.
- The invoice print stylesheet.
- Crypto's nav icon `Bitcoin` → `Coins` (navigation.ts; the palette and breadcrumb read it).

**Pages** (one `surface-hero` each):

- **Insurance premiums** (§12.15):
  - The overdue banner (Pay now · Set up autopay).
  - KPIs: annual premium (the hero, with the premiums paid in the period vs the same days before) · coverage · active ·
    next due (alert).
  - Your policies: 6 rows with neutral type chips, mono policy number, cover, renewal and status. A row opens the
    policy sheet: coverage, terms, beneficiaries, documents (policy schedule / certificate as text files), payment
    history, Pay now, autopay.
  - Upcoming renewals, with a 30-day total.
  - Premium by policy type: a donut, slots by type, "per year" centre, table view.
  - Autopay coverage: a meter, plus the policies paid by hand with Set autopay → a dialog (funding account, day 1–28,
    confirm / turn off).
  - Add policy sheet; `?sheet=new`.
- **Loans & EMIs** (§12.16):
  - Banner and KPIs: EMI · outstanding (the hero, with % repaid and the period's repayments) · active with the
    debt-free date · next due.
  - Your loans, with a tenure meter per row. A row opens the loan sheet: payoff and tenure meters, terms, payments, Pay
    EMI / Prepay / Simulate.
  - Upcoming EMIs: a row opens its pay sheet; 30-day total.
  - Payoff progress: 25 / 50 / 75 ticks, Scholar Mutual "95% · $2.3K left" (D23).
  - Interest cost: seq-4 meters and the footnote.
  - **Prepayment simulator**:
    - Inputs: the loan; extra per month on a slider ($0–$1,000) or one payment now.
    - Results: interest saved, time saved, both payoff dates with their interest, and the before / after balance on one
      axis.
    - Action: "Pay $X extra now" / "Prepay $X" opens the pay sheet, which shows what it saves.
  - Add loan sheet (EMI worked out as you type); `?sheet=new|simulator`.
- **Invoices** — list, detail, create, recurring, reminders (§12.17–§12.21): as in the checkpoint commit (91bf89c).
  - List: aging buckets that filter the table, D24 / D25 / D28.
  - Detail: the printable document, D26, send dialog, record payment / mark as paid, duplicate, edit, void, delete,
    activity, client, attachments.
  - Create: react-hook-form + zod, client picker with "New customer", IBAN / SWIFT, line items (drag or Alt + arrows,
    Enter adds a row), live preview Edit | Preview | Split, autosave, leave guard; `?from=` / `?edit=`.
  - Recurring: D27 and Run now, plus a new / edit sheet with custom intervals, ends and the next three runs.
  - Reminders: KPIs, table, new / edit sheet, rules sheet with an e-mail preview.
  - Phase 7's late change: line items are now one line (item · rate · hours · price) with the description under the
    item.
- **Settings** (§12.22): a sticky tab list [3] with a profile hero card, beside [9].
  - General: language, currency, time zone, fiscal year, date and number formats, with previews.
  - Profile: photo dropzone (JPG / PNG / WEBP ≤ 2 MB) with a crop dialog (zoom + drag, saved as a 256px square), name,
    e-mail, phone, risk profile.
  - Security: password with a strength meter and rules checklist; 2FA with a confirm before turning it off; app lock;
    sessions with Sign out and Sign out all.
  - Notifications: a 5 × 3 switch matrix and quiet hours.
  - Connected accounts: status, accounts, last sync, auto-sync, Reconnect; "Connect an institution" opens the Accounts
    add dialog.
  - Privacy & data: export as CSV / JSON, data sharing, third-party apps (empty state), and a danger zone with
    type-DELETE dialogs.
  - Appearance: the customizer's own controls — one store, one source of truth.
  - Forms use react-hook-form + zod with the sticky "You have unsaved changes · Discard · Save" bar and "saved" toasts
    with Undo. Switches save at once, with Undo.
- **System pages** (§12.23):
  - A designed 404 inside the shell: the root not-found renders AppShell.
  - `(app)/error.tsx` (inside the shell) and root `error.tsx` (standalone): Try again, an error reference with copy.
  - `loading.tsx` on all 21 (app) routes: RouteSkeleton in six layouts.
  - A bad Settings tab or a non-numeric invoice id is a 404, checked in a segment layout (lesson 7.1).
  - `FaultProbe` on the Settings page (`window.__meridianFailRender`) lets a test trigger the error page.

**Tests**:
- `tests/unit/obligations-invoicing.spec.ts` (9): EMI ↔ principal, schedules ending on the loan's own term, simulator
  monotonicity and payoff dates, a prepayment moving balance / cash / months with Undo, EMI and premium payments moving
  cash and clearing the overdue lists, invoice totals with discount and "Tax (15%)", credit and void, mark as paid
  booking income, new invoice numbering, D27 states and run-date stepping (month-end clamp, weekly, custom, ends),
  Run now.
- `tests/unit/data.spec.ts`: the recurring invariant now allows exactly the overdue-run case.
- `tests/e2e/phase7.spec.ts` (19), `tests/e2e/phase7-visual.spec.ts` (56).
- `tests/e2e/a11y.spec.ts`: 15 new targets (30 tests, names start "p7"), replacing the two placeholder shell targets.

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems (on the way: 2 react-hooks/set-state-in-effect errors in my code, an unescaped apostrophe, class-order warnings — fixed) |
| `pnpm build` | exit 0; 21 (app) routes `ƒ` + `/_not-found`; builds compiled in 12.8–30.5 s, TypeScript 15.5–26.3 s |
| `pnpm check:tokens` | "Token guard: 281 files under src/, no raw colours." |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." |
| `pnpm test:unit` | **61 passed** (52 + 9 new) in 10.0 s. The new spec's first run: 8 passed / 1 failed — my expected tax was miscomputed (1,844.97 × 15% = 276.75, not 276.74); fixed in the test, passed alone |
| `tests/e2e/phase7.spec.ts` (19) | run 1: **17 passed / 2 failed** in 1.2 min — "mark as paid" (my locator: two `header`s in #main); "system pages": `/settings/nope` answered **200** (lesson 7.1, fixed with a segment layout). Both alone after the fixes: 2 passed. After later layout changes, the two tests they touch (create invoice, appearance) alone: 2 passed; "mark as paid" once more after the document change: 1 passed |
| `tests/e2e/phase7-visual.spec.ts` (56) | **56 passed** in 2.1 min; after the review fixes, the 28 changed shots again: 28 passed in 1.3 min |
| `tests/e2e/a11y.spec.ts` (p7 targets, 30) | **29 passed / 1 failed** in 2.4 min — the simulator in light: colour-contrast (serious) 2.71:1 on the "Interest saved" cents (65% opacity, positive text on its tint); cents dropped there; alone, both modes: 2 passed |
| `tests/e2e/smoke.spec.ts` | **91 passed / 2 failed** in 6.2 min — `/invoices/view/5099` light 1440 and dark 390: `locator('footer')` resolved to 2 elements once the invoice's own `<footer>` had rendered (2 of 4 variants, depending on whether the data arrived first). The document's header / footer are plain blocks now; alone: **4 passed** |
| `tests/e2e/kit.spec.ts` | **10 passed** in 1.3 min |
| `tests/e2e/kit-visual.spec.ts` | **20 passed** in 1.8 min |
| `tests/e2e/shell.spec.ts` | **33 passed** in 3.2 min |
| `tests/e2e/overview.spec.ts` | **16 passed** in 1.2 min |
| `tests/e2e/money.spec.ts` | **16 passed** in 1.7 min |
| `tests/e2e/investments.spec.ts` | **13 passed** in 1.7 min |
| Ports 6500–6502 after the runs | nothing listening |
| `git status --short --ignored meridian` | nothing ignored under src/, tests/, scripts/ or public/ |

One run per spec (workers 2), failures fixed and rerun alone; **no failure was load-caused**. The full suite waits for
phase 8.

**Time to first data**, measured as in phases 4–6: production build, `next start`, installed Chrome, a fresh context at
1440, each route rendered once before; navigation start → no busy section and no skeleton left in #main. The script is
not in the repo.

| Page | First data | DOMContentLoaded / load |
| --- | --- | --- |
| Insurance | 1.25 s | 0.29 / 0.40 s |
| Loans & EMIs | 1.53 s | 0.25 / 0.57 s |
| Invoices | 1.42 s | 0.23 / 0.47 s |
| Invoice #5099 | 1.11 s | 0.18 / 0.35 s |
| Create invoice | 1.28 s | 0.13 / 0.36 s |
| Recurring | 1.35 s | 0.19 / 0.47 s |
| Reminders | 1.38 s | 0.20 / 0.43 s |
| Settings | 0.45 s | 0.17 / 0.41 s — no data query; settings are local |

In the same run Equities measured 1.85 s (phase 6: 2.5 s) and Finance 2.11 s: the machine was quieter than during
phase 6's measurement.

Screenshots (local, gitignored):
- `qa/page-{insurance,emis,invoices,invoice-5099,invoice-create,invoice-create-errors,recurring,reminders,settings-general,settings-security,settings-notifications,settings-appearance,not-found}-{light,dark}-{1440,390}.png`
- `qa/sheet-simulator-{light,dark}-{1440,390}.png`

Smoke's full-page shots of every route are in `qa/{route}-{mode}-{width}.png`.

Defects shown fixed:
- D23: `page-emis-*-1440.png` (Scholar Mutual 95% · $2.3K left).
- D24, D25, D28: `page-invoices-light-1440.png` (one date format, the Arbor & Vale row's "Credit $78.00", labelled
  chips). Search "Arbor" for the credit row; it is on page 2.
- D26: `page-invoice-5099-light-1440.png` ("Tax (15%)" $468.00, total $3,588.00).
- D27, D28: `page-recurring-*-1440.png` (RINV-1003 "Overdue run", next runs "In n days", Active / Paused / Stopped
  chips).
- D28: `page-reminders-light-1440.png`.
- D32: every page has its PageHeader.

### Departures from the brief (and why)

1. **Invoice lines are Item · Description · Hours · Rate · Total**, no Qty. Quantity would be a second multiplier; the
   brief requires totals = hours × rate.
2. **An invoice's "Sent" is info-toned** (Send icon), shown as "Sent" in lists and "Unpaid" on the invoice. §9.4's
   positive "Sent" is the reminder status; green with a tick would read as settled.
3. **RINV-1003 is seeded as an overdue run**: auto-send is off and its run was due two days ago. Without it D27's
   "Overdue run" would never show. The "Next run" KPI is the next *scheduled* run (Lumen Atelier, weekly). MRR $14.3K
   is derived (brief $13.3K).
4. **Interest cost shows the interest still payable** ($205.8K, with each loan's interest as a share of its lifetime
   cost) rather than the brief's $267.7K lifetime figure. Outstanding $326K and every figure are derived (phase 3).
5. **Recurring and Reminders get a KPI strip** [new], so every page has its hero:
   - Recurring: MRR, plus what the schedules billed in the period.
   - Reminders: due today, scheduled, sent in the period, failed.
6. **Settings → General is saved and previewed, not applied app-wide**:
   - The formatter stays en-US / New York — one formatter (§9.1); the buyer wires the settings into lib/format.
   - Entities keep their base currencies (no FX).
   - فارسی doesn't switch `dir="rtl"`: the template has no RTL styles, and the caption under the language says so.
7. **The create-invoice currency select** enables only the entity's base currency ("needs an FX account").
8. **Settings → Profile is the shell's user**: name, e-mail, initials and photo, one source of truth.
   - Sessions are invented devices ("Work laptop", "Phone", "Tablet"), no real product names.
   - IPs are from the documentation ranges (RFC 5737).
9. **PDF = the browser's print** (orchestrator): "Download PDF" prints with a "Save as PDF" toast hint.
   - In dark mode the page takes the `dark` class off for the print dialog, so the invoice is always on white.
   - A list row's "Download PDF" opens the invoice with `?print=1`.
10. **Policy documents** download as plain-text files (policy schedule, certificate of insurance) — there are no stored
    PDFs.
11. **"Connect an institution" reuses the Accounts add dialog** (pick an institution, then the account).
12. **"Clear transaction history" keeps today's balances**: only the rows go, with Undo.
13. **Simulator**:
    - "Before" is the loan's own schedule (the page's payoff date), not a fresh one.
    - The one-time amount is capped at the balance.
    - "Interest saved" is shown in whole dollars (contrast, above).
14. **Rows open what they're for**:
    - Upcoming EMI rows open the pay sheet; renewals and policies open the policy sheet.
    - Payoff meters open the loan sheet.
15. **Pages with nothing period-bound don't react to the period**: Create invoice, Settings and the 404. The others show
    the period's collections, premiums, repayments, billings or sends against the same days before.
16. **The 404's breadcrumb reads "Overview"**: the shell's default for an unknown path.

### Known gaps

- Nothing runs on its own date:
  - Reminder rules are stored and previewed but don't create reminders for new invoices.
  - Auto-send schedules don't run themselves when their date passes.
  - Autopay doesn't pay on the due date.
- The send dialog doesn't keep cc / subject / message (the invoice records "sent").
- Attachments list only the invoice's own PDF row.
- Line items reorder by mouse drag or Alt + ↑ / ↓ on the handle; touch drag isn't supported.
- On phones the Settings tab list scrolls sideways.
- Everything lives in the in-memory book or localStorage; a reload resets the book — by design.

### Open questions for Ramin

1. **Settings → General**: apply the formats, time zone and language app-wide (and build RTL for فارسی) in phase 8? Or
   leave them as saved preferences for the buyer to wire up?
2. **RINV-1003 seeded as an overdue run** to show D27 — fine?
3. **Invoice "Sent" in the info tone** (blue-sky, Send icon) rather than green — fine?
4. **Interest cost = interest still payable** ($205.8K) rather than lifetime interest — fine?
5. **Invoice lines without a Qty column** (hours × rate only) — fine?

### Handover notes for phase 8

- **Every (app) route now has a loading.tsx.** Any param check that should give a 404 belongs in a segment layout, not
  in page.tsx (lesson 7.1). Settings and the invoice view already do this.
- **Test hooks**:
  - `window.__meridianFailRender` (FaultProbe, Settings page only): the error page.
  - `window.__meridianFreezeQuotes` (phase 6).
  - `?print=1` on an invoice prints it.
- **Use `PaySheet` for any new payment** and book through dataActions → `addTransaction`.
- **Use `useFormatMoney()` for money in text** (toasts, button labels): plain `formatMoney` falls back to USD in the
  Europe entity.
- Settings live in localStorage `meridian-settings`. The create form's draft is in `meridian-invoice-draft:<entity>`.
- **The full suite has grown**: unit 61, phase7 19, phase7-visual 56, axe +30 (net +26: the two placeholder targets' 4 tests went). Smoke covers the new routes
  with data.
- **Phase 8 items still open** (unchanged): `src/app/dev` in the ZIP, the two `<main>` landmarks, sidebar prefetching,
  meters on `transform: scaleX`, first-data time (above).

### Experience notes

- **What the screenshots caught**:
  - The IBAN wrapping its last group onto a second line in the document's narrow "Bill to" column.
  - The letterhead's phone · e-mail line wrapping around its dot.
  - The create form's line items too cramped at 1440 ("What you dic"). Each row is now one line with the description
    under the item.
  - The From card two-thirds empty beside Invoice to. From moved into Invoice details, and Invoice to sits beside Bill
    to.
  - An empty band under Upcoming renewals (→ a 30-day total).
  - Gaps beside short sections in Settings → Appearance (→ flowing columns).
  - On phones: the simulator's loan select clipping its amount, "2 years 2 months" wrapping at KPI size, and the
    Security tab's "Sign out all other devices" squeezing its card title (→ moved to the card footer). The password
    button sat above the strength meter.
- **What the tests caught that the eye didn't**:
  - The 404 status (lesson 7.1).
  - A 2.71:1 contrast on cents at 65% opacity in positive text on its tint.
  - The invoice document's own `<header>` / `<footer>` making page-level locators ambiguous: smoke, and my own spec.
  - My own arithmetic in a unit test.
- **Avoided**:
  - A test hook that throws during hydration. React retries a hydration error on the client, and with a one-shot
    counter that retry would succeed and hide the error page, so the probe throws after mount. Reasoned from how React
    recovers, not measured — no lesson.
  - `npx prettier`: not installed; npx went to fetch it and stalled. Stopped; formatting by hand, as in earlier phases.
- **Tooling**: Git Bash rewrote `/insurance-premiums` script arguments into Windows paths (MSYS path conversion);
  `MSYS_NO_PATHCONV=1` fixed the measurement run. That is the shell, not the product — no lesson.
- **Cadence**: about 40 minutes from phase 6's commit to the Invoices checkpoint (data layer and five screens); about
  two hours in all to the final commit. Specs ran once each with 2 workers.

### Lessons recorded: 1 (`docs/LESSONS.md` 7.1)

---

## Phase 8 — Polish, formats app-wide, performance, ship-readiness (2026-10-30)

One session on Oct 30, started at 14:15 after phase 7. The polish list was committed and pushed as a checkpoint
(9e46f77) once typecheck, lint, build, tokens and contrast were green; README, workspace clean-up, tests and this log
followed in the final commit.

### What was built or fixed

**The polish list** (the orchestrator's screenshot review and earlier phases' open items):

| # | Item | Fix |
| --- | --- | --- |
| 1 | Finance › Payment channels: an empty band between the legend and the figures | A "Payments per day" strip (one bar per day of the period, the busiest in slot 1, each bar naming its day and count) takes the card's spare height; the figures sit under it |
| 2 | Top counterparties: 337.4K typed counts vs 87.4K processed / 20.7K this month | Counterparties are no longer counts but a share of one channel (with a drift per 30 days); `processingSummary` splits each processing day's payments among them, the channel's last counterparty taking the rest. They follow the page period like Payment channels, so the footer ("22.2K payments through 5 counterparties") equals Total payments. Unit test: the split adds up exactly for every entity and range |
| 3 | Two `<main>` landmarks (lesson 4.1) | `SidebarInset` renders a `<div>` (marked `Meridian:`); `#main` is the only main. The header and footer became banner / contentinfo landmarks. Test: one main on all 22 routes |
| 4 | Sidebar prefetch: ~20 RSC requests per view | `IntentLink` (components/kit/intent-link.tsx), a drop-in for next/link used everywhere: `prefetch={false}` until hover, keyboard focus or touch, then the default. **27 → 0 RSC requests** on a page view; clicking a sidebar link to the next page's h1: **475 → 304 ms** (hover-prefetched) |
| 5 | Live ticking cost | Meters (and ranked bars) slide a full-width fill by `transform` inside a clipping track, so the rounded end stays (a `scaleX` squashes it). Holdings tables: the name cell and the row menu are memoised on primitives (the row menu was a full Radix menu per row, re-rendered each tick). Equities, 30 s with ticks: **task 3.15 → 1.54 s, layout 0.30 → 0.02 s, script 0.66 → 0.37 s, ~693 → ~570 components per commit** (2 commits per tick) |
| 6 | Account masking "•••• 1234" vs "•• 1234" | §9.2 already holds: accounts `•• 1234`, cards `•••• 4242`. The two strings were the *same digits*: Business Checking ends 1234 and the Operations debit card was seeded with last-4 1234. The card is now ••••&nbsp;5521, so no number shows in both styles |
| 7 | Monthly analytics: streaks band; "25%" vs "25.5%" | The month grid takes the card's spare height (rows `minmax(1.25rem, 1fr)`). The KPI, the insight ("25.5% of team spend") and the list use `formatPercent` with one decimal; insight percentages and runway went through `formatPercent` / `formatNumber` instead of `toFixed` / `Math.round` |
| 8 | Phase 5 gaps | FormSheet's phone drawer title is left-aligned (shadcn centres it with a group-data variant, lesson 8.3). Palette transaction results link to `/transactions?tx=<id>`, which opens that row's detail sheet from any date (`useTransaction`); closing it drops `?tx=`. A past month in Monthly analytics shows "Insights cover the month in progress only · Back to October" instead of a silent gap |
| 9 | Bonds | Today's coupons are due, not booked: the yield tile says "None received this month · 2 due today" and Upcoming payouts' footer "$651.50 due today" (the "$0.00 received" part shows only when something was received). Investment weight is ranked bars of all ten securities (§8.1 compare categories), one hue; no 44.7% "Other" |
| 10 | Loans › Upcoming EMI band | An autopay split under the list: a meter, "On autopay $3,320.00 · 3 payments", "Paid by hand $885.00 · 2 payments", then the 30-day total — useful figures in the spare height |
| 11 | Simulator's "Oct 2043" clipped | The chart kit's X axes use `interval="preserveStartEnd"` with their even ticks too: Recharts then slides the last label inside the plot (lesson 8.2) |
| 12 | L-ZG08 (next-themes script warning) | Still does not reproduce: no console warning or error on any of the 22 routes in `next dev` (dark) and in the production smoke run. next-themes kept |
| 13 | §14.2 pass over the screenshots | Found and fixed: page header actions squeezed Budget's title into a one-word column at 768 px (the title now keeps 20rem and the actions wrap under it). Checked and left: wide tables scroll inside their card at 768–1280 with the sticky first column, as §11.6 specifies; Net worth's three small cards at 768 truncate "Total liabilities" with an ellipsis |

**Settings → General, app-wide** (orchestrator's decision):
- `lib/format.ts` now has `formatDefaults.dateFormat` beside the number `locale`, `applyFormatPreferences`, and a
  `weekday` date style. Dates: month first "Oct 31, 2026", day first "31 Oct 2026", ISO "2026-10-31" (short "10-31").
  Months keep their names in every format ("Nov 2026" on an axis). Numbers and money follow the number format
  (`1.234,50 $` in de-DE). Dates stay English whatever the number format.
- `FormatPreferencesProvider` (components/format-preferences.tsx) applies the saved formats before the app renders,
  remounts the app under a new key on a change, and invalidates the queries (selectors format some labels when they
  resolve). The server and the hydrating render use the defaults, so there is no hydration mismatch; saved formats
  take over right after hydration (one remount, only when they differ from the defaults).
- The remaining ad-hoc formatters went through it: the transactions' day headers, the heatmap tooltip, Net worth's
  week labels, the counterparties' "since" date (now formatted at render), shadcn ChartTooltip's `toLocaleString`.
- Amount fields keep a point for decimals (en-US grouping) in every number format.
- Time zone and language are saved preferences; their captions say so ("stay on New York time in this template",
  "the interface stays in English"). No RTL.

**§15 row 8 / §1**:
- **Motion**: audited — the global reduced-motion rule (transitions and animations to 0.01 ms) covers sheets, drawers
  (vaul's inline transition loses to `!important`), skeleton shimmer and spinners; charts, count-ups and live flashes
  check the media query. New test: under reduced motion a sheet's animation and a meter's transition are 1e-05 s.
- **States**: audited every ChartCard (21) — 11 had no empty state; 9 got one (account balance history, budgeted vs
  actual, adherence history, security type, maturity ladder, daily spend, asset allocation, growth rate, the
  investment performance card). Left: Net worth's hero (the book always has its 12 weeks) and the F&O sheet's intraday
  line (a sheet opens only for a held contract, which has its path). Investment weight got one with its new form.
  Tables have DataTable's own empty state; lists their EmptyState.
- **Responsive**: `tests/e2e/responsive.spec.ts` — every route (21 + the 404) in light and dark, one load each, the
  viewport stepping through 1536 / 1440 / 1280 / 1024 / 768 / 390: the document, the shell's scroller and `#main`
  have `scrollWidth <= clientWidth`.
- **Keyboard**: a Tab walk (qa script) over the shell + Transactions table (70 stops), the add-transaction sheet (25
  stops, focus stays inside) and the invoice editor (60 stops): every stop had a visible outline, ring or wrapper ring.
- **Performance**:
  - Recharts moved out of every page's first-load JS: `components/charts/cartesian.tsx` is now `next/dynamic` wrappers
    over `cartesian-charts.tsx`; the Donut's ring (`donut-ring.tsx`) and Bonds' ladder (`ladder-bars.tsx`) likewise.
    The chunk is requested as soon as a chart page's JS runs, so it arrives while the queries wait on their latency;
    until then a chart shows the ChartCard's own silhouette at the same height (the Donut keeps its legend and centre
    and only the ring waits), so nothing shifts. First-load JS (gzip, scripts the HTML references): **Finance
    643 → 510 KB, Equities 649 → 516 KB**; Settings (no charts) 477 KB.
  - `next/image`: there are no raster images — the only `<img>` are the profile photo (a data URL made by the crop
    dialog) and an optional local SVG logo, where next/image adds nothing.
- **Hydration**: no hydration warning on any route (dev console audit of all 22 routes; smoke's console check).

**Ship-readiness**:
- `README.md` for the buyer: requirements, scripts, folders, the data layer and swapping in an API, siteConfig and
  links, theming and formats, dev pages and `MERIDIAN_DEV_PAGES`, `agentRules: false`, the test hooks, known gaps.
- `LICENSE` removed and `"license"` dropped from package.json: the listing step decides the license.
- `pnpm-workspace.yaml`: the five `minimumReleaseAgeExclude` entries are gone (the versions are 2–3 days old now);
  `pnpm install --frozen-lockfile` passes ("Lockfile passes supply-chain policies (782 entries)") and leaves the file
  as it is. `allowBuilds` and `peerDependencyRules` kept.
- `/dev` pages still 404 in production unless `MERIDIAN_DEV_PAGES=1`; the README says so.
- `.gitattributes`: `docs` and `qa` are export-ignored as folders. With only the four docs files marked, `git archive
  HEAD:meridian` still wrote an empty `docs/` and the tracked `qa/README.md` (lesson 8.4).

**Tests**: `tests/e2e/phase8.spec.ts` (8: one main on every route, counterparties = payments, palette → sheet, formats
app-wide, today's coupons, the past-month note, reduced motion, intent prefetch), `tests/e2e/responsive.spec.ts` (44),
`a11y.spec.ts` +4 targets (Settings Profile / Connected accounts / Privacy and the error page: 8 tests), unit +2
(format orders and locale; the counterparty split). `overview.spec.ts`: the counterparty sheet now reads "Same days
before".

### Checks run (final state)

| Check | Result |
| --- | --- |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, 0 problems (on the way: one unused import after moving the ladder chart — fixed) |
| `pnpm build` | exit 0; 21 (app) routes `ƒ` + `/_not-found`; compiled in 8.7–23.1 s, TypeScript 13.4–31.5 s |
| `pnpm check:tokens` | "Token guard: 285 files under src/, no raw colours." |
| `pnpm check:contrast` | "204 required pairs checked, 0 below AA." |
| `pnpm install --frozen-lockfile` (without the release-age exclusions) | "Lockfile passes supply-chain policies (782 entries in 5m 36s) · Lockfile is up to date"; `pnpm-workspace.yaml` unchanged after it |
| Specs during the polish (one run each, 2 workers) | phase8 **8 passed** (47 s), responsive **44 passed** (3.3 min), a11y p8 targets **8 passed** (29 s) — all on their first run |
| **Full suite, once, on a fresh production build** | `pnpm test:unit` **63 passed** (10.3 s). `playwright test tests/e2e --workers=2`: **521 passed, 0 failed, 0 flaky in 38.3 min** — a11y 90, smoke 93, phase7-visual 56, responsive 44, shell 33, shell-visual 28, money-visual 28, investments-visual 28, kit-visual 20, phase7 19, money 16, overview 16, investments 13, overview-visual 12, kit 10, phase8 8, appearance 7. Nothing to rerun alone; nothing load-caused, though other sessions kept the CPU near 99% for much of the run |
| axe | 0 serious / critical on all 22 routes in light and dark (45 targets × 2 modes, incl. sheets, dialogs, all 7 Settings tabs, 404 and the error page) |
| Console | dev audit of the 22 routes (dark): no warning or error but the 404 page's own 404; smoke's console check clean on every route, light and dark, 1440 and 390 |
| Ports 6500–6502 after the runs | nothing listening (until the review server below) |
| `git status --short --ignored meridian` | nothing ignored under src/, tests/, scripts/ or public/ |

Measurements (qa scripts, not in the repo; production build, installed Chrome, 1440):

| What | Before | After |
| --- | --- | --- |
| RSC requests on loading Finance / Equities | 27 / 26 | 0 / 0 |
| Sidebar click → Cash flow's h1 (from Finance / Equities) | 475 / 438 ms | 304 / 265 ms |
| Equities, 30 s of ticks: task / script / layout / style | 3.15 / 0.66 / 0.30 / 0.32 s | 1.54 / 0.37 / 0.02 / 0.20 s |
| Components rendered per commit on a tick (2 commits per tick) | ~693 | ~570 |
| First-load JS, gzip (scripts in the HTML): Finance / Equities / Settings | 643 / 649 / 477 KB | 510 / 516 / 477 KB (+ Recharts 97 KB and the chart kit, fetched in parallel) |

**Time to first data, all 22 routes**, measured as in phases 4–7: production build, `next start`, installed Chrome, a
fresh context at 1440, each route rendered once before; navigation start → an h1 in #main and no busy section and no
skeleton left in it (the lazy charts' placeholders count as skeletons). The script is in qa/ (not in the repo).

| Page | First data | DOMContentLoaded / load |
| --- | --- | --- |
| Finance | 2.12 s | 0.35 / 0.57 s |
| Cash flow | 2.07 s | 0.59 / 0.59 s |
| Net worth | 2.54 s | 0.22 / 0.62 s |
| Transactions | 1.60 s | 0.31 / 0.48 s |
| Monthly analytics | 2.04 s | 0.21 / 0.56 s |
| Budget | 2.35 s | 0.32 / 0.50 s |
| Accounts | 2.34 s | 0.47 / 0.47 s |
| Cards | 1.89 s | 0.22 / 0.56 s |
| Equities | 2.32 s | 0.25 / 0.65 s |
| F&O | 1.69 s | 0.48 / 0.48 s |
| Crypto | 2.17 s | 0.65 / 0.65 s |
| Mutual funds | 2.30 s | 0.35 / 0.60 s |
| Bonds & T-Bills | 2.20 s | 0.55 / 0.56 s |
| Insurance | 2.03 s | 0.23 / 0.54 s |
| Loans & EMIs | 1.61 s | 0.48 / 0.49 s |
| Invoices | 1.65 s | 0.28 / 0.47 s |
| Invoice #5099 | 1.37 s | 0.21 / 0.54 s |
| Create invoice | 1.44 s | 0.18 / 0.46 s |
| Recurring | 1.41 s | 0.30 / 0.48 s |
| Reminders | 1.75 s | 0.17 / 0.59 s |
| Settings | 0.51 s | 0.22 / 0.51 s — settings are local, no query |
| 404 | 0.22 s | 0.19 / 0.49 s |

The machine was shared with other sessions (an UpFork build and server); repeated runs of one route varied by up to
1.6 s (Finance 1.92–3.55 s), so these are not comparable to phase 7's quieter run to the tenth. Whether the lazy
charts cost first data was checked directly: in 12 runs over Finance, Net worth, Equities and Insurance the Recharts
chunk had arrived 0.6–1.7 s before the data did (e.g. Finance: chunk 1.02 s, data 1.92 s), so first data is still
bound by the queries' simulated latency, not by the chunk.

### Clean-copy build (lesson 6.1)

After the final commit (9929efc), the committed tree was exported the way the ZIP is made — `git archive HEAD:meridian`
into `%TEMP%\meridian-clean-p8`, outside the repo:
- the export holds 336 files; `docs/` (BRIEF, PROGRESS, LESSONS, palette preview), `qa/`, `test-results/` and LICENSE
  are absent;
- `pnpm install --frozen-lockfile`: "Lockfile passes supply-chain policies · Lockfile is up to date · Done in 1m 13.6s";
- `pnpm build`: "✓ Compiled successfully in 45s", TypeScript 29.7 s, 33/33 pages, exit 0 (1m 30s in all);
- the folder was deleted afterwards.

### Departures (minor decisions)

1. **Counterparties follow the page period** (this month by default) instead of a fixed "last 30 days", so they add up
   to Payment channels' total. Their counts are derived from channel shares with a drift; the shares are seed data.
2. **Meters slide by `translateX`, not `scaleX`**: both are compositor-only; scaling a rounded fill squashes its end.
3. **Today's coupons read "due today"** rather than being booked as received: booking would need ledger rows and
   rolling the next payout, a data change for a copy problem.
4. **Bonds' investment weight is ranked bars** of all ten securities in one hue (rank, not identity).
5. **Upcoming EMIs' spare height holds an autopay split** (meter + two figures) above the 30-day total.
6. **Masking**: §9.2's two styles stay (accounts ••, cards ••••); the debit card that shared the checking account's
   last four digits got its own (5521).
7. **Formats**: months keep their names in every date format; ISO short dates are "10-31"; amount fields type with a
   point in every number format; notifications written before a format change keep their text.
8. **Monthly insights stay current-month only**, with a note and a "Back to {month}" link on past months.
9. **Monthly analytics' donut names Miscellaneous** (it was "Other" in the donut, "Miscellaneous" in the list); it
   keeps the neutral colour.
10. **Links prefetch on intent** everywhere (sidebar, breadcrumbs, cards, rows), not only in the sidebar.
11. **LICENSE removed** (orchestrator: the listing step decides). Ramin's 2026-10-26 decision makes UpFork products MIT,
    so the listing will likely put it back.

### Known gaps

- Time zone and language are saved, not applied (README). Notifications keep the text they were written with.
- Tables wider than their card scroll inside it at 768–1280 px (sticky first column, §11.6); Transactions' Amount
  column is past the fold at 1024 until scrolled.
- Nothing runs on its own date (reminders, auto-send, autopay); a reload resets the book (phase 7, README).
- The full-page screenshot helper briefly shows the icon rail's group labels at 1024 px (a capture artifact: a normal
  screenshot and the live page show the rail correctly).

### Open questions for Ramin

1. **RTL / فارسی**: build it (dir="rtl", mirrored layout, translations) or leave language as a saved preference?
2. **Time zone app-wide**: apply Settings' time zone to "today", due dates and relative dates (a broader change to the
   data clock), or keep New York?
3. **License**: the LICENSE file is gone per the orchestrator; MIT again at listing (your 2026-10-26 decision)?
4. Still open from earlier phases: default scale LG vs MD; privacy blur vs dots; persona Avery Lund; F&O 10 a page;
   RINV-1003 seeded overdue run; invoice "Sent" in info tone; interest cost = still payable; no Qty column.

### Experience notes

- **What the measurements showed**: the sidebar was not the only prefetcher — cards and rows add more; one drop-in Link
  fixed all of them. The tick's layout cost was almost entirely the meters' width transitions (0.30 → 0.02 s).
- **What the screenshots caught**: the page header squeeze at 768 px; truncated security names in a one-line ranked
  bar (→ two-line dense rows); nothing else new beyond the orchestrator's list.
- **Tooling surprises**: a `next start` on 6502 left by an earlier session kept serving while I rebuilt, so the first
  "after" bytes measurement read the old process (stale manifests, missing chunks: 268 KB). Killing it by port and
  re-measuring gave the real 510 KB. `Stop-Process` on a list where one id was already gone exited 1 but did stop the
  rest — checked by port afterwards.
- **Avoided**: rebuilding the format preferences on module state alone — formatted text already on screen and labels
  cached in query results would have stayed old; the provider remounts and refetches.
- **Cadence**: polish list to checkpoint ~2 h; the rest (README, tests, suite, docs) after it.

### Lessons recorded: 4 (`docs/LESSONS.md` 8.1–8.4)

---

## Listing — the UpFork kit (2026-10-30)

Made against the production build of 728cc5f on :6500 (no rebuild: LICENSE, LISTING and the scripts don't change the
app). Full text for Admin → New product in `LISTING.md` (export-ignored, like the three listing scripts).

### What was made

- `LICENSE`: MIT, "Copyright (c) 2026 UpFork (upfork.dev)", with the fonts (Geist, Geist Mono, Inter, IBM Plex Sans:
  OFL 1.1), Lucide (ISC) and the fictional demo data credited; README gained a "License" section that says the same.
- `scripts/listing-shots.mjs` + `scripts/listing-media.py` (adapted from Wayline's): 8 JPEGs at 2880 × 1800 in
  `../dist/meridian-media/`, 0.37–0.52 MB each: Finance overview, Cash flow (dark), Equities' live holdings,
  #5099, the prepayment simulator (dark), the customizer (Aurum), Cards (dark) and three phones. Each looked at full size.
- `scripts/listing-video.mjs` (adapted from Wayline's): `meridian-tour.mp4`, 92.1 s, 1920 × 1080 H.264
  yuv420p 30 fps, 8.06 MB; checked every 2 s and at 5 fps round its two navigations (lesson 9.4).
- `../dist/meridian-1.0.0.zip` from `git -c core.autocrlf=false -c core.eol=lf archive HEAD:meridian` at d85598e:
  827 KB, 337 files (409 entries); LICENSE and README in, docs/, qa/, LISTING.md and the listing scripts out.
  `tr -cd '\r' | wc -c` over the unzipped files: 0, and no NUL bytes. Unzipped into a scratch folder outside the repo:
  `pnpm install --frozen-lockfile` done in 59 s, `pnpm build` compiled in 26.8 s, 33/33 pages, exit 0; folder deleted.
- The first ZIP (at 9611a66) held 103 CRs, all in `src/components/charts/chart-utils.ts`: two raw NUL characters
  made git store it as binary with CRLF, which `core.eol=lf` can't touch (lesson 9.5). d85598e writes them as
  `"\u0000"` and commits the file as LF: typecheck, lint 0 problems, token guard, unit 63 passed. UpFork lesson
  L-83P9 (core.eol=lf) didn't apply here: Meridian has no text attribute, so archives with core.eol lf, crlf or unset
  were byte-identical.

### Decisions in LISTING.md for Ramin

- Kind Landing page (under Templates); new category Templates → By industry → Finance with tag `fintech` (`finance` is
  already Mobile's "Finance & Payments" tag, lesson 9.2); URL name `nextjs-finance-dashboard-template` (free on
  2026-10-30); Plan Free, MIT; demo proposed at meridian.upfork.dev, not deployed.
- The picture to leave out: `07-cards-dark.jpg` (the video ends on Cards in dark).

### Found while shooting, fixed in 398da7e

- KPI tiles (`components/kit/stat-card.tsx`): the text column keeps its words' width and gives way first; the chart
  shortens after. Fixes "this month" under the Current value sparkline on Equities, Crypto and Mutual funds at
  1280–1440 px, and "vs September" touching Finance's Payment volume chart at 1280 (lesson 9.6).
- Chart cards (`components/charts/chart-card.tsx`): from 640 px the title and actions wrap in their own column, so the
  "…" menu stays on the title's row; only Sectorial distribution at 1280/1440 changed (lesson 9.7).
- Footer (`components/shell/app-footer.tsx`): its links keep room for the scroll-to-top button wherever the row
  reaches the panel's edge (lesson 9.8). Two tests (investments.spec, shell.spec) fail on the old build and pass now.
- Picture 03 retaken (its footer shows the links' new place); the other seven and the tour video show no fixed spot.
- Checks: typecheck, lint 0 problems, token guard, contrast 204 pairs, unit 63 passed; investments, investments-visual,
  shell, shell-visual, overview, responsive, smoke and a11y: 347 passed on a fresh build (the first run stalled on a
  saturated CPU after a reboot; the 199 it left re-ran green with 3 workers). ZIP remade from the repo root (lesson
  9.10): 828,529 bytes, 337 files, CR 0, NUL 0; unzipped outside the repo, frozen install 61 s, build 33/33, exit 0.

### Lessons recorded: 10 (`docs/LESSONS.md` 9.1–9.10)

---

## §17 Final acceptance checklist

**Shell**

- [x] entity switcher (phase 2)
- [x] search/⌘K (phase 2)
- [x] grouped nav with badges (phase 2)
- [x] collapsible groups (phase 2)
- [x] icon rail (phase 2)
- [x] resources (incl. Landing page link) (phase 2)
- [x] user card (phase 2)
- [x] breadcrumb (phase 2)
- [x] period picker (phase 2)
- [x] privacy toggle (phase 2)
- [x] Ask Meridian (phase 2)
- [x] notifications (All/Approvals/Alerts with approve/decline) (phase 2)
- [x] theme toggle (phase 2)
- [x] theme customizer (preset, font, mode, layout, scale, density, sidebar) (phase 2)
- [x] avatar menu (phase 2)
- [x] footer (phase 2)
- [x] scroll-to-top (phase 2)

**Pages (22)**

- [x] Finance (phase 4)
- [x] Cash flow (phase 4)
- [x] Net worth (phase 4)
- [x] Transactions (+ add sheet, detail sheet) (phase 5)
- [x] Monthly analytics (phase 5)
- [x] Budget (phase 5)
- [x] Accounts (+ add dialog, detail sheet) (phase 5)
- [x] Cards (phase 5)
- [x] Equities (phase 6)
- [x] F&O (phase 6)
- [x] Crypto (phase 6)
- [x] Mutual funds (phase 6)
- [x] Bonds & T-Bills (phase 6)
- [x] Insurance premiums (phase 7)
- [x] Loans & EMIs (+ simulator) (phase 7)
- [x] Invoices (phase 7)
- [x] Invoice detail (phase 7)
- [x] Create invoice (phase 7)
- [x] Recurring invoices (phase 7)
- [x] Invoice reminders (phase 7)
- [x] Settings (7 tabs) (phase 7)
- [x] 404/error/loading (phase 7)

**Defects** (screenshots in `qa/`, local and gitignored; the phase 8 suite re-shot them)

- [x] D1–D32 each verified fixed:
  - D1, D2 (finance widgets re-framed; payment channels with real counts and units), D3 (profit = income − expense),
    D4 (named series, legend, total tooltip): `page-finance-light-1440.png`.
  - D5 (compact ticks, measured axis), D6 (expense delta by intent), D7 (compact goal card), D8 (bills soonest first):
    `page-cash-flow-light-1440.png`.
  - D9 (W1–W12), D10 (holdings largest first), D11 (growth bars around zero), D12 (slots): `page-net-worth-light-1440.png`.
  - D12, D13 (trend bars from $0), D14 (fluid heatmap with legend): `page-monthly-analytics-light-1440.png`.
  - D15 (budget step line), D16 (content-height bills card): `page-budget-light-1440.png`.
  - D17 (newest first, sortable), D28: `page-transactions-light-1440.png`.
  - D18 (Pupcoin $0.0000121), D19 (one invested figure), D30 (no radar): `page-crypto-light-1440.png`,
    `page-equities-light-1440.png`.
  - D20 (compact rows), D21 (expiry tone only within 2 days, semantic P&L): `page-fno-light-1440.png`.
  - D22 (AAA → BB on the ordinal ramp): `page-bonds-light-1440.png`.
  - D23 (Scholar Mutual 95% · $2.3K left): `page-emis-light-1440.png`.
  - D24 (one date format), D25 ("Credit $78.00"), D28: `page-invoices-light-1440.png`.
  - D26 ("Tax (15%)" $468.00): `page-invoice-5099-light-1440.png`.
  - D27 (relative next runs, "Overdue run"), D28: `page-recurring-light-1440.png`, `page-reminders-light-1440.png`.
  - D29 (finance notifications): `shell-notifications-light-1440.png`.
  - D31 (product footer, no Buy Now): `shell-shell-light-1440.png` and every smoke shot.
  - D32 (PageHeader everywhere): every smoke shot `{route}-{mode}-{width}.png`; smoke asserts the h1 on every route.

**Quality**

- [x] typecheck — `pnpm typecheck` exit 0 (phase 8)
- [x] lint — 0 problems (phase 8)
- [x] build — exit 0, and again from a clean `git archive` copy (phase 8, see "Clean-copy build")
- [x] smoke (light/dark × desktop/mobile) — 93 passed in the full run (phase 8)
- [x] axe 0 serious — 0 serious / critical on all 22 routes, light and dark: 90 tests passed (phase 8)
- [x] token grep guard — 285 files, no raw colours (phase 8)
- [x] reduced motion — global rule + per-component checks audited; phase8.spec checks a sheet and a meter (phase 8)
- [x] keyboard focus visible — Tab walk over shell, table, sheet and invoice editor: every stop visibly focused (phase 8)
- [x] AA contrast — 204 token pairs, 0 below AA; axe colour-contrast clean on every route (phase 8)
- [x] responsive 1536 / 1440 / 1280 / 1024 / 768 / 390, no horizontal page scroll — responsive.spec 44 passed (phase 8)

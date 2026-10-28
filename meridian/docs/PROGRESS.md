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

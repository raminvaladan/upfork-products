# Meridian

An enterprise finance dashboard template for Next.js and shadcn/ui. It covers cash flow, net worth, transactions,
budgets, accounts and cards, five kinds of investments, insurance and loans, and a full invoicing suite: 22 screens,
each designed in light and dark. Every name, company and figure in it is invented mock data, computed from one seeded
book so that the KPIs, charts and tables agree.

## Requirements

- Node.js 22 or newer
- pnpm 12 (the lockfile and `pnpm-workspace.yaml`, which holds the build and peer settings, were written with 12.8)
- For the tests: Google Chrome installed (Playwright drives your Chrome; it downloads no browser of its own)

## Install and run

```bash
pnpm install
pnpm dev          # http://localhost:6501
```

Production:

```bash
pnpm build
pnpm start        # http://localhost:6500
```

`pnpm start:lan` serves the build on `0.0.0.0:6500`, so a phone on the same network can open it.

## Scripts

| Script | What it does |
| --- | --- |
| `pnpm dev` | Development server on port 6501 |
| `pnpm build` | Production build |
| `pnpm start` / `pnpm start:lan` | Serve the build on port 6500 (localhost / every interface) |
| `pnpm start:test` | Serve the build on port 6502 (what the tests use) |
| `pnpm typecheck` | TypeScript, strict |
| `pnpm lint` | ESLint (Next.js rules and the Tailwind CSS plugin) |
| `pnpm check:tokens` | Fails on a hex, `oklch()` or Tailwind palette colour anywhere in `src/`: components use design tokens only |
| `pnpm check:contrast` | Checks 204 text and background token pairs, in every preset and mode, against WCAG 2.2 AA |
| `pnpm test` | Every Playwright test, against a production build on port 6502 (run `pnpm build` first) |
| `pnpm test:smoke` / `pnpm test:a11y` | Every route in light and dark at 1440 and 390 px / axe on every route |
| `pnpm test:unit` | The data layer's invariants and the formatters |

## Folder structure

| Path | Contents |
| --- | --- |
| `src/app/(app)/` | Every screen, inside the app shell (sidebar, header, footer). Each route has a `loading.tsx` |
| `src/app/dev/` | The design-token page and the component kit (see "Dev pages") |
| `src/components/ui/` | shadcn/ui primitives (style new-york). Edits for Meridian are marked `Meridian:` |
| `src/components/shell/` | Sidebar, header, command palette, notifications, Ask Meridian, theme customizer |
| `src/components/kit/` | Page header, stat cards, money, deltas, status badges, list rows, meters, inputs, states |
| `src/components/charts/` | The chart kit on Recharts (loaded in its own chunk), ranked bars, heatmap, sparklines |
| `src/components/data-table/` | The one data table (TanStack Table): sorting, facets, views, selection, export |
| `src/features/<domain>/` | Each page's widgets and sheets |
| `src/lib/` | `site-config.ts`, `format.ts` (every number and date), `status.ts`, `appearance.ts`, settings |
| `src/lib/data/` | The mock data layer (below) |
| `src/lib/queries/` | TanStack Query hooks the pages read from |
| `src/types/` | Domain types |
| `tests/unit/`, `tests/e2e/` | Unit tests and Playwright tests |
| `scripts/` | The token guard and the contrast check |

## The data layer

Everything on screen comes from one in-memory book per entity (Holdings, Europe, Capital):

- `src/lib/data/build/*` generate it from a fixed seed, with dates relative to today, so nothing is ever dated in a
  past year. `src/lib/data/workspace.ts` assembles and caches the book (`getEntityData(entityId)`).
- `src/lib/data/selectors/*` derive every KPI from the records: totals, profit = income − expense, budget use, invoice
  balances, net worth, loan schedules. No figure is typed in by hand.
- `src/lib/data/store.ts` exports `dataActions`: every change the UI makes (add a transaction, freeze a card, pay an
  EMI, send an invoice, trade a holding…). Each one updates the book, returns an undo, and invalidates the queries.
  Payments are booked as transactions, so balances, cash flow and net worth move with them.
- `src/lib/queries/*` are the hooks the pages use (`useTransactions()`, `useLoansPage()`…). They answer after a
  simulated 250–600 ms, so the loading skeletons are real.

To use a real API, replace `fetchFromBook` in `src/lib/queries/client.tsx` with a fetch to your backend and point each
`dataActions` call at a mutation. The hooks, query keys and pages stay as they are.

Environment variables for the demo:

| Variable | Effect |
| --- | --- |
| `NEXT_PUBLIC_DEMO_TODAY=2026-10-28` | Freezes "today" (stable screenshots) |
| `NEXT_PUBLIC_DEMO_FAST=1` | Queries answer at once, without the simulated latency |
| `NEXT_PUBLIC_LANDING_URL`, `NEXT_PUBLIC_DOCS_URL`, `NEXT_PUBLIC_TERMS_URL`, `NEXT_PUBLIC_SUPPORT_URL` | The links in `siteConfig.links` |

## Product name and links

`src/lib/site-config.ts` holds the product's name, description, version, the demo e-mail domain (`meridian.example`,
reserved so no demo address can reach a real inbox) and `siteConfig.links`: the sidebar's Landing page and
Documentation resources, the footer's Terms and Support. Rename the product there and every wordmark, page title,
invoice and e-mail follows.

## Theming

- **Tokens**: `src/app/globals.css` defines every colour, radius, type size and motion duration as CSS variables, for
  light and dark, and maps them to Tailwind utilities (`bg-card`, `text-positive-text`, `text-kpi`, `p-card`…).
  Components use only these; `pnpm check:tokens` keeps it that way.
- **Presets**: Meridian (sapphire), Midnight, Graphite and Aurum, each a `[data-preset]` block in `globals.css`. Add
  one there and to `presets` in `src/lib/appearance.ts`.
- **Theme customizer** (the palette icon in the header, or Settings → Appearance): preset, font (Geist, Inter, IBM
  Plex Sans), mode, content width, scale, density and sidebar. The choice is saved in a cookie, so the server renders
  it and the page never flashes.
- **Formats**: `src/lib/format.ts` formats every amount, number, percentage and date. Settings → General's date format
  (month first, day first, ISO) and number format (1,234.56 · 1.234,56 · 1 234,56) apply app-wide through it. Months
  keep their names in every format, and amount fields take a point for decimals.

## Dev pages

`/dev/tokens` (every token, chip, delta and the chart palette) and `/dev/kit` (every component and chart preset on
live data) are for building with the kit. `pnpm dev` serves them; a production build answers 404 there unless the
server runs with `MERIDIAN_DEV_PAGES=1`. Delete `src/app/dev/` if you don't want them in your project.

## Next.js configuration

`next.config.ts` sets `agentRules: false`. Next.js 16.4 otherwise writes an `AGENTS.md` (instructions for AI coding
agents) into the project root every time `next dev` starts; the template doesn't ship one. Remove the line if you want
that file.

## Test hooks

- `window.__meridianFreezeQuotes = true` before a page loads stops the investment pages' live quotes (screenshots and
  tests); `window.__meridianQuotes.tick()` then moves them one step.
- `window.__meridianFailRender = 1` makes the Settings page throw after it mounts, to show the error page.
- `?print=1` on an invoice (`/invoices/view/5099?print=1`) opens the print dialog: "Download PDF" is the browser's
  Save as PDF.

## Known gaps

- **Saved, not applied**: Settings → General's time zone and language. Dates and "today" follow New York time, and
  the interface is in English, left to right. Wire them into `src/lib/format.ts` and add translations (and RTL
  styles for فارسی) to use them.
- **Nothing runs on its own date**: reminder rules, invoice auto-send and autopay are stored and shown, but nothing
  sends or pays when a date passes. A backend job would.
- **A reload resets the book**: data changes live in memory. Settings, the theme and the invoice draft are kept in
  the browser (localStorage, a cookie).
- Entities keep their own base currencies: there is no FX conversion.
- Notifications written before a number-format change keep their old text.

## License

MIT, Copyright (c) 2026 UpFork (upfork.dev): see `LICENSE`. The bundled fonts (Geist, Geist Mono, Inter, IBM Plex
Sans) are under the SIL Open Font License 1.1, the Lucide icons under ISC, and every other package keeps its own
licence. All names, logos and figures in the demo data are invented.

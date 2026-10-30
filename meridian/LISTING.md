# Meridian on UpFork

What goes into Admin → New product for Meridian, and where its files come from.

Meridian is a whole application (22 screens on one mock data layer, three entities, live prices), not a component, so
like Wayline, Sofreh and Wisp it's delivered as a download with pictures and, if you want one, a live demo on its own
address.

| Field | Value |
| --- | --- |
| Kind | Landing page (the kind under Templates, as for Wayline, Sofreh and Wisp). The live menu on 2026-10-30 has Components, Templates (Landing pages), Full-stack projects, Mobile and Desktop software (Scripts exists in the code, not in the menu); Meridian has no backend of its own, so it isn't a full-stack project |
| Title | Meridian — Finance Dashboard Template for Next.js & shadcn/ui (Cash Flow, Live Investments, Invoicing) (102 of 120) |
| URL name | `nextjs-finance-dashboard-template` (free: `https://upfork.dev/products/nextjs-finance-dashboard-template` answered 404 on 2026-10-30) |
| Summary | An enterprise finance dashboard for Next.js and shadcn/ui: cash flow, net worth, transactions, budgets, accounts and cards, five investment pages with live prices, insurance, loans with a prepayment simulator and a full invoicing suite. 22 screens in light and dark. (266 of 280) |
| Categories | Templates → By industry → **Finance** (new; add it in Admin → Categories first: label `Finance`, tag `fintech`, group `By industry`, intro below) |
| Tags | finance-dashboard, admin-dashboard, cash-flow, invoicing, investments, budgeting, nextjs, shadcn (8, the most the form takes; the Finance category adds `fintech`) |
| License | MIT (the ZIP's `LICENSE` says the same, and credits the fonts and icons) |
| Plan | Free (your 2026-10-26 decision: every UpFork product free and MIT) |
| Demo URL | proposed https://meridian.upfork.dev (not deployed, Ramin's call). If you deploy it, build with `NEXT_PUBLIC_LANDING_URL=https://upfork.dev/products/nextjs-finance-dashboard-template` so the sidebar's "Landing page" leads back to the listing |
| Screenshots & videos | the cover video `meridian-cover-light.mp4` first (it is the listing's cover), then 7 of the 8 pictures in `../dist/meridian-media/`: 01–06 and 08 (leave out `07-cards-dark.jpg`; the site holds 8 items in all). The older dark-mixed tour `meridian-tour.mp4` stays in the folder as a spare and isn't listed |
| Extra downloads | release 1.0.0: `../dist/meridian-1.0.0.zip` |

**Why the tag is `fintech`, not `finance`.** The site's own menu already has `finance` (Mobile → Screens by app type →
Finance & Payments, `frontend/src/lib/categories.ts`), and Admin → Categories leaves out a category whose tag the menu
already has. Templates → By industry today holds Real estate, Restaurants and Logistics; nothing there fits a finance
dashboard.

Intro for the new category (Admin → Categories, shown on /tags/fintech and in search results; 200 of 300):

> Finance for React and Tailwind CSS: finance and fintech dashboards, cash-flow and net-worth views, investment
> portfolios with live prices, budgeting, loan calculators and whole invoicing back offices.

## Video and pictures

`../dist/meridian-media/meridian-cover-light.mp4`, the cover: 72 s, 1920 × 1080 H.264 (yuv420p, 30 fps), 7.4 MB, made
by `scripts/listing-video.mjs --cover` from the production build of 52f410f (`MERIDIAN_URL=http://localhost:6500 node
scripts/listing-video.mjs --cover`). Light mode and the Meridian preset all the way: the title card, Finance overview
(12M and YTD), Cash flow by week and month, Equities with its KPIs and then its holdings ticking, Net worth over a
year, Budget, invoice #5099, Loans & EMIs with the prepayment simulator, Ctrl K to Transactions, and the light end card
("Free and MIT-licensed on upfork.dev"). The script watches the app while recording and printed "no skeleton, no
Refreshing…"; the frames were checked every second.

Spare, not listed: `../dist/meridian-media/meridian-tour.mp4`, a 90 s tour, 1920 × 1080 H.264 (yuv420p, 30 fps), 8.3 MB
(re-recorded with the cover: the first take showed "Refreshing…" for about half a second on Finance), made by
`scripts/listing-video.mjs` from the production build (`MERIDIAN_URL=http://localhost:6500 node
scripts/listing-video.mjs`): a title card, Finance overview (12M and YTD), Cash flow by week and month, Equities'
holdings with prices ticking, the invoice list and invoice #5099, Loans & EMIs with the prepayment simulator, the
command palette (Ctrl K → Budget), the four presets in the customizer, dark mode, Net worth over a year, Cards, and an
end card ("Free and MIT-licensed on upfork.dev"). Loads happen behind a cover and are cut out, and each toggle is
clicked once off the record first, so no skeleton or "Refreshing…" appears on camera.

2880 × 1800 (16:10), made by `scripts/listing-shots.mjs` from the production build
(`MERIDIAN_URL=http://localhost:6500 node scripts/listing-shots.mjs`) and `python scripts/listing-media.py`. The shots
script scrolls each page so that no edge of the picture slices a line of text or a control:

1. `01-finance-overview.jpg` — Finance overview: AI insights, the KPIs, revenue by stream and the report summary
2. `02-cash-flow-dark.jpg` — Cash flow in dark mode: the 12-month chart, income and expense, savings goal, top sources
   and upcoming bills
3. `03-equities-live-prices.jpg` — Equities' holdings table, prices and day returns live (delayed 15 min)
4. `04-invoice-5099.jpg` — Invoice #5099: the invoice, amount due, activity and client
5. `05-loan-prepayment-simulator-dark.jpg` — the prepayment simulator in dark mode: interest and time saved, and the
   balance with and without the extra
6. `06-theme-customizer.jpg` — the customizer on Net worth with the Aurum preset picked
7. `07-cards-dark.jpg` — Cards in dark mode: credit utilisation and the cards with their limits and statements
8. `08-on-phones.jpg` — Finance overview, Equities (live, in dark) and invoice #5099 on three phones

## The ZIP

`meridian-1.0.0.zip` is `git archive` of the committed folder, run from the repo root (`git -c core.autocrlf=false
-c core.eol=lf archive --format=zip --prefix=meridian/ -o dist/meridian-1.0.0.zip HEAD:meridian`; run inside
`meridian/` the same command archives nothing, lesson 9.10): no `node_modules` or `.next`, and
`.gitattributes` keeps this file, `docs/`, `qa/` and the three listing scripts out. Every file in it is LF: `tr -cd
'\r' | wc -c` over the unzipped files gives 0 (it gave 103 before `chart-utils.ts` lost its two raw NUL characters,
lesson 9.5). The buyer runs `pnpm install` and `pnpm dev` (Node.js 22, pnpm 12). A demo would be built from this same
ZIP (`pnpm install --frozen-lockfile && pnpm build`).

## Departures from the brief, for you to check

The build log (`docs/PROGRESS.md`) lists every departure per phase; these are the ones a buyer or you would notice.

1. **Figures are derived, not the brief's samples.** One seeded ledger per entity feeds every KPI, so the numbers agree
   across screens but differ from the brief's mock-ups: revenue this month is cash income ($34.6K, +12.2%), F&O total
   invested $1.3M (brief $21.36M), interest cost is the interest still payable ($205.8K, brief $267.7K lifetime).
2. **What ticks.** Equities, F&O and crypto move every 3 s (60% of symbols per tick, within ±3% of the open). Mutual
   funds and bonds don't: they price once a day. Net worth follows the last prices seen but doesn't tick itself.
3. **Settings → General** applies the date and number formats app-wide; the time zone and language are saved but not
   applied, and فارسی doesn't switch to right-to-left (the template has no RTL styles). Still your open question.
4. **Invented names everywhere** (house rule): the persona is Avery Lund (brief: Alex Morgan), and banks, card networks
   (Arcus, Corda, Lumio, Tessera), insurers, lenders, securities, coins, funds and benchmarks ("Northstar 500" for the
   brief's real indices) are all made up, with monogram logos.
5. **Invoices**: lines are Item · Description · Hours · Rate (no Qty, so totals = hours × rate); an invoice's "Sent" is
   blue (info), not green; RINV-1003 is seeded as an overdue recurring run so that state shows.
6. **PDF is the browser's print**: "Download PDF" and Export → PDF report open the print dialog; no PDF library.
7. **Entities keep their own currency** (Holdings and Capital in USD, Europe in EUR); there is no FX conversion.
8. **The demo resets on reload**: data lives in memory (settings, theme and the invoice draft are kept in the browser),
   and nothing runs on its own date (reminders, auto-send, autopay are stored and shown).
9. **Still open from the build**: default scale LG (16 px) rather than MD; privacy mode blurs amounts in place rather
   than swapping in dots; F&O shows 10 positions a page.
10. **The functional scope comes from a reference template** named in the brief; none of its name, copy, logo or
    colours are in Meridian (checked: the name appears nowhere in `src/`).

## Found while shooting (fixed in 398da7e, in the ZIP)

- **"Current value" on Equities, Crypto and Mutual funds, at 1280–1440 px**: "this month" ran under the sparkline.
  The KPI tile (`src/components/kit/stat-card.tsx`) now keeps its comparison's words whole and shortens the chart
  instead (140 px at 1440, 100 at 1280, the full 160 from 1920 and on tablets). The same fix gives Finance's
  "vs September" its gap from the Payment volume chart at 1280.
- **Equities' "Sectorial distribution"**: its "…" menu wrapped under the description at 1280 and 1440 px (at 1× as
  well as 2×). Every chart card (`src/components/charts/chart-card.tsx`) now keeps the menu on the title's row; when
  the card is narrow the Bars/Donut switch moves under the description instead. No other card's header moved.
- **The scroll-to-top button at the end of a page** sat over the footer's "Support" link. The footer's links
  (`src/components/shell/app-footer.tsx`) now keep room for it wherever the footer reaches the panel's edge, so at a
  page's end it sits after "Support" like one more link. At 1920 px (Compact) and on phones nothing moved.
- **Media**: `03-equities-live-prices.jpg` was retaken (its footer shows the links' new place); the other seven
  pictures and the tour video show none of these spots and are unchanged. The cover video was recorded after the
  fix, so its Equities scene shows the "Current value" card as it is now.

## Description

```markdown
Meridian is a finance dashboard you can ship: the back office of a company's finance team — cash, investments, obligations and invoicing — finished in light and dark. Every name, company and figure in it is invented, and all of it comes from one seeded ledger per entity, with dates around today, so every KPI, chart and table agrees with every other.

## Overview

- **Finance overview:** insights with a "Why?" behind each, revenue, net profit, transactions and payment volume, revenue by stream, and a year-to-date report summary.
- **Cash flow:** inflow, outflow, net and runway; the cash-flow chart by week, month or year; a savings goal; top sources; upcoming bills you can pay or schedule.
- **Net worth:** assets minus liabilities across every entity, over 12 weeks to all time, with allocation, top holdings and liabilities.

## Money

- **Transactions:** a table with saved views (pending and flagged included), filters, columns, CSV export and an add-transaction sheet.
- **Monthly analytics and Budget:** team spend by category, trends, streaks and a heatmap; budgets with limits you edit inline and spend projected to month-end.
- **Accounts and Cards:** balances by institution, and cards with limits, statements, freeze, reveal and utilisation.

## Investments

- **Equities, F&O and crypto with live prices:** quotes tick every 3 seconds with a soft flash, through positions, P&L and net worth.
- **Mutual funds and bonds & T-bills:** NAVs, SIPs, XIRR, coupons, a maturity ladder and ratings.
- Performance against benchmarks, sector and geography breakdowns, dividends, gainers, losers and watchlists; buy, sell, redeem and square off book real ledger entries.

## Obligations and invoicing

- **Insurance premiums** with renewals and policy documents; **Loans & EMIs** with payoff progress, upcoming instalments, autopay and a **prepayment simulator** (interest and time saved, one-time or monthly).
- **Invoices:** a list with balances, a detail page with activity and payments, a create form with live totals and validation, recurring schedules (MRR) and reminder rules. Print or save any invoice as PDF.

## Built for a finance team

- A command palette (Ctrl K) for every page, action, invoice and holding; `g` and a letter to jump; `?` for every shortcut.
- Three entities with their own books and currencies, a global period filter, privacy mode that blurs every amount, notifications with approvals, and "Ask Meridian", an assistant panel whose prepared answers are computed from the entity's data (no AI service needed; wire in your own).
- Settings in seven tabs: profile, general (date and number formats applied app-wide), security, notifications, appearance and more.

## Built right

- Next.js 16 (App Router), React 19, Tailwind CSS 4, shadcn/ui (new-york, Radix), Recharts, TanStack Table and TanStack Query.
- One data layer: selectors derive every KPI from the records, and every change goes through one set of actions with Undo. Swap one function to point the hooks at your API.
- Themes: light and dark, 4 presets, 3 fonts, scale, density, content width and an icon-rail sidebar, saved in a cookie so the first paint is right. Components use design tokens only, and a check holds 204 text and background pairs to WCAG 2.2 AA in every preset and mode.
- Tested: 63 unit tests and 521 Playwright tests, including every route in light and dark at desktop and phone widths, and axe on every route.

## What's included

- The whole app in TypeScript: 22 screens plus 404, error and loading states, and a component kit and token page for building more
- The mock data layer: three entities, a seeded ledger, selectors and actions
- A buyer README covering setup, the data layer, theming and the known gaps
- The tests

## Stack and requirements

- Node.js 22 or newer and pnpm; `pnpm install` and `pnpm dev`
- Next.js 16, React 19, Tailwind CSS 4, shadcn/ui (Radix), Recharts, TanStack Table and Query, nuqs, react-hook-form and zod, motion, cmdk, sonner
```

# Meridian — Enterprise Finance Dashboard
## Full redesign & rebuild brief for Claude Code

> **How to use this file:** give it to Claude Code as-is (e.g. save it as `docs/BRIEF.md` in an empty folder and say *"Read docs/BRIEF.md end-to-end and build it phase by phase."*). It is self-contained: every page, every widget, every color token, every rule. When anything in your own judgment conflicts with this brief, **this brief wins** — especially the color rules in §5–§7.

---

## 0. Mission

You are a senior product designer + staff front-end engineer. Build **Meridian**, a premium, enterprise-grade finance management dashboard, as a fresh Next.js codebase.

The functional scope (every page and every widget) comes from an existing reference template (a shadcn "finance tracker" app called *Finora*). That reference is **functionally complete but visually weak**: a monochrome emerald-green palette, colors that carry no meaning, dated card patterns, inconsistent layouts and a long list of data/UX bugs. Your job is a **total renovation**, not a re-skin:

1. **Keep 100% of the scope** — all 22 screens and every item listed in §12 (nothing silently dropped).
2. **Replace the visual language entirely** with the *Meridian Design System* (§5–§9): an ink-neutral, sapphire-and-gold enterprise palette where color always means something.
3. **Re-compose every layout** so it does not look like the reference. The same information, better hierarchy.
4. **Fix every defect** found in the audit (§2.3).
5. **Ship enterprise touches** a 2026 finance platform is expected to have (command palette, multi-entity switcher, global period filter, privacy mode, approvals, AI insights, CSV export, keyboard shortcuts, skeleton states, dark mode that is designed, not inverted).

The target buyer is a **large finance organisation** (CFO office, treasury, wealth teams). The feel to aim for: *calm, precise, expensive.* Think the restraint of Linear, the data clarity of Stripe Dashboard, the trust signals of a private bank — never a crypto-casino or a generic admin template.

> **Product name:** use `siteConfig.name = "Meridian"` everywhere (logo wordmark, `<title>`, invoices, emails). It must be a single constant so it can be renamed in one line. Do **not** reuse the reference template's brand name, logo, copy, footer links or "Buy Now" marketing.

---

## 1. Definition of done (read before writing code)

The work is done only when **all** of these are true:

- [ ] All routes in §12 exist, render without console errors, and contain every listed item.
- [ ] `pnpm typecheck`, `pnpm lint`, `pnpm build` pass with zero errors.
- [ ] No hard-coded hex/oklch colors inside components — only design tokens (Tailwind classes or `var(--token)`).
- [ ] Light **and** dark mode both reviewed screen-by-screen (screenshots in `qa/`), WCAG 2.2 AA text contrast everywhere.
- [ ] Every chart follows §8 (palette slots, legend, tooltip, table view, empty/loading state).
- [ ] Every number goes through the formatting utilities in §9 (no ad-hoc `toFixed`).
- [ ] Every status is a labeled chip with an icon (§9.4) — never color-only, never icon-only.
- [ ] Mock data reconciles (KPIs are computed from records, never typed separately) — §13.
- [ ] Responsive at 1536 / 1440 / 1280 / 1024 / 768 / 390 px with no horizontal page scroll.
- [ ] `prefers-reduced-motion` respected; keyboard navigation and visible focus on every interactive element.
- [ ] Playwright smoke test + axe check pass (§14).

---

## 2. Context: what the reference has, and what is wrong with it

### 2.1 Reference information architecture (all of it must exist in Meridian)

| Group (reference) | Screens |
|---|---|
| Dashboard | Finance · Cash Flow · Net Worth |
| Pages | Landing Page (external link) |
| Payments | Transactions |
| Money management & behaviour | Monthly Analytics · Budget |
| Accounts & card management | Accounts · Cards |
| Investments | Equities · F&O · Crypto · Mutual Funds · Bonds & Treasury Bills |
| Insurance premiums & EMIs | Insurance Premiums · EMIs |
| Invoicing | Invoice List · View Invoice · Create Invoice · Recurring Invoices · Invoice Reminders |
| (header/avatar) | Settings (6 tabs) |

Global chrome in the reference: collapsible sidebar, search/command palette, notifications dropdown (Inbox/General tabs), light/dark toggle, settings shortcut, theme customizer (preset, font, color mode, content layout compact/full, scale SM/MD/LG), avatar menu (My Accounts, Settings, My Cards, Monthly Analytics, Sign out), footer, scroll-to-top button.

### 2.2 Why the reference looks cheap and dated (design diagnosis)

1. **One hue for everything.** Brand, buttons, active nav, chart series 1–5, KPI icons, badges, progress bars and "positive" are all the same emerald green family (`--chart-1..5` are five tints of one green). Result: charts with 3–5 series are unreadable, and nothing stands out because everything is emphasised.
2. **Brand color collides with financial meaning.** Because the brand is green, green no longer means "gain". Example: *Expense this month −8.4%* renders in brand green; negative growth-rate bars render in *darker green*; F&O gains render in a neon green that fights the brand green.
3. **No color budget.** Large solid green blocks (full-width "View Report" button, solid pagination, solid green "Buy Now") scream; meanwhile key numbers sit in plain grey.
4. **Dated patterns.** 2×2 KPI grids with hairline dividers and icons on alternating sides, skeuomorphic credit-card art, giant centered radial gauge with empty space, radar charts for part-to-whole data, icon-only status cells (play/pause/stop, check/clock/warning), IBM Plex at uniform weights, low-information card headers ("Menu" kebab everywhere).
5. **Inconsistent page anatomy.** Some pages have a title + description + primary action (Budget, Accounts, Cards, Insurance, EMIs, Monthly Analytics); others start directly with KPIs and no title (Transactions, all Investments, all Invoicing, Finance).
6. **Dark mode is an afterthought.** Soft badges become illegible (green text on green-black), the Impression line nearly disappears, chart tints lose separation.

### 2.3 Defects to fix (each must be verifiably fixed)

| # | Screen | Defect | Required fix |
|---|---|---|---|
| D1 | Finance | Off-domain e-commerce widgets (Total Orders, Impressions, Visitors by device, Top Products, user/role/plan table) | Keep each widget's *structure*, re-frame its content for finance (mapping in §12.1). |
| D2 | Finance | "Total visitors" device split shows nonsense values (23.8, 13.604, 47.146) | Real, reconciled values with units. |
| D3 | Finance | Report card: Total Profit ($48.5K) > Total Income ($38.4K) | Enforce `profit = income − expense` in data. |
| D4 | Finance | Yearly stacked chart has no legend and unnamed series | Named series + legend + tooltip with total. |
| D5 | Cash Flow | Y-axis tick labels clipped ("1800" → "800") | Compact tick formatter (`$1.8K`) + measured axis width. |
| D6 | Cash Flow | *Expense −8.4%* colored as "good" by sign, not by meaning | Delta color by **intent** (§9.3). |
| D7 | Cash Flow | Savings-goal gauge is a 250px ring centered in a full-width card ("+68% vs last month" is meaningless) | Compact goal card (§12.2). |
| D8 | Cash Flow | Upcoming bills unsorted (3, 6, 4, 9, 12 days) | Sort ascending by due date. |
| D9 | Net Worth | 12-week chart: line stops at W9, W11 label missing | 12 complete points W1–W12. |
| D10 | Net Worth | Top Holdings not sorted ($132K before $469K) | Sort descending by value. |
| D11 | Net Worth | Negative growth bars in dark green | Polarity colors (§8.5) + zero baseline. |
| D12 | Many | Donuts/stacks in 5 tints of green (indistinguishable) | Categorical slots (§8.2). |
| D13 | Monthly Analytics | Spend-trend bars render as flat slivers | Correct domain (`[0, 'auto']` with nice ticks), min bar height 2px. |
| D14 | Monthly Analytics | Daily-spend heatmap needs horizontal scroll | Fluid grid that fits the card at ≥1024px; legend added. |
| D15 | Budget | "Budget Adherence History — spend vs budget" plots only spend | Add budget series (step line, same axis). |
| D16 | Budget | Upcoming Bills card is 80% empty with one row | Content-height card + designed empty/low-count state. |
| D17 | Transactions | Rows not sorted by date | Default sort `date desc`, sortable columns. |
| D18 | Crypto | SHIB avg price shows `$0.00` | Adaptive precision for sub-cent prices (§9.1). |
| D19 | Crypto | Chart "Invested $60.7K" ≠ KPI "Invested $72.59K" | Single source of truth. |
| D20 | F&O | Small two-column tables overflow with horizontal scrollbars | Compact list rows inside half-width cards. |
| D21 | F&O | Every expiry date is red; P&L in neon green | Expiry colored only when ≤2 days away; P&L in semantic tokens. |
| D22 | Bonds | Rating legend ordered AAA, AA, **BB, BBB** and colored as unrelated categories | Ordered AAA → AA → A → BBB → BB, ordinal ramp (§8.3). |
| D23 | EMIs | "Sallie Mae 97% · $0 left" | Reconciled remaining balance. |
| D24 | Invoices | Mixed date formats ("28 Sept 2026" vs "Oct 31, 2026") | One date formatter (§9.1). |
| D25 | Invoices | Negative balances shown as "−$78.00" with no meaning | Show as "Credit $78.00" chip. |
| D26 | Invoice view | "Tax: 15%" shown as a rate in the money column | "Tax (15%)" label + amount. |
| D27 | Recurring invoices | "Next run" dates in the past (2025) | Dates relative to today; past = "Overdue run". |
| D28 | Recurring/Reminders/Invoices/Transactions | Icon-only statuses | Labeled chips with icons. |
| D29 | Notifications | Off-domain items ("applied to create an ad for your campaign") | Finance notifications (approvals, payments, alerts). |
| D30 | Equities / Crypto | Radar charts used for allocation (part-to-whole) | Ranked bars / donut (§8.1). |
| D31 | Global | Floating "Buy Now" button + template marketing footer | Remove; product footer (§10.7). |
| D32 | Global | Page header missing on ~12 screens | `PageHeader` on every screen (§11.1). |

---

## 3. Tech stack (use the latest stable versions at build time)

- **Next.js** (App Router, React Server Components where useful, `src/` dir), **React 19**, **TypeScript** in `strict` mode.
- **Tailwind CSS v4** (CSS-first config with `@theme inline`), `tw-animate-css`.
- **shadcn/ui** (latest CLI, Radix primitives, `new-york` style, `cssVariables: true`, base color `neutral` — then overwrite tokens with §6).
- **Charts:** shadcn `chart` component on top of **Recharts** (one chart kit, wrapped — §8.7).
- **Tables:** **TanStack Table v8** wrapped in a single `DataTable` (§11.6).
- **Data fetching (mocked):** **TanStack Query** with async fixture loaders and simulated latency, so a real API can be swapped in later.
- **URL state:** `nuqs` (global period/entity/currency, table filters, active tabs).
- **Forms:** `react-hook-form` + `zod` + shadcn `Form`.
- **Motion:** `motion` (Framer Motion successor).
- **Command palette:** `cmdk` (shadcn `Command`). **Toasts:** `sonner`. **Drawers on mobile:** `vaul` (shadcn `Drawer`).
- **Dates:** `date-fns`. **Numbers:** native `Intl.NumberFormat` only.
- **Theme:** `next-themes` (class strategy) + a `ThemeCustomizer` context persisted to `localStorage` **and** a cookie (read in the root layout to avoid a flash).
- **Fonts:** `geist` package — **Geist Sans** (UI) and **Geist Mono** (IDs, tickers, IBANs, card numbers). Optional: **Vazirmatn** loaded only when `dir="rtl"`.
- **Icons:** `lucide-react`, default `strokeWidth={1.75}`, sizes 16 (inline) / 18 (nav) / 20 (feature chips).
- **Testing/QA:** Playwright + `@axe-core/playwright`.
- Package manager: **pnpm**.

### 3.1 Folder structure

```
src/
  app/
    (app)/                       # authenticated shell (sidebar + header)
      layout.tsx
      dashboard/finance/page.tsx
      dashboard/cash-flow/page.tsx
      dashboard/net-worth/page.tsx
      transactions/page.tsx
      money-management/monthly-analytics/page.tsx
      money-management/budget/page.tsx
      accounts/page.tsx
      cards/page.tsx
      investments/{equities,fno,crypto,mutual-funds,bonds-and-treasury-bills}/page.tsx
      insurance-premiums/page.tsx
      emis/page.tsx
      invoices/{list,create,recurring,reminders}/page.tsx
      invoices/view/[id]/page.tsx
      settings/[[...tab]]/page.tsx
    layout.tsx  globals.css  not-found.tsx  error.tsx
    page.tsx                     # redirects to /dashboard/finance
  components/
    ui/                          # shadcn primitives (generated, lightly themed)
    shell/                       # AppSidebar, AppHeader, CommandMenu, NotificationCenter, ThemeCustomizer, UserMenu, EntitySwitcher, PeriodPicker, PrivacyToggle, AssistantSheet, AppFooter
    kit/                         # PageHeader, StatCard, KpiStrip, Money, Delta, StatusBadge, EntityLogo, Meter, Ring, SectionCard, ListRow, InsightCard, EmptyState, FilterBar, SegmentedControl, …
    charts/                      # ChartCard, chart presets (Bar, StackedBar, Area, Line, Donut, Heatmap, Sparkline, RankedBars, DivergingBars), ChartTooltip, ChartLegend, ChartTableView
    data-table/                  # DataTable, toolbar, faceted filter, column header, pagination, bulk bar, view options
  features/<domain>/             # page-specific widgets, one folder per route group
  lib/
    format.ts  intent.ts  status.ts  colors.ts  site-config.ts  utils.ts
    data/                        # typed fixtures + seeded generators + selectors (§13)
    queries/                     # TanStack Query hooks per domain
  hooks/                         # useLiveQuotes, usePrivacy, useHotkeys, useMediaQuery…
  types/
qa/                              # Playwright screenshots (gitignored except README)
tests/                           # e2e smoke + axe
```

---

## 4. The Meridian design language — principles

1. **Ink first, color second.** ~85–90% of every screen is neutral ink (cool slate-blue greys). Color is spent only where it carries meaning or drives action.
2. **Color = meaning, always.** Sapphire = action & selection. Gold = rare distinction (premium, primary, milestone). Teal-green / crimson = financial polarity (gain/loss, good/bad). Amber = needs attention. Sky = informational/frozen. Chart slots = identity. **No color is decorative.**
3. **The brand never encodes money direction.** Because the brand is blue, green and red stay free to mean gain/loss — the single biggest flaw of the reference is gone.
4. **Numbers are the hero.** Big, tight, tabular figures with muted cents and currency symbols; labels are small and quiet.
5. **One signature moment per page.** Exactly one hero surface per page (e.g. Net Worth total) may use the aurora gradient (§6.2). Everything else is flat, bordered, calm.
6. **Density with air.** Enterprise users want data density; we give it with generous outer spacing and tight inner rhythm (4px grid).
7. **Motion with purpose.** Motion explains change (data arrives, values tick, panels open) — never decoration.
8. **Same anatomy everywhere.** Every page: `PageHeader → (optional alert) → KpiStrip → primary visual → supporting cards → table`. Users learn it once.

---

## 5. Color system: palettes

All values are **OKLCH** (Tailwind v4 native) with the sRGB hex next to them for reference. These were computed and checked: text tokens meet WCAG AA (≥4.5:1) on their intended surfaces in both modes; the chart palette passes a colorblind (protan/deutan) separation check in both modes (see §8.2).

### 5.1 Ramps (source of truth)

| Ramp | Role | Key steps (light-mode usage) |
|---|---|---|
| **Ink** (hue 264, very low chroma) | all neutrals: text, surfaces, borders | `#f9fafc` page · `#ffffff` card · `#f2f3f7` muted · `#e2e5eb` border · `#666c78` muted text · `#111620` text |
| **Sapphire** (hue 266) | brand, primary action, selection, focus, chart slot 1, sequential ramp | `#eef4ff` soft · `#507cf7` ring · `#355edd` primary · `#2346bc` soft-fg |
| **Aurum** (hue 80, gold) | signature accent — used sparingly (≤2% of pixels) | `#fef4df` soft · `#dfa635` gold · `#875814` gold text |
| **Teal-green** (hue 178) | positive / gain / success | `#e1fcf5` soft · `#07b89e` mark · `#037a69` text |
| **Crimson** (hue 25) | negative / loss / danger / overdue | `#fff2f0` soft · `#d02b31` mark · `#be222a` text |
| **Amber** (hue 70) | warning / pending / due soon | `#fef6e7` soft · `#f7a224` mark · `#9d580c` text |
| **Sky** (hue 238) | info / frozen / neutral system notices | `#ecf7ff` soft · `#2696d1` mark · `#026a9d` text |

### 5.2 Why this palette (for the record)

- **Sapphire** is the colour of institutional trust (banks, exchanges, treasury tools) but is tuned slightly violet-leaning and higher-chroma than the default Tailwind blue so it reads modern, not corporate-2010.
- **Aurum gold** gives the "private banking" note that makes the product feel premium. It is never used for buttons or large fills — only chips, thin rules, the primary-account star, milestones, and chart slot 3.
- **Ink neutrals** are faintly blue-tinted so white cards on the page background feel crisp rather than grey and dull.
- **Teal-green vs crimson** were chosen as a pair whose lightness differs enough that red/green-colorblind users can still tell gains from losses (measured), and they are always paired with a sign and an arrow anyway.

---

## 6. Design tokens — paste into `src/app/globals.css`

Replace the shadcn defaults completely with the following. Component code must reference these tokens only.

```css
@import "tailwindcss";
@import "tw-animate-css";

@custom-variant dark (&:is(.dark *));

:root {
  --radius: 0.75rem;                         /* 12px base */

  /* surfaces & text */
  --background: oklch(0.985 0.003 264);      /* #f9fafc  page / inset panel */
  --foreground: oklch(0.2 0.022 264);        /* #111620 */
  --card: oklch(1 0 0);                      /* #ffffff */
  --card-foreground: oklch(0.2 0.022 264);
  --popover: oklch(1 0 0);
  --popover-foreground: oklch(0.2 0.022 264);
  --muted: oklch(0.965 0.005 264);           /* #f2f3f7  wells, table header, skeleton */
  --muted-foreground: oklch(0.53 0.02 264);  /* #666c78  secondary text (5.3:1 on card) */
  --secondary: oklch(0.965 0.005 264);
  --secondary-foreground: oklch(0.25 0.03 266);
  --accent: oklch(0.955 0.012 266);          /* #ecf0f9  hover wash */
  --accent-foreground: oklch(0.25 0.03 266); /* #1b2130 */
  --border: oklch(0.922 0.008 264);          /* #e2e5eb */
  --input: oklch(0.9 0.01 264);              /* #dbdee5 */

  /* brand */
  --primary: oklch(0.53 0.2 266);            /* #355edd  (white text 5.4:1) */
  --primary-foreground: oklch(0.99 0.005 266);
  --primary-soft: oklch(0.965 0.022 266);    /* #eef4ff */
  --primary-soft-foreground: oklch(0.45 0.19 266); /* #2346bc */
  --ring: oklch(0.62 0.19 266);              /* #507cf7 */

  /* signature accent */
  --gold: oklch(0.76 0.14 80);               /* #dfa635 */
  --gold-soft: oklch(0.97 0.03 85);          /* #fef4df */
  --gold-foreground: oklch(0.5 0.1 70);      /* #875814 */

  /* semantic (mark = fills/icons/lines, text = numbers & labels, soft = chip/alert backgrounds) */
  --positive: oklch(0.7 0.15 178);           /* #07b89e */
  --positive-text: oklch(0.52 0.105 178);    /* #037a69 */
  --positive-soft: oklch(0.97 0.03 178);     /* #e1fcf5 */
  --negative: oklch(0.56 0.2 25);            /* #d02b31 */
  --negative-text: oklch(0.52 0.19 25);      /* #be222a */
  --negative-soft: oklch(0.97 0.018 25);     /* #fff2f0 */
  --warning: oklch(0.78 0.16 70);            /* #f7a224 */
  --warning-text: oklch(0.53 0.12 60);       /* #9d580c */
  --warning-soft: oklch(0.975 0.035 80);     /* #fef6e7 */
  --info: oklch(0.64 0.13 238);              /* #2696d1 */
  --info-text: oklch(0.5 0.12 240);          /* #026a9d */
  --info-soft: oklch(0.97 0.02 238);         /* #ecf7ff */
  --destructive: oklch(0.56 0.2 25);         /* = negative */

  /* charts — categorical slots (fixed order, see §8.2) */
  --chart-1: oklch(0.58 0.19 266);           /* #456fe9 sapphire */
  --chart-2: oklch(0.72 0.125 205);          /* #11bac8 aqua */
  --chart-3: oklch(0.76 0.145 80);           /* #e1a52c aurum */
  --chart-4: oklch(0.64 0.19 338);           /* #d155b3 orchid */
  --chart-5: oklch(0.7 0.16 45);             /* #ed7940 tangerine */
  --chart-6: oklch(0.46 0.15 330);           /* #84307f plum */
  --chart-other: oklch(0.78 0.012 264);      /* #b3b7bf "Other" is always neutral */
  --chart-grid: oklch(0.93 0.006 264);       /* #e6e8ec */
  --chart-axis: oklch(0.62 0.015 264);       /* #828690 tick labels */
  /* sequential / ordinal (sapphire, light → dark = low → high) */
  --seq-1: oklch(0.86 0.08 266);             /* #bcd1ff  (heatmap only; too light for ordinal) */
  --seq-2: oklch(0.78 0.18 266);             /* #96b6fe */
  --seq-3: oklch(0.69 0.18 266);             /* #6c96ff */
  --seq-4: oklch(0.6 0.18 266);              /* #4d77ea */
  --seq-5: oklch(0.52 0.18 266);             /* #375ecf */
  --seq-6: oklch(0.45 0.18 266);             /* #2648b7 */
  --seq-7: oklch(0.38 0.18 266);             /* #1631a0 */

  /* sidebar (shell) */
  --sidebar: oklch(0.975 0.004 264);         /* #f5f7f9  shell behind the inset panel */
  --sidebar-foreground: oklch(0.38 0.024 264);
  --sidebar-primary: oklch(0.53 0.2 266);
  --sidebar-primary-foreground: oklch(0.99 0.005 266);
  --sidebar-accent: oklch(0.945 0.007 264);  /* #eaedf2 hover */
  --sidebar-accent-foreground: oklch(0.2 0.022 264);
  --sidebar-border: oklch(0.922 0.008 264);
  --sidebar-ring: oklch(0.62 0.19 266);

  /* elevation */
  --shadow-xs: 0 1px 2px oklch(0.2 0.03 264 / 0.05);
  --shadow-sm: 0 1px 3px oklch(0.2 0.03 264 / 0.07), 0 1px 2px oklch(0.2 0.03 264 / 0.04);
  --shadow-md: 0 8px 24px -6px oklch(0.2 0.03 264 / 0.12), 0 2px 6px oklch(0.2 0.03 264 / 0.06);
  --shadow-lg: 0 24px 48px -12px oklch(0.2 0.03 264 / 0.18);
  --highlight: inset 0 1px 0 oklch(1 0 0 / 0.6);

  /* motion */
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);
  --dur-fast: 120ms;
  --dur-base: 200ms;
  --dur-slow: 320ms;
}

.dark {
  --background: oklch(0.155 0.018 264);      /* #080c14 */
  --foreground: oklch(0.965 0.004 264);      /* #f2f3f6 */
  --card: oklch(0.19 0.02 264);              /* #0f141d */
  --card-foreground: oklch(0.965 0.004 264);
  --popover: oklch(0.215 0.021 264);         /* #141923 */
  --popover-foreground: oklch(0.965 0.004 264);
  --muted: oklch(0.235 0.02 264);            /* #191e28 */
  --muted-foreground: oklch(0.72 0.018 264); /* #9fa5b0  (7.4:1 on card) */
  --secondary: oklch(0.235 0.02 264);
  --secondary-foreground: oklch(0.95 0.01 266);
  --accent: oklch(0.255 0.025 266);          /* #1d232f */
  --accent-foreground: oklch(0.95 0.01 266);
  --border: oklch(0.29 0.02 264);            /* #262b36 */
  --input: oklch(0.31 0.02 264);             /* #2b303b */

  --primary: oklch(0.56 0.195 266);          /* #3e68e5  (white text 4.7:1) */
  --primary-foreground: oklch(0.99 0.005 266);
  --primary-soft: oklch(0.28 0.07 266);      /* #18274b */
  --primary-soft-foreground: oklch(0.82 0.09 266); /* #a9c3fe  (also links in dark) */
  --ring: oklch(0.66 0.17 266);              /* #618bf9 */

  --gold: oklch(0.78 0.13 82);               /* #e1af4a */
  --gold-soft: oklch(0.27 0.04 80);          /* #31240e */
  --gold-foreground: oklch(0.84 0.11 85);    /* #ebc573 */

  --positive: oklch(0.67 0.14 178);          /* #0aad95 */
  --positive-text: oklch(0.79 0.13 178);     /* #3fd5bb */
  --positive-soft: oklch(0.27 0.045 178);    /* #062d26 */
  --negative: oklch(0.6 0.19 25);            /* #db4241 */
  --negative-text: oklch(0.75 0.15 22);      /* #ff8482 */
  --negative-soft: oklch(0.27 0.06 25);      /* #3f1917 */
  --warning: oklch(0.8 0.15 72);             /* #f8ac3d */
  --warning-text: oklch(0.84 0.13 78);       /* #f9bf60 */
  --warning-soft: oklch(0.28 0.045 72);      /* #37250d */
  --info: oklch(0.7 0.12 238);               /* #4ba8e0 */
  --info-text: oklch(0.8 0.1 238);           /* #7dc7f7 */
  --info-soft: oklch(0.26 0.04 238);         /* #0f2735 */
  --destructive: oklch(0.6 0.19 25);

  --chart-1: oklch(0.62 0.18 266);           /* #527df1 */
  --chart-2: oklch(0.66 0.12 205);           /* #05a5b3 */
  --chart-3: oklch(0.66 0.13 80);            /* #bb881a */
  --chart-4: oklch(0.62 0.18 338);           /* #c752ab */
  --chart-5: oklch(0.64 0.16 45);            /* #d8662a */
  --chart-6: oklch(0.52 0.15 330);           /* #974391 */
  --chart-other: oklch(0.5 0.015 264);       /* #5f636c */
  --chart-grid: oklch(0.26 0.018 264);       /* #20242d */
  --chart-axis: oklch(0.62 0.015 264);       /* #828690 */
  /* sequential flips anchor: low = dark, high = light */
  --seq-1: oklch(0.38 0.17 266);             /* #18349b */
  --seq-2: oklch(0.46 0.17 266);             /* #2b4db5 */
  --seq-3: oklch(0.54 0.17 266);             /* #3f66d0 */
  --seq-4: oklch(0.62 0.17 266);             /* #557feb */
  --seq-5: oklch(0.7 0.17 266);              /* #7099ff */
  --seq-6: oklch(0.78 0.17 266);             /* #96b6fe */
  --seq-7: oklch(0.86 0.09 266);             /* #bcd1ff */

  --sidebar: oklch(0.13 0.017 264);          /* #05070e */
  --sidebar-foreground: oklch(0.72 0.018 264);
  --sidebar-primary: oklch(0.56 0.195 266);
  --sidebar-primary-foreground: oklch(0.99 0.005 266);
  --sidebar-accent: oklch(0.2 0.02 264);     /* #11161f */
  --sidebar-accent-foreground: oklch(0.965 0.004 264);
  --sidebar-border: oklch(0.29 0.02 264);
  --sidebar-ring: oklch(0.66 0.17 266);

  --shadow-xs: 0 0 0 transparent;
  --shadow-sm: 0 1px 2px oklch(0 0 0 / 0.4);
  --shadow-md: 0 12px 32px -8px oklch(0 0 0 / 0.6), 0 0 0 1px oklch(1 0 0 / 0.04);
  --shadow-lg: 0 24px 56px -12px oklch(0 0 0 / 0.7), 0 0 0 1px oklch(1 0 0 / 0.05);
  --highlight: inset 0 1px 0 oklch(1 0 0 / 0.045);
}

@theme inline {
  --font-sans: var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif;
  --font-mono: var(--font-geist-mono), ui-monospace, monospace;

  --radius-sm: calc(var(--radius) - 6px);    /* 6px  chips-in-inputs, tiny */
  --radius-md: calc(var(--radius) - 2px);    /* 10px controls */
  --radius-lg: var(--radius);                /* 12px popovers, inner panels */
  --radius-xl: calc(var(--radius) + 4px);    /* 16px cards */
  --radius-2xl: calc(var(--radius) + 8px);   /* 20px inset shell panel, hero */

  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-primary-soft: var(--primary-soft);
  --color-primary-soft-foreground: var(--primary-soft-foreground);
  --color-gold: var(--gold);
  --color-gold-soft: var(--gold-soft);
  --color-gold-foreground: var(--gold-foreground);
  --color-positive: var(--positive);
  --color-positive-text: var(--positive-text);
  --color-positive-soft: var(--positive-soft);
  --color-negative: var(--negative);
  --color-negative-text: var(--negative-text);
  --color-negative-soft: var(--negative-soft);
  --color-warning: var(--warning);
  --color-warning-text: var(--warning-text);
  --color-warning-soft: var(--warning-soft);
  --color-info: var(--info);
  --color-info-text: var(--info-text);
  --color-info-soft: var(--info-soft);
  --color-destructive: var(--destructive);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);
  --color-chart-6: var(--chart-6);
  --color-chart-other: var(--chart-other);
  --color-chart-grid: var(--chart-grid);
  --color-chart-axis: var(--chart-axis);
  --color-seq-1: var(--seq-1);
  --color-seq-2: var(--seq-2);
  --color-seq-3: var(--seq-3);
  --color-seq-4: var(--seq-4);
  --color-seq-5: var(--seq-5);
  --color-seq-6: var(--seq-6);
  --color-seq-7: var(--seq-7);
  --color-sidebar: var(--sidebar);
  --color-sidebar-foreground: var(--sidebar-foreground);
  --color-sidebar-primary: var(--sidebar-primary);
  --color-sidebar-primary-foreground: var(--sidebar-primary-foreground);
  --color-sidebar-accent: var(--sidebar-accent);
  --color-sidebar-accent-foreground: var(--sidebar-accent-foreground);
  --color-sidebar-border: var(--sidebar-border);
  --color-sidebar-ring: var(--sidebar-ring);

  --shadow-xs: var(--shadow-xs);
  --shadow-sm: var(--shadow-sm);
  --shadow-md: var(--shadow-md);
  --shadow-lg: var(--shadow-lg);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  html { -webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility; }
  body { @apply bg-sidebar text-foreground font-sans; font-feature-settings: "ss01", "cv11"; }
  .num, [data-num] { font-variant-numeric: tabular-nums; font-feature-settings: "tnum"; }
  ::selection { background: var(--primary-soft); color: var(--primary-soft-foreground); }
  @media (prefers-reduced-motion: reduce) {
    *, *::before, *::after { animation-duration: 0.01ms !important; transition-duration: 0.01ms !important; }
  }
}

/* utilities */
@utility surface-hero {
  background:
    radial-gradient(120% 140% at 0% 0%, color-mix(in oklch, var(--primary) 14%, transparent), transparent 55%),
    radial-gradient(90% 120% at 100% 0%, color-mix(in oklch, oklch(0.6 0.2 295) 10%, transparent), transparent 60%),
    radial-gradient(80% 100% at 100% 100%, color-mix(in oklch, var(--gold) 7%, transparent), transparent 60%),
    var(--card);
}
@utility privacy-blur { filter: blur(6px); user-select: none; }
```

> If the shadcn CLI regenerates `globals.css`, re-apply this block. Add a `lib/colors.ts` that exports the token **names** for charts (`"var(--chart-1)"` …) — never hex.

### 6.1 Theme presets (Theme Customizer → "Theme preset")

Presets swap **only** `--primary*`, `--ring`, `--sidebar-primary` and the hero gradient tint. Semantic, gold and chart tokens are fixed (they are validated and carry meaning).

| Preset | Primary (light / dark) | Mood |
|---|---|---|
| **Meridian** (default) | `oklch(0.53 0.2 266)` / `oklch(0.56 0.195 266)` | Sapphire — institutional, modern |
| **Midnight** | `oklch(0.42 0.12 262)` / `oklch(0.62 0.13 262)` | Deep navy — conservative banking |
| **Graphite** | `oklch(0.28 0.02 264)` / `oklch(0.92 0.01 264)` (dark-text button) | Monochrome — ultra minimal |
| **Aurum** | `oklch(0.5 0.1 70)` / `oklch(0.78 0.13 82)` (dark text on gold in dark mode) | Private wealth |

Each preset must still pass AA for `primary-foreground` on `primary` (verify, adjust L if needed).

### 6.2 Signature surface

`surface-hero` (aurora: sapphire top-left, violet top-right, faint gold bottom-right) is allowed on **one card per page** — the page's headline number. Never on tables, never on more than one card, never behind body text longer than one line.

---

## 7. Color distribution, typography & layout rules (the part the reference got wrong)

### 7.1 Budget per screen

| Color | Share of pixels | Allowed on |
|---|---|---|
| Ink neutrals | 85–90% | backgrounds, cards, text, borders, icons, table chrome, inactive controls |
| Sapphire | 5–8% | the one primary button per view, active nav item indicator + icon, selected tab/segment, focus rings, links, checkbox/switch "on", chart slot 1, sequential ramps, progress meters (normal state) |
| Gold | ≤2% | "Primary/Default" chips with star icon, hero thin accent rule, milestone/achievement markers, premium tier badge, chart slot 3 |
| Semantic | only where meaning exists | P&L numbers, delta pills, status chips, alert banners, threshold states of meters, polarity charts |
| Chart slots 2–6 | inside charts & their legends only | never on buttons, nav, badges or text |

### 7.2 Element → token map (implement exactly)

| Element | Light/Dark token(s) |
|---|---|
| App shell background (behind sidebar) | `bg-sidebar` |
| Inset main panel | `bg-background`, `rounded-2xl`, `border`, `shadow-xs` (light) / border only (dark) |
| Cards | `bg-card`, `border`, `rounded-xl`, `shadow-xs` + `--highlight` |
| Card title / value | `text-foreground` |
| Labels, captions, axis titles | `text-muted-foreground` |
| Primary button | `bg-primary text-primary-foreground`, inner highlight, `shadow-xs`; hover = 6% darker (`color-mix`), active = 10% |
| Secondary button | `bg-card border text-foreground` hover `bg-accent` |
| Ghost/icon button | transparent, hover `bg-accent`, icon `text-muted-foreground` → `text-foreground` |
| Destructive button | outline `border-negative/30 text-negative-text`, hover `bg-negative-soft`; solid `bg-negative` only inside confirm dialogs |
| Active nav item | `bg-card` + `ring-1 ring-border` + `shadow-xs`, label `text-foreground font-medium`, icon `text-primary`, 2px left indicator `bg-primary` (collapsed rail: indicator only) |
| Hover nav item | `bg-sidebar-accent` |
| Selected tab / segmented control | `bg-card shadow-xs text-foreground` inside a `bg-muted` track |
| Pagination current page | `bg-primary-soft text-primary-soft-foreground` (not a solid block) |
| Inputs | `bg-card border-input`, focus `ring-2 ring-ring/40 border-ring` |
| Table header row | `bg-muted/60 text-muted-foreground text-xs font-medium` |
| Table row hover / selected | `bg-accent/60` / `bg-primary-soft/60` |
| Icon chips in KPIs & lists | neutral: `bg-muted text-muted-foreground` (default). Never colored unless the icon itself conveys status |
| Positive money / gain | `text-positive-text` (+ sign + ▲ in deltas) |
| Negative money / loss (investments, P&L, overdue amounts) | `text-negative-text` (− sign + ▼) |
| Ordinary outflows (expenses, payments, transfers out) | **`text-foreground` with a "−" sign** — do **not** paint every expense red; red is reserved for losses, failures and overdue |
| Inflows (income, refunds, transfers in) | `text-positive-text` with "+" |
| Progress / meters | normal `bg-primary`; ≥75% of limit `bg-warning`; ≥90% `bg-negative`; >100% `bg-negative` + diagonal stripe overlay; track `bg-muted` |
| Goal / paid-off progress (more = better) | `bg-positive` fill, `bg-muted` track |
| Alert banners | `bg-{intent}-soft border-{intent}/25 text-{intent}-text` + icon + action |
| Links | `text-primary` (light) / `text-primary-soft-foreground` (dark), underline on hover |
| Focus | `ring-2 ring-ring ring-offset-2 ring-offset-background` (visible on every interactive element) |

### 7.3 Hard bans

- No solid full-width colored buttons inside cards (the reference's "View Report"). Card actions are secondary/ghost, right-aligned.
- No colored card backgrounds except `*-soft` alert banners and the single `surface-hero`.
- No more than **one** solid `bg-primary` element visible per region (header actions count as one region).
- No gradient text, no glow shadows, no neon. No green brand anywhere.

---

### 7.4 Typography (applies everywhere)

| Token | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|
| `display` | 40/44 | 600 | −0.03em | hero figure (one per page) |
| `h1` | 24/32 | 600 | −0.02em | page title |
| `h2` | 18/26 | 600 | −0.015em | section titles, dialogs |
| `card-title` | 15/22 | 600 | −0.01em | card headers |
| `kpi` | 26/32 | 600 | −0.02em | KPI values (tabular) |
| `body` | 14/20 | 400 | 0 | default |
| `body-strong` | 14/20 | 500 | 0 | row titles, merchant names |
| `small` | 13/18 | 400 | 0 | descriptions, table cells |
| `caption` | 12/16 | 500 | 0.01em | labels, chips, axis ticks |
| `overline` | 11/16 | 600 | 0.06em, uppercase | **only** inside data tables' grouped headers; sidebar group labels use `caption` sentence-case |

Rules: Geist Sans for all UI; Geist Mono only for identifiers (invoice IDs, tickers, IBAN/SWIFT, masked numbers, policy numbers, contract codes). All figures `tabular-nums`. Currency symbol and decimals of large figures render at 60% opacity and ~0.6× size (`<Money>` handles it). Never more than 3 font sizes inside one card.

### 7.5 Layout, spacing, elevation, iconography, motion

- **Grid:** 12 columns. Gaps: 16px (`gap-4`) below xl, 20px (`gap-5`) at xl+. Page padding 24px (desktop) / 16px (mobile). Content layout "Compact" = `max-w-[1440px] mx-auto`; "Full" = fluid.
- **Card anatomy:** padding 20px (`p-5`), header row (title + optional description left, actions right: segmented control / period / `…` menu), 16px gap to body. Footer (optional) separated by `border-t` with `pt-4`, holds a ghost "View all →" link.
- **Radii:** cards 16px, inset panel 20px, controls 10px, chips/pills 999px, avatars/logos 10px (rounded-square, not circles — modern finance look), checkbox 5px.
- **Elevation:** light uses `shadow-xs` + 1px border; dark uses borders + `--highlight`, no visible drop shadows except popovers/dialogs (`shadow-md`/`shadow-lg`).
- **Icons:** lucide, stroke 1.75. Feature icons sit in 32px (`size-8`) rounded-lg chips `bg-muted text-muted-foreground`. Category icons (food, transport…) use the same neutral chip — color is *not* used to identify categories outside charts.
- **Motion (with `motion`):**
  - Route enter: fade + 6px rise, 200ms `--ease-out`; cards stagger 30ms (max 8 items).
  - Charts: initial draw 500ms ease-out (Recharts `animationDuration`), none on re-render from filters (crossfade instead).
  - Hero figure count-up 700ms on first mount only.
  - Live prices: background flash `positive-soft`/`negative-soft` 600ms fade on change.
  - Popovers/dialogs: scale 0.98→1 + fade, 160ms. Sheets: slide 240ms.
  - Hover on interactive cards: `translate-y-[-1px]` + `shadow-sm`, 120ms.
  - Everything disabled under `prefers-reduced-motion`.
- **Breakpoints:** 2xl 1536, xl 1280, lg 1024, md 768, sm 640. Sidebar: expanded ≥1280, icon-rail 1024–1279 (expandable on hover/pin), off-canvas sheet <1024.

---

## 8. Data-visualization system

### 8.1 Pick the form by the data's job (applies to every widget in §12)

| Job | Form | Never |
|---|---|---|
| One headline number | Stat tile / hero figure (+ optional sparkline) | a chart with one bar |
| Change over time, 1–3 series | Area (1 series) or line (2–3) with crosshair | 3-D, smoothing that invents peaks (`type="monotone"` only) |
| Compare categories | Horizontal ranked bars (sorted) | radar charts, pie with >6 slices |
| Part-to-whole ≤6 parts | Donut (inner radius 68%) with center total + legend with values, or a 100% stacked bar | radar; two donuts side by side for unrelated data |
| Part-to-whole >6 parts | Top 5 + "Other" (neutral) | generating a 7th+ hue |
| Composition over time | Stacked bars (2px gaps) | stacked areas with >4 layers |
| Positive vs negative around zero | Diverging bars with a visible zero baseline | coloring by sign without a baseline |
| Two measures with different units | Two charts or small multiples | **dual Y axes (forbidden)** |
| Progress vs target | Meter (bar) with target tick | gauges larger than 120px |
| Daily intensity over months | Calendar heatmap with sequential ramp | categorical colors |
| Ordered tiers (credit ratings, age buckets) | Ordinal ramp (`--seq-2…7`) | categorical hues |

### 8.2 Categorical palette (identity) — fixed order

`chart-1 sapphire → chart-2 aqua → chart-3 aurum → chart-4 orchid → chart-5 tangerine → chart-6 plum`, then **"Other" = `--chart-other` (neutral)**.

- Assign slots **in order, never cycled, never by rank**. Colour follows the entity: if a filter hides "Bonds", the remaining series keep their colours.
- Max **6** colored series. A 7th+ category folds into "Other".
- This order was validated (OKLab ΔE ×100, Machado 2009 protan/deutan simulation, target ≥ 8): worst adjacent pair in series order is 18.6 (light) / 14.9 (dark); including the donut wrap-around pair (last slice touching the first) for every slice count 2–6 it is still 9.1 (light) / 11.5 (dark); normal-vision ΔE ≥ 16.4 everywhere. Do not reorder.
- Light-mode slots 2, 3, 5 sit below 3:1 against white → every chart must keep its legend with values and offer the table view (relief rule).
- **Inflow vs outflow** (cash-flow charts across the app) = `chart-1` (in) vs `chart-2` (out). Consistent on every page.
- **Budget vs actual** = budget as ghost (`--chart-other` at 50% + 1px dashed outline), actual as `chart-1`.
- **Portfolio vs benchmarks** = portfolio `chart-1`; benchmarks `chart-3`, `chart-4` as 1.5px lines.

### 8.3 Sequential & ordinal

- Single hue (sapphire) via `--seq-1…7`. Light: light = low. Dark: anchor flips (dark = low) — already encoded in the tokens.
- Heatmaps use all 7 steps + `bg-muted` for zero.
- Ordinal (credit ratings AAA→BB, aging buckets, tiers) use `--seq-2…7` (`--seq-1` is too light to read as a mark), strongest step = best/highest tier. Legend in order.

### 8.4 Status in charts

When a series *means* good/bad (overdue vs on-time, OI gainers vs losers, over-budget), it wears semantic tokens (`--positive`, `--negative`, `--warning`) — never chart slots — and is paired with an icon + text label. Never mix semantic and categorical colours in one chart.

### 8.5 Polarity (diverging)

Growth-rate bars, P&L by period, OI change, cash-flow sources: `--positive` above/right of zero, `--negative` below/left, a 1px `--chart-axis` zero line always drawn. Values labelled with sign. (Pair validated: CVD ΔE 16.0 light / 11.2 dark.)

### 8.6 Mark & chrome specs

| Item | Spec |
|---|---|
| Bars | `radius={[4,4,0,0]}` (horizontal: `[0,4,4,0]`), anchored to baseline; max bar width 28px; category gap 32%; **2px surface gap** between stacked segments and between grouped bars (`stroke="var(--card)" strokeWidth={2}`) |
| Lines | 2px, `type="monotone"`, round caps; benchmarks 1.5px; projected/forecast = dashed `4 4` |
| Areas | 2px line + vertical gradient fill from 22% → 0% opacity of the series colour |
| Dots | hidden by default; active dot 8px with 2px `--card` ring |
| Donut | inner radius 68%, `paddingAngle={2}`, corner radius 4, center label (total or hovered slice), legend list with value + % |
| Grid | horizontal only, `stroke="var(--chart-grid)"`, `strokeDasharray="3 4"`; no vertical grid |
| Axes | no axis lines except the zero baseline; ticks `caption` size, `fill: var(--chart-axis)`; Y ticks compact currency (`$1.2K`), max 5 ticks, `width` measured from the longest label (fixes D5) |
| Tooltip | `bg-popover border shadow-md rounded-lg p-3`; header = period label (`caption`, muted); rows = colour swatch (8px rounded-sm) + series name + value right-aligned tabular; total row for stacks; delta vs previous period when meaningful |
| Hover | line/area: vertical crosshair (`--chart-axis` 1px dashed) + active dots; bars: hovered bar full opacity, siblings 45% |
| Legend | above the plot, left-aligned chips (swatch + label + optional value); clicking a chip toggles the series (keeps colour) |
| Direct labels | only on the last point / largest bar / hero series — never on every point |
| Empty state | muted illustration-free message + "Adjust filters" action, same height as the chart |
| Loading | skeleton with the chart's silhouette (bars/line), shimmer 1.2s |
| Table view | every `ChartCard` menu has "View as table" → swaps plot for an accessible table of the same data |

### 8.7 Chart kit (build once in `components/charts`, use everywhere)

- `ChartCard` — header (title, description, actions slot: segmented range / period / `…` menu with *View as table*, *Download CSV*, *Download PNG*, *Full screen*), body, optional footer. Handles loading/empty/error.
- Presets: `TimeSeriesArea`, `MultiLine`, `GroupedBars`, `StackedBars`, `DivergingBars`, `RankedBars` (pure HTML/CSS bars, used inside lists), `Donut`, `CalendarHeatmap` (CSS grid, fluid), `Sparkline` (40×120, no axes), `Meter`, `Ring` (≤120px).
- Shared `ChartTooltip`, `ChartLegend`, `ChartTableView`, `useChartColors(series[])` that maps series keys to slot tokens in fixed order.

---

## 9. Numbers, dates, intent and status

### 9.1 `lib/format.ts` (single source of truth)

- `formatMoney(value, { currency, compact?, sign?, precision? })` — `Intl.NumberFormat(locale, { style: "currency" })`. `compact` → `$1.1M`, `$336.4K` (1 decimal, trim `.0`). Full value always available in a `title`/tooltip.
- `formatNumber`, `formatPercent(value, { sign?: true, decimals: 1 })`, `formatQuantity` (crypto: up to 4 decimals, trimmed).
- **Adaptive price precision (fixes D18):** ≥ 1 → 2 decimals; 0.01–1 → 4 decimals; < 0.01 → 3 significant digits (e.g. `$0.0000121`), with an optional compact subscript form `$0.0₄121` in tables.
- Negative numbers use the true minus `−` (U+2212). Signs on deltas always shown (`+12.2%`, `−8.4%`).
- `formatDate(d, "short" | "medium" | "relative")` — one style app-wide (fixes D24): `Oct 31, 2026`; relative for near dates (`Today`, `Tomorrow`, `In 4 days`, `3 days overdue`). Locale & timezone from Settings.
- `<Money value currency compact? showCents? tone?>` component: renders symbol + integer + decimals, symbol and decimals at 60% opacity and 0.62em in `display`/`kpi` sizes; respects **privacy mode** (renders `••••` with `privacy-blur` on the real value and an accessible label "hidden").

### 9.2 Masking & identifiers

Account numbers `•• 1234`, cards `•••• 4242`, emails `f•••@meridian.app`, IBAN grouped in 4s — all in Geist Mono at `small` size, `text-muted-foreground`.

### 9.3 Delta intent (fixes D6)

```ts
type Intent = "higher-is-better" | "lower-is-better" | "neutral";
<Delta value={-8.4} intent="lower-is-better" suffix="vs last month" />
```

- Arrow shows the **sign** (▲/▼, lucide `TrendingUp/TrendingDown` or `ArrowUpRight/ArrowDownRight`).
- Colour shows the **meaning**: good → `positive`, bad → `negative`, neutral → `muted`.
- Pill style: `bg-{tone}-soft text-{tone}-text rounded-full px-2 h-5 caption`.
- Intent table (minimum): income, revenue, profit, net worth, assets, holdings value, savings, P&L, yield, autopay coverage → higher-is-better. Expenses, spend, liabilities, debt, interest cost, utilisation, overdue count, days overdue, burn → lower-is-better. Counts like "accounts", "open positions" → neutral.

### 9.4 Status chips (fixes D28) — `lib/status.ts` + `<StatusBadge status>`

Every status = soft pill with a 14px icon + label. Never icon-only, never colour-only.

| Tone | Statuses | Icon |
|---|---|---|
| positive | Completed, Paid, Active, Connected, Running, On track, Sent (reminder), Closed-won | `CheckCircle2` |
| warning | Pending, Due soon, Scheduled, Partially paid, Paused, Needs review, Expiring | `Clock` |
| negative | Overdue, Failed, Lapsed, Declined, Needs re-auth, Over budget, Stopped (error) | `AlertTriangle` / `XCircle` |
| info | Frozen, Processing, Syncing, Draft | `Snowflake` (frozen), `Loader2` (processing), `FileText` (draft) |
| neutral | Closed, Inactive, Cancelled, Archived | `MinusCircle` |
| gold | Primary, Default, Premium | `Star` |
| primary-soft | Long (F&O), Recurring, Auto-pay | `ArrowUpRight` / `Repeat` / `Zap` |
| outline | Short (F&O) | `ArrowDownRight` |

Direction (Long/Short) is **not** good/bad, so it never uses green/red.

---

## 10. App shell

Layout = **inset shell**: the body is `bg-sidebar`; the sidebar sits directly on it; the main content lives in a rounded `bg-background` panel (`m-2 rounded-2xl border`), which scrolls independently. This is the single biggest "2026" signal and must be pixel-tidy.

### 10.1 Sidebar (`AppSidebar`, shadcn `Sidebar variant="inset" collapsible="icon"`)

Top → bottom:

1. **Entity switcher** (enterprise multi-entity): org logo (rounded-square, sapphire→violet gradient monogram "M"), entity name *Meridian Holdings Inc.*, sub-label *USD · FY2026*, chevrons. Dropdown lists 3 mock entities (Meridian Holdings Inc. — USD; Meridian Europe GmbH — EUR; Meridian Capital LLC — USD) + "Add entity". Switching changes `?entity=` and the currency formatter.
2. **Quick search** button (collapsed: icon) → opens command palette. Shows `⌘K` kbd.
3. **Navigation groups** (labels in `caption`, sentence case, `text-muted-foreground`):

| Group | Items (icon) | Route | Badge |
|---|---|---|---|
| Overview | Finance (`LayoutDashboard`) · Cash Flow (`ArrowLeftRight`) · Net Worth (`Landmark`) | /dashboard/finance · /dashboard/cash-flow · /dashboard/net-worth | — |
| Payments | Transactions (`Receipt`) | /transactions | count of pending (warning chip) |
| Money management | Monthly Analytics (`ChartColumn`) · Budget (`PiggyBank`) | /money-management/… | Budget: "1 over" (negative chip) when any category >100% |
| Accounts & cards | Accounts (`Building2`) · Cards (`CreditCard`) | /accounts · /cards | Cards: "2 due" (warning) |
| Investments (collapsible) | Equities (`LineChart`) · F&O (`Layers`) · Crypto (`Bitcoin`) · Mutual Funds (`PieChart`) · Bonds & T-Bills (`ScrollText`) | /investments/… | — |
| Obligations | Insurance Premiums (`ShieldCheck`) · Loans & EMIs (`HandCoins`) | /insurance-premiums · /emis | overdue count (negative chip) |
| Invoicing (collapsible) | Invoices (`FileText`) · Create Invoice (`FilePlus2`) · Recurring (`Repeat`) · Reminders (`BellRing`) | /invoices/list · /create · /recurring · /reminders | Reminders: due today count |

   - *View Invoice* is a detail route (`/invoices/view/[id]`): reachable from invoice rows, the command palette ("Open invoice #5099") and breadcrumbs — not a permanent nav item.
   - Collapsible groups remember state (localStorage). Active item per §7.2. Tooltips on the icon rail.
4. **Footer:** "Resources" popover (Documentation, Changelog, **Landing page ↗** — external link preserved from the reference, Keyboard shortcuts), Settings link, and a **user card** (avatar, *Alex Morgan*, *Finance Admin*, chevron → same menu as header avatar).

Keyboard: `⌘B` / `Ctrl+B` toggles the sidebar; `G` then `F/C/N/T/B/A/E/I` jumps to sections (show in the shortcuts dialog).

### 10.2 Header (`AppHeader`, sticky inside the inset panel, 56px)

Left: sidebar trigger · vertical separator · **breadcrumb** (Group / Page).
Right (in order): **Period picker** (global: This month, Last month, QTD, YTD, Last 12 months, Custom… — stored in `?period=`; pages that are period-aware read it) · **Privacy toggle** (`Eye`/`EyeOff`, shortcut `⌘.`, masks all `<Money>`) · **Ask Meridian** (`Sparkles`, opens the assistant sheet §10.6) · **Notifications** (bell with count dot) · **Theme toggle** (sun/moon, animated icon swap) · **Theme customizer** (`Palette`) · **Avatar menu**.
On scroll the header gains `bg-background/80 backdrop-blur border-b`. The reference's standalone header **Settings gear** moves into the avatar menu and the sidebar footer (one less icon in an already busy bar); the search field becomes the sidebar quick-search button + `⌘K`.

### 10.3 Command palette (`⌘K`)

Groups: *Navigate* (all pages), *Actions* (New transaction, Create invoice, Add account, Add card, Add policy, Add loan, Add investment, Add position, New reminder, Export current table), *Recent* (last 5 visited), *Records* (search mock transactions, invoices, holdings by name/ID), *Preferences* (Toggle theme, Toggle privacy, Switch entity). Each item: icon, label, optional shortcut, right-aligned group hint. Empty state with tips.

### 10.4 Notification center (replaces the off-domain dropdown — fixes D29)

Popover 400px (sheet on mobile). Header: "Notifications", unread count chip (`primary-soft`), "Mark all read", settings gear (→ Settings/Notifications). Tabs: **All · Approvals · Alerts** (replaces the reference's Inbox / General tabs; keep "General" content under *All*). Items (mock):

- *Approval*: "Payroll batch · $6,400.00 needs your approval — Requested by Sarah Mitchell" → **Approve** (primary sm) / **Decline** (secondary sm).
- *Alert (negative)*: "Chase Auto Finance EMI is 4 days overdue — $610.00" → "Pay now".
- *Alert (warning)*: "Entertainment budget at 68% with 3 days left".
- *Info*: "Invoice #5099 was viewed by Jack Alfredo".
- *Positive*: "Dividend received — Vanguard S&P 500 ETF +$164.90".
- *System*: "Chase connection needs re-authentication".

Each row: 32px tone icon chip, title, meta (relative time · category), unread dot (`bg-primary`), dismiss `×` on hover. Grouped by Today / Earlier.

### 10.5 Theme customizer (keep every reference option, restyled)

Sheet from the right (360px) titled "Appearance", reset button: **Theme preset** (§6.1, swatch cards), **Font** (Geist · Inter · IBM Plex Sans), **Color mode** (Light · Dark · System — segmented with icons), **Content layout** (Compact · Full — with mini diagrams), **Scale** (SM 14px · MD 15px · LG 16px root — affects rem), **Density** [new] (Comfortable · Compact — table row height 52/40, card padding 20/16), **Sidebar** [new] (Expanded · Icon rail). Persist to localStorage + cookie.

### 10.6 Assistant sheet — "Ask Meridian" [new]

Right sheet (420px). Header with sparkle icon and "Beta" chip. Body: 4 suggested prompts as chips ("Why did expenses rise in October?", "Summarise my cash runway", "Which loans should I prepay first?", "Show invoices at risk"). Selecting one streams a **mocked** answer (typewriter, 15ms/char) from fixtures, with inline mini-tables / links to pages. Input with `⌘↵` to send. Clear disclaimer line in `caption`: "Insights are generated from your workspace data."

### 10.7 Footer (fixes D31)

Inside the panel bottom, `caption` muted: `© 2026 Meridian` · version `v1.0.0` · "All systems normal" status dot (`bg-positive`) · links: Privacy, Terms, Support. **Remove** the floating "Buy Now" and template links. Keep a subtle **scroll-to-top** button (ghost, 36px, appears after 600px scroll, bottom-right of the panel).

### 10.8 Avatar menu

Header block (avatar, *Alex Morgan*, *alex.morgan@meridian.app*, role chip *Finance Admin*), then: My Accounts · My Cards · Monthly Analytics · Settings · Keyboard shortcuts (`?`) · Switch theme (submenu) · separator · **Sign out** (`text-negative-text`).

---

## 11. Core component kit (build these before any page)

### 11.1 `PageHeader` (fixes D32 — used on every page)

```
[breadcrumb (in header)]
Title (h1)                                        [secondary action] [secondary action] [Primary action]
Description (small, muted)  ·  optional meta chips (e.g. "Updated 2 min ago" + refresh icon button)
[optional tabs / segmented sub-navigation, full width, bottom border]
```

Below it, optional **AlertBanner** (intent soft background, icon, one-line message, action button, dismiss).

### 11.2 `StatCard` & `KpiStrip` (replaces every 2×2 divider grid of the reference)

- `KpiStrip`: responsive row of 4 (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4`).
- `StatCard` anatomy: top row = label (`caption`, muted) + 32px neutral icon chip (right); value (`kpi`, `<Money compact>` or number); bottom row = `<Delta>` + comparison text (muted); optional `Sparkline` (right-bottom, 96×32, series colour `chart-1`, or semantic when the metric is good/bad).
- Variants: `default`, `hero` (`surface-hero`, `display` value, bigger sparkline, used once per page), `alert` (left 3px `bg-{intent}` rule + intent text for e.g. "4d overdue").
- Clicking a StatCard that maps to a filter applies it (e.g. Transactions "Money in" → `group=income`).

### 11.3 Lists

- `ListRow`: 40px `EntityLogo` (rounded-square; real logo from `/public/logos/*.svg` if present, else monogram on a neutral `bg-muted` tile with `text-muted-foreground` initials — **not** colourful random backgrounds), title (`body-strong`), subtitle (`small` muted), right side: value (tabular) + secondary (delta/chip/date). Hover `bg-accent/60`, rounded-lg, whole row clickable when it has a destination.
- `RankedBarRow`: ListRow + a 6px meter underneath (track `bg-muted`, fill per §7.2).
- `TimelineRow` (for bills, payouts, renewals, EMIs): date block on the left (day number + month, `caption`), title + subtitle, amount, status/relative chip ("In 3 days" warning when ≤3 days, negative when overdue).

### 11.4 Meters, rings

- `Meter`: 6px height (8px in hero), rounded-full, optional target tick (2px `--foreground` at 40%), label row above (name left, `value of limit` right), threshold colours per §7.2.
- `Ring`: ≤120px, 10px stroke, track `bg-muted`, value in the center (`kpi`), used for goals only.

### 11.5 Forms & overlays

- Create/edit flows open in a **Sheet** (right, 480px; full-screen drawer on mobile) with sticky footer (Cancel / Primary). Long forms (invoice) are pages.
- `MoneyInput` (currency prefix, large 28px tabular text, thousand separators while typing), `DatePicker` with presets, `Combobox` with icons and "Create new…", `SegmentedControl`.
- Validation with zod; inline errors (`text-negative-text caption`), toast on success (`sonner`, with Undo where destructive).
- Destructive confirms: `AlertDialog`; for "clear all history" require typing the word *DELETE*.

### 11.6 `DataTable` (one component, every table in the app)

- TanStack Table: sorting (multi with shift), global search (debounced 200ms), **faceted filters** (popover with checkboxes + counts + "Clear"), column visibility menu, **density toggle**, page-size select (10/25/50), pagination ("Showing 1–10 of 37", prev/next, page numbers with current = `primary-soft`).
- Row selection with a **floating bulk-action bar** (bottom-center, `bg-popover shadow-lg`, "3 selected · Categorize · Export · Delete · ✕").
- Sticky header; first column sticky on horizontal scroll with an edge shadow; numeric columns right-aligned & tabular; IDs in mono.
- Row actions in a `…` menu (View, Edit, Duplicate, Delete) — do not show three icon buttons on every row; the primary row action is the row click (opens detail sheet / page).
- **Saved views** tabs above the toolbar where specified per page (e.g. All · Income · Expenses · Pending).
- States: skeleton rows (8), empty ("No transactions match these filters" + Clear filters), error (retry).
- Export: "Export CSV" in the toolbar (exports the filtered rows).
- Mobile (<768px): switch to a stacked card list (key fields + amount + status) for Transactions and Invoices; other tables horizontal-scroll with sticky first column.

### 11.7 Misc

`SectionCard` (Card + header/actions/footer slots), `EmptyState`, `InsightCard` (sparkle icon chip in `primary-soft`, one-sentence insight with an emphasised number, "Why?" ghost link → assistant), `FilterBar`, `SegmentedControl`, `CopyButton` (IBAN, IDs), `KeyboardShortcut` (`kbd` style), `Skeleton` variants, `ErrorState` (route-level `error.tsx` styled).

---

## 12. Page-by-page specification

Conventions used below:
- **Layout** is given for `xl` (≥1280px) on the 12-column grid as `[cols]`. Below `xl`, cards stack in the listed order (2-up at `md` where noted).
- Every page starts with `PageHeader` (§11.1). "Actions" lists its buttons (last one is primary).
- Tags: **[kept]** = reference item kept (restyled), **[fixed Dn]** = defect fixed, **[new]** = enterprise addition. Every **[kept]** item is mandatory.
- Mock numbers below are *targets*; the data layer (§13) must generate records that reconcile to them (±rounding).

---

### 12.1 Finance overview — `/dashboard/finance`

**Header:** Title *Finance overview* · Description *Company-wide performance for {period}.* · Meta: "Updated 2 min ago" + refresh · Actions: `Export` (secondary, menu: PDF report / CSV) · `New transaction` (primary).

**Domain alignment (fixes D1):** the reference ships e-commerce widgets on this page. Keep each widget's *shape*, re-frame its content:

| Reference widget | Meridian widget | Shape kept |
|---|---|---|
| Total Orders 155K (+22%, last 4 months) | **Transactions processed** 155K | stat + delta + period chip |
| Total Profit $89.34k (−16%, last one year) | **Net profit (12M)** $89.34K | stat + delta |
| Total Revenue $42.5k (−22%) + mini bars | **Revenue this month** $42.5K, mini grouped bars (this vs last year, 6 months) | stat + mini bars |
| Impression 175K (+24%) + line | **Payment volume** $175K (+24%), sparkline | stat + sparkline |
| Total visitors 23.02K by Desktop/Tablet/Mobile | **Payment channels**: Card / Bank transfer / Digital wallet | split stat card |
| Top Products by Sales | **Top revenue sources** | ranked list |
| Top Products by Volume | **Top counterparties by volume** | ranked list with delta |
| Users table (Role/Plan/Billing/Status) | **Team & access** table (Role/Entity/Approval limit/Status) | filtered data table |

**Layout:**

1. `[12]` **Insights strip** [new] — 3 `InsightCard`s in a row: "Expenses fell **8.4%** vs September, led by Vendor purchases." · "**$1,850** office rent is due in 3 days." · "Cash runway is **14.2 months** at the current burn."
2. `[12]` **KpiStrip** — Revenue this month ($42.5K, −22% vs last month, mini grouped bars instead of sparkline) [kept] · Net profit 12M ($89.34K, −16%) [kept] · Transactions processed (155K, +22%, "Last 4 months") [kept] · Payment volume ($175K, +24%, area sparkline) [kept].
3. `[8]` **Yearly report** [kept, fixed D4] — `ChartCard` "Revenue by stream", description "Monthly, {year} to date", stacked bars Jan → current month, 3 named series: *Products* (chart-1), *Services* (chart-2), *Interest & other* (chart-3); Y in `$K`; legend chips with YTD totals; segmented `YTD | 12M`; tooltip with per-series + total; menu with View as table / CSV.
   `[4]` **Report summary** [kept, fixed D3] — "Monthly avg. $45.58K" headline; three rows (Total income $86,421.65 · Total expense $37,853.45 · Total profit $48,568.20 — profit = income − expense), each: neutral icon chip, label, value, `<Delta>` with intent, and a thin meter showing share of income; footer ghost link "Open full report →" (replaces the full-width solid "View Report" button) which opens a sheet with a P&L table.
4. `[4]` **Payment channels** [kept, fixed D2] — headline "Total payments 23.02K (−6%)"; a 100% stacked horizontal bar (Card 52% chart-1 · Bank transfer 31% chart-2 · Digital wallet 17% chart-3); below, 3 columns: channel name, share %, count (e.g. 11.97K / 7.14K / 3.91K) and a small delta arrow; header action `Details` [kept] (ghost) opens a channel breakdown sheet.
   `[4]` **Top revenue sources** [kept] — 5 `RankedBarRow`s sorted desc: Enterprise subscriptions $32,203 · Advisory services $18,940 · Treasury interest $9,120 · Implementation fees $6,480 · Partner referrals $3,215; bar = share of total.
   `[4]` **Top counterparties by volume** [kept] — 5 rows: logo, name, category, volume (200K / 80K / 30K / 15K / 12.4K txns) and delta pill (+5% / +10% / −20% / +12% / −15%) with intent higher-is-better.
5. `[12]` **Team & access** [kept] — `DataTable`: select · Member (avatar, name, email) · Role (icon + label: Owner, Admin, Approver, Analyst, Viewer) · Entity (Meridian Holdings / Europe / Capital) · Approval limit (`$50,000`, `Unlimited`, `—`) · 2FA (chip On/Off) · Status (Active / Invited / Suspended) · Last active (relative) · `…` (View, Edit permissions, Reset 2FA, Suspend). Toolbar: search, faceted filters Role / Entity / Status (replace the reference's three big selects), "Invite member" (secondary). 25 rows, 5 per page by default.

---

### 12.2 Cash flow — `/dashboard/cash-flow`

**Header:** *Cash flow* · *Inflows and outflows across all accounts.* · Actions: `Export` · `Add transaction`.

1. `[12]` **KpiStrip** [new layout of kept data]: Total inflow $22,300 (higher-is-better) · Total outflow $17,470 (lower-is-better) · Net cash flow +$4,830 [new, computed] · Runway 14.2 months [new].
2. `[8]` **Cash flow chart** [kept, fixed D5] — grouped bars Inflow (chart-1) / Outflow (chart-2) per bucket + **Net** as a 2px line on the same axis (same unit → allowed); segmented `Weekly | Monthly | Yearly` [kept]; compact Y ticks with measured width; legend chips with totals.
   `[4]` **Income vs expense this month** — two stacked StatCards [kept]: *Income this month* $34,600, +12.2% vs last month, area sparkline (positive tone); *Expense this month* $26,180, −8.4% (intent lower-is-better → shows **positive** tone, fixes D6), area sparkline (neutral `chart-2`).
3. `[4]` **Savings goal — Emergency fund** [kept, fixed D7] — compact card: `Ring` 96px at 68% on the left; right: "$6,800 of $10,000", "+$1,200 this month" (positive), projected completion "Mar 2027", milestones row (25/50/75/100% ticks, gold dot for reached milestones); actions: `Add funds` (secondary sm), `…` (Edit goal).
   `[4]` **Top cash flow sources** [kept] — `DivergingBars` list: Client invoices +$18,204 · Freelance projects +$7,340 · Payroll −$6,400 · Vendor purchases −$3,120 · Office rent −$1,850; inflows extend right in chart-1, outflows left in chart-2 from a center line; category under name (Sales / Services / Fixed cost / Variable cost).
   `[4]` **Upcoming bills — next 30 days** [kept, fixed D8] — `TimelineRow`s **sorted by due date**: Office rent $1,850 (in 3 days, warning) · Electricity $164 (in 4 days) · Internet & utilities $210 (in 6 days) · Subscriptions $68 (in 9 days) · Payroll $6,400 (in 12 days); footer total "$8,692 due in 30 days"; row action "Pay" / "Schedule".
4. `[5]` **Recent activity** [kept] — 5 rows: Client invoice #5099 +$3,200.00 (Business Checking) · Office rent −$1,850.00 · Freelance payout +$1,450.00 (Business Savings) · Internet & utilities −$210.00 · Vendor purchases −$320.00; inflows `positive-text`, outflows `foreground` with "−" (§7.2); footer "View all transactions →".
   `[7]` **Cash movements table** [kept] — `DataTable`: Counterparty (avatar/initials + email) · Category (Income/Transfer/Bills/Shopping…) · Account · Amount (signed) · Status (Completed/Pending chips) · `…`. Facets: Category, Status. 8 rows.

---

### 12.3 Net worth — `/dashboard/net-worth`

**Header:** *Net worth* · *Assets minus liabilities across every entity.* · Actions: `Add asset` (secondary) · `Add liability`.

1. `[8]` **Net worth hero** [kept, fixed D9] — `surface-hero` card (the page's signature moment): label "Total net worth", `display` value **$787,079** with count-up, `<Delta +2.3% vs last month>`, segmented `12W | 6M | 1Y | All`; `TimeSeriesArea` (chart-1) **W1–W12 complete**, with min/max markers labelled "12-week low $706K" / "12-week high $787.1K"; one-line narrative below: "Your net worth grew **+$81.1K** over the last 12 weeks."
   `[4]` stacked:
   - **Breakdown** [kept] — Total assets $1.1M · Total liabilities $336.4K · Liquid cash $210.5K (rows with neutral icon chips, intents).
   - **Assets vs liabilities** [kept] — 100% split bar: assets (chart-1) vs liabilities (`--chart-other`), labels with values and debt-to-asset ratio "30.6%".
   - **Liquidity snapshot** [kept] — "27% of net worth is liquid ($210.5K)", `Meter` with a target tick at 20% ("Policy minimum").
2. `[4]` **Asset allocation** [kept, fixed D12] — `Donut` (5 slices: Mutual funds, Bonds, Business cash & bank, Equities, Crypto → slots 1–5), center shows total assets or hovered slice; legend list with value + %.
   `[4]` **Top holdings** [kept, fixed D10] — sorted desc: Growth Mutual Funds $469,728 · Treasury Bonds $215,000 · Business Savings $132,400 · Equity Portfolio $119,974 · Crypto Portfolio $108,281 (logos/monograms, sub-labels).
   `[4]` **Liabilities** [kept] — 5 `RankedBarRow`s with "x% paid off" (`Meter`, positive tone = paid portion): Home loan 15% · Vehicle loan 38% · Credit cards 71% · Education loan 52% · Personal loan 24%; sub-labels lender · monthly payment.
3. `[8]` **Net worth growth rate** [kept, fixed D11] — `DivergingBars` month-over-month %, 12 months, positive above / negative below the zero line, labels on hover, Y in %.
   `[4]` **Debt payoff progress** [kept] — 32% of total debt paid off (`Meter` 8px, positive); rows: Remaining balance $336.4K · Monthly payments $4,705 · Projected debt-free **Mar 2032** · Next milestone "Vehicle loan paid off in 8 months" (gold milestone dot).
4. `[12]` **Assets & liabilities register** [kept] — `DataTable`: Name + institution · Category (Bank/Investment/Loan/Card) · Type chip (Asset = `primary-soft`, Liability = neutral outline) · Amount (assets positive-text "+", liabilities foreground "−") · Last updated · `…`. Saved views: All · Assets · Liabilities. 10 rows (include liabilities, the reference only showed assets).

---

### 12.4 Transactions — `/transactions`

**Header:** *Transactions* · *Every movement across your accounts.* · Actions: `Import CSV` (secondary) · `Add transaction` (primary, `N` shortcut).

1. `[12]` **KpiStrip** [kept]: Money in $7.3K (click → filter Income) · Money out $8.4K · Net −$1.1K (intent higher-is-better → negative tone) · Upcoming $2.68K (next 7 days, warning chip "4 scheduled").
2. `[12]` **Transactions table** [kept, fixed D17, D28]
   - Saved views: All · Income · Expenses · Pending · Flagged.
   - Toolbar: search (merchant, account, note) · faceted filters Group, Category, Status, Account, Method · date-range (inherits global period) · column visibility · density · Export CSV · page size (reference "Show 10").
   - Columns: select · Date (sorted desc, grouped by day with sticky day-headers "Today", "Yesterday", "Mon, Oct 26" showing day net) · Merchant (`EntityLogo` + name + sub-category) · Group chip (Income `positive-soft` / Expense neutral / Transfer `info-soft`) · Category · Account (mono masked "Business Checking •• 1234") · Method (Bank transfer, Wallet, Auto pay, Card, Cash) · Amount (right, signed per §7.2) · Status chip (Completed/Pending/Failed — label, not a lone check icon) · `…` (View details, Edit, Split, Flag, Delete).
   - Row click → **Transaction detail sheet** [new]: big amount, status timeline (Created → Authorized → Settled), merchant card, account, method, category (editable combobox), tags, note, receipt dropzone, "Similar transactions" mini list.
   - 37 rows of mock data.
3. **Add transaction sheet** [kept, upgraded] — fields: Direction (segmented *Money in / Money out*, default out) · Amount (`MoneyInput`) · Category (combobox with icons, filtered by direction) · Date (DatePicker, default today) · Merchant (combobox + create) · Account (select with balances) · Method (select) · Note (textarea) · Attach receipt [new]. Validation with zod; on submit: toast "Transaction added" with *Undo*, row appears at top with a 1s highlight.

---

### 12.5 Monthly analytics — `/money-management/monthly-analytics`

**Header:** *Monthly analytics* · *Spending, income and subscriptions for {month}.* · Actions: month picker (`October 2026`, prev/next arrows) [kept] · `Export`.

1. `[12]` **KpiStrip** [kept]: Total spend $1.02K (+0.7% vs last month, lower-is-better) · Avg daily spend $33.02 · vs last month +0.7% → replace with **Savings rate 86.9%** [new, computed: net/income] and move "+0.7%" into the Total-spend delta · Top category *Food* ($260.60, 25% of spend).
2. `[12]` **Insights strip** [new] — 2–3 InsightCards (e.g. "Transport is **31%** above your 6-month average").
3. `[7]` **Spend trend** [kept, fixed D13] — bars for the last 6 months (May → Oct) with the current month highlighted (others at 55% opacity), dashed reference line = 6-month average; Y `$0–$1.2K`.
   `[5]` **Spend by category** [kept, fixed D12] — `Donut`: Food, Bills, Shopping, Transport, Entertainment (slots 1–5) + Miscellaneous as **Other** (neutral); center = total spend.
4. `[6]` **Top categories** [kept] — ranked rows: Food $260.60 · Bills $260.29 · Shopping $238.84 · Transport $109.27 · Entertainment $81.94 · Miscellaneous $72.70; meter = share of total spend (primary).
   `[6]` **Recent expenses** [kept] — 5 rows: Pet Supplies Plus −$16.24 (Oct 28) · Bay Area Transit −$6.35 · Shell Gas Station −$23.53 · Hair Salon −$22.87 · Chipotle −$14.25; category icon chip, amount in `foreground` with "−" (not red), footer link to Transactions filtered by month.
5. `[4]` **Spending streaks** [kept] — three stat rows with neutral icon chips (no grey filled boxes): Current no-spend streak 0 days · Longest no-spend streak 2 days (gold trophy icon chip) · Highest spend day $151.41 on Oct 7, 2026.
   `[4]` **Income vs expense** [kept] — Income $7,792.00 / Expense $1,023.64 / Net $6,768.36; one horizontal comparison bar (income chart-1 vs expense chart-2) + savings-rate ring 64px.
   `[4]` **Subscriptions** [kept] — header shows "$96.45 / month · 6 active"; rows sorted by next renewal: iCloud+ $2.99 (renews in 2 days, warning) · Netflix $15.49 · Gym membership $45.00 · Spotify $10.99 · Discord Nitro $9.99 · Dropbox $11.99; each with logo, "Renews {date}", cadence chip "Monthly"; row `…` (Cancel reminder, Mark as business).
6. `[12]` **Daily spend** [kept, fixed D14] — `CalendarHeatmap` last 180 days, 7 rows (S M T W T F S) × ~26 week columns, **fluid** cell size (CSS grid `repeat(26, minmax(0,1fr))`, square cells via `aspect-square`, 3px gap) so it fits without scrolling at ≥1024px; month labels on top; sequential ramp `--seq-1…7`, zero = `bg-muted`; tooltip "Wed, Oct 7 · $151.41 · 6 transactions"; legend "Less ▢▢▢▢▢ More" bottom-right.

---

### 12.6 Budget — `/money-management/budget`

**Header:** *Budget* · *Track spending against monthly limits.* · Actions: month picker · `Edit budgets` (secondary) · `Add spend` [kept] (primary).

1. `[12]` **KpiStrip** [kept]: Total budgeted $1.99K · Spent so far $1.02K (51%) · Remaining $966.36 · Days left in month 3.
2. `[7]` **Budget by category** [kept] — rows: Food $260.60 of $650.00 · Shopping $238.84 of $400.00 · Bills $260.29 of $450.00 · Entertainment $81.94 of $120.00 · Transport $109.27 of $220.00 · Miscellaneous $72.70 of $150.00. Each: icon chip, name, "spent of limit", `Meter` with threshold colours (§7.2) and a **today-pace tick** (where spend "should" be today); inline **edit limit** popover on the pencil [kept] (MoneyInput + Save).
   `[5]` **Budgeted vs actual** [kept] — `GroupedBars` per category: budget = ghost bar (dashed outline), actual = chart-1 (bars over budget get a `--negative` 2px top cap and an icon in the tooltip); horizontal category labels (no rotated text — use horizontal bars if labels don't fit).
3. `[5]` **Total budget used** [kept] — 51%, "$1,023.64 of $1,990.00", `Meter` 8px; tiles: Projected savings $966.36 (positive) · Ideal pace $64.19/day · Actual pace $36.56/day with an "On track" positive chip.
   `[7]` **Budget adherence history** [kept, fixed D15] — last 6 months: actual spend bars (chart-1) + **budget as a step line** (`--chart-other`, 2px dashed) on the same axis; months over budget flagged with a small negative marker.
4. `[7]` **Needs attention** [kept] — categories ranked by % used with status chips: Entertainment 68% · Shopping 60% · Bills 58% · Transport 50% · Miscellaneous 48% · Food 40%. Show chip tones by threshold (≥90% negative "At risk", ≥60% warning "Watch", else neutral "OK"); projected end-of-month spend per row.
   `[5]` **Upcoming bills** [kept, fixed D16] — content-height card; iCloud+ $2.99 due Oct 30, 2026 as a `TimelineRow`, then a compact empty-state line "No other bills due this month" with "View all bills →".

---

### 12.7 Accounts — `/accounts`

**Header:** *Accounts* · *Bank accounts and digital wallets.* · Actions: `Transfer` (secondary) · `Add account` [kept] (primary).

1. `[12]` **KpiStrip** [kept]: Total balance $286.99K (hero variant allowed here) · Bank accounts 4 · Digital wallets 2 · This month −$1.4K (net change, higher-is-better).
2. `[12]` **Balance by institution** [new] — single 100% stacked bar (American Bank, Chase, Bank of America, PayPal, Amazon Pay → slots 1–5) with legend values.
3. Segmented filter: All · Bank accounts · Digital wallets. Grid `[4][4][4]` of **Account cards** [kept]: Business Checking (American Bank, •• 1234, $48,250.75, *Primary* gold chip + *Active*) · Business Savings (American Bank, •• 5678, $132,400.00, Active) · Payroll Account (Bank of America, •• 9012, $21,875.40, Active) · Reserve Fund (Chase, •• 4471, $76,500.00, **Frozen** = info chip with snowflake, not orange) · PayPal Business (PayPal Inc., f•••@meridian.app, $6,840.20, Active) · Amazon Pay (p•••@meridian.app, $1,120.50, Active).
   Card anatomy: logo + name + institution · status chips (top-right) · balance (`kpi`, `<Money>`) · 30-day balance sparkline · footer row: masked number (mono) · "Synced 18 min ago" · `…` (Transfer, Statements, Details, Freeze/Unfreeze, Set as primary). Hover lift. Click → **Account detail sheet** [new] (balance chart 90d, recent transactions, account details with copy buttons).
4. **Add account dialog** [new] — step 1: search institution (logo grid), step 2: account type, nickname, currency, mark as primary → success state.

---

### 12.8 Cards — `/cards`

**Header:** *Cards* · *Credit and debit cards across all accounts.* · Actions: `Add card` [kept].

1. `[12]` **KpiStrip** [kept]: Total cards 6 · Credit cards 4 · Debit cards 2 · Due soon 2 (warning alert variant).
2. `[12]` **Credit utilization** [kept] — $11.27K of $48K (23.5%), `Meter` with segments per card (slots 1–4) and a 30% target tick labelled "Healthy < 30%"; legend per card.
3. Grid `[6][6]` of **Card panels** [kept, redesigned]: left = modern card art, right = details.
   - **Card art** (replaces skeuomorphic images): 1.586 aspect ratio, `rounded-2xl`, matte gradient themes by tier — *Sapphire* (`oklch(0.42 0.17 266)` → `oklch(0.3 0.12 280)`), *Graphite* (`oklch(0.3 0.015 264)` → `oklch(0.2 0.02 264)`), *Aurum* (`oklch(0.78 0.11 82)` → `oklch(0.62 0.12 70)`, dark text), *Pearl* (`oklch(0.97 0.005 264)` → `oklch(0.9 0.01 264)`, dark text) — subtle noise texture + diagonal sheen on hover; content: network wordmark (VISA / Mastercard / Amex / Discover as simple SVG text marks), contactless icon, minimal outline chip, masked number in Geist Mono, holder ALEXANDER REED, expiry. Frozen cards get a frosted overlay with a snowflake.
   - **Details:** type (Credit/Debit) · status chips (Default = gold, Due soon = warning, Active, Frozen = info) · balance / limit · utilisation `Meter` · statement due date & minimum due (credit) · linked account (debit) · actions: `Freeze` toggle, `Set limit`, `View transactions`, `Reveal details` (confirm dialog, then shows number for 30s).
   - Cards: Visa •• 4242 (credit, default, due soon, 08/28) · Mastercard •• 8410 (credit, due soon, 03/27) · Amex •• 0005 (credit, frozen, 11/26) · Visa •• 1234 (debit, 06/29) · Discover •• 9012 (debit, 01/28) · Mastercard •• 3355 (credit, 05/27).

---

### 12.9 Investments — shared pattern

All five investment pages share: `PageHeader` with a **live indicator** ("● Live · prices delayed 15 min", pulsing dot `bg-positive`, pauses when the tab is hidden) · `KpiStrip` (Invested · Current value · Day's P&L · Overall P&L — P&L tiles use semantic tones and show % alongside $) · a performance chart · distribution cards · movers/watchlist · a holdings `DataTable` with `Add …` action. Live values tick every 3s via `useLiveQuotes` (seeded random walk ±0.4%) with a 600ms flash; all KPIs recompute from holdings × live prices (fixes D19).

Holdings tables share: logo + name + ticker (mono, muted) · sortable numeric columns right-aligned · **Weight** column [new] (% of portfolio + 40px mini meter) · 1D return as a soft pill · Total return as signed text · row `…` (Edit, Buy more, Sell, Set alert, Remove) — replaces the lone pencil icon · row click → holding detail sheet (price chart 1Y, position stats, transactions).

---

### 12.10 Equities — `/investments/equities`

**Header:** *Equities* · live indicator · Actions: `Set alert` (secondary) · `Add investment` [kept].

1. `[12]` **KpiStrip** [kept]: Invested amount $106.65K · Total holding $119.61K · Day's P&L −$1.09K (−0.91%) · Overall P&L +$12.96K (+12.2%).
2. `[8]` **Performance & benchmarks** [kept] — tabs *Performance* / *Comparison* [kept]; ranges `1D 1W 1M 1Y All` [kept]. Performance = `TimeSeriesArea` of portfolio value with invested-capital as a dashed step line (same axis). Comparison = indexed to 100 at range start: Portfolio (chart-1, 2px) vs S&P 500 (chart-3, 1.5px) vs NASDAQ-100 (chart-4, 1.5px), end-labels with % return. X ticks horizontal (no rotated labels), max 6.
   `[4]` **Sectorial distribution** [kept, fixed D30] — radar replaced by `RankedBars`: Technology, Telecommunication, ETF, Healthcare, Other (neutral) with % and value; toggle `Bars | Donut`.
3. `[4]` **Geographical distribution** [kept] — 100% stacked bar + list with flag emoji/ISO code: United States $75.5K (8 holdings) · India · South Korea · Canada · Other; slots 1–4 + Other.
   `[8]` **Dividends** [kept] — stacked bars, last 12 months (Nov → Oct), Y axis in **$** (reference had unit-less 0–80), series = top 3 payers (chart-1..3) + Other; header stats: "TTM dividends $412.60 · Yield 0.34%"; next expected payout chip.
4. `[4]` **Watchlist** [kept] — Tesla TSLA $248.50 · NVIDIA NVDA $141.20 · Amazon AMZN $218.75 · Microsoft MSFT $512.30 · Disney DIS $96.40 · Adobe ADBE $412.90; each row adds a 1D sparkline (64×24) and a day-change pill (replaces bare arrows); `+ Add symbol` footer.
   `[4]` **Top gainers** [kept] — META +76.90% · QQQ +55.48% · GOLDBEES +40.68% · AAPL +37.60% · VOO +33.07% · 6758.T +27.83% (positive text, sorted).
   `[4]` **Top losers** [kept] — PYPL −16.42% · SPOT −15.34% · NFLX −14.39% · INFY −14.29% · 005930.KS −13.69% · SAP.DE −12.92% (negative text).
5. `[12]` **Holdings** [kept] — columns: Name/ticker · Avg. buy price · Qty · Invested · Purchase date · Current value · Weight [new] · 1D return · Total return · `…`. Search "name, symbol" [kept], page size [kept], `Add investment` [kept]. 19 holdings (Spotify, Huawei, Samsung, PayPal, Sony, Nippon India Gold ETF, HDFC Bank, Shopify, Infosys, Johnson & Johnson, Apple, Meta, Microsoft, NVIDIA, QQQ, VOO, SAP, Netflix, Tesla).

---

### 12.11 F&O (Futures & Options) — `/investments/fno`

**Header:** *Futures & options* · live indicator · "Next expiry: Oct 29, 2026 (tomorrow)" warning chip · Actions: `Add position` [kept].

1. `[12]` **KpiStrip** [kept]: Open positions 17 · Total invested $21.36M · Day's P&L +$85.85K · Overall P&L +$110.13K.
2. `[6]` **Top call positions** [kept, fixed D20] — compact list rows (no inner horizontal scroll): contract (mono, e.g. `TATASTEEL 165 CE`) + underlying · lots · invested · P&L (semantic, signed). Rows: TATASTEEL 165 CE · NIFTY 25200 CE · BANKNIFTY 52000 CE · FINNIFTY 24500 CE.
   `[6]` **Top put positions** [kept] — INFY 1600 PE · NIFTY 24800 PE · BANKNIFTY 51000 PE · USDINR 87.5 PE.
3. `[6]` **Top OI gainers** [kept] — instrument, contract, OI change % with a `RankedBarRow` meter in `--positive` (muted 70% opacity): TATASTEEL +22.60% · BANKNIFTY +18.70% · NATURALGAS +15.20% · NIFTY +12.40% · SILVER +9.10% · COPPER +7.30%.
   `[6]` **Top OI losers** [kept] — meters in `--negative` (70%): INFY −8.90% · NIFTY −6.10% · FINNIFTY −5.80% · USDINR −4.30% · NICKEL −4.10% · CRUDEOIL −3.60%.
4. `[6]` **Commodities positions** [kept] — GOLD FUT, SILVER FUT, CRUDEOIL FUT, NATURALGAS FUT, COPPER FUT, NICKEL FUT: lots, total P&L (semantic), commodity icon monogram.
   `[6]` **Positions expiring soon** [kept, fixed D21] — `TimelineRow`s; expiry chip is **warning only when ≤2 days** ("Tomorrow"), neutral otherwise; lots; total P&L.
5. `[12]` **Current positions** [kept] — columns: # · Contract (logo/monogram + underlying) · Direction (Long = `primary-soft` chip with ↗, Short = outline chip with ↘ — not green/red) · Avg. price · Qty (lots) · LTP (live flash) · Expiry (relative + date) · Day return · Total return · `…` (Edit, Square off, Roll over, Set stop-loss). Saved views: All · Options · Futures · Expiring this week. 17 rows.

---

### 12.12 Crypto — `/investments/crypto`

**Header:** *Crypto* · live indicator (24/7) · Actions: `Add investment` [kept].

1. `[12]` **KpiStrip** [kept]: Invested $72.59K · Total holding $108.81K · Day's P&L +$1.95K · Overall P&L +$36.21K (+49.9%).
2. `[8]` **Portfolio performance** [kept, fixed D19] — header mini-stats Invested / Current value (**same numbers as the KPIs**); ranges `1D 1W 1M 1Y All` [kept]; current value `TimeSeriesArea` (chart-1) + invested capital dashed step line.
   `[4]` **Allocation distribution** [kept] — `Donut`: Blue chip, Alt coins, DeFi, Meme coins (slots 1–4) + Other; center shows hovered slice ("$31.8K · Alt coins · 9 coins").
3. `[6]` **Coin distribution** [kept, fixed D30] — radar replaced by `RankedBars`: Bitcoin, Ethereum, Solana, BNB, Other (with coin logos, % and value).
   `[6]` **Watchlist** [kept] — ARB $1.24 · OP $2.86 · ATOM $8.42 · NEAR $5.67 · APT $9.15 · SUI $3.98 (sparkline + 24h pill).
4. `[6]` **Top gainers** [kept] — SOL +109.09% · DOGE +100.00% · BNB +89.11% · BTC +61.56% · ETH +51.33% · SHIB +50.41%.
   `[6]` **Top losers** [kept] — ADA −22.41% · ATOM −22.15% · UNI −21.87% · LTC −19.10% · MATIC −18.31% · XRP −17.57%.
5. `[12]` **Holdings** [kept, fixed D18] — columns: Name/symbol · Avg. price (**adaptive precision**: SHIB `$0.0000121`) · Quantity (trimmed decimals, thousands separators) · Invested · Purchase date · Current value · Weight [new] · 24h return · Total return · `…`. 18 rows (Algorand, Fantom, NEAR, Chainlink, Shiba Inu, XRP, Dogecoin, Solana, Litecoin, Polkadot, Bitcoin, Ethereum, BNB, Cardano, Polygon, Uniswap, Cosmos, Arbitrum).

---

### 12.13 Mutual funds — `/investments/mutual-funds`

**Header:** *Mutual funds* · "NAV as of Oct 27, 2026" meta · Actions: `Start SIP` (secondary) · `Add new fund` [kept].

1. `[12]` **KpiStrip** [kept]: Invested $430.07K · Total holding $469.73K · Day's P&L +$1.73K · Overall P&L +$39.66K · (XIRR 9.8% as sub-label of Overall P&L [new]).
2. `[6]` **Sector allocation** [kept] — `Donut` + table side-by-side: Technology 24.80% · Financial services 16.14% · FMCG 10.48% · Corporate debt 9.44% · Other 39.15% (neutral, listed last even though largest — "Other" is always last).
   `[6]` **Investment allocation** [kept] — Equity 39.20% · Hybrid 19.78% · Index 14.54% · International 11.07% · Other 15.40%.
3. `[6]` **Top gainers** [kept] — Fidelity Small Cap Growth +25.20% · Fidelity Contrafund +24.69% · T. Rowe Price Balanced +24.30% · SPDR Gold MinerShares +23.87% · Vanguard 500 Index +19.18% · Franklin Templeton Flexi Cap +19.05% (AMC as sub-label).
   `[6]` **Top losers** [kept] — JPMorgan Small Cap Equity −15.54% · BlackRock Global Allocation −15.49% · BlackRock Technology Opportunities −13.59% · Charles Schwab Emerging Markets −13.30% · Charles Schwab US Mid-Cap Index −13.08% · Fidelity Government Income −8.10%.
4. `[6]` **Watchlist** [kept] — Fund / NAV / day change: Dodge & Cox Stock $268.15 +0.74% · PIMCO Total Return $9.84 −0.12% · ARK Innovation $45.62 −2.85% · Vanguard Wellington $78.90 +0.41% · Fidelity Blue Chip Growth $152.34 +1.23% · T. Rowe Price Dividend Growth $68.47 −0.38%.
   `[6]` **Upcoming recurring investments (SIP)** [kept] — `TimelineRow`s: T. Rowe Price Balanced (in 4 days · Nov 1, NAV $156.60) · Franklin Templeton Flexi Cap (Nov 3) · Vanguard 500 Index (Nov 5) · American Funds Growth Fund of America (Nov 7) · Schwab US Mid-Cap Index (Nov 9) · Fidelity Small Cap Growth (Nov 10); amount per SIP + `Repeat` chip; footer shows the total SIP amount due this month (computed from the schedules).
5. `[12]` **Holdings** [kept] — columns: Fund (logo + AMC) · Invested · Recurring amount ("$300/mo" chip or "—") · 1D change · Avg. NAV · Current NAV · Weight [new] · Total return · `…` (Edit SIP, Pause SIP, Redeem). 18 rows.

---

### 12.14 Bonds & treasury bills — `/investments/bonds-and-treasury-bills`

**Header:** *Bonds & T-Bills* · *Fixed-income holdings and upcoming cash flows.* · Actions: `Add investment` [kept].

1. `[12]` **KpiStrip** [kept]: Invested $207.49K · Avg. maturity 1.8 yrs · No. of securities 10 · Weighted avg. yield 7.27%.
2. `[4]` **Investment weight** [kept] — `Donut`: 13-Week T-Bill 19.0% ($39,500) · 26-Week T-Bill 14.1% ($29,256) · US Treasury Note 4.25% 2028 11.9% ($24,625) · State of California GO 3.50% 2031 10.3% ($21,340) · Other 44.7% ($92,771); legend names truncate with tooltip (reference truncated with "…" and no way to read it).
   `[4]` **Investment by rating** [kept, fixed D22] — **ordinal** 100% stacked bar + list in order AAA (6 bonds, 67.0%, $139,047) → AA (2, 17.6%, $36,415) → BBB (1, 6.4%, $13,230) → BB (1, 9.1%, $18,800) using `--seq-7 … --seq-4`; bracket labels "Investment grade 90.9%" / "High yield 9.1%" (warning chip).
   `[4]` **Investment by security type** [kept] — `Donut`: Treasury bill 33.1% · Corporate bond 25.9% · Municipal bond 16.7% · Government bond 11.9% · Other 12.4%.
3. `[7]` **Maturity ladder** [new] — bars of principal maturing per year (2026 → 2033), chart-1, tooltip lists securities.
   `[5]` **Upcoming payouts** [kept] — `TimelineRow`s: Apple 3.85% Notes 2027 $288.75 (**Today** — `primary-soft` chip) · Microsoft 4.10% 2031 $205.00 (Today) · US Treasury Note 4.25% 2028 $531.25 (in 31 days) · 13-Week T-Bill maturity redemption $40,000.00 (in 31 days) · Ford 6.10% 2026 $305.00 (in 31 days) · TIPS 2030 $166.25 (in 61 days).
4. `[12]` **Holdings** [kept] — # · Security (logo/monogram + issuer) · Invested · Yield (with "implied" muted suffix for discount instruments) · Units · Payout type chip (Half-yearly / Quarterly / Yearly / At maturity) · Security type · Rating chip [new] · Maturity date · `…`. 10 rows (incl. TIPS 2030 1.75%, Zero-coupon 2033, Chicago Revenue 4.00% 2027).

---

### 12.15 Insurance premiums — `/insurance-premiums`

**Header:** *Insurance premiums* · *Policies, coverage and upcoming payments.* · Actions: `Add policy` [kept].

0. **AlertBanner** (negative) [new]: "Geico Auto premium of $145.00 is 3 days overdue." → `Pay now` · `Set up autopay`.
1. `[12]` **KpiStrip** [kept]: Total annual premium $6.32K · Total coverage $1.99M · Active policies 5 · Next payment due "3 days overdue" (alert variant, negative).
2. `[7]` **Your policies** [kept] — rows (6): Health · BlueShield Health (HLT-88234-A, $420.00 / quarterly, Due soon) · Life · Prudential Life (LIF-40921-C, $1,850.00 / yearly, Active) · Vehicle · Geico Auto (VEH-11287-B, $145.00 / monthly, Overdue) · Home · State Farm Home (HOM-73456-D, $980.00 / yearly, Active) · Travel · Allianz Travel (TRV-90112-E, $65.00 / yearly, Active) · Health · Kaiser Permanente (HLT-55019-F, $210.00 / monthly, Lapsed). Each row adds coverage amount and renewal date; policy number in mono; status chips per §9.4; click → policy detail sheet (coverage, beneficiaries, documents, payment history).
   `[5]` **Upcoming renewals** [kept] — `TimelineRow`s sorted: Geico Auto (overdue since Oct 25, $145.00, negative chip) · BlueShield Health (Nov 2, $420.00) · Prudential Life (Dec 9, $1,850.00) · State Farm Home (Feb 25, 2027, $980.00) · Allianz Travel (May 26, 2027, $65.00).
3. `[7]` **Premium by policy type** [kept] — `Donut` (center "$6.3K per year") + legend table: Life 29% $1.9K · Vehicle 28% $1.7K · Health 27% $1.7K · Home 16% $980 · Travel 1% $65 (slots 1–5; **no coloured icon tiles** — the reference used solid green tiles).
   `[5]` **Autopay coverage** [kept] — "3 of 5 on autopay" `Meter` (positive = covered); "Paid manually" list: Vehicle · Geico Auto, Travel · Allianz Travel with `Set autopay` (secondary sm) → dialog (choose funding account, day of month, confirm).

---

### 12.16 Loans & EMIs — `/emis`

**Header:** *Loans & EMIs* · *Loans, payoff progress and upcoming instalments.* · Actions: `Prepayment simulator` (secondary) · `Add loan` [kept].

0. **AlertBanner** (negative) [new]: "Chase Auto Finance EMI of $610.00 is 4 days overdue." → `Pay now`.
1. `[12]` **KpiStrip** [kept]: Total monthly EMI $4.21K · Total outstanding balance $283.97K · Active loans 5 · Next payment due "4 days overdue" (alert variant).
2. `[7]` **Your loans** [kept] — rows (6): Home loan · Wells Fargo Home Loans (month 36 of 240 · 6.75% APR · $2,450.00/month · Due soon) · Vehicle loan · Chase Auto Finance (42 of 60 · 5.90% · $610.00 · Overdue) · Personal loan · SoFi (8 of 36 · 11.50% · $480.00 · Active) · Education loan · Sallie Mae (174 of 180 · 4.50% · $390.00 · Active) · Credit card EMI · Amex EMI Plan (5 of 24 · 14.99% · $275.00 · Due soon) · Vehicle loan · Toyota Financial Services (42 of 42 · 4.90% · $500.00 · Closed). Add a thin tenure meter under each row (months elapsed / total).
   `[5]` **Upcoming EMI payments** [kept] — Chase Auto Finance $610.00 (overdue since Oct 24) · Amex EMI Plan $275.00 (Oct 31) · Wells Fargo $2,450.00 (Nov 3) · Sallie Mae $390.00 (Nov 12) · SoFi $480.00 (Jan 26, 2027 — fix: monthly loans must show next month; recompute to Nov dates).
3. `[6]` **Payoff progress** [kept, fixed D23] — `Meter` per loan (positive fill) with label "15% · $261.8K left": Wells Fargo 15% · Amex 21% · SoFi 22% · Chase 70% · Sallie Mae 97% · **$2.3K left** (reconciled: 6 instalments of $390 remain); 25/50/75% milestone ticks.
   `[6]` **Interest cost** [kept] — "$267.7K total interest payable across all loans"; rows with bar = interest as share of the loan's total cost (sequential tone `--seq-4`, not green): Wells Fargo $238K (40%) · Sallie Mae $22.2K (32%) · Chase $4.6K (13%) · SoFi $2.3K (13%) · Amex $600 (9%); the reference's explanatory footnote kept as `caption`.
4. **Prepayment simulator sheet** [new] — select loan, slider "extra per month" ($0–$1,000) or one-time amount → outputs: interest saved, months saved, new payoff date, mini before/after line chart (two series, same axis).

---

### 12.17 Invoices — `/invoices/list`

**Header:** *Invoices* · *Billing, collections and receivables.* · Actions: `Export` · `Create invoice` [kept].

1. `[12]` **KpiStrip** [kept]: Clients 25 · Invoices 25 · Paid $23.3K (positive) · Unpaid $50.07K (warning, with "8 overdue" sub-label).
2. `[12]` **Receivables aging** [new] — 100% stacked bar using ordinal ramp: Current · 1–30 days · 31–60 · 60+ (amounts + counts), click a segment to filter.
3. `[12]` **Invoice table** [kept, fixed D24/D25/D28] — saved views All · Draft · Sent · Paid · Overdue; columns: select · ID (`#5099` mono, link) · Status chip (Paid / Partially paid / Sent / Overdue / Draft — labelled, replaces lone icons) · Client (avatar + name + role) · Total · Issued (`formatDate`) · Due (relative when < 7 days, negative chip when overdue) · Balance ("Paid" positive chip, amount, or "Credit $78.00" info chip for overpayments) · `…` (View, Send reminder, Duplicate, Download PDF, Delete). Search "ID or client" [kept], status filter [kept], page size [kept]. Bulk: Send reminders, Export, Delete. 25 rows. Row click → `/invoices/view/[id]`.

---

### 12.18 Invoice detail — `/invoices/view/[id]` (e.g. 5099)

**Header:** breadcrumb Invoicing / Invoices / #5099 · Title "Invoice #5099" + status chip (Unpaid / Paid / Overdue) · Actions [kept]: `Download PDF` · `Print` · `Send invoice` (primary) + `…` (Record payment, Duplicate, Edit, Void).

Layout: `[8]` **document** · `[4]` **side panel**.
- **Document** (a "paper" surface: `bg-card`, `shadow-sm`, 48px padding, max-width 820px, print-ready via `@media print`): header row — Meridian logo + company address (Office 149, 450 South Brand Brooklyn, San Diego County, CA 91905, USA · phones) [kept] vs. "INVOICE" overline, `#5099`, Date issued Sep 28, 2026, Date due Oct 31, 2026 [kept]. Two columns: **Invoice to** — Jack Alfredo, 6975 Cedar Bend, phone, email [kept]; **Bill to** — Total due $3,588.00, Bank name American Bank, Country United States, IBAN (mono, grouped, copy button), SWIFT ABUS45 [kept]. Line-items table [kept]: Item · Description · Hours · Rate [new] · Qty · Total — totals must equal hours × rate (reconcile; reference rows don't). Footer: Salesperson Tommy Shelby, "Thanks for your business" [kept]; totals block — Subtotal $3,120.00 · Discount $0.00 · **Tax (15%) $468.00** (fixed D26) · **Total $3,588.00** (h2, top border). Note [kept].
- **Side panel:** amount due card (big figure, due relative chip, `Record payment`); **Activity timeline** [new] (Created Sep 28 · Sent Sep 28 · Viewed Oct 2 · Reminder sent Oct 28 · Paid —); client card (contact, lifetime billed); attachments.
- **Send invoice dialog:** to/cc, subject, message (prefilled), attach PDF toggle, preview thumbnail → toast.

---

### 12.19 Create invoice — `/invoices/create`

**Header:** *New invoice* · "Draft · autosaved 10s ago" meta · Actions [kept]: `Save draft` (secondary) · `Send invoice` (primary). `Preview` toggle (segmented *Edit | Preview | Split*) [new].

Form sections (cards, `[8]`), with a sticky **summary card** `[4]` (subtotal, discount, tax, total, currency select, due-date presets *Net 15 / Net 30 / Net 60*, primary actions duplicated at the bottom):
1. **Invoice details** [kept] — Invoice number "Auto-generated" (read-only mono), Date issued (default today), Date due (DatePicker + presets).
2. **From** [kept] — company block (read-only, "Edit in settings" link).
3. **Invoice to** [kept] — customer combobox (search existing / "+ New customer" sheet), Email, Phone, Address (auto-filled from customer).
4. **Bill to / payment details** [kept] — Bank name, Country (combobox), IBAN (validated + formatted), SWIFT code (validated).
5. **Line items** [kept] — editable table: drag handle · Item name · Description · Cost (rate) · Hours · Price (computed, read-only) · delete; `+ Add item` [kept]; keyboard: `Enter` adds a row.
6. **Salesperson** [kept] (combobox of team members) · **Discount %** [kept] · **Tax %** [kept] · **Note** [kept] (textarea, default "Thanks for your business").
Validation (zod): at least one item, positive numbers, valid dates (due ≥ issued). Unsaved-changes guard on navigation.

---

### 12.20 Recurring invoices — `/invoices/recurring`

**Header:** *Recurring invoices* · *Automated billing schedules.* · Actions: `New recurring invoice` [kept].

1. `[12]` **KpiStrip** [new]: Active schedules 4 · Monthly recurring revenue $13.3K (computed: active schedules normalised to a month) · Next run "Nov 1 · Jack Alfredo" · Paused / stopped 2.
2. `[12]` **Schedules table** [kept, fixed D27/D28] — columns: ID (`RINV-1001` mono) · Client (initials avatar + email) · Frequency (Monthly / Weekly / Quarterly / Yearly / Every 10 days) · Next run (relative to **today**, e.g. "Nov 1, 2026 · in 4 days"; stopped → "—") · Amount · Status chip (Active / Paused / Stopped — labelled, replaces play/pause/stop icons) · `…` (Run now — replaces the lightning icon, Pause/Resume, Edit, Delete). Search [kept], status filter [kept], page size [kept]. 6 rows (RINV-1001…1006, amounts $2,511.60, $1,667.50, $3,928.32, $3,082.00, $1,766.40, $3,277.50).
3. **New recurring invoice sheet** [kept, upgraded]: client, template (existing invoice or line items), frequency (preset or "every N days/weeks/months"), start date, end (never / after N runs / on date), auto-send toggle, payment terms; preview of the next 3 run dates.

---

### 12.21 Invoice reminders — `/invoices/reminders`

**Header:** *Invoice reminders* · *Automatic and manual payment reminders.* · Actions: `Reminder rules` (secondary) · `New reminder` [kept].

1. `[12]` **Reminders table** [kept, fixed D28] — columns: ID (`REM-1001` mono) · Invoice (link chip `#5099`) · Client (avatar, name, role) · Due date · Remind on (date + rule text: "3 days before", "On due date", "7 days before", "3 days after (overdue)", "Custom date") · Channel [new] (Email / SMS icons) · Status chip (Scheduled / Sent / Failed — replaces clock/check/× icons) · `…` (Send now — replaces the paper-plane icon, Edit, Delete). Search [kept], status filter [kept], page size [kept]. 7 rows.
2. **Reminder rules sheet** [new] — rule builder list: when (X days before / on / after due), channel, template; toggle per rule; preview of the email.

---

### 12.22 Settings — `/settings/[tab]`

**Header:** *Settings* · *Manage your workspace, profile and security.* Layout: `[3]` sticky vertical tab list (icons) · `[9]` content made of `SectionCard`s with titles/descriptions, form rows as `label+description` left / control right. A sticky **"You have unsaved changes · Discard · Save"** bar appears when a form is dirty.

Tabs (all [kept] unless marked):
1. **General** — Language (English; includes فارسی option → sets `dir="rtl"`) · Currency (US Dollar (USD)…) · Timezone ((UTC−05:00) Eastern Time — New York…) · Fiscal year start (January…) · Date format [new] · Number format [new].
2. **Profile** — Photo (JPG/PNG/WEBP, max 2 MB, dropzone + crop) · Full name · Email (used for sign-in) · Phone · Investor risk profile (Conservative / Moderate / Aggressive segmented) · Save changes.
3. **Security** — Password (current, new, confirm, strength meter, rules checklist) · Two-factor authentication (Enabled via authenticator app — chip + Disable) · PIN / biometric app lock (switch) · Active sessions (MacBook Pro — this device, Chrome on macOS · New York · 192.168.1.24 · Active now; iPhone 15 Pro — Safari · 3 hours ago · Sign out; iPad Air — Newark …) · "Sign out all other devices" (destructive outline).
4. **Notifications** — matrix table: Category × Email / Push / SMS switches: Bills & payment reminders · Budget & spending alerts · Investments · Invoices · Account & security; plus Quiet hours [new].
5. **Connected accounts** — institutions list: American Bank (Connected · Business Checking, Business Savings · last synced 18 min ago · Auto-sync switch) · Bank of America (Connected · Payroll Account · 2 h ago) · Chase (**Needs re-authentication** negative chip · Reserve Fund · 6 days ago · `Reconnect` button) · `Connect an institution` primary.
6. **Privacy & data** — Export my data (button + format select) · Data sharing (switch) · **Danger zone** card (`border-negative/30`): Clear transaction history · Clear notification history (type-to-confirm dialogs) · Third-party app permissions (empty state "No third-party apps connected").
7. **Appearance** [new] — same controls as the Theme customizer (§10.5), persisted.

---

### 12.23 System pages

- `not-found.tsx`: inset-panel page, large muted "404", "This page doesn't exist", `Go to overview` + command-palette hint.
- `error.tsx`: friendly error card with `Try again` and error digest (mono, copy).
- Route-level `loading.tsx` for each page: PageHeader skeleton + KpiStrip skeleton + card skeletons matching that page's layout.

---

## 13. Mock data layer (single source of truth)

- `lib/data/seed.ts` — deterministic PRNG (mulberry32, fixed seed) so screenshots are stable.
- `lib/data/clock.ts` — `today()` (real date; overridable via `NEXT_PUBLIC_DEMO_TODAY` for screenshots). **All dates are generated relative to `today()`** — no hard-coded past years (fixes D27).
- Domain fixtures, fully typed (`types/*.ts`): `entities`, `accounts`, `cards`, `transactions`, `categories`, `budgets`, `subscriptions`, `bills`, `goals`, `holdings.equities|crypto|funds|bonds`, `fnoPositions`, `quotes`, `policies`, `loans`, `clients`, `invoices`, `recurringInvoices`, `reminders`, `teamMembers`, `notifications`, `insights`.
- `lib/data/selectors.ts` — **every KPI is derived** (e.g. `totalBalance = sum(accounts.balance)`, `netWorth = assets − liabilities`, `profit = income − expense`, budget `% used = spent / limit`, invoice `balance = total − payments`). Never type a KPI value directly. The target numbers in §12 are what the generators must reproduce.
- Invariants checked by a unit test (`tests/data.spec.ts`): totals reconcile; sorted lists are sorted; no date in "upcoming" lists is in the past unless its status is Overdue; percentages of a donut sum to 100 ± 0.1; invoice line totals = hours × rate.
- `lib/queries/*` — TanStack Query hooks (`useAccounts()`, `useTransactions(filters)`, …) that resolve fixtures after 250–600ms simulated latency (disable latency with `NEXT_PUBLIC_DEMO_FAST=1`), so skeletons are real. Mutations (add transaction, freeze card, etc.) update the in-memory store and invalidate queries.
- `hooks/useLiveQuotes.ts` — subscribes holdings to a 3s random-walk ticker; pauses on `document.hidden`; exposes `{ price, prevPrice, changedAt }` for flash animation.
- Logos: `/public/logos/{slug}.svg` for well-known brands where license permits; otherwise `EntityLogo` monogram. Never hotlink external images. Avatars: local generated initials or bundled placeholder photos in `/public/avatars`.

---

## 14. Quality gates

### 14.1 Automated

- `pnpm typecheck` (tsc --noEmit), `pnpm lint` (eslint + `@next/eslint-plugin-next` + `eslint-plugin-tailwindcss` if compatible with v4), `pnpm build` — zero errors, zero warnings about hydration.
- `tests/e2e/smoke.spec.ts` (Playwright): for every route in §12, in **light and dark**, at **1440×900** and **390×844**: load, wait for network idle and skeletons to clear, assert no console errors, assert `h1` present, save a full-page screenshot to `qa/{route}-{mode}-{width}.png`.
- `tests/e2e/a11y.spec.ts`: `@axe-core/playwright` on every route (light + dark) — **0 serious/critical** violations.
- Grep guard (CI script `scripts/check-tokens.mjs`): fail if any `.tsx` under `src/components` or `src/features` contains `#[0-9a-fA-F]{3,8}\b` or `oklch(` or Tailwind palette classes like `bg-green-`, `text-emerald-`, `bg-blue-500` (only token classes allowed).

### 14.2 Manual self-review (do it after every phase, using the screenshots)

For each screenshot ask, and fix before moving on:
1. Is there exactly one primary button per region, and at most one `surface-hero`?
2. Is any color used without meaning? Any green/red that isn't gain/loss/status?
3. Do numbers align (tabular, right-aligned in tables)? Are cents/symbols muted on big figures?
4. Does every chart have a legend (≥2 series), a tooltip, readable ticks, no clipped labels, no rotated text?
5. Do cards in the same row share heights and header baselines? Any orphan empty space > 25% of a card?
6. Dark mode: are soft chips legible? borders visible? any pure black or pure white large surfaces?
7. Mobile: no horizontal page scroll; tables turned into cards where specified; header actions collapsed into a `…` menu.

---

## 15. Build plan — work in phases, verify after each

| Phase | Scope | Exit criteria |
|---|---|---|
| 0 | Scaffold Next.js + TS strict + Tailwind v4 + shadcn init; install deps (§3); fonts; `siteConfig` | `pnpm dev` runs; lint/typecheck green |
| 1 | `globals.css` tokens (§6), theme provider, presets, `ThemeCustomizer`, privacy context, format utils (§9), status map | Token preview page `/dev/tokens` (dev-only) showing every token, chip, delta and the chart palette in light/dark |
| 2 | App shell (§10): inset layout, sidebar (all groups/badges/collapsible/rail), header, breadcrumb, period picker, command palette, notification center, avatar menu, assistant sheet, footer | Navigating every route shows the shell with correct active state; `⌘K`, `⌘B`, `⌘.` work |
| 3 | Kit (§11) + chart kit (§8.7) + DataTable (§11.6) + data layer & queries (§13) | `/dev/kit` page showcasing every component and chart preset with real fixtures |
| 4 | Pages: Finance, Cash flow, Net worth | Screenshots reviewed (§14.2) |
| 5 | Pages: Transactions (+ add/detail sheets), Monthly analytics, Budget, Accounts, Cards | Screenshots reviewed |
| 6 | Pages: Equities, F&O, Crypto, Mutual funds, Bonds (+ live quotes) | Screenshots reviewed |
| 7 | Pages: Insurance, Loans & EMIs (+ simulator), Invoices list/detail/create/recurring/reminders, Settings, 404/error/loading | Screenshots reviewed |
| 8 | Polish: motion, empty/loading/error states everywhere, responsive pass, dark-mode pass, a11y pass, performance (dynamic-import heavy charts, `next/image`) | §1 Definition of done fully checked |

Work autonomously through the phases. After each phase: run typecheck/lint/build, run the smoke test for the routes built so far, look at the screenshots, fix issues, then continue. Keep a `docs/PROGRESS.md` log (phase, what was built, known gaps). Do not stop to ask for confirmation unless something in this brief is contradictory or impossible.

---

## 16. Anti-patterns — if you catch yourself doing one of these, stop

- A green (or any) brand color reused for "positive". Brand is sapphire; positive is teal-green.
- Charts with tints of a single hue for different categories.
- Coloring a value red just because it is an expense.
- Icon-only statuses or color-only statuses.
- Dual Y axes. Radar charts for allocation. Pie charts with >6 slices. 3-D anything.
- Full-width solid buttons inside cards; multiple primary buttons in one region.
- KPIs typed by hand instead of computed; lists that should be sorted but aren't; past dates in "upcoming".
- `toFixed()` / string concatenation for money; inconsistent date formats.
- Hard-coded hex colors or Tailwind palette colors in components.
- Decorative gradients on more than one card per page; glassmorphism on data surfaces; neon glows.
- Template-marketing leftovers (Buy Now, "Made with…", external template links in the footer).
- Rotated axis labels, clipped tick labels, horizontal scrollbars inside small cards.
- Random colorful avatar/monogram backgrounds (monograms are neutral).

---

## 17. Final acceptance checklist (tick every line in `docs/PROGRESS.md`)

**Shell:** entity switcher · search/⌘K · grouped nav with badges · collapsible groups · icon rail · resources (incl. Landing page link) · user card · breadcrumb · period picker · privacy toggle · Ask Meridian · notifications (All/Approvals/Alerts with approve/decline) · theme toggle · theme customizer (preset, font, mode, layout, scale, density, sidebar) · avatar menu · footer · scroll-to-top.

**Pages (22):** Finance · Cash flow · Net worth · Transactions (+ add sheet, detail sheet) · Monthly analytics · Budget · Accounts (+ add dialog, detail sheet) · Cards · Equities · F&O · Crypto · Mutual funds · Bonds & T-Bills · Insurance premiums · Loans & EMIs (+ simulator) · Invoices · Invoice detail · Create invoice · Recurring invoices · Invoice reminders · Settings (7 tabs) · 404/error/loading.

**Defects:** D1–D32 each verified fixed (note the screenshot that proves it).

**Quality:** typecheck · lint · build · smoke (light/dark × desktop/mobile) · axe 0 serious · token grep guard · reduced motion · keyboard focus visible · AA contrast.


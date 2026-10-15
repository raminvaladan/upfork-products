# Sofreh — conventions for everyone building a module

Read this whole file before writing code. The product spec is `C:\Ramin\irinlayer\prompt\component\sofreh-restaurant-os-prompt.md`
(read the sections for your module **and** sections 2, 6, 7, 10, 12, 13). The quality bar: a buyer opens the demo and within
30 seconds thinks "this was designed by one obsessive team". Every screen must look finished in **light, dark, English and
Persian (RTL), desktop, tablet and phone**.

## 1. Stack and layout

- Next.js 16 App Router (Turbopack), React 19, TypeScript strict, Tailwind CSS v4 (tokens in `src/app/tokens.css`, generated from
  `src/config/theme-presets.ts`), shadcn/ui on Radix (`src/components/ui/*`), lucide icons, `motion/react`, zustand + Immer,
  next-intl (`/en/...`, `/fa/...`), recharts (via `src/components/ui/chart.tsx`), dnd-kit, cmdk, sonner, vaul, react-day-picker 9.
- Routes: `src/app/[locale]/(app)/<route>/page.tsx` (back office, inside the shell), `src/app/[locale]/pos`, `kds`,
  `m/[tableCode]`, `display/*`, `(auth)/*` (own shells).
- Your module's components live in `src/features/<module>/…` (one folder per module). Keep files under ~250 lines: split into
  sub-components, hooks (`use-*.ts`) and pure helpers (`*.ts`, unit-testable).
- A route file is a small **server** component that sets the locale and renders your client view:

```tsx
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OrdersView } from "@/features/orders/orders-view";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "orders" });
  return { title: t("title") };
}

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <OrdersView />;
}
```

## 2. Reading data

- The whole restaurant is one immutable `Db` (`src/mock/types.ts`) in a zustand store, built in the browser from a seed
  (`src/mock/seed`). It is **client-only**: render a skeleton until it is ready.
  - `<Ready fallback={<YourSkeleton/>}><YourView/></Ready>` (`@/components/domain/ready`). Components inside may call `useDb`.
  - Views that need the **120 days of history** (orders before today, payments, invoices, reviews, stock movements, past
    shifts, timeclock history) use `<HistoryReady fallback={…}>` or `useHistory()`; today's data is in the core and is
    available immediately. The history is built in a Web Worker the first time any page asks (~2–4 s).
- `useDb(selector)` — **the selector must return something stable** (a collection like `d.orders`, an entity, a primitive).
  Never build arrays/objects inside the selector (it causes an infinite render loop). Read collections, then derive with
  `useMemo`. `useDbShallow` exists for small derived arrays/objects that are shallow-equal between renders.
- **Time:** the restaurant has its own clock (demo starts at 20:12 and runs 1×/5×/20×). Never use `Date.now()` / `new Date()` for
  business time. Use `useNow(periodMs)` in components (re-renders every period; returns 0 before ready) and `simNow()` /
  `nowMs(d)` / `nowIso(d)` in actions. `ElapsedTimer` does live timers.
- Shared selectors: `src/store/selectors.ts` (active orders, late tickets, SLA, today's reservations, low stock, effective role…),
  `src/store/selectors-finance.ts` (shift summary). Put your module's selectors in `src/features/<module>/selectors.ts`.
- Every number on screen is computed from the data. Never hard-code a metric.

## 3. Writing data

- All writes go through the mock API (`import { api, mutate, ApiError } from "@/mock/api"`). `api.orders.*`, `api.tables.*`,
  `api.stock.*`, `api.notifications.*` exist. For anything else: `await mutate("module.action", (d) => yourAction(d, …))`.
  `mutate` applies the change at once (optimistic), waits the demo latency, and may fail when failure injection is on — then it
  rolls back everywhere and throws `ApiError`: catch it and `toast.error(…)`.
- Domain actions are plain functions over an Immer draft (`(d: D, …) => void`, type `D` from `@/store/actions/util`). Existing ones:
  `src/store/actions/orders.ts` (placeOrder, fireCourses, startLine, bumpLines, recallOrder, markServed, completeHandover, payOrder,
  voidLine, cancelOrder, refundOrder, setOrderStatus), `tables.ts` (seatParty, requestBill, callWaiter, cleanTable, moveParty,
  mergeTables, splitTable, assignServer), `stock.ts` (deductStock, autoEightySix, receiveStock, adjustStock, canMake), `demo.ts`.
  Put **new** actions in `src/store/actions/<module>.ts`. Use `notify(d, …)` and `audit(d, …)` from `util.ts` for notifications and
  the activity feed, and `reprice(d, order)` after changing an order's lines/discounts.
- New entity ids: `uid("prefix")` from `@/store/persist` (runtime ids contain "_"; seed ids never do — persistence relies on it).
- Changes sync to every open tab automatically (BroadcastChannel) and are saved in localStorage by the leader tab.
- Confirmations: `await confirmDialog({ title, description, destructive, typed })`; manager approval:
  `const { ok, approvedBy } = await confirmWithPin({ title, pin: true })` (`@/components/domain/confirm`).
- Destructive and bulk actions: toast with **Undo** (`toast("Deleted", { action: { label: t("common.actions.undo"), onClick: … } })`).
- Things a demo can't really do (send an SMS, email a receipt, charge a card) still run their full UI and end with a toast
  "… (simulated)" (`t("common.demo.simulatedToast", { action })`). **No dead buttons, no TODOs, no lorem ipsum, no console.log.**

## 4. Words: i18n, Persian, RTL

- **No hard-coded UI strings.** Each module owns its namespace file(s) in `src/i18n/messages/en/<ns>.json` **and**
  `src/i18n/messages/fa/<ns>.json` (same keys — `npx tsx scripts/i18n-check.ts` must pass). Namespaces already registered:
  common, data, nav, shell, dashboard, reports, orders, pos, kds, board, display, floor, reservations, menu, inventory, guests,
  finance, team, settings, guest, auth, onboarding, system, hub, ds, notifications, demo, print. Only edit your own namespaces
  (add keys to `common`/`data` only if truly generic, and mention it in your report).
- Enum labels already exist in `data` (orderStatus, tableStatus, channel, paymentMethod, allergen, diet, tier, …): reuse them.
- Persian must be natural, professional Persian, not a word-by-word translation, with correct half-spaces (ZWNJ, U+200C):
  «سفارش‌ها»، «می‌شود»، «آماده‌سازی». Follow the glossary in Appendix D of the spec.
- Localized data (`{ en, fa }`): `const l = useL(); l.t(item.name)`; people: `l.name(person)` (staff/customers have `nameFa`).
- Formatting: `const fmt = useFormat()` → `fmt.money(minor)`, `fmt.number`, `fmt.integer`, `fmt.percent(ratio)`,
  `fmt.date(x, "medium"|"monthDay"|"long"|…)` (Jalali in Persian), `fmt.time`, `fmt.dateTime`, `fmt.relative(x, now)`,
  `fmt.duration(minutes)`, `fmt.clock(seconds)`, `fmt.digits("T-04")`. Components: `<Money value={minor} />`, `<Ltr mono>` for
  codes, phones, emails, coupon codes inside Persian text. Money is always integer minor units.
- **RTL:** logical utilities only — `ms-/me-/ps-/pe-/start-/end-/text-start/text-end/border-s/border-e/rounded-s-…`. Never
  `ml-/mr-/pl-/pr-/left-/right-/text-left`. Directional icons (chevrons, arrows, send, back) get `rtl:-scale-x-100`. Do not
  mirror logos, media icons, clocks, phone numbers, codes, or the floor map. Time-series charts mirror their x-axis in RTL.
- Persian body line-height is 1.6 (already set); never use negative letter-spacing on Persian text.

## 5. Look and feel ("Saffron Hour")

- Colours only from tokens: `bg-background/card/muted/accent/primary`, `text-foreground/muted-foreground/primary-ink`,
  status inks `text-success-ink/warning-ink/destructive-ink/info-ink/plum-ink/turquoise-ink`, chip tints
  `bg-chip-<tone> text-chip-<tone>-foreground`, charts `var(--chart-1…6)`, category plate tints `var(--plate-<categoryKey>)`.
  No raw hex in components (illustrations and data colours excepted). Check **dark mode** every time.
- Saffron (primary) buttons use dark text and keep the inner edge (`Button variant="default"` does it). Text in saffron uses
  `text-primary-ink` (never `text-primary` on light backgrounds). Variants: default, ink, secondary, outline, ghost, destructive,
  soft-success/warning/danger/info/plum/neutral, link; sizes xs, sm, default, lg, xl, 2xl (POS), icon*.
- Type: `font-display` (Fraunces / Vazirmatn) only for page titles, big hero numbers, guest-menu headings and receipt headers;
  everything else Geist. All aligned numbers `tabular-nums`.
- Radius: cards `rounded-lg` (= --radius), inputs `rounded-md`, images in cards `rounded-md`/`rounded-xl`, pills `rounded-full`.
  Shadows: `shadow-xs` cards, `shadow-sm` raised, `shadow-lg` popovers. Dark mode uses borders (tokens handle it).
- Spacing: 4px grid; page padding is the shell's; card padding 20 (`px-5 pb-5`), section gaps 16/24.
- Motion: 120/200/320/480 ms, easing `ease-[var(--ease-soft)]`, springs `{stiffness: 380, damping: 30}`; content fades in with a
  2px rise (`animate-rise`); respect reduced motion (`useReducedMotion`). Nothing on a frequent action may exceed 500 ms.
- Touch surfaces (POS, KDS, guest menu): targets ≥ 48px, primary actions ≥ 56px, no hover-only affordances.
- Semantic status colours — always use the shared mapping (`@/components/domain/status-chip`): order, table, reservation, payment,
  invoice, stock. Every chip carries an icon or dot + text, never colour alone.

## 6. The kit (use it; don't fork it)

`@/components/ui/*` (shadcn: button, input, select, dialog, sheet, popover, dropdown-menu, tabs, tooltip, switch, checkbox,
radio-group, slider, scroll-area, separator, avatar, badge, command, calendar, toggle(-group), progress, accordion, alert-dialog,
context-menu, hover-card, sonner, drawer (vaul), table, skeleton, collapsible, input-otp, breadcrumb, kbd, chart, card,
**segmented** (sliding segmented control)).

`@/components/domain/*`:
- `status-chip` — StatusChip + OrderStatusChip, TableStatusChip, ReservationStatusChip, PaymentStatusChip, InvoiceStatusChip,
  StockStatusChip, and the `*Meta` maps.
- `money` — Money, Ltr · `person-avatar` — PersonAvatar, AvatarStack · `kpi-tile` — KpiTile (count-up, delta, sparkline, info)
- `section-card` — SectionCard (title, description, actions, ⋯ menu, footer link) · `empty-state` — EmptyState, ErrorState, NoResults
- `elapsed` — ElapsedTimer, slaLevel · `number-stepper` · `keypad` (PIN and cash, physical keys work) · `filter-chip`
- `date-range` — DateRangePicker (presets + compare, Jalali in fa) with `@/lib/ranges` (presetRange, compareRange, inRange)
- `confirm` — confirmDialog, confirmWithPin · `can` — useCan, Can, Guard (403 view) · `ready` — Ready, HistoryReady
- `dish-card` — DishCard (POS/menu card with pop-out cut-out, badges, diet marks, sold-out ribbon, low stock), DishBadges
- `table-shape` — TableShape (top-down table with chairs, status look), chairSpots, tableLook
- `animated-number` — AnimatedNumber

`@/components/media/*`: `DishImage itemId size` (the drawn dish on its plate tint — use it for every dish thumbnail),
`Illustration name` (empty/error/success art), `DishPlaceholder`.
`@/components/icons/*`: `Icon name` (named lucide), `diet` — DietIcon, DietMarks, AllergenIcon, SpiceLevel, BadgeIcon.
`@/components/charts/sparkline`: Sparkline, Ring, Gauge. `@/components/data-table/*`: DataTable (sorting, selection + bulk bar,
pagination, skeleton rows, keyboard rows, column visibility persisted), SearchInput (`/` focuses it), ColumnsMenu, ExportButton,
exportCsv. `@/components/print/print-preview`: PrintPreview (80mm / 58mm / A4, preview then print).
`@/components/shell/page-header`: PageHeader (display title, description, actions, children for tabs/filters);
`@/components/shell/breadcrumbs`: `usePageCrumb(label)` names the last crumb on detail pages.
Mark the page's "new" button with `data-page-new` (the N shortcut clicks it).

If you need something generic that is missing, build it inside your feature folder first. If it truly belongs in the shared
kit, add it as a **new file** in `src/components/domain/` and list it in your report. Do not restyle or change the behaviour of
existing shared components; additive props are fine if backwards compatible (list them in your report).

## 7. States, access, keyboard

- Every data view: loading skeleton matching the final layout (no empty-state flash), empty state (illustration + CTA),
  filtered-empty (`NoResults` with "Clear filters"), error (`ErrorState` + retry) where a request can fail, permission denied
  (`Guard`/`Forbidden`), offline handled by the shell.
- Permissions: wrap pages in `<Guard resource="…">` and hide or disable actions the role can't do (`useCan()`), so the user
  menu's "View as role" visibly changes your page.
- Accessibility: real buttons/links, labels on icon buttons, focus-visible styles (global), `aria-live` for live counters
  where it matters, charts with a text alternative ("View as table" where the spec says so).
- Filters, tabs, view toggles and pagination live in the URL (`nuqs`: `useQueryState`) so views are shareable.

## 8. Checking your work (required before you report done)

1. `npx tsc --noEmit -p tsconfig.json` — no errors.
2. `npx eslint src/features/<module> src/app/[locale]/…your routes…` — no errors.
3. `npx tsx scripts/i18n-check.ts` — en and fa keys match.
4. Look at it. A dev server already runs on http://localhost:5701 (do **not** start another one, and do **not** run
   `next build`, `pnpm install` or add dependencies — ask in your report if you need a package). Screenshots with the installed
   Chrome: `node scripts/shot.mjs /your/route .review/<module>/<name>.png [--dark] [--fa] [--w=1024 --h=768] [--w=390 --h=844] [--full] [--history] [--click=<css>]`.
   Open the PNGs (Read tool) and fix anything misaligned, clipped, cramped, inconsistent or ugly. Check at least: 1440×900 light,
   1440×900 dark, Persian RTL, and the narrow sizes your surface targets. The script prints the page's console errors — there
   must be none from your code.
5. Don't commit; the lead reviews and commits.

Your final report: what you built (routes, main components), anything you changed outside your folder (shared files, other
namespaces), anything you could not finish, and the screenshot paths you checked.

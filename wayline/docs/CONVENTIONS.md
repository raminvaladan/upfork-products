# Wayline — conventions for building screens

Read this before adding a page. Copy the patterns from the reference screens:

- List: `features/orders/orders-view.tsx` (+ `app/(app)/orders/page.tsx`)
- Detail: `features/orders/order-detail.tsx` (+ `app/(app)/orders/[id]/page.tsx`)
- Dashboard: `features/operations/operations-view.tsx`
- Map-heavy: `features/live-map/*`

## Stack

Next.js 16 App Router (Turbopack), React 19, Tailwind CSS 4 (tokens in `app/globals.css`), shadcn/ui on Radix
(`components/ui/*`, already themed — don't restyle them per page), lucide-react icons, zustand, TanStack Table/Virtual,
recharts (via `components/charts/*`), MapLibre (via `components/map/*`), date math in `lib/data/time.ts`.

**Next 16:** `params` is a Promise (`const { id } = await params` in server `page.tsx`). Pages are thin server
files that render a client view inside `<DataGate fallback={<PageSkeleton …/>}>`. Put the view in
`features/<area>/<name>.tsx` with `"use client"`.

## Data — one truth

- `useDb()` returns the whole DB (`lib/data/db-types.ts`); `useNow(ms)` returns simulation time rounded to `ms`
  (60_000 for lists, 1_000–15_000 for live things). Never use `Date.now()` for display logic.
- **Never derive a status or metric inline.** Use the selectors:
  - `lib/data/selectors/ops.ts`: `ix_(db, now)` (indexes: `ix.order`, `ix.vehicle`, `ix.shipmentsByOrder`,
    `ix.todayRoutes`, `ix.stock`, `ix.ledgerByKey`, …), `routeLive`, `shipmentLive`, `orderStatus`, `orderTotal`,
    `vehicleLive`, `driverLive`, `driverHours`, `docsState`, `DOC_LABEL`, `fleetKpis`, `todayProgress`.
  - `lib/data/selectors/metrics.ts`: `stockRow`, `productStock`, `allStockRows`, `reservations`, `inbound`,
    `inventoryValue`, `revenueAtRisk`, `stockHealthCounts`, `healthByCategory`, `warehouseLoad`, `turnover`,
    `turnoverByCategory`, `dailyStats`, `periodStats`, `avgDeliveryHours`, `deliveryHeatmap`, `failureReasons`,
    `clientStats`, `clientDelivery`, `supplierStats`, `poValue`, `poReceived`, `poOrdered`, `orderValueOpen`.
  - `lib/data/selectors/exceptions.ts` via `useOpenExceptions()` / `useExceptions()` from `lib/data/hooks.ts`.
  - If a metric you need doesn't exist, add it to `metrics.ts` (pure function, memoised with `memo(db, key, fn)`),
    never inside a component.
- Thresholds live in `lib/domain/thresholds.ts` (`stockHealth`, `docStatus`, `CAPACITY_*`, `DORMANT_DAYS`,
  `ADJUSTMENT_APPROVAL_VALUE`, `ON_TIME_TARGET`, `HOS`).
- Network geography (warehouses, delivery sites) is in `lib/data/network.ts` (`SITE_BY_ID`, `WAREHOUSE_BY_CODE`).
- **Writes** go through `lib/api.ts` only (optimistic + latency + Undo + activity log). Add new write functions
  there, backed by a `Mutation` in `lib/data/mutations.ts` (add the case to `apply`). Records the viewer creates use
  IDs from the 90001 range via `nextId`.
- Permissions: `useCan(resource, action)` from `lib/settings.ts`. Disable (not hide) actions the role can't do and
  explain why in a tooltip.

## Formatting

`const f = useFormat()` — always: `f.money`, `f.money0`, `f.moneyCompact`, `f.number`, `f.compact`, `f.percent`,
`f.percent0`, `f.date(ms)`, `f.time`, `f.when(ms, now)`, `f.day(ms, now)`, `f.relative(ms, now)`, `f.window(a,b)`,
`f.distance(meters)`, `f.weight(kg)`, `f.temp`, `f.duration(minutes)`, `f.eta(ms, now)`, `f.speed(kmh)`.
Never format units, dates or money by hand — Settings change them app-wide.

## Components (use these, don't re-invent)

- Page: `Page`, `PageHeader` (title, `id` mono chip, `badge`, `meta`, `actions`, `description`), `Card` (title,
  description, actions, `flush` for tables/maps), `Facts` (label/value rows), `MetaSep`, `Overline`, `useCrumbs`
  (`components/system/page.tsx`). Every page calls `useCrumbs([...])`.
- KPIs: `KpiRow`, `KpiTile` (value tweens; `exact` for compact numbers; `definition` tooltip; `delta`; `spark`;
  `onClick`/`active` when it filters) — `components/system/kpi.tsx`.
- Status: `StatusBadge vocab="order|shipment|vehicle|driver|route|po|transfer|adjustment|doc|dock|stock|severity|exception|client" status=…`
  — icon + label always. `FAMILY_CLASS[family]` for dots/text/bg. Labels/families/icons come from
  `lib/domain/status.ts`; never hard-code a status colour.
- Links: `EntityLink type id` (real link + hover preview). Every ID, vehicle, driver, client, SKU, warehouse shown
  anywhere is an `EntityLink`. `Linkify` turns IDs in sentences into links.
- Tables: `DataTable` (`components/data-table/data-table.tsx`) — `id`, `data`, `columns` (TanStack; `meta: { sticky:
  "start", width, align: "end", label, hidden, csv }`), `getRowId`, `rowHref`, `search`, `filters`, `views`
  (saved-view tabs), `selectable` + `bulkActions`, `virtualize` (≥ 1,000 rows), `empty`, `mobileCard`. First column
  is the identity column with `meta.sticky: "start"` and a `<Link>`; numbers right-aligned in `num`.
- Detail: `RecordActions` (favourite, copy link, print, prev/next with `neighbours(ids, id)`), `StatusStepper`
  (`vocab`, `flow`, `current`, `times`), `Timeline` (items with `family`, `future` for dashed planned steps),
  `ActivityCard type id`, `CopyId` — `components/system/detail.tsx`.
- Forms: `FormPage` (sections with sticky nav + summary + `readiness` + primary action, sticky bottom bar on
  phones), `Field` (label/description/error wired with aria), `useDraft(key, value, dirty)` —
  `components/system/form-page.tsx`. After create: route to the new record, success toast.
- Charts: `Sparkline`, `Meter` (thresholds; `invert` when low is bad), `RingGauge`, `Bullet`, `StackedBar`,
  `Heatmap`, `Flow` (`components/system/charts.tsx`); `TrendArea`, `VolumeOnTimeChart` (`components/charts/trend-charts.tsx`,
  recharts). Charts fill their card (give the wrapper an explicit height). Colours only from tokens
  (`var(--signal-ink)`, `var(--info-line)`, …).
- Maps: `RouteMap` (`components/map/route-map.tsx`) for any detail map: `lines` (`{id, coords, color (hex), dashed}`),
  `points` (`kind: warehouse|stop|done|next|failed|home|pin`, `label`), optional live `vehicle`. Road geometry via
  `useGeometry()` + `pairPath(g, wh, site)` (`lib/map/use-geometry.ts`); live positions via
  `vehiclePositions(db, t)` (`lib/map/position.ts`) and `routeLegs(db, route)` (`lib/map/paths.ts`). MapLibre
  paint colours must be hex (`#0093eb` info, `#f09c17` warning, `#ea3d38` critical, `#43b966` success,
  `#876fe4` planned, `#86909b` neutral).
- States: `PageSkeleton` (`variant="dashboard|table|detail"`), `EmptyState` (icon, title, one-sentence
  explanation, primary action), `InlineAlert` (tone info/warning/critical), `ErrorState`, `Shimmer` —
  `components/system/states.tsx`. Not-found records: `EmptyState` "X doesn't exist — search …".
- Product imagery: `ProductGlyph icon category size`. Vehicles: `VehicleGlyph type`, `VehicleTile`.
- People: `UserAvatar name hue size` (`components/shell/user-menu.tsx`). Drivers have `.hue`, clients `.hue`.
- Icons: `lucide-react` only, 16 px inline / 20 px in nav. **No emoji anywhere.**

## Design rules (Precision Signal)

- Sans for prose/labels/titles/buttons; `num` utility (mono, tabular, slashed zero) for IDs, codes, numbers,
  times, plates, SKUs, money, units. `micro` utility for overlines (`NEXT STOP`). Card titles are always the
  `Card` title (15 px sans semibold).
- Colour tokens only: `bg-surface`, `bg-surface-sunken`, `border`, `text-muted-foreground`,
  `text-faint-foreground`, `bg-signal text-on-signal` (fills), `text-signal-ink` (links/accent text — never raw
  signal text), status `text-{family}-fg`, `bg-{family}-bg`, `bg-{family}-line`.
- Spacing: page gap `gap-[var(--gutter)]`, card padding `p-[var(--card-p)]`, radius `rounded-[var(--radius)]`
  for cards, `rounded-[10px]` controls, `rounded-full` pills. Borders first; `shadow-card` on cards,
  `shadow-float` on floating panels.
- Logical properties only (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `text-start/end`); mirror directional
  icons with `rtl:-scale-x-100`. The app has an RTL mode.
- Responsive: KPI rows use `KpiRow`; grids collapse to one column under `lg`; tables become cards on phones
  (DataTable does it); no horizontal page scroll at 360 px; touch targets ≥ 44 px on phones.
- Sentence case everywhere. Verbs on buttons ("Create order", "Receive items"). Every empty state says what the
  area is for and how to fill it. Every metric has a `definition`. Units always visible.
- Motion: CSS only for small things (`fade-up`, transitions with `var(--ease)`); respect reduced motion
  (globals.css handles it).
- Accessibility: one `h1` per page (PageHeader), real buttons/links, labels on inputs, `aria-label` on icon
  buttons, status never colour-only.

## Vocabulary (use exactly)

Order (client request) · Shipment (physical movement) · Route (vehicle's plan for a day) · Stop · Dispatch ·
POD (proof of delivery) · Ledger entry · Receipt · Transfer · Adjustment · Exception · Blocked (compliance).
Brand: Wayline (fictional company "Wayline Logistics", NY/NJ Network). No real company names or trademarks;
fictional carriers come from `CARRIERS` in `lib/data/seed/catalog.ts`.

## Checks

`npm run verify` (types, lint, tests, build) must pass before a change lands. Lint leaves the React Compiler's advisory
rules off — Wayline doesn't run the compiler — and resetting a form's state in an effect when its dialog opens is
deliberate.

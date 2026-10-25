# Audit checklist — every 1.x finding and how 2.0 prevents it

There was no 1.x source to modify, so each finding from the brief (§2) became a requirement of the rebuild.

## Data integrity
- ✅ Vehicle ↔ shipment ↔ driver mismatches → one relational seed; assignments are read from routes everywhere
  (`ix.todayRouteByVehicle`, `stopOf`). FK test: `tests/seed.test.ts`.
- ✅ Driver state contradictions → `driverLive()` is the only status source (list, profile, map, planner).
- ✅ Compliance ignored → expired insurance/registration/inspection/licence/medical ⇒ **Blocked** everywhere and
  disabled in the planner and dispatch board with the reason.
- ✅ Impossible client story → lifetime value = Σ completed orders; dormant = no orders in 60 days (`clientStats`).
- ✅ Cancelled order "approved" later → activity is generated from the same records; cancelled orders lock.
- ✅ Same metric, different numbers → Appendix A implemented once in `lib/data/selectors/metrics.ts`.
- ✅ Undefined severity thresholds → `lib/domain/thresholds.ts` (stock health 1.5 / 1 / 0).
- ✅ Broken time → every timestamp is computed from "now"; relative and absolute dates always agree.
- ✅ Unrealistic scale → pallet positions + client storage; units in the thousands per site; ~14k ledger rows.
- ✅ ID drift → `lib/domain/ids.ts` (ORD-, SHP-, RT-YYYY-, PO-YYYY-, TRF-, ADJ-, WYL- tracking); URLs case-insensitive.
- ✅ Wrong product imagery → one specific glyph per product, never a wrong photo.
- ✅ Decorative settings → units, formats, 12/24 h, time zone and prefixes drive `useFormat()` app-wide.
- ✅ Vocabulary drift → `lib/domain/status.ts` feeds badges, filters, Kanban columns, legends.
- ✅ Number formatting drift → `lib/format.ts` only.

## Layout & visual
- ✅ Clipped tables → `DataTable` scrolls horizontally with a sticky identity column, sticky actions column and shadows.
- ✅ Truncated KPI values → compact notation with the exact value in a tooltip (`KpiTile exact`).
- ✅ Wrapping filter bars → search + filter menus that scroll; phones get a "Filters (n)" sheet.
- ✅ Mixed card title fonts → one `Card` title style.
- ✅ Chart problems → charts fill their cards, nice ticks, 95 % reference line, one palette, legends under stacked bars,
  rings show their value, 0 % = empty ring.
- ✅ Truck emoji → custom vehicle glyphs on maps, lists and tables.
- ✅ Lime text on white → `--signal-ink` for text; lime only as a fill with dark text.
- ✅ Three badge styles → one `StatusBadge` (icon + label, family colours).
- ✅ Floating "Buy now" pill → none.
- ✅ Auth pages → split-screen with a live brand panel.
- ✅ Grey empty states → `EmptyState` with contour motif, explanation and action.
- ✅ Mobile → KPI snap rows, map-first Live Map with a bottom sheet, card rows.

## UX & navigation
- ✅ Live Map selection navigates → `?v=` shallow URL state, no remount; camera flies with panel padding.
- ✅ JS-only row clicks → rows open on click/Enter, middle-click and ⌘-click open new tabs, IDs are real links.
- ✅ Route detail missing → `/routes/[id]` read-only, `/routes/[id]/edit` planner.
- ✅ URL scheme → `/{entity}/new`, `/{entity}/[id]/edit`; 1.x URLs redirect (`next.config.ts`).
- ✅ "Create shipment" navigates silently → opens a "create from order" picker.
- ✅ Records vanish on reload → change log persisted per browser.
- ✅ Weak command palette → record search across every entity, prefixes (`> # @ / !`), preview pane; "TRK" lists trucks.
- ✅ No notifications/user menu → bell with tabs, user menu with roles, demo controls, sign out.
- ✅ Kanban double scroll → columns grow; the board scrolls horizontally.
- ✅ Static vehicles → vehicles glide along road geometry; follow mode; 4-hour replay.

## Technical
- ✅ Runtime OSRM calls → precomputed geometry; zero routing calls.
- ✅ Font bloat → Geist + Geist Mono only; other pairings load when chosen.
- ✅ Brand-named presets → Signal, Harbor, Ember, Glacier, Graphite, Canopy, Dune, Orchid.
- ✅ No mock API boundary → `lib/api.ts`.

## Accessibility
- ✅ Contrast proven in tests; status never colour-only; real links; map has a keyboard list; charts carry labels;
  live updates announced politely (≤ 1 per 10 s).

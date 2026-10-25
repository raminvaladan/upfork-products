# Changelog

## 1.0.0

First release of Wayline: a logistics admin template built as a living command center.

- One relational, deterministic company anchored to now; every metric from one selector.
- Live map with gliding vehicles on precomputed road geometry, inspector, follow mode, replay, alerts rail.
- Exceptions engine with suggested resolutions; Operations dashboard; Dispatch board.
- Orders with a validated Kanban and CSV import; shipments with proof of delivery; customer tracking page.
- Route planner with lasso selection, drag and keyboard sequencing, an optimiser in a Web Worker and dispatch.
- Fleet and drivers with compliance blocking, roster, scorecards, hours of service; driver companion app.
- Inventory with reorder intelligence, ABC analysis, reconcilable ledger, purchasing and receiving, transfers,
  adjustments with approvals (approve, reject with a reason, or send for approval).
- Warehouses with floor plans and a dock timeline; clients; suppliers; reports; settings that drive the whole app.
- Team invites with a signed link and an accept page; 404, 500, error and maintenance pages.
- Themes: light and Night Ops, 8 presets, 4 type pairings, density, scale, RTL; cookie-backed with no flash.

### Redirects

Common admin-template URL shapes land on the right screen (`next.config.ts`): `/live-map/:id` → `/live-map?v=:id` ·
`/operations-overview` → `/operations` · `/route-planner` → `/routes` · `/:entity/create/:uuid` → `/:entity/new` ·
`/fleet/create/:id` → `/fleet/:id/edit` · lowercase IDs (`ord-2040`) open the same record.

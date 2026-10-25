# Data layer

## The company

`lib/data/seed/generate.ts` builds the whole company for a given "now":

- **People & places** — 4 warehouses with zones and pallet positions, 34 vehicles with compliance documents and
  maintenance, 36 drivers with shifts and documents, 24 clients owning 124 delivery sites, 12 suppliers, 120 SKUs.
- **History** — 75 days of routes, orders and shipments (delivered, late, failed + re-attempted, cancelled).
- **Today** — 29 routes on real road geometry (`data/geometry.json`), with planned arrivals, service times, breaks and
  delay events; unassigned, pending-review, draft, on-hold and tomorrow's orders.
- **Inventory** — `seed/stock.ts` simulates every day in time order: picks, supplier reviews and purchase orders,
  receipts (one short), transfers, adjustments; on-hand = ledger sum (one deliberate count discrepancy).
- **Story** — TRK-208 delayed on the BQE, a blocked truck, a blocked driver, a reefer excursion, two stock-outs with POs
  due tomorrow, a late inbound truck, a failed delivery, Queens at 91 %, a dormant client.

The generator is deterministic (`SEED`), takes ~0.25 s and has no dependencies. Change `SEED`, volumes or the cast in
`seed/catalog.ts`.

## Time

`lib/data/time.ts` handles the network time zone. `resolveDemoNow()` returns real time during operating hours and a
pinned 11:20 otherwise; set `NEXT_PUBLIC_DEMO_NOW=2026-10-21T15:20:00Z` to pin it yourself (screenshots, tests).

The company is built around the moment of the first visit, with today's routes mid-flow. A reload within 75 minutes
keeps that same company and continues its clock (`wayline:anchor:v1` in `localStorage`), so links to records and your
changes stay valid. After that — when the routes would be winding down — or on another day, a fresh, busy operation
starts with a clean change log, since old changes point at records of the old company.

## Live simulation

A route's day is a pure function of time (`lib/data/sim/timeline.ts`): departure, drive legs, dwell, break, return,
plus delay events that slow the vehicle down. `routeLive(db, route, t)` gives stop states and ETAs; `vehiclePositions(db,
t)` (`lib/map/position.ts`) gives positions, headings and speeds along road geometry. The clock (`useClock`) ticks once
a second (×1, ×5, ×20, pause; `?speed=20` in any URL starts it fast); the map interpolates every frame.

## Selectors — one truth

- `selectors/ops.ts` — routes, shipments, orders, vehicles, drivers, fleet KPIs, today's progress.
- `selectors/metrics.ts` — every business metric: available stock, health, days of cover, inventory value, turnover,
  revenue at risk, warehouse utilisation, on-time rate, failed rate, lifetime value, open order value, supplier spend,
  on-time and fill rate.
- `selectors/exceptions.ts` — the rules engine and suggested resolutions.
- `selectors/events.ts` — the live event stream (ticker, toasts, notifications, announcements).

Add a metric there, never in a component.

## Changes

Writes go through `lib/api.ts` → a `Mutation` (`lib/data/mutations.ts`) applied to the DB and appended to a change log
in `localStorage` (`wayline:changes:v1`). On load the seed is rebuilt and the log replayed. Records you create use IDs
from 90001 up. Settings › Demo data or the user menu resets everything.

## Regenerating road geometry

Edit `lib/data/network.ts` (sites or route templates), then `npm run geometry`. It calls OSRM once per leg (1 request
per second, cached in `.cache/osrm/`) and rewrites `data/geometry.json` and `data/legs.json`. Point it at your own
OSRM with `OSRM_DRIVING` / `OSRM_BIKE`.

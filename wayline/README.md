# Wayline — Logistics Command Center

A complete logistics admin template for **Next.js 16, React 19, Tailwind CSS 4 and shadcn/ui**. It runs a living,
internally consistent regional operation — four warehouses in New York and New Jersey, 34 vehicles on real road
routes, 36 drivers, 24 clients, 120 SKUs and 75 days of history — so every screen has something true to say.

**Calm, precise control room:** a live map with vehicles gliding along their routes, an exceptions inbox with one-click
fixes, a route planner with an optimiser, a dispatch board, orders, shipments with proof of delivery, a customer
tracking page, a driver app, inventory with a reconcilable ledger, purchasing, warehouses with floor plans, reports
and settings that actually drive the app.

**Live demo:** [wayline.upfork.dev](https://wayline.upfork.dev) — the same build you download, running in your browser.

## Quick start

```bash
npm install
npm run dev        # http://localhost:6401
```

Production:

```bash
npm run build
npm start          # http://localhost:6400
```

Node 20+ (tested on 22). No database, no keys: the demo company is generated in the browser and your changes are
saved to it.

## What's inside

| Area | Screens |
| --- | --- |
| Command | Live map (Command and Split layouts, inspector, follow mode, 4-hour replay, alerts rail) · Operations · Exceptions · Dispatch board |
| Orders | Orders (table + validated Kanban, CSV import) · Order detail · New / edit order · Shipments (master–detail, POD) · Customer tracking page |
| Fleet | Vehicles · Vehicle detail · Drivers (roster, scorecards, hours of service) · Route planner (lasso, drag, optimise, dispatch) · Route detail · Driver app |
| Inventory | Overview (reorder intelligence, ABC, waterfall) · Products · Stock ledger (virtualised, reconcile) · Purchase orders (+ receiving) · Transfers · Adjustments (approvals) |
| Network | Warehouses (floor plan, dock timeline) · Clients · Suppliers |
| Insights | Reports (delivery, revenue, inventory, fleet, warehouse, customer service) |
| Settings | General (units, formats, numbering — live), team, roles, permissions (enforced), notifications, activity log, integrations, billing |
| System | Sign-in (live brand panel), register, password reset, 2-step, onboarding, invite accept, 404, 500, error, maintenance, print views (label, manifest, PO) |

## Highlights

- **One truth.** Every number comes from one selector (`lib/data/selectors/*`), so the same metric matches everywhere.
- **Anchored to now.** The seed is generated for the current moment; the demo is always "today".
- **Live, but calm.** Vehicles move on road geometry precomputed once and committed (no routing calls at runtime);
  stops complete, delays appear, notifications and screen-reader announcements follow.
- **Keyboard-native.** ⌘K finds any record (try "208" or "ORD-"), `g` then a letter jumps anywhere, `?` lists shortcuts.
- **Themes.** Light and Night Ops dark, 8 original presets, 4 type pairings, radius, density, scale, map style, RTL —
  saved in a cookie so the first paint is right. "Copy theme CSS" exports your tokens.
- **Accessible.** WCAG 2.2 contrast proven in tests, status never colour-only, keyboard alternatives for drag and drop.

## Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, serve |
| `npm test` | Unit tests (seed integrity, story, metrics, statuses, IDs, formatting, theme contrast, optimiser) |
| `npm run typecheck` / `lint` | TypeScript and ESLint |
| `npm run verify` | typecheck + lint + test + build |
| `npm run geometry` | Re-precompute road geometry after changing `lib/data/network.ts` (dev time only) |

## Documentation

`docs/` — [Getting started](docs/GETTING_STARTED.md) · [Theming](docs/THEMING.md) · [Data layer](docs/DATA_LAYER.md) ·
[Backend](docs/BACKEND.md) · [Maps](docs/MAPS.md) · [RTL & i18n](docs/I18N.md) · [Components](docs/COMPONENTS.md) ·
[Conventions](docs/CONVENTIONS.md) · [Accessibility](docs/ACCESSIBILITY.md) · [Assets & licences](docs/ASSETS.md) ·
[Changelog](docs/CHANGELOG.md)

## Notes

The header and user menu carry a "Get Wayline" link for the public demo: set `buyUrl` to `null` in `lib/site.ts`
(or delete the button) in your own app.


All companies, people, clients, suppliers and carriers are fictional. Street names are real New York and New Jersey
streets used as sample addresses; no affiliation is implied. Map data © OpenStreetMap contributors, tiles by
OpenFreeMap / OpenMapTiles.

## License

MIT: see [`LICENSE`](LICENSE). Use it, change it and sell what you build with it. Photos, fonts and media named in the LICENSE or a CREDITS file keep their own licenses.

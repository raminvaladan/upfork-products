# Decisions

One line per non-obvious choice, newest last.

- **Name.** The brief upgrades a third-party template. Shipped as **Wayline** with original copy, brand mark, tracking
  prefix `WYL-` and company "Wayline Logistics" — no third-party names anywhere.
- **No existing repo.** There was no 1.x code to read, so the brief's §2 findings became design requirements; `AUDIT.md`
  maps each finding to how 2.0 prevents it.
- **Stack.** Next.js 16.4 (App Router, Turbopack), React 19.3, Tailwind 4 via `@tailwindcss/turbopack`, shadcn/ui
  new-york on Radix, npm (lockfile). Majors as the brief asks; latest stable minors at build time.
- **Basemap.** CARTO tiles time out from some networks, so the map uses OpenFreeMap vector tiles (free, no key) with a
  style built in code (`components/map/style.ts`) tuned to the tokens; swap with `NEXT_PUBLIC_MAP_TILES_URL`.
- **MapLibre worker** is copied to `public/maplibre/` on install/dev/build (`scripts/copy-map-worker.mjs`) so nothing
  loads from a CDN at runtime.
- **Road geometry** is precomputed once with OSRM (`npm run geometry`, throttled 1 req/s, cached in `.cache/osrm`) and
  committed as `data/geometry.json` (166 KB, lazy-loaded with the map) plus `data/legs.json` (13 KB, durations for the
  seed). Zero routing calls at runtime. Re-sequenced and user-planned routes draw estimated curves, labelled as such.
- **Seed generated at runtime, not committed JSON.** A deterministic generator (`lib/data/seed/`) builds ~6k orders,
  ~6k shipments, ~1.4k routes, ~14k ledger rows in ~0.25 s for any "now". Shipping a 10 MB `seed.json` would cost more
  than generating it. Timestamps are absolute but computed from "now", which is what the brief's offsets achieve.
- **History window 75 days** (not 180): enough for 60-day dormancy, 30/60-day reports and turnover, at realistic daily
  volume (~90 deliveries/day). Volumes per the brief's "plausible regional 3PL" intent rather than its literal counts.
- **Demo clock.** Times show in the network's zone (America/New_York, Settings). Outside 07:30–20:00 New York time the
  demo runs a day from 11:20 so there's always a live operation; `NEXT_PUBLIC_DEMO_NOW` pins it.
- **Simulation is a pure function of time.** Route plans + delay events give every vehicle's position, stop progress
  and ETA at any instant (`lib/data/sim/timeline.ts`, `lib/map/position.ts`). Live view, replay of the last 4 hours and
  every screen agree by construction. It runs on the main thread (< 1 ms per tick); the optimiser runs in a Web Worker.
- **Vehicle markers are DOM markers** (not a WebGL symbol layer): richer styling, focusable buttons, 60 fps for ~34
  vehicles. Screen-space clustering below zoom 10.3 with a status-mix ring.
- **Persistence** is an append-only change log in `localStorage` replayed over the seed (`lib/data/mutations.ts`).
  Records the viewer creates use their own ID range (ORD-90001…), so they never collide; edits to seeded records are kept
  for the demo day. "Reset demo data" clears the log.
- **Mock API boundary** is `lib/api.ts` (optimistic write, configurable latency, `?fail=1` failure mode, Undo) instead of
  `app/api` route handlers: the data lives in the browser, so a round-trip through a server would only add latency.
  `docs/BACKEND.md` shows how to swap it for real endpoints.
- **Product imagery** = one specific icon per product on a category-tinted studio tile (`ProductGlyph`): always correct,
  crisp, theme-aware, zero image weight. Photos can be dropped in later via `Product.icon` → image.
- **RTL** is a layout mode (customizer and user menu) with logical properties everywhere; a second translated locale
  is out of scope for 1.0 (`docs/I18N.md` explains adding next-intl).
- **Focus ring** uses `--signal-ink` on light (lime fails 3:1 on white), `--signal` on Night Ops.
- **Contrast** of every preset is proven by `tests/domain.test.ts` (OKLCH → sRGB → WCAG).
- **Status, IDs, thresholds** live once in `lib/domain/*`; metrics once in `lib/data/selectors/*` (Appendix A).
- **Exports**: CSV, and Excel as SpreadsheetML (`.xls`) — opens in Excel with no extra dependency.
- **Charts**: recharts for time series; custom SVG for sparkline, meter, rings, bullet, stacked bar, heatmap and flow.
- **One company per visit.** The seed is anchored to the first visit's "now" and reused for 75 minutes on reload, so
  record links and saved changes stay valid; after that a fresh operation (and a clean change log) starts, so the
  story always looks live when you arrive.

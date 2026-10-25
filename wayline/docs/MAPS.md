# Maps

- **Basemap** — `components/map/style.ts` builds the style in code on OpenMapTiles vector tiles (OpenFreeMap: free, no
  key). Three looks: light, Night Ops, muted. Point `NEXT_PUBLIC_MAP_TILES_URL` / `NEXT_PUBLIC_MAP_GLYPHS_URL` at your own
  tile server; any OpenMapTiles-schema source works. Keep the attribution.
- **Worker** — MapLibre's worker is copied into `public/maplibre/` by `scripts/copy-map-worker.mjs` (runs on install,
  dev and build).
- **FleetMap** (`components/map/fleet-map.tsx`) — the Live map: route lines split into driven (solid) and ahead
  (dashed), stops, warehouse geofences (300 m), congestion where a vehicle is slowed, optional delivery heat; vehicle
  markers glide at 60 fps and rotate to heading; clusters below zoom 10.3 with a status-mix ring; follow mode; replay.
  Keyboard: arrows pan, `+`/`−` zoom, `F` fits the fleet, `Esc` clears the selection. The fleet list is the accessible
  alternative.
- **RouteMap** (`components/map/route-map.tsx`) — static map for detail pages: lines, pins and an optional live vehicle.
- **PlannerMap** (`components/map/planner-map.tsx`) — unassigned order pins (colour = service, size = weight), click to
  add, Shift-drag lasso.
- **Geometry** — `data/geometry.json` (routes, warehouse→site legs, warehouse lanes), loaded lazily; see DATA_LAYER.md to
  regenerate. Positions along a leg follow OSRM's step durations, so vehicles are quick on highways and slow in town.

## Adding a layer

In `FleetMap.addOverlays()` add a GeoJSON source and a layer, then fill it in `refreshRoutes()` (runs once a second).
MapLibre paint colours must be plain colours (hex), not CSS variables.

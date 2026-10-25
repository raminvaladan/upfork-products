# Getting started

```bash
npm install
npm run dev
```

Open http://localhost:6401 — it lands on the Live map.

## A five-minute tour

1. **Live map** — pick TRK-208 in the fleet list: it's crawling on the Brooklyn-Queens Expressway, 25 minutes late,
   with three deliveries at risk. Press **Follow**, then **Replay last 4 h**.
2. **⌘K** — type `208`, `ORD-`, a client name or a SKU. `>` for actions, `!` for exceptions.
3. **Exceptions** — open the SLA risk on TRK-208 and apply the suggested reassignment.
4. **Route planner** — **Plan a route**, Shift-drag on the map to pick orders, **Optimize**, then **Dispatch**: the
   vehicle appears on the Live map.
5. **Shipments** — open one out for delivery, **Share tracking** and open the customer tracking page.
6. **Driver app** — `/driver`: mark a stop delivered with a photo and signature; watch the shipment update.
7. **Customize** — the palette icon: Night Ops, presets, density, RTL.

## Where things live

```
app/(app)/…        screens inside the app shell
app/(auth)/…       sign-in, register, password reset, 2-step, onboarding
app/(public)/track customer tracking page
app/(driver)/driver driver companion
app/(print)/print  label, manifest, purchase order
components/system  page, KPI, status badge, entity link, charts, forms, states
components/map     map styles, Live map, route map, planner map
features/<area>    one folder per screen family
lib/domain         types, statuses, IDs, thresholds
lib/data           seed, selectors, simulation, store, change log
```

## Make it yours

- Company name, units, formats and numbering: Settings › General.
- Colours and type: the customizer, then **Copy theme CSS** into `app/globals.css`.
- Your own data: see `docs/BACKEND.md`.

# Connecting a real backend

The screens never touch storage directly. They **read** through selectors over a `DB` object and **write** through
`lib/api.ts`. To go live you replace those two seams.

## 1. Reads

`useData().boot()` (`lib/data/store.ts`) currently builds the DB from the seed. Replace `materialise()` with a fetch
that returns the same shape (`lib/data/db-types.ts`), or load collections on demand with TanStack Query and keep the
selectors as they are — they are pure functions of `(db, now)`.

Suggested endpoints (same names as the collections): `GET /api/orders?status=&q=&page=`, `GET /api/orders/:id`,
`GET /api/routes?date=`, `GET /api/vehicles`, `GET /api/stock?warehouse=`, `GET /api/ledger?sku=&from=` …

## 2. Writes

Each function in `lib/api.ts` (`transitionOrder`, `createOrder`, `markDelivered`, `saveRoute`, `receivePo`, …) builds a
`Mutation`, applies it optimistically, waits, and offers Undo. Swap the body for a `fetch`:

```ts
export async function transitionOrder(o: Order, to: OrderStatus, reason?: string) {
  const res = await fetch(`/api/orders/${o.id}/status`, { method: "POST", body: JSON.stringify({ to, reason }) })
  if (!res.ok) throw new Error(await res.text())
  // refetch or apply the returned record
}
```

Validation lives in the forms with zod; reuse the same schemas on the server.

## 3. Schema

The TypeScript types in `lib/domain/types.ts` map one-to-one to tables. A Postgres/Drizzle starting point:

- `warehouses(code pk, name, …, positions, client_pallets)` · `zones(warehouse fk, id, kind, aisles, bays, levels)`
- `vehicles(id pk, type, model, plate, capacity_kg, home fk, out_of_service_since, …)` · `compliance_documents(owner_type, owner_id, kind, number, issued_at, expires_at)`
- `drivers(id pk, name, home fk, licence_class, shift_start, shift_end, shift_days int[])`
- `clients`, `contacts`, `sites(id pk, client fk, street, city, state, zip, lng, lat)`, `suppliers`
- `products(sku pk, …)` · `stock_levels(sku fk, warehouse fk, on_hand, reorder_point, reorder_qty)` · `bins(sku, warehouse, bin, qty)`
- `ledger_entries(id pk, at, sku, warehouse, qty, type, ref_type, ref_id, user_id, unit_cost)`
- `orders`, `order_lines`, `packages`, `shipments`, `shipment_events`, `pods`
- `routes(id pk, date, warehouse, vehicle, driver, status, depart_at, end_at, …)` · `route_stops(route fk, seq, order fk, shipment fk, window_from, window_to, planned_at, outcome, done_at)` · `route_delays`
- `purchase_orders`, `po_lines`, `receipts`, `receipt_lines`, `stock_transfers`, `transfer_lines`, `stock_adjustments`, `adjustment_lines`
- `activity(id, at, actor, module, action, entity_type, entity_id, summary, diff jsonb)`

Keep metrics derived (views or the same selector logic server-side), never stored.

## 4. Live positions

Replace `vehiclePositions()` with your telematics feed (latest position, heading, speed per vehicle) and feed delays
from your ETA engine into `route.delays`. The map, inspector, ETAs and exceptions keep working.

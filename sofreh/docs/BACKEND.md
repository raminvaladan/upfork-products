# Connecting a real backend

Sofreh ships front-end only. Everything a server would own is behind three seams, so swapping the mock for a real API does not
touch the screens.

## 1. Reads — `src/store/hooks.ts`, `src/store/selectors.ts`, `src/features/*/selectors.ts`

Screens read a single in-memory `Db` (`src/mock/types.ts`) through `useDb(selector)`. With a backend, keep the store as the
client cache and fill it from your API:

- On sign-in, fetch the "core" entities (menu, tables, today's open orders, reservations, staff, settings) and put them in the
  store (replace `createCore()` in `bootData()` in `src/store/db.ts`).
- Replace `ensureHistory()` with paged/aggregated endpoints (orders by range, reports). The dashboard and reports only need the
  aggregates in `src/features/analytics` — compute those server-side and the history never has to reach the browser.
- Push live changes (new orders, kitchen bumps, table states) over a WebSocket or SSE and apply them with the same Immer patches
  (`applyPatches`) the tabs already exchange, or by re-fetching the changed entity.

## 2. Writes — `src/mock/api/*`

Every write goes through `mutate(label, recipe)` in `src/mock/api/core.ts`: it applies the change optimistically, waits, and
rolls back on failure. Replace its body with a `fetch` to your endpoint and keep the optimistic apply + rollback:

```ts
export async function mutate<T>(label: string, recipe: (d: D) => T, request?: () => Promise<Response>): Promise<T> {
  let result!: T;
  const { inverse } = commit((d) => { result = recipe(d); }, { label });
  const res = await request?.();
  if (res && !res.ok) {
    revert(inverse, `${label}.rollback`);
    throw new ApiError(label);
  }
  return result;
}
```

The `api` object in `src/mock/api/index.ts` names each operation the way a REST client would (`orders.place`, `orders.bump`,
`tables.seat`, `stock.receive`…); give each one its HTTP call (`POST /orders`, `POST /orders/:id/lines/:lineId/bump`, …).

## 3. Business rules — `src/store/actions/*`, `src/lib/pricing.ts`

Actions are plain functions over the data (place an order, fire a course, pay, 86 a dish when stock runs out). On a real system
these rules live on the server; the client copies are what makes the UI respond instantly. Keep `src/lib/pricing.ts` identical
on both sides (it is pure and fully tested) so the totals a cashier sees are the totals the server charges.

## What to remove

- `src/mock/seed/*` and `src/mock/simulation/*` (sample data and the live demo).
- The demo controls: `site.demo.enabled = false` in `src/config/site.ts` hides the live pill, the demo panel and the "view as
  role" switch.
- `src/store/persist.ts` (local saving of demo changes) and the BroadcastChannel sync in `src/store/sync.ts` if your server pushes
  updates to every screen.

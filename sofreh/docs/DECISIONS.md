# Decisions

Where the spec was silent or a trade-off was needed, this is what was chosen and why.

1. **Versions.** Next 16.4.0 / React 19.3.0 (16.4.1 and 19.3.1 were under a day old and blocked by pnpm's release-age policy),
   TypeScript 5.9, TanStack Table v8 and react-day-picker v9 as the spec asks (v9 ships the Persian calendar build).
2. **The demo opens mid-service.** "Today" is the real date; the restaurant clock starts at 20:12 (`site.demo.startTime`) so the
   evening the spec describes (≈60 % of tables full, 10–14 kitchen tickets, two late) is always there. Set it to `null` to use the
   real time of day. Time stands still while every tab is closed; a new day starts a fresh evening (store settings carry over).
3. **Core + history.** The seed is split: `createCore` (≈150 ms) is everything the POS, KDS, displays and guest menu need;
   `createHistory` (120 days, ≈20,000 orders) is built in a Web Worker only when a page needs it (dashboard comparisons, reports,
   order history). Phones opening the guest menu never pay for the history. Days are generated independently (own random stream,
   payment-number blocks, a planned invoice count) so today never depends on the history.
4. **Persistence.** The seed rebuilds the same restaurant every time, so only entities a change touched are saved
   (localStorage, by the leader tab). Runtime ids contain "_" to tell them from seed ids.
5. **Sync.** Every commit's Immer patches are broadcast on `BroadcastChannel("sofreh")` (localStorage fallback). The simulation
   runs only in the leader tab (Web Locks), on the main thread (its work per tick is small and it only reads the open orders);
   the history generator is the part that runs in a worker.
6. **Reads vs TanStack Query.** Reads are store subscriptions (live, cross-tab); polling queries would only add lag. Writes go
   through the mock API (latency, failure injection, rollback); TanStack Query's `useMutation` is available for pending states.
   `docs/BACKEND.md` explains replacing the mock layer.
7. **Money.** Integer minor units everywhere; an order's amounts share the order's currency. Switching the store currency
   re-creates the sample data in that currency (with the demo rates in `config/currency.ts`) instead of mixing currencies.
   IRT prices round to 1,000 Toman; tax-inclusive pricing is the default for IRT/IRR.
8. **Order numbers reset daily** (#1001…), as on kitchen screens and order boards; payment codes run in daily blocks.
9. **Imagery.** Dishes use **real photos** (the owner asked for them): 46 Unsplash photos, chosen one per dish, listed in
   `src/config/dish-photos.json` and downloaded by `scripts/dish-photos.mjs` into `public/images/dishes/` in three sizes
   (960 × 720, 480 × 360 cards, 320 × 320 round thumbnails); credits in `PHOTOS.md`. `DishImage` crops the photo round like a
   plate, `DishPhoto` fills a card or hero. Dishes without a photo (added in the menu editor) fall back to their drawn SVG
   cut-out, and an uploaded photo on the item beats both. No image-generation key was available, so scenes and illustrations
   are drawn as SVG.
10. **Input borders** are a shade darker than card borders (`--input`) so form fields stay visible on white (WCAG 1.4.11).
11. **Service charge** applies to dine-in parties of 6 or more (10 %), not every table; it is not taxed.
12. **next-themes** was replaced by a 60-line theme store (it injected a script inside the React tree, which React 19 reports).

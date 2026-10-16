# Sofreh — build plan

Mirrors section 15 of the spec. Foundation and wave 1 were built partly by sub-agents; after the rate limit (2026-10-15) the rest
is built by the lead, one phase at a time, each ending with tsc + eslint + i18n check + screenshots + a local commit.

## Done
- [x] Phase 0 — Foundation (54815b8): tokens + 5 presets, fonts, i18n/RTL, shell, kit, guards, print preview
- [x] Phase 1 — Data: seed core + 120-day history worker, invariants, pricing engine (100 %), store + sync + persistence, mock API, simulation (+ determinism test)
- [x] Wave 1 (agents, stopped by the rate limit, mostly complete): POS (`src/features/pos`, receipt + KOT), KDS, order board, customer display, floor plan (+ MiniFloorMap), dashboard + reports, menu (items, editor, categories, modifiers, combos, promotions, insights), drawn dish art (46 dishes)

## Remaining phases (lead, in order)
- [x] A — Stabilise wave 1: lint errors, check POS payment/receipt, reports pages, commit
- [x] B — Orders: list (table/board), filters, saved views, detail page + sheet, timeline, refund flow, bulk actions
- [x] C — Reservations: timeline (drag/resize, conflicts), list, calendar, waitlist, new/edit sheet with smart table suggestion
- [x] D — Inventory: stock, recipes, suppliers, purchase orders (+ create-from-low-stock wizard, receive), waste log, stock count
- [x] E — Guests: customers (segments), profile, loyalty, reviews
- [x] F — Finance: invoices (A4 + editor), payments, cash & shifts + Z-report
- [x] G — Team: staff + profile, schedule, timeclock (+ kiosk), roles, permissions matrix
- [x] H — Settings (14 sections) + notifications page
- [x] K — Art: clay illustrations (12), brand scenes (SofrehSpread, AuthInterior, promos, KitchenPass), art review page
- [x] I — Guest QR menu `/m/[tableCode]` (cover, categories, dish sheet, cart, tracker, call waiter, pay, review)
- [x] J — Auth suite, onboarding, system pages (404, 500, maintenance, offline, coming soon, 403, /errors)
- [x] Photos — real dish photos (46, Unsplash, `scripts/dish-photos.mjs`, PHOTOS.md); cards get photo headers
- [x] L — Demo hub, design-system page, icons + PWA manifest, image pipeline scripts, README + docs
- [x] M — Polish: screenshot pass over 55 routes × (en, fa, dark, phone), fixes (loyalty history, late-ticket dedupe, new guests this season, walk-in names, Persian digits, board / customer display / KDS on phones), `scripts/e2e.mjs` (4/4), production build, review server :5700

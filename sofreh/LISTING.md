# Sofreh on UpFork

What goes into Admin → New product for Sofreh, and where its files come from.

Sofreh is a whole application (60+ screens, its own routing, two languages), not a component, so it's delivered as a
download, with pictures and a live demo on its own address, like Marketly and Aptwork were at first. There is no
"Code & live preview" for it: the preview builder installs components into a page, and Sofreh needs its own app.

| Field | Value |
| --- | --- |
| Kind | Landing page (the only kind under Templates; see "Kind" below) |
| Title | Sofreh — Restaurant POS, Kitchen Display & Back Office Template for Next.js (English & Persian) |
| URL name | `sofreh-restaurant-pos-template` |
| Summary | A complete restaurant system for Next.js and shadcn/ui: POS, kitchen display, floor plan, reservations, menu and recipes, stock, guests and loyalty, invoices and shifts, reports, team, and a guest QR menu with ordering and pay at the table. English and Persian, light and dark. |
| Tags | restaurant, pos, kitchen-display, dashboard, admin-template, nextjs, shadcn, rtl |
| License | UpFork Standard License (the ZIP's `LICENSE` says the same, and credits the photos and fonts) |
| Plan | Your call (a paid product: Pro, like Marketly and Aptwork) |
| Demo URL | the hosted demo, once it's up (see "Live demo") |
| Screenshots & videos | the tour video first, then 7 of the 8 pictures in `../dist/sofreh-media/` (see "Pictures and video"; the site holds 8 in all) |
| Extra downloads | release 1.0.0: `../dist/sofreh-1.0.0.zip` |

## Kind

None of the site's kinds is exactly this. Full-stack projects promise "front end, API and database, already wired
together", and Sofreh's data layer is a mock with one seam to replace (`docs/BACKEND.md`), so that would oversell it.
Landing page puts it under Templates, where you placed it in your own words ("a template for restaurant sites"). Adding
a **Restaurants** link under Templates → By industry (tag `restaurant`, a small site change like Real estate in
ade244a) would make it easy to find whatever the kind.

## Live demo

The demo runs entirely in the browser (seeded data, a live simulated service), so any Node host serves it with
`pnpm build && pnpm start`. Visitors' changes stay in their own browser; nothing is shared or stored on the server.

## Pictures and video

Upload in this order: `sofreh-tour.mp4` first (the card plays it, showing `01-hub.jpg` until it starts), then `01`,
`02`, `03`, `04`, `06`, `07`, `08`. The site takes 8 in all, so `05-floor-plan.jpg` stays out: the video shows the floor.

**`sofreh-tour.mp4`** — 1920×1080 H.264, 88 s, 9.4 MB, no sound: title card, dashboard, an order rung up on the POS and
paid in cash with confetti, the kitchen display bumping a ticket, the floor plan, the reservations timeline, a guest
ordering from the QR menu on a phone, the switch to Persian (right to left), a colour preset and dark mode, and an end
card with the live demo's address. Made by `scripts/listing-video.mjs` from a running production build: the app plays
in a stage page with captions and a visible cursor, Chrome's screencast takes the frames, the time spent loading pages
is cut out, and imageio-ffmpeg encodes it.

The pictures: 2880×1800 JPEG (16:10), 0.3–0.7 MB each, made by `scripts/listing-shots.mjs` (from a running production
build) and `scripts/listing-media.py`.

| File | What it shows |
| --- | --- |
| `01-hub.jpg` | The demo hub: "Run the whole restaurant from one warm, bilingual app" over a sofreh of real dishes (the cover) |
| `02-dashboard.jpg` | The dashboard: today's sales against last Friday, the sales pulse with lunch and dinner rushes, the live floor |
| `03-pos.jpg` | The POS with a ticket in progress: real dish photos, courses, modifiers and totals |
| `04-kitchen-display.jpg` | The kitchen display: stations, lanes, rush tickets and bump |
| `05-floor-plan.jpg` | The live floor plan with zones, table timers and tonight's arrivals |
| `06-guest-qr-menu.jpg` | The guest's phone at table T-04: the QR menu, a dish, and the order cooking |
| `07-persian-rtl-dark.jpg` | The same POS in Persian, right to left, in dark mode |
| `08-more-screens.jpg` | Six more: reservations timeline, menu items, menu engineering, schedule, A4 invoice, guest profile |

## The ZIP

`sofreh-1.0.0.zip` is `git archive` of the committed folder: no `node_modules`, `.next`, `.review` or coverage. The
buyer runs `pnpm install` and `pnpm dev`. Checked by unpacking it in an empty folder, installing and building.

## Description

```markdown
**Sofreh** (Persian for the cloth a shared meal is laid on) is a complete restaurant system for Next.js: the POS, the kitchen display, the floor, reservations, the menu, stock, guests, money, reports and the team, designed as one product. The demo restaurant, Golnar Kitchen & Grill, keeps cooking while you click around: orders arrive, tickets fire, tables turn.

## Service

- **POS:** dine-in, takeaway and delivery; a menu of real photos with diet marks, search and keyboard shortcuts; modifiers, combos, courses and seats; fire by course, hold, split the bill equally, by seat, by item or by amount, discounts and coupons; cash, card, wallet and QR payments; receipts and kitchen tickets ready to print.
- **Kitchen display:** stations, lanes (new, cooking, ready) with drag and drop, grid and expo views, all-day counts, rush and late tickets, bump and recall, sounds.
- **Floor plan:** zones and tables on a live map with timers, occupancy and tonight's arrivals; seat walk-ins, move parties and push tables together; a layout editor.
- **Reservations:** a drag-and-resize timeline with conflict checks, list and calendar views, a waitlist, and a booking sheet that suggests the best table.
- **Guest QR menu:** each table's own menu on the guest's phone, ordering with staff approval, a live order tracker, call the waiter, pay at the table and leave a review.
- **Customer display and order board:** what the guest sees at the counter, and the "preparing / ready" board for pickup.

## Back office

- **Dashboard** with widgets you arrange, and **twelve reports**: sales summary, sales by time (heatmap), items and categories, channels, payments, discounts, taxes, customers and cohorts, and more, all exportable.
- **Orders** as a table or a board, with filters, saved views, a timeline per order, refunds and bulk actions.
- **Menu:** items with prices, margins, recipes and availability; categories, modifier groups, combos, promotions and coupons; menu engineering (stars, plowhorses, puzzles, dogs) and "what sells with what".
- **Inventory:** stock levels and cover days, recipes with food cost, suppliers, purchase orders from low stock, receiving, waste log and stock counts.
- **Guests:** profiles with favourite dishes, allergies and habits, loyalty tiers and rewards, reviews with replies.
- **Finance:** A4 invoices, payments, cash drawers and shifts with X and Z reports.
- **Team:** staff, a weekly schedule with drag, labour cost and conflicts, a timeclock with a PIN kiosk, roles, and a permissions matrix with "view as role".
- **Settings** in fourteen sections, from store and taxes to receipts, devices and security, plus a notification centre.

## Two languages, light and dark

English and Persian with true right-to-left layout, the Jalali calendar and Persian digits; light, dark and five colour presets (Saffron Hour, Pomegranate, Pistachio, Lapis, Midnight Kitchen), with contrast checked for each.

## Also inside

- Sign in, staff PIN, register, password recovery, a lock screen and a five-step onboarding.
- Error and system pages (404, 403, 500, maintenance, offline, coming soon) drawn in the same style, a design-system page, and twelve illustrations drawn in code.
- 46 real dish photos (Unsplash licence, credited), installable apps (PWA) for the back office, POS, kitchen and guest menu.

## Your data

The restaurant comes from a seed: 120 days of history (about 20,000 orders), consistent across every screen, and a live service simulation. Reads, writes and live updates each go through one seam, so connecting your own API is a matter of replacing the mock layer; `docs/BACKEND.md` shows how. Until then, every change stays in the browser.

## Stack

Next.js 16 (App Router, TypeScript strict) · React 19 · Tailwind CSS 4 · shadcn/ui (Radix) · next-intl · zustand + Immer · TanStack Table and Query · react-hook-form + zod · Recharts · Motion · dnd-kit · lucide-react

## Quality

354 unit tests (the pricing engine at 100 % coverage), end-to-end browser checks, an i18n check that keeps both languages complete, keyboard support and screen-reader labels throughout, and reduced motion respected.

## Run it

Download the ZIP under Extra downloads, then `pnpm install` and `pnpm dev` (Node.js 20+). The README covers renaming, your logo and colours, languages, photos and connecting a backend.
```

# Sofreh — the restaurant operating system

A Next.js template for running a restaurant end to end: back office, POS, kitchen display, live floor plan with an
editor, reservations and waitlist, menu and recipes, stock and purchasing, guests and loyalty, invoices and cash shifts,
reports, team and permissions, a guest QR menu, a customer display and an order board. English and Persian (true RTL,
Jalali dates, Persian digits), light and dark, five colour presets.

The demo restaurant, **Golnar Kitchen & Grill**, is generated from a seed: 120 days of history (about 20,000 orders),
a live service that keeps cooking while you click around, and 46 real dish photos.

## Quick start

```bash
pnpm install
pnpm dev          # http://localhost:5701  → the demo hub; /dashboard for the back office
```

Production build:

```bash
pnpm build
pnpm start        # http://localhost:5700
```

Demo sign-in: `sara@golnar.example` / `saffron-hour`. Staff PINs are shown on every PIN screen (Sara is `1234`).

Requirements: Node 20+, pnpm 9+. Python 3 with Pillow only if you regenerate the icons.

## Scripts

| Script | What it does |
| --- | --- |
| `dev` / `build` / `start` | Next.js on :5701 (dev) and :5700 (production) |
| `typecheck` | `tsc --noEmit` (strict, no `any`) |
| `lint` / `format` | ESLint / Prettier |
| `test` | Vitest: pricing engine (100 % coverage), seed invariants, formatters, permissions, team maths |
| `test:e2e` | Browser checks against a running app (`SOFREH_URL`, default :5700): every route in en/fa, a guest QR order reaching the back office, the permission guard, pay at the table + review |
| `seed:check` | Only the seed invariant tests |
| `i18n:check` | Fails when English and Persian message keys differ |
| `screenshots` | Captures the demo hub's gallery into `public/screens/` (needs a running app) |
| `images` | Downloads and crops the dish photos (`scripts/dish-photos.mjs`, credits in `PHOTOS.md`) |
| `icons` | Renders the app icons and PWA icons from the logo (`scripts/icons.py`) |
| `tokens` | Regenerates `src/app/tokens.css` from the presets in `src/config/theme-presets.ts` |

Review helpers used while building: `node scripts/shot.mjs /route out.png [--fa] [--dark] [--full]`,
`node scripts/flow.mjs /route outDir click=… type=… shot=…` and `node scripts/pass.mjs [--modes=en,fa,dark,phone]`
(a screenshot of every route per mode into `.review/pass/`). The browser scripts use your installed Chrome.

## What's inside

```
src/
  app/[locale]/        routes — (app) back office, (auth), (marketing) hub, pos, kds, display, m (guest menu), kiosk …
  features/<module>/   one folder per module: pos, kds, floor, reservations, menu, inventory, guests, finance,
                       team, settings, guest, auth, onboarding, system, hub, design, art, dashboard, reports …
  components/          ui (shadcn/Radix), domain (chips, money, keypad…), shell, media (photos, illustrations), print
  config/              site.ts, nav.ts, permissions.ts, theme-presets.ts, currency.ts, dish-photos.json
  i18n/messages/       en/*.json and fa/*.json, one file per namespace
  lib/                 pricing, formatting (Jalali, digits, currencies), time, colour, search
  mock/                types, seed (the sample restaurant), api (the swappable data layer), simulation (live service)
  store/               zustand + Immer store, actions per domain, cross-tab sync, persistence, selectors
docs/                  BACKEND.md, DECISIONS.md, CONVENTIONS.md, PHOTOS.md
```

Pages worth opening first: `/` (hub), `/dashboard`, `/pos`, `/kds`, `/floor`, `/reservations`, `/m/t-04` (guest menu,
best at phone width), `/team/schedule`, `/settings/receipts`, `/design-system`, `/art`, `/errors`.

## Make it yours

- **Name, links, demo behaviour** — `src/config/site.ts` (product name, purchase URL, demo credentials, the seed, the
  demo start time, whether the "Pages" showcase group is visible).
- **Logo** — `src/components/brand/logo.tsx` (the SVG mark), then `pnpm icons` for the favicon and PWA icons.
- **Colours** — add a preset in `src/config/theme-presets.ts` (one light and one dark `TokenSet`), then `pnpm tokens`;
  `pnpm test` checks the contrast of every preset and `/design-system` shows the ratios live. The customizer (paintbrush
  in the top bar) can copy any preset as CSS.
- **Navigation and permissions** — `src/config/nav.ts` and `src/config/permissions.ts` (roles, resources, special
  permissions). Every nav item and action is guarded by `can(resource, action)`; "View as role" in the user menu shows
  the app through another role.
- **Currency** — Settings → Language & region re-creates the demo in USD, EUR, GBP, AED, TRY, IRT or IRR.

## Languages

Messages live in `src/i18n/messages/{en,fa}/<namespace>.json`. To add a locale: add it to `src/i18n/routing.ts`, copy a
folder of messages, and run `pnpm i18n:check`. Layout uses logical properties only (`ms-`, `pe-`, `start-`…); mixed
direction strings (codes, phones, e-mails) are wrapped in `<bdi>` or `dir="ltr"`. Persian dates use the Jalali calendar
and digits can be Persian or Latin (Settings → Language & region).

## Images

Dish photos are real photographs from Unsplash (free to use, credits in `PHOTOS.md`), served as pre-sized WebP from
`public/images/dishes/` (960×720, 480×360 and 320×320). Swap them by editing `src/config/dish-photos.json` and running
`pnpm images`, or drop your own files with the same names. Dishes without a photo fall back to a drawn plate. The empty
and error states use twelve illustrations drawn in code (`src/components/media/illustration.tsx`); see them all at `/art`.

## Data and a real backend

The app runs entirely in the browser: a seeded generator builds the restaurant (`src/mock/seed`), a zustand store holds
it, tabs stay in sync over BroadcastChannel, and a small simulation keeps service moving. Every write goes through the
mock API (`src/mock/api`) with optimistic updates and rollback on simulated failures (Shift + D opens the demo panel:
speed, latency, failures, offline).

To connect your backend, read **`docs/BACKEND.md`** — reads, writes and live updates each have one seam.

## PWA

`/manifest.webmanifest` installs the back office; the POS, kitchen display and guest menu each have their own manifest
and start URL, so they install as separate apps on a tablet or phone. In production a small service worker shows the
offline page when the network is gone.

## Deploying

It's a standard Next.js 16 app: `pnpm build` then `pnpm start`, or deploy to Vercel / any Node host. No environment
variables are required (see `.env.example`).

## Licence

MIT: see `LICENSE`. The dish photos are under the Unsplash licence; check it before redistributing them separately.

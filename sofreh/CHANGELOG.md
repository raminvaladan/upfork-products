# Changelog

## 1.0.0 — 2026-10

First release.

- Back office: dashboard with customisable widgets, twelve reports, orders (table and board), reservations (timeline,
  list, calendar, waitlist), menu (items, categories, modifiers, combos, promotions, menu engineering), inventory
  (stock, recipes, suppliers, purchase orders, waste, counts), guests (customers, loyalty, reviews), finance
  (invoices, payments, cash shifts with X/Z reports), team (staff, schedule, timeclock and kiosk, roles, permissions),
  settings (14 sections) and notifications.
- Service screens: POS, kitchen display (stations, expo, all-day), floor plan with a layout editor, customer display,
  order board, guest QR menu with ordering, tracking and pay at the table.
- Auth (login, staff PIN, register, recovery, lock screen), onboarding, system pages (404, 500, 403, maintenance,
  offline, coming soon), the demo hub, the design system and the art page.
- English and Persian with true RTL, Jalali calendar and Persian digits; light, dark and five colour presets.
- Seeded sample restaurant with 120 days of history, live simulation, cross-tab sync, optimistic mock API.
- 46 real dish photos, twelve clay illustrations drawn in code, PWA manifests for the back office, POS, kitchen and menu.
- Checks: TypeScript strict, ESLint, an i18n key check, 354 unit tests and browser end-to-end checks (`pnpm test:e2e`).

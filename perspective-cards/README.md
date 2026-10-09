# Perspective Cards — a 3D hero gallery for React

Image cards float in 3D round a centred headline. The scene moves with the cursor like a camera, a hovered card lifts
and turns to face you with a highlight following the pointer, idle cards breathe, and a click grows that exact card
into a cinematic lightbox (arrow keys, swipe, thumbnails, focus trap). Tablets get a two-row arc under the headline,
phones a fanned deck over a snap strip with opt-in tilt. Light, dark and auto themes; reduced motion, keyboard and
screen readers are first-class.

The component is `components/perspective-cards/` — its own README has the props, the tuning guide, theming,
accessibility and performance notes. This folder is the complete demo project around it.

Next.js 16 (App Router), React 19, TypeScript strict, `motion` (Framer Motion), Tailwind CSS 4 for the demo page,
Geist through `next/font`. The component itself needs only React and motion.

## Run it

```bash
pnpm install
pnpm dev              # http://localhost:3000
pnpm build && pnpm start
```

On your phone (same Wi-Fi): `pnpm dev:lan` (or `pnpm build && pnpm start:lan`), then open
`http://<this computer's IP>:3000`.

The demo page has three sections: the component as shipped (following the page's light / system / dark switch,
with a **Tune** panel bottom right to live-tune depth, parallax, tilt, layout, float and seed and copy the props), the
tuned defaults explained, and the same component on a fixed dark theme with a warm accent and the scatter layout.

## Checks

```bash
pnpm test         # Vitest: layout determinism, overlaps, keep-out; Testing Library: render, keyboard, focus, reduced motion
pnpm lint         # ESLint (Next's config, React Compiler rules)
pnpm typecheck
pnpm size         # the component's JS, chunk by chunk, gzipped (React and motion excluded)
```

Measured on this demo (production build, Chrome):

- Lighthouse desktop: Performance 98–99, Accessibility 100, Best Practices 100, SEO 100; CLS 0, LCP 0.6–0.7 s.
- axe: 0 violations (light, dark, lightbox open).
- Pointer moving across the scene or inside a hovered card: no layout, no paint, zero React commits (Chrome trace).
- Stage chunk 11.8 kB gzipped; lightbox 4.0 kB (fetched before the first click); phone deck 2.0 kB (phones only).
- No horizontal overflow at 320, 375, 390, 414, 768, 834, 1024, 1280, 1440 and 1920 px.

## Where things live

| What | Where |
| --- | --- |
| The component | `components/perspective-cards/` |
| Demo cards (titles, alt text, descriptions) | `components/demo/items.ts` |
| Demo photos (generated sizes and placeholders) | `public/cards/`, `components/demo/photos.ts` (from `scripts/photos.mjs`), credits in `PHOTOS.md` |
| The demo page, its Tune panel and theme switch | `app/page.tsx`, `components/demo/` |
| UpFork listing files | `registry/` (from `scripts/registry.mjs`), text in `LISTING.md` |

## Re-skin it

Pass `accent` for the call to action, rings and glare tint, `theme` for light, dark or auto, and override any
`--pc-*` token on the section (see the component README). Swap the photos in `components/demo/items.ts`, or run
`scripts/photos.mjs` with your own Unsplash ids.

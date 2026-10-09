# Media Folder — a folder that opens like a real desktop

A folder icon on a calm desktop. Hover it and the front panel hinges forward while it tilts toward the cursor; open it
and photos, videos, a working music player, a weather card, colour swatches, notes and links burst out as small
macOS-style windows that land round it. Every window drags, focuses, closes, minimizes and expands like on a real
desktop; close the folder and they all fly back in. Several folders share one desktop and one stacking order. Tablets
get a grid, phones a scrollable deck with a full-screen sheet. Light, dark and auto themes; keyboard, screen readers
and reduced motion are first-class.

The component is `components/media-folder/` — its own README has the props, the content kinds, the placement engine,
the springs, theming, accessibility and performance notes. This folder is the complete demo project around it.

Next.js 16 (App Router), React 19, TypeScript strict, `motion` (Framer Motion), Tailwind CSS 4 for the demo page, Geist
through `next/font`. The component itself needs only React and motion.

## Run it

```bash
pnpm install
pnpm dev              # http://localhost:3000
pnpm build && pnpm start
```

On your phone (same Wi-Fi): `pnpm dev:lan` (or `pnpm build && pnpm start:lan`), then open
`http://<this computer's IP>:3000`.

The demo page shows the desktop as shipped (following the page's light / system / dark switch) with "My World" in the
centre and "Inspiration" in the corner, the features and keyboard map, the same desktop in the dark over the mesh
wallpaper, and the install snippet. A **Tune** panel (bottom right, in development or with `?tune` in the address)
switches the first folder's `layout`, `seed`, `openOn`, `theme`, `persistLayout` and `sound` live, and resets the layout.

## Checks

```bash
pnpm test         # Vitest: placement (no overlap, keep-out, title bars, determinism), window manager, audio controller,
                  # and the component in jsdom (select→open, keyboard, lights, badge menu, focus return, reduced motion,
                  # phone deck, shared z-order, persistLayout, 50 mounts without leaks)
pnpm lint         # ESLint (Next's config, React Compiler rules)
pnpm typecheck
pnpm size         # the component's JS, chunk by chunk, gzipped (React and motion excluded)
```

Measured on this demo (production build, Chrome, an Intel Iris Plus laptop):

- Lighthouse desktop: Performance 98, Accessibility 100, Best Practices 100, SEO 100; CLS 0, LCP 0.8–1.0 s.
- axe: 0 violations (light and dark, closed and open, expanded view, badge menu).
- Dragging a window and hovering the folder: zero React commits; the drag is composite-only (no layout, no paint in a
  Chrome trace) and runs at 60 fps median with twelve windows open and a video playing.
- 16.0 kB gzipped on first load; windows 7.5 kB (first hover or focus), expanded view 6.9 kB (after the first open).
- No horizontal overflow from 320 to 1920 px.

## Where things live

| What | Where |
| --- | --- |
| The component | `components/media-folder/` |
| The demo folders' items (titles, alt text, weather, palette) | `components/demo/items.ts` |
| Demo media (photos, clips, the track) | `public/media/`, `components/demo/media.ts` (from `scripts/media.mjs`), credits in `PHOTOS.md` |
| The two rendered loops (orb, slider panel) | `public/media/my-world.*`, `slider-ui.*`, `components/demo/videos.ts` (from `scripts/videos.mjs` and `scripts/video-scenes/`) |
| The demo page, its Tune panel and theme switch | `app/page.tsx`, `components/demo/` |
| UpFork listing files | `registry/` (from `scripts/registry.mjs`), text in `LISTING.md` |

## Re-skin it

Give each folder its `color` and `icon`, the desktop a `wallpaper` (any CSS background, a `{ from, to }` gradient or
`"mesh"`) and a `theme`, and override any `--md-*` token (see the component README). Swap the items in
`components/demo/items.ts` — every item is plain data: an image needs `src`, `alt`, `width` and `height`; a video adds
`poster`; the player takes `src`, `track` and `cover`.

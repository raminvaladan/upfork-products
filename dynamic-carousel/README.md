# Dynamic Carousel — Editorial 3D Carousel

An editorial, physics-driven carousel of photo, video and typographic cards on a shallow 3D arc, for React and
Next.js, with a demo page that shows it three ways. The component itself, with its full documentation (props, slide
kinds, imperative handle, feel guide, theming, accessibility, performance), lives in
[`components/dynamic-carousel/`](components/dynamic-carousel/README.md): that folder is what you copy into a project.

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:4401 — with the Tune panel
pnpm build && pnpm start   # http://localhost:4400 — add ?tune for the panel
```

| Script | Does |
| --- | --- |
| `pnpm test` | Vitest: the engine's pure maths (seamless wrap at any offset, flick cap, snapping, velocity) and the component (every kind renders, keyboard and roving tabindex, live region, autoplay pauses, detail view focus, reduced motion, no leaked listeners) |
| `pnpm typecheck` / `pnpm lint` | TypeScript strict, ESLint (Next's config) |
| `pnpm size` | The component's JavaScript, minified and gzipped, without React and motion |
| `pnpm media` | Re-downloads and re-crops the demo pictures and the clip (see PHOTOS.md) |
| `pnpm registry` | Writes `registry/`, what UpFork lists: the component, the demo files and four preview demos (see LISTING.md) |

## The demo page

`app/page.tsx` → `components/demo/Demo.tsx` → `components/demo/sections.tsx` (plain Tailwind, the same code UpFork's
previews run), a fictional studio's page ("Atelier Morrow") with three carousels:

1. **Editorial** — ten mixed slides (four photographs, a video, two statement cards, two text cards, a stat card),
   default settings, autoplay, `theme="auto"` following the page's light / system / dark switch. The Tune panel
   drives this one.
2. **Rendered glass** — seven image cards on a dark band at full strength: `depth 0.8`, `tilt 0.9`, accent
   `#22d3ee`, autoplay, `theme="dark"`, transparent background over a glow.
3. **Quiet rooms** — everything turned down: `loop={false}`, `depth 0`, `tilt 0`, `cursor="native"`,
   `expandOnClick={false}`, no autoplay, `align="start"`: a plain, clean rail on the same engine.

Demo content lives in `components/demo/slides.ts`; the pictures in `public/carousel/` (built by `pnpm media`, credits
in PHOTOS.md). All copy and names are invented for the demo.

## How it was checked

In the installed Chrome (Playwright, headless) at 320, 390, 768, 1440 and 1920 px wide, light and dark, with reduced
motion, with touch emulation (swipes, a vertical swipe over the track scrolling the page, tap to open):

- React commits counted through the DevTools hook: 0 during 9.5 s of autoplay, a drag and snap, 20 wheel events and
  four arrow-key presses.
- A Chrome trace of a 60-frame drag and its settle: frames at 16.7 ms, no per-frame paint (paints only when a card
  comes into view or the index changes).
- The open / close morph traced frame by frame: it leaves from the card's rectangle and lands back on it.
- axe-core 4.10: 0 violations on the page, with the detail view open, and in dark mode.
- Caption contrast over the scrim computed per photo: ≥ 4.5:1 on all twenty.
- No horizontal page overflow at 320–1920 px.

## Departures from the brief

- `theme="auto"` follows the page's colour scheme (its `.dark` / `.light` / `[data-theme]` classes, or
  `color-scheme`) rather than the OS alone, so a light page on a dark-mode computer does not get a dark carousel.
- A press counts as a click up to 6 px of movement and 500 ms (the brief said 250 ms; slower clicks were dropped).
- The lean spring is 260 / 21 instead of 300 / 40: 300 / 40 is over-damped and cannot give the "slight overshoot" the
  brief asks for.
- A vertical wheel moves the cards only when the carousel is at least 85% in view and the gesture began on it, and
  releases the page after one lap of a loop, so scrolling past the carousel is never caught.
- The statement word is sized to its length (72–140 px on a 400 px card) so short and long words both bleed off the
  left edge; the brief's fixed 24cqw left short words small and clipped long ones on the right.
- Card typography scales with the card (`--dc-u`) instead of px clamps, so the detail view's larger copy of a card
  has the same proportions and the morph has no jump.
- A stat card shows its real figure until it first arrives, then counts up from zero, so a neighbour never reads "0%".
- Text cards with `href` are not links inside the card (the card stays one tab stop); the link is the detail view's
  call to action, or the card itself with `expandOnClick={false}`.
- Progress segments are buttons with `tabindex="-1"`: keyboard users move with the arrow keys, Home and End on the
  track; screen readers still reach them.
- Added optional fields: `description` and `cta` (detail view), `srcSet` (image), `sound` (video), `label` (custom),
  plus the `label` and `wheel` props.
- With very few slides on a wide stage, the slides are laid round the loop more than once (only the instance
  nearest the anchor is exposed to screen readers) — otherwise cards would be seen jumping across the stage.

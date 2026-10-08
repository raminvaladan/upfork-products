# Commander — interactive pet-shop hero

A hero section for a premium pet shop whose mascot follows the visitor's attention. The Commander, a silver Maine
Coon in a black beret and tactical jacket, is an AI-generated video turned into 90 frames that the page scrubs live:

- the pointer's height decides where he looks; he reads the headline, checks the search and the categories, and
  looks down at the products;
- whatever is hovered, keyboard-focused or tapped holds his attention (he watches you type in the search);
- adding something to the cart flies its thumbnail to the cart, bumps the badge, shows a toast, and he **nods**;
- left alone for four seconds, he calmly scans the room; on phones, scrolling and (on Android) tilting the phone
  steer him.

Next.js 16 (App Router), React 19, TypeScript strict, Tailwind CSS 4, `motion` for UI animation, `lucide-react`,
Fraunces + Manrope through `next/font`. The frame engine is plain TypeScript with unit tests.

Themes: `theme="dark"` (default, full-bleed), `theme="light"` (the Commander framed in a rounded panel on paper)
and `theme="auto"` (dark under a `.dark` class or `data-theme="dark"` on any ancestor). The demo page has a light /
system / dark switch.

## Run it

```bash
pnpm install
pnpm dev              # http://localhost:3000
pnpm build && pnpm start
```

**On your phone** (same Wi-Fi): `pnpm dev:lan` (or `pnpm build && pnpm start:lan`), then open
`http://<this computer's IP>:3000` on the phone. Windows may ask once to let Node through the firewall: allow it on
private networks.

Checks: `pnpm typecheck`, `pnpm lint`, `pnpm test` (vitest, the engine's logic), `pnpm build`.

## Where things live

| Path | What |
| --- | --- |
| `components/hero/hero-config.ts` | **Everything the hero says and does**: brand, copy, categories, products, trust claims, colours, motion constants, gaze calibration |
| `components/hero/CommanderHero.tsx` | The section (server component): layout, copy, poster; takes `products`, `theme`, `config`, `manifest` |
| `components/hero/HeroStage.tsx` | Poster, canvas, atmosphere; loads the engine with a dynamic import and wires it to the page |
| `components/hero/engine/` | Framework-free engine: `manifest.ts`, `frame-store.ts` (loading and memory), `renderer.ts` (drawing), `gaze-controller.ts` (attention, spring, nod), with tests |
| `components/hero/GazeProvider.tsx`, `useGazeTarget.ts` | Let any element steer his attention |
| `components/hero/HeroSearch.tsx`, `search.ts` | The search combobox and its fuzzy matching |
| `components/hero/PetTypeChips.tsx`, `InspectedPicks.tsx`, `ProductCard.tsx` | The pet-type radio group (remembered in localStorage) and the three picks |
| `components/cart/` | Demo cart: provider, fly-to-cart, badge, toast |
| `components/nav/SiteNav.tsx` | Transparent nav that turns to glass after 24px of scroll |
| `components/hero/commander-hero.css` | The hero's styles: tokens per theme, the frame layout, atmosphere, responsive tiers |
| `scripts/hero-frames/build.mjs` | The frame pipeline (also writes `components/hero/hero-manifest.ts`) |
| `registry/` | What UpFork lists, written by `npm run registry` (see “Listing on UpFork”) |
| `public/hero/` | Its output: `manifest.json`, `poster.webp`, `poster-neutral.webp`, `plates.webp`, `frames/desktop|mobile/0001.webp…`; the hero reads the same data from `components/hero/hero-manifest.ts` |
| `components/site/` | The page round the hero: `InspectionSection` (four checks that light up in turn, a rotating seal), `StatsBand` (figures that count up), `NeedsBento` (monthly box, Vet Desk chat, a nutrition label that reads itself, new arrivals), `ReportSignup`, `SiteFooter`, with all their copy in `site-content.ts` and styles in `site.css` |
| `app/page.tsx` | The demo page: nav, hero, trust rail, the sections above and the footer; `app/search` is a stub results page |

## Replace the placeholders

All demo data sits in `components/hero/hero-config.ts` and is marked `// PLACEHOLDER — replace with real data`:

- `brand.name` ("Commander & Co.");
- `products`: names, specs, prices, ratings and review counts are invented. Give a product an `image` (a square
  photo works best) and the card shows it instead of the duotone with an icon;
- `trust`: the rail's claims — keep only what your shop can back;
- `components/site/site-content.ts`: everything below the hero (the inspection steps, the numbers, the bento's copy,
  the report sign-up, the footer links) is demo content too.

The hero also takes a catalogue from the server: `<CommanderHero products={await getFeatured()} />`. Wire your own
cart by replacing `components/cart/CartProvider.tsx`'s state with your store (the hero only calls
`add(product, thumbnailElement)`); without any provider the hero still works and adding just nods.

## Regenerating the frames from a new video

```bash
npm run hero:frames -- --input "C:/path with spaces/your video.mp4"
```

Optional flags (defaults): `--frames 90 --desktop 1600 --mobile 800 --quality 71 --mobile-quality 67
--out public/hero --plate 160 --feather 0.05 --pad 0.04`, plus `--reverse` when the video runs down-to-up and
`--debug` to write the subject mask and a few frames to `.review/hero-frames/`.

What the script does: it decodes the video small and measures how much the subject moves between frames (high-passed,
so a background glow that grows does not count as motion), drops still frames held at either end, and picks the
frames at **equal motion steps** rather than equal time, so the scrub feels even when the video eases. Then it cuts
every picked frame into two layers:

- a **plate**: the whole frame, 160px wide and slightly blurred, all 90 in one sprite (about 90 KB). It carries the
  background's real light, frame by frame, and the page stretches its edge columns over whatever space the frame
  leaves bare, so the background continues behind the copy without a seam;
- a **crop**: the cat, sharp, found as the union of fine detail across all frames (padded 4%), with a soft alpha
  feather baked into the edges that lie inside the frame. It melts into its own plate.

It also writes the posters (the intro frame and the neutral one, for reduced motion), a 16px blur placeholder, the
frame's left-edge colours for the CSS fallback, and `manifest.json`.

**Then look at the frames** (`--debug` writes them) and set by hand what a script cannot know:

- `--neutral N`: the frame where his gaze is level (here 36);
- `--focal x,y`: his eyes on that frame, as fractions of the full frame (here 0.527, 0.384): the gaze calibration
  maps that height to the neutral frame;
- `--head left,right`: the head's horizontal extent over all frames (here 0.30, 0.78): the layout keeps it clear of
  the copy;
- `--poster N`: the intro frame (here 31).

These hand-set values are kept when you re-run the script on the same video. Budgets: desktop set ≤ 6 MB, mobile ≤
2.5 MB; the script warns when a set is over.

This video: 1920×1080, 30 fps, 10 s → 90 frames, desktop 6.0 MB (crop 1181×900), mobile 2.1 MB (590×450), first
pass (every 8th frame) 805 KB / 284 KB.

## How it works

**Layout.** `.cmd-frame` is the full source frame's box, positioned in CSS from the stage's container units: height
of the stage, the head's left edge just right of the copy column, never leaving a gap on the right. The poster fills
that box in the server-rendered HTML; the canvas reads the box's position and draws exactly there, so swapping one
for the other never jumps, in any theme or breakpoint.

**Loading.** The poster is the LCP image (`fetchPriority="high"`), with a blur placeholder; nothing waits for the
frames. The store picks the mobile set for small screens, Save-Data and slow connections (Save-Data or 2g: every
second frame only), fetches the poster frame, then every 8th frame, then every 4th, 2nd and the rest, six at a time,
as Blobs. A 2px bar at the hero's foot shows progress. When the first pass and the plates are in, the canvas fades in
over the poster and the intro plays: he looks at the headline, then down at the picks, then the visitor takes over.

**Memory.** Frames stay compressed as Blobs; a budget by the device's RAM (`frameMemoryMB`: 300 / 220 / 120 MB)
decides how many are decoded as `ImageBitmap`s. On a typical laptop that is about 70 desktop frames: every second
frame stays decoded for good, plus a window round the current one that leans the way the head is moving, so the
frame drawn is never more than one away from the exact one. Phones hold all 90 mobile frames. Evicted bitmaps are
closed.

**Drawing.** A position between two frames blends them only when both exact frames are decoded (plates first, then
crops, so the blurred layer never shows through the cat); otherwise the single nearest frame is drawn, sharp — a
stand-in a few frames away would blend into a double image. Blending is off on devices with four cores or fewer.
The canvas redraws only when the position moves by more than 0.01 of a frame or a better frame arrives; its backing
store is capped at 2× (1.5× on phones).

**Attention.** One `requestAnimationFrame` loop, paused when the stage is off screen or the tab hidden. The target,
highest priority first: a scripted sequence (intro, nod) → a hovered/focused element → the pointer → scrolling and
tilt on touch screens → the idle patrol. A critically damped spring (k = 140) moves the head, never past the first
or last frame. The calibration maps the hero's top to the first frame, his eye line to the neutral frame and the
hero's foot to the last one (override it in `gaze.table`). Geometry is read on resize only; scroll handlers cache a
number; nothing calls `setState` per frame.

## Accessibility and reduced motion

The Commander is decorative (`alt=""`, the canvas is `aria-hidden`); everything he does is also said in text. One
`h1`; real buttons and inputs with labels; a 2px accent focus ring; the chips are a radio group (arrow keys, one tab
stop); the search follows the ARIA combobox pattern (arrows, Enter, Escape; `/` focuses it from anywhere); keyboard
focus steers his gaze exactly like hover. Under `prefers-reduced-motion` the stage is the still neutral poster (a
`<picture>` source, no JavaScript), and the scrub, parallax, marquee, rotating placeholder and headline entrance are
off; adding to the cart keeps the badge bump and the toast.

## Decisions made along the way

- **Two-layer frames instead of crop-on-flat-colour.** The video's background is a vignette whose light changes over
  time (a warm glow grows top left), so a crop on a flat CSS colour would have shown a seam. The plate layer carries
  the real background; measured across the crop edge, no column differs from its neighbour by more than 1.3 levels.
- **The frame is laid out round the copy, not cover-fitted.** In this video the cat fills most of the frame; a plain
  cover-fit would have put his face under the headline. On desktop (1180px wide and up, at any height) the head
  starts right of the copy column; on phones and tablets (below 1180px) he sits on top, framed on his head, with the
  copy underneath.
- **Headline size from the column.** The prompt's `clamp(48px, 6.2vw, 92px)` would make "passes inspection." about
  840px wide, over the cat. The size is derived from the column width instead (about 73px at 1440×900), and the lines
  never wrap on desktop.
- **The hero is `100svh` minus the picks' overlap**, so the cards (which overlap the next section by 28px) are whole
  above the fold. Short laptop screens get a tighter rhythm and compact cards; below 760px of height the eyebrow steps
  aside, and below 722px (a laptop's window under its toolbars, a preview frame) the hero follows the window down to
  600px, tighter still. Its vertical rhythm is set from the hero's own height (`--cmd-vh`), not the window's, so a
  window shorter than that is never squeezed: the page scrolls a little instead.
- **The search field shows its focus on the pill** (its glow and the orbiting light), never as a ring round the bare
  input inside it, whatever focus ring the page sets (shadcn's `outline-ring/50`, a browser's default); the same for
  the report sign-up's field.
- **The headline reveal runs on load in CSS**, not after the frames: text is in the first HTML and never waits.
- **The product cards keep their glass while their contents change.** A fading parent would switch the backdrop blur
  off and on (a visible pop), so only the inner layer cross-fades when the pet type changes.
- Next.js 16.4, motion 14 (current majors). Frame quality 71 (desktop) / 67 (mobile) to meet the payload budgets;
  decoded-frame budget 40 on desktop (the prompt's 48 would hold about 200 MB of bitmaps at this crop size).
- Pages for the hero's links (`/shop`, `/subscriptions`, products) are a demo placeholder route.
- **Nothing over the canvas uses backdrop blur** (only the search suggestions, which open on demand): a blurred
  backdrop is recomputed on every frame of the head's motion. Borders are gradient rings drawn by a masked
  pseudo-element instead, and the pointer spotlight is a fixed disc moved by `transform`, so following the pointer
  never repaints. Measured on an Intel Iris Plus: pointer sweeps hold 60 fps (p95 16.8 ms, no long frames).
- The pet types are a segmented control whose accent pill slides (motion `layoutId`); on phones it scrolls sideways.

## Numbers (production build, 1440×900, localhost)

- Hero client JavaScript ≈ 20 KB gzipped (UI ≈ 15 KB, engine ≈ 5 KB), excluding React, Next and motion.
- Poster 89 KB; first pass 805 KB desktop / 284 KB mobile; canvas live ≈ 0.55 s after navigation on localhost.
- CLS 0 by construction: the hero, the cards and the frame box have fixed sizes.

## Known limitations and next steps

- Device tilt only runs where it needs no permission prompt (Android Chrome); iOS skips it silently.
- The demo cart lives in memory; the search page is a stub.
- Ideas: a second clip (a slow blink or an ear flick) played as an idle "tell"; real product photos; a
  `registry/` export for UpFork's live preview.

## Listing on UpFork

`npm run registry` writes `registry/`: the components as they are (tests left out), `app/globals.css` as the product's
Styles (tokens, Tailwind theme and helpers, without the demo app's html/body base) and two demos, `default` (the whole
page) and `hero` (nav, hero and trust rail), which load Fraunces and Manrope themselves. Drop the project folder, or
`commander-hero.zip`, on Admin → New product (kind: Component): with `registry/` there, only it is listed, and the 183
pictures in `public/hero/` come along because `components/hero/hero-manifest.ts` names their paths. Each demo starts
with `// @upfork layout=full-page background=plain`, which sets its layout on every import: a whole page, drawn at a
desktop's width on its card, its product page and its demo page alike. Run `npm run registry` again after changing any
component.

Notes for buyers installing it: load Fraunces and Manrope in your layout with the variables `--font-fraunces` and
`--font-manrope` (as the demos do); the colours are the hero's own (`--cmd-*` tokens, `bg-brand`, `text-ink`…), so
they don't change with your shadcn theme.


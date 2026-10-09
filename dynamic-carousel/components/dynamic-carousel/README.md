# Dynamic Carousel

An editorial carousel of photo, video and typographic cards on a shallow 3D arc. It runs on its own small physics
engine: the cards stick to your finger or cursor 1:1, a flick carries them with weight and always lands exactly on
a card, the loop has no seam at any speed, cards lean into fast motion and settle with a small overshoot, pictures
slide inside their frames, captions rise on the active card, and a click opens the card into a detail view it
morphs into. Light, dark and auto themes; keyboard, screen reader and reduced-motion support throughout.

React 18+ (19 recommended), TypeScript, [motion](https://motion.dev) 11+ (`motion/react`). No other runtime
dependencies: no carousel library, no CSS framework required (the stylesheet is plain CSS with `dc-` classes, so it
sits beside Tailwind without touching it). Works in the Next.js App Router (`"use client"` inside) and in Vite.

```tsx
import DynamicCarousel, { type CarouselSlide } from "@/components/dynamic-carousel";

const slides: CarouselSlide[] = [
  { kind: "image", id: "night", src: "/night.webp", alt: "A portrait at night", width: 1280, height: 1517,
    tag: "Portrait", title: "Night shift", caption: "One streetlight and a neon sign." },
  { kind: "statement", id: "echo", bg: "#3B4C7A", fg: "#F1EDE4", word: "Echo", subtitle: "Made once, remembered long after" },
  { kind: "text", id: "angle", bg: "#E8E3DA", fg: "#1E1B17", title: "A Fresh Angle", titleFont: "script",
    body: "Turn a familiar idea a few degrees and it starts to look new." },
  { kind: "stat", id: "draft", bg: "#DFC24A", fg: "#1D1A10", value: "48%", label: "faster to first draft", delta: "+12 pts" },
  { kind: "video", id: "ink", src: "/ink.mp4", poster: "/ink.webp", alt: "Ink blooming in water", title: "Ink study" },
];

export default function Work() {
  return <DynamicCarousel slides={slides} label="Selected work" />;
}
```

## Install

Copy this folder (`dynamic-carousel/`) into your components and install motion: `npm i motion`. The component
imports its own `styles.css`; in Next.js that is all. Give it fonts if you like (see *Theming*); without them it uses
the system's.

## Props

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `slides` | `CarouselSlide[]` | — | 5–30 slides of any mix of kinds (9 is the designed sweet spot; fewer also work). |
| `aspect` | `number` | `8 / 11` | Card width ÷ height. |
| `cardWidth` | `number` | `400` | Card width in px on wide stages (≥ 1024 px). Narrower stages derive their own (below). |
| `gap` | `number` | `24` | Space between cards, px (14 on phones). |
| `loop` | `boolean` | `true` | Endless track. `false` gives a straight one with rubber-band ends. |
| `autoplay` | `false \| { interval, pauseOnHover? }` | `{ interval: 4500, pauseOnHover: true }` | Advances one card per interval on the same spring as everything else. Off for reduced motion until the viewer presses play. |
| `depth` | `0–1` | `0.55` | Strength of the 3D arc. `0` is a flat rail. |
| `tilt` | `0–1` | `0.6` | How far cards lean into fast motion. |
| `parallax` | `0–1` | `0.5` | How far pictures (and big words) slide inside their cards. |
| `align` | `"center" \| "start"` | `"center"` | Where the active card sits. |
| `showProgress` | `boolean` | `true` | Index, segmented progress bar. |
| `showArrows` | `boolean` | `true` | Previous / next buttons (hidden on phones, where you swipe). |
| `cursor` | `"drag-pill" \| "native"` | `"drag-pill"` | The "Drag" pill that follows the pointer (mouse, wide stages only). |
| `expandOnClick` | `boolean` | `true` | Clicking the active card opens the detail view. Off: a card with `href` navigates. |
| `wheel` | `"hijack" \| "native"` | `"hijack"` | Whether a vertical wheel over the cards moves them (see *Input*). Horizontal wheels and trackpads always do. |
| `theme` | `"light" \| "dark" \| "auto"` | `"auto"` | Colours of the page chrome (progress, buttons). Typographic cards keep their own. |
| `accent` | `string` | `#ef5a2a` | Progress fill, focus rings. |
| `label` | `string` | `"Carousel"` | The carousel's name for screen readers. |
| `className` | `string` | — | On the root element. |
| `style` | `CSSProperties` | — | On the root element: the place for CSS variables (`--dc-bg`, `--dc-font-sans`…). |
| `initialIndex` | `number` | `0` | Slide that starts active. |
| `onChange` | `(index, slide) => void` | — | Called when the active slide changes. |
| `onSlideClick` | `(slide, index) => void \| false` | — | Called when the active card is clicked or Enter is pressed; return `false` to stop the default. |
| `renderImage` | `({ slide, className, sizes, priority }) => ReactNode` | — | Draw image cards yourself, e.g. with `next/image` (below). |
| `priority` | `boolean` | `true` | The nearest three pictures load eagerly with `fetchpriority="high"` and are drawn the moment they arrive. Set `false` for carousels below the fold. |

### Slide kinds

| Kind | Fields | Looks like |
| --- | --- | --- |
| `image` | `src, alt, width, height`, optional `title, caption, tag, href, blurDataURL, srcSet` | Full-bleed picture; a scrim, tag pill, title and caption rise on the active card; a ↗ chip on hover when it has `href`. |
| `video` | `src, poster, alt`, optional `title, caption, tag, href, sound, blurDataURL` | Like an image; plays only while active and in view, muted, with a sound button (`sound: false` for silent clips). |
| `statement` | `bg, fg, word`, optional `subtitle, align: "top" \| "bottom"` | One huge word in a heavy grotesque that bleeds off the left edge, a serif subtitle, paper grain. |
| `text` | `bg, fg, title, body`, optional `titleFont: "script" \| "serif" \| "sans", href` | A title up top and a tight block of text pinned to the bottom. |
| `stat` | `bg, fg, value, label`, optional `delta` | A huge tabular number that counts up the first time the card arrives; a green or red delta chip. |
| `custom` | `render()`, optional `label` | Anything. Mark interactive elements inside with `data-dc-nodrag` so pressing them does not start a drag. |

Every kind except `custom` also takes `description` (longer text for the detail view) and `cta` (label of the detail
view's link to `href`, default "Open").

## Imperative handle

```tsx
const ref = useRef<DynamicCarouselHandle>(null);
<DynamicCarousel ref={ref} slides={slides} />;
ref.current?.next(); // also prev(), goTo(i), pause(), play(), getIndex()
```

`pause()` stops autoplay until `play()` (or the play button). `next`, `prev` and `goTo` move without stopping it.

## Input

- **Drag** (mouse, pen, touch): 1:1, no lag. A press that moves less than 6 px and lifts within half a second is a
  click. On touch, the carousel only takes the gesture once it has moved 8 px more sideways than up or down;
  anything steeper scrolls the page (`touch-action: pan-y`).
- **Flick**: the release velocity (a recency-weighted average of the last five samples) is projected forward, then
  snapped to the nearest card. A quick short flick always moves one card; no flick moves more than half the slides.
- **Wheel and trackpad**: horizontal deltas (and Shift + wheel) move the cards 1:1 and land on a card 120 ms after
  the last event. With `wheel="hijack"`, a vertical wheel over the cards moves them too, but only when the carousel
  is at least 85% in view and the gesture began on it — scrolling the page past the carousel never gets caught. A
  notched mouse wheel moves one card per notch. The page takes over again at the ends of a straight track, and after
  one lap of a loop.
- **Keyboard**: the track is one tab stop (`role="region"`, `aria-roledescription="carousel"`), and the active card
  is the only other one (roving tabindex). ← → previous / next, Home / End first / last, Space plays or pauses,
  Enter opens the active card.
- **Detail view**: Esc, the close button, a click on the backdrop, or a swipe down (touch) close it; ← → move through
  the slides inside it and the carousel behind follows, so closing lands on the card you were looking at. Focus is
  trapped while it is open and returned to the card when it closes; the page behind does not scroll and does not
  shift.

## Responsive behaviour

Measured on the carousel's own width (container queries), so it behaves the same full-bleed or in a column:

| Width | Card | Gap | Arc | Extras |
| --- | --- | --- | --- | --- |
| ≥ 1024 px | `cardWidth` | `gap` | full | Drag pill, hover states, arrows |
| 640–1023 px | `min(cardWidth, 52%)` | `gap` | × 0.7 | arrows |
| < 640 px | `min(88%, 360px)` | 14 | × 0.5 | neighbours peek, dot progress, no arrows |

Hover-only effects are inside `@media (hover: hover) and (pointer: fine)`; touch never sees the pill or sticky
hovers. The root uses `overflow-x: clip`, so it never adds a horizontal scrollbar.

## The feel guide

Final, tuned defaults, and why:

- **`depth: 0.55`** — at this strength the ±1 cards turn 5° and step back 50 px, the ±2 cards come out at about 0.9
  of the active card's size. Enough that the row reads as a gentle curve with air in it, not enough to look like a
  coverflow. 0.3–0.8 is the useful range; 0 is flat.
- **`tilt: 0.6`** — a fast flick leans the cards up to 6° about Y and 0.7° about Z, which reads as "swept" rather
  than "spinning". Above 0.9 it starts to feel like a toy.
- **`parallax: 0.5`** — pictures slide 3% of their width per card of travel. Under 0.3 nobody notices; over 0.8 it
  competes with the motion of the cards themselves.
- **Snap spring `stiffness 170, damping 26, mass 1.1`** (`SNAP_SPRING`) — damping ratio ≈ 0.95: heavy enough to feel
  like an object being set down, just short of critical so a flick carries a hair past and lands, never wobbling.
  Autoplay, arrows, keys and clicks use the same spring, so every movement feels like the same object.
- **Lean spring `stiffness 260, damping 21`** (`LEAN_SPRING`) — damping ratio ≈ 0.65: when the cards stop, the lean
  springs back with a small overshoot. That overshoot is most of why it feels physical.
- **Flick projection `0.28 s`** — the release speed is carried for about 0.28 s (decay 0.99644 per ms): a 2 px/ms
  flick lands one card on, 4 px/ms three or four.
- **Cursor spring `stiffness 400, damping 30`** — the pill trails the pointer closely without ever wobbling.

The `Tune` panel on the demo page (`pnpm dev`, or `?tune` on any build) has live sliders for all of these and a
"Copy props" button.

## Theming

CSS variables on the root (`.dc-root`), all overridable from your own CSS or `className`:

| Variable | Light | Dark |
| --- | --- | --- |
| `--dc-bg` | `#fafaf8` | `#0b0b0c` |
| `--dc-fg` | `#151515` | `#f2f1ed` |
| `--dc-muted` | 66% of fg | 60% of fg |
| `--dc-edge` | 12% of fg | 14% of fg |
| `--dc-accent` | `#ef5a2a` (or the `accent` prop) | same |
| `--dc-aspect` | the `aspect` prop | same |

Set `--dc-bg: transparent` to let your page's background show through. `theme="auto"` follows the colour scheme of
the page it is on: `.dark` / `[data-theme=dark]` and `.light` / `[data-theme=light]` on any ancestor, otherwise the
page's `color-scheme` (pages that declare `color-scheme: light dark` follow the OS). Derived shades are mixed with
`color-mix(in oklab, …)`, never hard-coded.

Fonts are read from these variables on any ancestor, with system stacks as the fallback:

| Variable | Used for | Demo font |
| --- | --- | --- |
| `--dc-font-sans` | everything by default | Inter Tight |
| `--dc-font-display` | statement words, stat numbers | Inter Tight |
| `--dc-font-serif` | subtitles, `titleFont: "serif"` | Instrument Serif |
| `--dc-font-script` | `titleFont: "script"` | Caveat |
| `--dc-font-mono` | the index, the detail view's counter | Geist Mono |

```tsx
// app/layout.tsx (Next.js)
const serif = Instrument_Serif({ subsets: ["latin"], weight: "400", variable: "--ff-serif" });
// globals.css
:root { --dc-font-serif: var(--ff-serif), Georgia, serif; }
```

Everything inside a card is sized in `--dc-u`, a unit that is 1 px on a 400 px card, so a card's typography scales
with the card (and with the detail view's larger copy of it, which is why the open morph has no jump).

## next/image

```tsx
<DynamicCarousel
  slides={slides}
  renderImage={({ slide, className, sizes, priority }) => (
    <Image src={slide.src} alt={slide.alt} fill sizes={sizes} priority={priority} className={className}
      placeholder={slide.blurDataURL ? "blur" : "empty"} blurDataURL={slide.blurDataURL}
      onLoad={(e) => { e.currentTarget.setAttribute("data-loaded", ""); e.currentTarget.setAttribute("data-done", ""); }} />
  )}
/>
```

Set `data-loaded` (shows the picture, with a fade) and `data-done` (retires the blurred plate) on load, as above.

## Accessibility

- The track is a `region` with `aria-roledescription="carousel"` and your `label`; each card is a `group` with
  `aria-roledescription="slide"` and a label like "3 of 9: The Perspective". Cards out of view are `visibility:
  hidden` (out of the accessibility tree too).
- A polite live region announces "Slide 3 of 9, The Perspective" 450 ms after the active slide changes, so a flick
  across five cards says one thing, not five.
- Visible focus (2 px accent, 3 px offset) on the track's active card, the cards and every control.
- Autoplay pauses on hover, while keyboard focus is inside, while dragging, while the detail view is open, in a
  hidden tab and when less than half the carousel is in view; it stops for good once the viewer takes control. The
  pause button is always there (WCAG 2.2.2).
- Captions over pictures sit on a scrim tuned so white text reaches 4.5:1 on every demo photo, the brightest
  included (measured, not eyeballed).
- axe-core: 0 violations on the demo page, with the detail view open, and in dark mode.

## Reduced motion

One branch, at the top: snaps become 200 ms ease-out tweens with no overshoot, lean and parallax are off, autoplay is
off until the viewer presses play, the arc is kept at 40% as a still composition, and the detail view cross-fades
instead of morphing.

## Performance

- One `pointerdown/move/up` set, one non-passive `wheel` listener, one `ResizeObserver` and one
  `IntersectionObserver` per carousel. Everything per frame runs on motion values: **zero React renders** during
  drag, wheel, autoplay and scrolling (measured with a commit counter on the demo: 0 commits across 9.5 s of
  autoplay, a drag and snap, 20 wheel events and four key presses).
- Transforms and opacity only. Shadows are two baked layers cross-faded, never an animated `box-shadow` or `filter`.
  Images, big words and overlays get `will-change` only while the track moves (cleared 300 ms after it rests). Cards
  far off stage are `visibility: hidden` but stay mounted, so pictures never reload.
- The component's JavaScript is **13.3 kB gzipped** (`pnpm size`; React and motion excluded).
- The nearest three pictures load eagerly with `fetchpriority="high"`, the rest lazily, with `sizes` set; every card
  reserves its exact aspect ratio, and the first paint is laid out from CSS variables before any script runs, so
  nothing shifts when it does.
- No listener survives an unmount (tested: 50 mounts and unmounts leave the count flat).

## Files

```
dynamic-carousel/
  index.ts                 exports
  DynamicCarousel.tsx      stage, track, virtualisation; wires the engine to cards and controls
  CarouselSlideCard.tsx    per-kind faces and per-card transforms from the offset
  CarouselProgress.tsx     index, segmented progress, magnetic arrows, play / pause
  CarouselDetail.tsx       the detail view and its shared-element morph
  DragCursor.tsx           the "Drag" pill
  engine/
    useCarouselEngine.ts   offset, drag physics, wheel, snap, autoplay, keyboard, loop
    velocity.ts            velocity tracker and flick projection (pure)
    loop.ts                wrap and position maths (pure)
    snap.ts                nearest boundary and flick cap (pure)
    pose.ts                arc, lean and reveal for a card (pure)
  hooks/                   useDragCursor, useMagnetic, useFocusTrap, useScrollLock, useReducedMotion, useInViewPlayback
  styles.css               3D stage, grain, glass, card faces, controls, detail view
  types.ts
  __tests__/               loop, snap, velocity (pure maths) and the component (Vitest + Testing Library)
```

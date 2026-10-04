# OrbitGallery

**An immersive 3D WebGL curved carousel for React.** Project cards stand on a curved arc above a reflective floor
on a black (or paper) stage. Drag, scroll or use the arrow keys to turn it; click the front card and it flies to
fill the screen, un-bending as it comes, and the project opens over it.

- **Feels physical.** 1:1 dragging, flings that glide and land exactly on a card (never past it), a critically damped
  spring for keys and autoplay, an endless arc with no visible seam, a press that catches a spinning carousel.
- **Looks finished.** Bent cards with SDF corners and a 1 px hairline, hover tilt with a light sweep and parallax,
  an RGB split and a wind ripple with speed, a blurred reflective floor with a 1 px grid that draws in from the
  horizon, bloom only on the active card's rim glow, film grain, a magnetic cursor, an editorial title that rolls in
  character by character.
- **Three layouts, one camera.** Arc, grid and stack are pure functions; switching morphs every card from where it
  is, staggered from the front. A Featured / Full filter folds cards away and slides the rest into place.
- **Built to ship.** A headless core (`useOrbitGallery`) you can skin yourself, light / dark / auto themes from CSS
  custom properties, server-rendered markup with an accessible, indexable list, keyboard support with a visible
  focus ring, `prefers-reduced-motion`, a CSS scroll-snap fallback without WebGL, adaptive quality, and no CSS file to
  import.

```bash
npm i orbit-gallery three @react-three/fiber @react-three/drei
```

```tsx
import { OrbitGallery, type OrbitItem } from "orbit-gallery";

const items: OrbitItem[] = [
  { id: "low-orbit", title: "Low Orbit", subtitle: "Immersive exhibition · 2026", image: "/work/low-orbit.webp", featured: true },
  { id: "atrium", title: "Atrium", subtitle: "Spatial identity · 2025", image: "/work/atrium.webp", video: "/work/atrium.mp4" },
  // …
];

export default function Home() {
  return (
    <main style={{ height: "100svh" }}>
      <OrbitGallery items={items} filter={(item) => Boolean(item.featured)} />
    </main>
  );
}
```

The gallery fills its parent: give the parent a height.

## Contents

- [Requirements](#requirements)
- [Items](#items)
- [Props](#props)
- [Theming](#theming)
- [Recipes](#recipes): Next.js App Router · custom detail view · Featured / Full · grid and stack · Lenis · your own
  controls · a gallery inside a long page
- [The headless core](#the-headless-core)
- [Accessibility and SEO](#accessibility-and-seo)
- [Performance](#performance)
- [Browser support](#browser-support)
- [Licence](#licence)

## Requirements

| Package | Version | |
| --- | --- | --- |
| `react`, `react-dom` | 19 | |
| `three` | ≥ 0.170 | three r183 and later make React Three Fiber 9 print a one-time `THREE.Clock` deprecation warning. It is harmless and not from OrbitGallery; pin `three@0.182` if you want a silent console. |
| `@react-three/fiber` | 9 | |
| `@react-three/drei` | 10 | |
| `lenis` | 1 (optional) | only for the [scroll binding](#bind-the-arc-to-page-scroll-lenis) |

`@react-three/postprocessing`, `postprocessing` and `gsap` come with the package. GSAP is free for commercial use
under its standard licence.

## Items

```ts
type OrbitItem = {
  id: string;            // unique, stable
  title: string;
  subtitle?: string;     // one line, shown in mono capitals ("Brand identity · 2026")
  description?: string;  // shown in the detail view and in the accessible list
  image: string;         // poster, required; up to 2048 px on the long side
  video?: string;        // muted loop for the active card only; its first frame should match `image`
  href?: string;         // "Visit project" in the detail view; the accessible list links to it
  tags?: string[];
  featured?: boolean;    // for a Featured / Full filter
  accent?: string;       // rim-glow colour; measured from the image when omitted
  placeholder?: string;  // blur-up: a tiny data URI (24 px wide) or a CSS colour
};
```

Pictures are drawn into the card with cover-fit, so any aspect ratio works; 16:10 matches the default card. Images from
another origin need CORS headers (`Access-Control-Allow-Origin`), as for any WebGL texture. Without them the card keeps
its placeholder.

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `items` | `OrbitItem[]` | | required |
| `layout` | `"arc" \| "grid" \| "stack"` | `"arc"` | changing it morphs the cards |
| `radius` | `number` | `4.2` | arc radius, world units |
| `curvature` | `number` | `0.6` | how much a card bends with the arc, 0 to 1 |
| `cardAspect` | `number` | `16 / 10` | card width ÷ height |
| `gap` | `number` | `0.08` | angle between cards on the arc, radians |
| `infinite` | `boolean` | `true` on the arc | endless; grid and stack are always finite |
| `autoplay` | `number \| false` | `false` | seconds per card; pauses on hover, focus, any input and in hidden tabs; off under reduced motion |
| `snap` | `boolean` | `true` | land on a card after every gesture |
| `theme` | `"dark" \| "light" \| "auto" \| ThemeOverrides` | `"dark"` | see [Theming](#theming) |
| `floor` | `"reflective" \| "grid" \| "none"` | `"reflective"` | `"none"` mounts no floor at all |
| `effects` | `"balanced" \| "cinematic" \| "off"` | `"balanced"` | `"off"` mounts no effect composer at all |
| `quality` | `"auto" \| "high" \| "low"` | `"auto"` | see [Performance](#performance) |
| `filter` | `(item) => boolean` | | the Featured set; shows the Featured / Full toggle bottom-left |
| `persistFilter` | `boolean` | `true` | keep Featured / Full in the URL hash (`#featured`, `#full`) |
| `initialIndex` | `number` | `0` | index into `items` |
| `onChange` | `(index) => void` | | the active item changed (index into `items`) |
| `onSelect` | `(item, index) => void` | | a card was opened |
| `renderDetail` | `(item, close) => ReactNode` | | your own detail view, see [the recipe](#your-own-detail-view) |
| `labels` | `Partial<OrbitLabels>` | | `drag`, `open`, `view`, `close`, `featured`, `full`, `visit`, `carousel` |
| `brand` | `ReactNode` | | top-left corner |
| `nav` | `ReactNode` | | top-right corner |
| `cta` | `ReactNode` | | bottom-right corner |
| `wheel` | `"all" \| "horizontal" \| "off"` | `"all"` | what the wheel does over the stage, see [inside a long page](#a-gallery-inside-a-long-page) |
| `scrollSource` | `ScrollSource` | | page-scroll binding, see [Lenis](#bind-the-arc-to-page-scroll-lenis) |
| `className`, `style` | | | on the root element |
| `ref` | `Ref<OrbitGalleryHandle>` | | `next()`, `prev()`, `goTo(index)`, `open(index?)`, `close()`, `nudge(velocity)` |

Keyboard: ← → move a card (↑ ↓ too), Home / End jump to the ends, Enter opens the front card, Escape closes it. Keys
work while focus is in the gallery, and also while focus is on the page itself and the gallery is mostly on screen.

### What the corners take

Anything: links, buttons, your logo. Elements inside the corners are the gallery's own UI (presses on them never turn
the arc), get the corner type (11 px mono capitals, muted until hovered) and pull the custom cursor's ring to them.

```tsx
<OrbitGallery
  items={items}
  brand={<a href="/">Studio Name</a>}
  nav={<a href="/about">Profile</a>}
  cta={<a href="mailto:hello@example.com">Start a project ↗</a>}
/>
```

## Theming

Eight tokens, applied as CSS custom properties on the root (`--og-bg`, `--og-fg`, `--og-muted`, `--og-accent`,
`--og-grid`, `--og-card-border`, `--og-font-display`, `--og-font-mono`) and read by the 3D scene for its colours.

```ts
type ThemeTokens = {
  background: string;   // the stage; the fog and the floor fade into it
  foreground: string;   // type
  muted: string;        // small type (keep 4.5:1 on the background)
  accent: string;       // rim glow when an item has none and its picture has no colour; focus details
  gridLine: string;     // the floor grid, any CSS colour with alpha
  cardBorder: string;   // the 1 px hairline inside each card
  fontDisplay: string;  // the title
  fontMono: string;     // everything small
};
```

- `theme="dark"`: a black stage (the default). `theme="light"`: warm paper with ink type; cards dim toward the paper,
  the floor reflects like a glossy studio floor.
- `theme="auto"`: follows your site. A `dark` or `light` class on `<html>` decides (Tailwind and next-themes set one);
  without either, the system preference does. The colours switch in CSS, so the server-rendered page never flashes.
- Your own tokens: `theme={{ mode: "auto", fontDisplay: "var(--font-serif)" }}` lays them over the preset for the
  mode. Without `mode`, the preset follows the `background` you give (dark when there is none).

The presets are exported (`darkTheme`, `lightTheme`) if you want to start from one.

```tsx
<OrbitGallery
  items={items}
  theme={{
    mode: "auto",
    fontDisplay: '"Instrument Serif", serif',
    fontMono: '"Geist Mono", ui-monospace, monospace',
  }}
/>
```

The component loads no fonts: load yours as you normally would (next/font, @fontsource, a stylesheet) and name them in
the tokens.

## Recipes

### Next.js App Router

OrbitGallery is a client component (its files start with `"use client"`). Two ways to put it on a page:

**As a client-only island (recommended).** The 3D code stays out of the server bundle and the page's first load:

```tsx
// app/components/Gallery.tsx
"use client";

import dynamic from "next/dynamic";
import { items } from "./items";

const OrbitGallery = dynamic(() => import("orbit-gallery").then((m) => m.OrbitGallery), {
  ssr: false,
  loading: () => <div style={{ height: "100svh", background: "#000" }} />,
});

export function Gallery() {
  return (
    <div style={{ height: "100svh" }}>
      <OrbitGallery items={items} />
    </div>
  );
}
```

```tsx
// app/page.tsx (a server component)
import { Gallery } from "./components/Gallery";

export default function Page() {
  return <Gallery />;
}
```

**Server-rendered.** Import it straight into a page or a server component. The overlay, the title and the accessible
list of projects come out in the HTML (good for search engines and for the first paint); the canvas starts in the
browser. Nothing touches `window` at import time or during render.

```tsx
// app/page.tsx
import { OrbitGallery } from "orbit-gallery";
import { items } from "./items";

export default function Page() {
  return (
    <main style={{ height: "100svh" }}>
      <OrbitGallery items={items} theme="auto" />
    </main>
  );
}
```

Callbacks (`onChange`, `onSelect`, `renderDetail`, `filter`) are functions, so a page that passes them has to be a
client component; keep the gallery in its own client file, as in the first example.

### Your own detail view

`renderDetail` replaces the default case-study layout. You get the item and a `close` function; OrbitGallery keeps the
transition, the dialog semantics, Escape, focus trapping and focus return.

```tsx
<OrbitGallery
  items={items}
  renderDetail={(item, close) => (
    <article className="case-study">
      <button onClick={close} data-og-autofocus>
        Back to work
      </button>
      <h2>{item.title}</h2>
      <p>{item.description}</p>
      {item.href && <a href={item.href}>Read the case study</a>}
    </article>
  )}
/>
```

The element marked `data-og-autofocus` gets focus when the view opens. Your markup sits over the opened card, which
fills the stage: give it a background or a gradient if text needs one.

### Featured / Full

```tsx
<OrbitGallery items={items} filter={(item) => Boolean(item.featured)} labels={{ featured: "Selected", full: "Index" }} />
```

The gallery starts on the filtered set. The choice is kept in the URL hash (`#featured` / `#full`), so it survives a
reload and can be linked to; `persistFilter={false}` turns that off. Cards that leave fold away (they turn edge-on
and close); the rest slide to their new places; the active project stays put when it is still in the set.

### Grid and stack

```tsx
const [layout, setLayout] = useState<"arc" | "grid" | "stack">("arc");

<OrbitGallery
  items={items}
  layout={layout}
  nav={
    <nav>
      {(["arc", "grid", "stack"] as const).map((name) => (
        <button key={name} aria-pressed={layout === name} onClick={() => setLayout(name)}>
          {name}
        </button>
      ))}
    </nav>
  }
/>
```

The grid picks the column count that gives the biggest cards in the room the view leaves (above the floor, under the
navigation, clear of the title) and pans when there are more rows than fit. The stack is a fanned deck: the next
projects wait behind, the ones you pass are dealt off to the left. Both use the same camera as the arc, so switching
never jumps.

### Bind the arc to page scroll (Lenis)

```tsx
"use client";

import Lenis from "lenis";
import { OrbitGallery, fromLenis } from "orbit-gallery";
import { useEffect, useMemo, useState } from "react";

export function ScrollGallery({ items }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  useEffect(() => {
    const instance = new Lenis();
    let frame = requestAnimationFrame(function raf(time) {
      instance.raf(time);
      frame = requestAnimationFrame(raf);
    });
    setLenis(instance);
    return () => {
      cancelAnimationFrame(frame);
      instance.destroy();
    };
  }, []);
  const source = useMemo(() => fromLenis(lenis), [lenis]);
  return <OrbitGallery items={items} scrollSource={source} wheel="off" />;
}
```

Every scroll frame turns the arc by the distance scrolled. `scrollSource` takes anything with a
`subscribe(listener) => unsubscribe` method that reports deltas in pixels, so any smooth-scroll library (or your own
`scroll` listener) works the same way.

### Your own controls

```tsx
const gallery = useRef<OrbitGalleryHandle>(null);

<OrbitGallery ref={gallery} items={items} />
<button onClick={() => gallery.current?.prev()}>Previous</button>
<button onClick={() => gallery.current?.next()}>Next</button>
<button onClick={() => gallery.current?.open()}>Open</button>
```

### A gallery inside a long page

By default the wheel turns the arc on both axes, which is right for a gallery that is the page. Inside a longer page,
let vertical scrolling through:

```tsx
<OrbitGallery items={items} wheel="horizontal" />
```

Trackpad swipes left and right (and Shift + wheel) still turn it; touch always leaves vertical swipes to the page.

## The headless core

Everything interactive lives in `useOrbitGallery`: the state machine, the physics, the filter, the transitions. The
3D scene and the overlay only read it and call its actions. Build your own skin on it:

```tsx
import { useInertialDrag, useOrbitGallery } from "orbit-gallery";

function MyGallery({ items }) {
  const gallery = useOrbitGallery({ items });
  const stage = useRef<HTMLDivElement>(null);
  useInertialDrag(stage, gallery.store); // pointer, wheel, keys → the store

  // advance the physics yourself if you have no R3F frame loop
  useEffect(() => {
    let last = performance.now();
    let frame = requestAnimationFrame(function tick(now) {
      gallery.store.step((now - last) / 1000);
      last = now;
      frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [gallery.store]);

  return <div ref={stage}>{items[gallery.state.index]?.title}</div>;
}
```

- `gallery.state`: `{ index, visible, filtered, hasFilter, mode, selected, hovered, layout, dragging, ready }`,
  re-rendering when it changes.
- `gallery.motion`: `{ position, velocity, open, detail, intro, … }`, changed every frame; read it in your frame
  loop, never put it in state.
- Actions: `next`, `prev`, `goTo`, `open`, `close`, `select`, `setFiltered`, `toggleFilter`, `setLayout`, `nudge`,
  `key`, `wheel`, `pointerDown` / `pointerMove` / `pointerUp`, `step(dt)`.
- `createOrbitStore` is the same core without React (it is what the unit tests drive).
- The layouts are exported as pure functions, `arcLayout`, `gridLayout`, `stackLayout`: `(i, n, params) →
  { position, rotation, scale, bend, opacity }`, plus `lerpTransform` to morph between any two.

## Accessibility and SEO

- A visually hidden list of links mirrors the items (title, subtitle, description, tags). Search engines index it,
  screen readers read it, and it is in the server-rendered HTML. `aria-current` marks the active project.
- The root is a labelled region (`aria-roledescription="carousel"`). Tab lands on it, then on the active project's
  link (only that one is in the tab order); the arrow keys move both the carousel and the focus. Focusing a project
  brings its card to the front and draws a focus ring on it.
- A polite live region announces the project the carousel settles on.
- The detail view is a modal dialog: focus moves in, Tab stays in, Escape closes, focus returns to the gallery.
- Every control in the overlay has a visible focus ring. Overlay text meets 4.5:1 in both themes.
- `prefers-reduced-motion`: a still arc, no intro, no autoplay, instant transitions, no post-processing, no custom
  cursor, no tilt or speed effects; the wheel steps card by card.
- Without WebGL the same items render as a horizontal scroll-snap strip with the same overlay, keys, filter and detail
  view.

## Performance

- One canvas, one shader program for every card (each card has its own small uniform object; three.js shares the
  compiled program), textures decoded off the main thread with `createImageBitmap`, capped at 2048 px (1024 px on
  the low tier), uploaded one per frame and freed when no card has needed them for four seconds.
- Shaders compile in parallel before the first frame (`compileAsync`), so the page doesn't stall while they compile.
- Pictures load front first: the cards nearest the front immediately, the rest after the intro. Videos start buffering
  a card before they reach the front and play only there.
- `quality="auto"` starts at the device's tier (phones and small machines one down) and, once the intro has played,
  steps down when the frame rate drops: depth of field off, then 512 px reflections, then the plain grid floor and
  half-resolution bloom. It steps back up when there is room.
- `effects="cinematic"` defocuses the cards in their own shader (free). A real post-processing depth of field over the
  whole frame is added only with `quality="high"`: it is heavy on integrated GPUs.
- The library is about 39 KB gzipped without its peer dependencies; the 3D scene is a separate chunk loaded after the
  first render.

Tips: give the gallery 12–20 items (more works, the ring just gets longer); use 16:10 posters around 2048 × 1280 in
WebP or AVIF with a 24 px placeholder; keep videos short, muted, H.264, 1600 px wide or less, under 3 MB; leave
`effects` at `"balanced"` unless the gallery is the whole page.

## Browser support

Current Chrome, Edge, Firefox and Safari (WebGL 2). Older browsers and WebGL-less environments get the CSS fallback.

## Licence

Sold under the UpFork Standard License: use it in as many personal and commercial projects as you like and change it
however you need; don't resell or redistribute it on its own. See [LICENSE.md](LICENSE.md) for the full text and the
licences of the packages it uses.

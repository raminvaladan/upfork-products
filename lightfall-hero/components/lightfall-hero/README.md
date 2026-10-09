# Lightfall — a GPU-rendered hero for crypto exchanges and Web3 products

A full-viewport hero whose background is a hand-written WebGL2 shader: neon lanes of light fall down a wall, bend
through a soft cove at the horizon and race toward you across a floor. On top of it sits a product-grade hero —
eyebrow, headline, CTAs, live stats, trust row — and a market ticker whose price moves **pulse the light**.

The shader is the exchange's metaphor, not decoration: order flow falls into the book, settles at the horizon and
leaves as finality. The blockchain is in the behaviour — blocks settle like a heartbeat, hashes tick, a few lanes are
"confirmed" — never in icons. No coins, no rockets, no arrows.

- Raw WebGL2 + GLSL ES 3.00, no 3D library: one fullscreen triangle, a scene pass, a bloom chain, a composite pass.
- React 18/19, TypeScript strict, `motion` (Framer Motion's successor) for the scroll reaction. Nothing else.
- Six palettes crossfaded in OKLab; **dark, light and auto** themes (light draws the light as ink on paper).
- Renders in a **Web Worker** (OffscreenCanvas) where the browser allows, so the page's main thread never waits on
  the GPU; falls back to the main thread on its own.
- 21.8 kB gzipped for what a browser loads (12.5 kB page + 9.3 kB render worker, shaders included; React and motion
  excluded). Styles 6.2 kB.
- Zero React renders per frame. Adaptive resolution. Sleeps off screen. Reduced-motion, low-battery, reduced-data and
  no-WebGL paths. Keyboard-operable picker and ticker.

![The six palettes, dark and light](../../docs/palettes.png)

---

## Install

Files: `components/lightfall-hero/` (keep the folder as is) and `motion` (`npm i motion`). The component's styles are
plain CSS in `styles.css`, imported by the component itself: no Tailwind needed, and it works with Tailwind 3 or 4.

```tsx
import { LightfallHero } from "@/components/lightfall-hero";
import { createMockTickerStream } from "@/components/lightfall-hero/adapters/mockTickerStream";

const market = createMockTickerStream(); // or a websocket adapter (see "Ticker")

export default function Hero() {
  return (
    <LightfallHero
      palette="ledger"
      headline={<>Trade at the speed of <span data-accent>light</span>.</>}
      subheadline="Spot, perps and on-chain swaps on one order book."
      primaryCta={{ label: "Start trading", href: "/signup" }}
      secondaryCta={{ label: "View markets", href: "/markets" }}
      stats={[
        { label: "24h volume", value: 4.2, prefix: "$", suffix: "B", decimals: 1 },
        { label: "Markets", value: 480, suffix: "+" },
      ]}
      ticker={market}
      theme="auto"
    />
  );
}
```

It's a client component (`"use client"`) and renders on the server too: the copy, stats and ticker are in the HTML;
the shader starts after the first paint, so the headline is the LCP and the canvas never is.

Fonts come from your page: `--font-display`, `--font-sans`, `--font-mono` if you set them (Next's `next/font`
variables work as is), system fonts otherwise. Override `--lf-font-display`, `--lf-font-body`, `--lf-font-mono` on
`.lf` to choose others.

---

## Props

| Prop | Type | Default | |
| --- | --- | --- | --- |
| `headline` | `ReactNode` | — | Wrap words in `<span data-accent>` for the palette gradient. Words enter one by one. |
| `subheadline` | `ReactNode` | — | |
| `eyebrow` | `ReactNode` | `Live · {height} blocks` | The glass pill; the default counter flips on every block. |
| `primaryCta` | `{ label, href, onClick? }` | — | Solid button with a light sweep on hover. |
| `secondaryCta` | `{ label, href }` | — | Glass button. |
| `stats` | `{ label, value, prefix?, suffix?, decimals? }[]` | — | Numbers count up on entrance (strings don't). |
| `ticker` | `MarketTick[] \| AsyncIterable<MarketTick[]> \| () => Promise<MarketTick[]>` | — | Static, a stream, or a fetcher. |
| `tickerRefreshMs` | `number` | `5000` | Poll interval for a fetcher. |
| `trust` | `{ label, logo? }[]` | — | Small greyscale row under the stats. |
| `nav` | `ReactNode` | — | Your navigation, rendered above the content. |
| `align` | `"left" \| "center"` | `"left"` | Left: copy in columns 2–8, the light at 62%. Center: both centred. Under 1024 px it's always centred. |
| `blockHeight` | `number` | `1248311` | Where the block counters start. |
| `showHash` | `boolean` | `true` | The quiet hash readout, bottom right (desktop). |
| `headingAs` | `"h1" \| "h2"` | `"h1"` | |
| `palette` | `string \| LightfallPalette` | `"tidewater"` | A built-in id or your own palette. |
| `palettes` | `LightfallPalette[]` | the six built-ins | The picker's list. |
| `showPalettePicker` | `boolean` | `true` | Hide it for one brand palette. The viewer's pick is remembered (`localStorage`). |
| `intensity` | `0..1` | `0.7` | Exposure and bloom. |
| `density` | `0..1` | `0.6` | Lanes: 40 → 160. |
| `speed` | `0.25..2` | `1` | |
| `horizon` | `0.4..0.7` | `0.57` | Where wall meets floor, from the top. Portrait screens raise it automatically. |
| `columnWidth` | `0.2..0.6` | `0.34` | Width of the falling column (0.5 under 1024 px). |
| `interact` | `boolean` | `true` | Pointer parallax, the lamp glow, tap/click pulses, phone tilt (opt-in). |
| `scrollReact` | `boolean` | `true` | Horizon up, floor faster, exposure down, content up and out as the hero leaves. |
| `blockInterval` | `number` (s) | `12` | Block heartbeat, jittered ±20%. `0` turns it off. |
| `quality` | `"auto" \| "low" \| "medium" \| "high"` | `"auto"` | See "Performance". |
| `grid` | `boolean` | `true` | The faint ledger grid on the floor. |
| `poster` | `string` | — | No-WebGL image. `{palette}` and `{theme}` are replaced: `"/lightfall/poster-{palette}-{theme}.webp"`. |
| `theme` | `"dark" \| "light" \| "auto"` | `"dark"` | Auto follows `.dark`/`.light` (or `data-theme`) on an ancestor, else the system. |
| `onBlock` | `(height) => void` | — | Fired at each block's flash. |
| `onPaletteChange` | `(id) => void` | — | The viewer picked a palette (or one was restored or set through the handle). |
| `className`, `id` | | | On the `<section>`. |

### The imperative handle

```tsx
const lf = useLightfall();               // or useRef<LightfallHandle>(null)
<LightfallHero ref={lf.ref} … />

lf.pulse(strength?, x?)   // a burst falls down the column and ripples the floor; x = 0..1 of the width
lf.setPalette("orchid", { duration: 900 })
lf.block()                // settle a block now
lf.pause(); lf.resume()
lf.getFPS(); lf.getRenderScale()          // also getGpuMs() on the ref
```

`pulse()` is the one to wire: call it when a real trade arrives from your websocket.

```ts
socket.on("trade", (t) => lf.pulse(Math.min(1, t.size / 10)));
```

### Other exports

`LightfallCanvas` (the shader alone, `position: absolute; inset: 0`, for any section; `offscreen={false}` keeps it
on the main thread), `PalettePicker`,
`MarketTicker`, `useTickerSource`, `FlipText`, `StatCounter`, `HashTicker`, `useLightfall`, `useAdaptiveQuality`
(fps / resolution / GPU readout), `PALETTES`, `resolveLook`, `mixOklab`, and the types.

---

## Ticker

`MarketTick = { symbol, name?, price, change24h, sparkline?, icon? }`. Keep `sparkline` out and it's built from the
updates. `icon` is an image URL or any node; without one a monogram in the palette's colour is drawn.

- **Array**: render it; re-render with a new array to update.
- **AsyncIterable**: each value is a full snapshot. An iterable may carry `initial` (a first snapshot the server can
  render). It is iterated afresh on every mount, so `[Symbol.asyncIterator]()` must return a new iterator each time
  (React StrictMode mounts twice in development).
- **Fetcher**: `() => Promise<MarketTick[]>`, polled every `tickerRefreshMs`.

Every price that moves turns into a pulse down that pair's own lane (each symbol always lights the same place),
throttled to four a second, strength from the size of the move. That's the signature moment: **price moves, and the
light answers.**

Adapters (in `adapters/`, imported only if you use them):

- `createMockTickerStream({ pairs?, minMs?, maxMs?, seed? })` — 14 pairs on a realistic random walk, 1–3 moves every
  1–3 s. Its first snapshot is fixed, so server and browser agree.
- `createMiniTickerAdapter({ url, symbols, names?, throttleMs?, parse? })` — **an example**: maps the "24h mini-ticker"
  websocket shape many exchanges publish (`{ s, c, o }`) to snapshots, with throttling and reconnect. Check your
  provider's documentation and terms. The component itself makes no network calls.

The moving copy is `aria-hidden`; screen readers get a "Market summary" list with `aria-live="off"` (read on request,
never spammed). The marquee pauses on hover, on focus, and with its own pause button.

---

## Palettes

```ts
type LightfallPalette = {
  id: string; name: string;
  colors: [string, string, string, string]; // dark → bright: a streak runs tail → head across two neighbours
  accent?: string;                           // the rare contrasting streak
  accentShare?: number;                      // how rare (default 0.04)
  bg?: string;                               // default "#030406"
  light?: { colors?: […4]; accent?: string; bg?: string }; // your own inks for the light theme
};
```

| | Stops | Accent | Notes |
| --- | --- | --- | --- |
| Tidewater | `#06194a` `#1557ff` `#38bdf8` `#e6f6ff` | `#ff6a1f` (16%) | The reference's blue with orange. |
| Ember | `#2a0505` `#d42a1c` `#ff8a1e` `#ffe7b5` | `#fff3d6` | Red → orange → cream. |
| Aurora | `#032620` `#12b981` `#2ee6d0` `#c4b5fd` | `#f0abfc` | Green → cyan → violet. |
| Orchid | `#22063a` `#c026d3` `#8b5cf6` `#9cc8ff` | `#f472b6` | Magenta → violet → blue. |
| Glacier | `#06202b` `#0ea5c6` `#a5f3fc` `#f8fafc` | `#c7d2e0` | Cyan → ice → silver. |
| Ledger | `#0a0f1a` `#1e3a8a` `#60a5fa` `#ffffff` | `#f59e0b` (1 in 40) | Near-monochrome: a bank's idea of neon; the amber lane is "the order that filled". |

**Making one.** Four stops from near-black to near-white, one hue family, and an accent only if it means something.
Stop 0 tints the tails and the horizon haze; stops 1–2 carry most streaks; stop 3 is the heads (keep it light). Check
it in both themes: the light theme derives **inks** — the same hues with lightness turned around (heads deepest),
chroma kept printable; a pale stop borrows the palette's most vivid hue, since a dark cream is olive. Override them
with `light.colors` when you want exact brand inks.

Crossfades (palette 900 ms, theme 600 ms) are mixed in OKLab on the CPU and handed to the shader as linear RGB. The
same colours drive the DOM through `--lf-c0…c3`, `--lf-accent`, `--lf-bg` on the section, so the gradient headline,
sparklines, focus rings and live dot fade with the light.

---

## Theming

Everything is a custom property on `[data-lf-theme]` (see the top of `styles.css`): `--lf-fg`, `--lf-fg-2`,
`--lf-fg-3`, `--lf-glass`, `--lf-glass-strong`, `--lf-line`, `--lf-cta-bg`, `--lf-cta-fg`, `--lf-up`, `--lf-down`,
`--lf-grad-a`/`--lf-grad-b` (the accent gradient's ends), `--lf-gutter`. Set them on `.lf` (or a parent) to restyle.

**Light** isn't the dark picture inverted: the shader composites the same lanes as absorption on paper,
`paper × exp(−ink)`, so strokes keep their colour where they overlap and level off instead of going black.

---

## Tuning

The demo has a Tune panel (development, or `?tune`): sliders for every visual prop, `pulse()` / `block()` buttons and
a live fps / resolution / GPU-time readout. The shipped defaults, and why:

| | Value | Why |
| --- | --- | --- |
| `intensity` | 0.7 | Lanes read as light, not white bars; heads still sparkle. Above 0.85 the floor washes out under the copy. |
| `density` | 0.6 | ≈110 lanes: a full column with dark gaps between streaks, like the reference. Denser turns into a curtain. |
| `speed` | 1 | ≈1.2 viewport heights a second on the wall; the floor accelerates by perspective. |
| `horizon` | 0.57 | The reference's line; the copy's headline sits above the knee on desktop. |
| `columnWidth` | 0.34 | The central third: empty black either side is what gives the column its drama. |
| `blockInterval` | 12 s | Often enough to be felt, rare enough that a first-time viewer notices it on the second or third beat. |
| exposure | 0.82 · 2^((intensity − 0.7) · 2.2) | Puts a lane core at ≈0.8 after ACES; heads and near lanes roll into white without clipping. |
| bloom | threshold 0.06 → 0.9 (brightest channel), strength 0.8 + intensity, 4–5 mips | A soft knee on the brightest channel (luminance would starve blue lanes of glow); wide, silky halos. |
| tonemap | ACES (Narkowicz) | A filmic shoulder: highlights saturate to white gracefully. |
| vanishing point | 0.034 above the horizon | Outer lanes leave the knee nearly flat, like the reference; centre lanes run straight down. |
| cove | 0.006 of the height | The reference's soft knee. |
| floor length | 1.9 wall heights | Streaks become separate dashes on the floor instead of continuous lines. |
| grain / vignette / haze / reflection | 0.04 / 0.12 / 0.15 / 0.25 | Present when you look for them, invisible when you don't. |
| block | ×2.2 speed, 10% converge, 120 ms bar, 0.38 s ring, 0.9 s relax | A heartbeat: a fine line at the horizon, not a flash. |

---

## How the shader works

```
 y (from the top)
 0 ┌──────────────┬───┬───┬───┬──────────────┐   WALL — lanes fall straight down.
   │              │ │ │ │ │ │ │              │   s (path length) = y
   │   black      │ │ │ │ │ │ │    black     │   lane space: xl = x
   │              │ │ │ │ │ │ │              │
 H ├──────────────╰─╮ │ │ │ ╭─╯──────────────┤ ← horizon, with a rounded cove (KNEE)
   │          ╱╱   ╲ ╲│ │ │╱ ╱  ╲╲          │   FLOOR — each lane runs toward you on a ray from the
   │      ╱╱      ╲  ╲│ │ │╱  ╱    ╲╲       │   vanishing point Yv (just above H):
   │  ╱╱        ╲    ╲│ │ │╱    ╱      ╲╲   │     rho = (y − Yv) / (H − Yv)       perspective spread
 1 └──────────────────────────────────────────┘     xl  = cx + (x − cx) / rho       back to the wall
                                                     s   = H + floorLen · (1 − 1/rho)  constant world speed
```

1. **One parametrisation.** Every pixel computes `rho` (1 on the wall, smoothed through the cove), its path length
   `s`, and its **lane space** coordinate `xl` — where its lane meets the wall. On the floor, `xl` undoes the
   perspective, so a pixel needs only its nearest lanes: 3 per layer (5 for the near layer) instead of all ~110.
2. **Lanes from a texture.** Each lane's position, width, speed, length, phase, hue and flags are baked on the CPU
   (`gl/lanes.ts`, seeded) into a 256×6 float texture: two texel reads per lane, no hashing per pixel.
3. **Three depth layers** (far, mid, near) with their own widths, speeds, brightness and parallax.
4. **Streaks.** Each lane carries a long streak and a shorter one half a cycle behind: a soft leading edge, a
   `(1 − a)^1.6` tail, a white-hot head. Width grows with `sqrt(rho)` on the floor (6–20 px near you); brightness
   with floor depth. Lines are anti-aliased analytically against `fwidth` and never thinner than a pixel.
5. **Behaviour.** Pulses (up to 8) fall at 1.8× and ripple the floor (`sin(r·40 − t·12)·e^(−4r)`). A block draws the
   lanes in and speeds them up (the lane clock is *integrated*, so speed changes never make streaks jump), flashes a
   bar at the horizon and sweeps a ring across the floor. Three near lanes are "confirmed": wider, steady, ruled twice.
6. **Bloom**: 13-tap downsample chain with a soft threshold and Karis weighting (no firefly flicker), tent upsample
   added back up. **Composite**: exposure → ACES (dark) or `paper × exp(−ink)` (light) → vignette → grain → ±½-LSB
   dither (no banding in the dark gradients) → sRGB.

### Uniforms

Scene: `uRes`, `uCssPx`, `uLaneTime`, `uClock`, `uHorizon`, `uVanish`, `uCx`, `uColW`, `uShift` (layer parallax),
`uLanes` (slots per layer), `uLaneTex`, `uFloorLen`, `uConverge`, `uFlash`, `uRing`, `uPal[4]`, `uAccent`, `uCore`,
`uAccentShare`, `uGain`, `uHaze`, `uGrid`, `uFinality`, `uPointer` (lamp x, y, strength), `uMask` (the copy's
rectangle: the lamp never lights it), `uPulses[8]` (x, start, strength, seed), `uPulseCount`, `uEncode`.
Bloom: `uSrc`, `uTexel`, `uThreshold`, `uDecode` / `uRadius`, `uWeight`. Composite: `uScene`, `uBloom`, `uRes`,
`uDecode`, `uExposure`, `uBloomStrength`, `uReflect`, `uHorizonUv`, `uGrain`, `uVignette`, `uLight`, `uSeed`, `uBg`,
`uPaper`. Every one is written from the store in `gl/uniforms.ts`; nothing about the frame lives in React state.

### Editing the shaders

The sources are `gl/*.glsl`, commented line by line (in the project download; an installed copy carries
`gl/shaders.annotated.ts`, the same shaders with every comment, imported by nothing). `pnpm glsl` turns the `.glsl`
files into `gl/shaders.ts` (comments stripped: what ships) and the annotated copy. If you'd rather import `.glsl`
directly: Vite `import scene from "./scene.frag.glsl?raw"`; Next with Turbopack, add
`turbopack: { rules: { "*.glsl": { loaders: ["raw-loader"], as: "*.js" } } }` and `import scene from "./scene.frag.glsl"`,
then change the imports at the top of `gl/renderer.ts`.

---

## Performance

- **Off the main thread.** The canvas is handed to a worker (`gl/lightfall.worker.ts`) when the browser supports
  OffscreenCanvas and the bundle can locate the worker file: WebGL context creation, shader compiles and every frame
  happen there; the page talks to it through a small proxy (`gl/proxy.ts`). If the worker can't start (no
  OffscreenCanvas, a single-file bundle, no WebGL2 in workers), a fresh canvas renders on the main thread, from a
  chunk that only loads then. The shader starts after the first paint and only when the hero is within half a screen
  of view, so a hero further down a page costs nothing at load.
- **Adaptive quality** (`quality="auto"`): the scene renders in CSS pixels × a scale (1.5 / 1.0 / 0.85 / 0.7 / 0.55,
  never above the canvas's own resolution); the composite always runs at full resolution for crisp grain. A 60-frame
  average over 18.5 ms steps down (and shortens the bloom chain 5 → 3); three seconds of on-time frames steps back up;
  a step up that fails isn't retried for 30 s. Canvas DPR is capped at 1.5 (2 on `high`). Phones start at 0.6 and 3
  mips. `low` / `medium` / `high` pin a level.
- Measured on an Intel Iris Plus G7 laptop (Chrome, ANGLE/D3D11), quality `medium`: **4.9 ms GPU per frame at
  1440×900**, 6.2 ms at 1440×900 × 1.5 DPR; 60 fps either way. (Iris Xe is roughly 1.8× faster; not measured.)
- Lighthouse on the demo page (production build): desktop Performance 98–99, Accessibility 100, Best Practices 100,
  SEO 100, LCP 0.6 s, CLS 0, TBT 50–90 ms. Mobile (4× CPU): Performance 73–76 — hydrating a long page with three
  heroes; Accessibility, Best Practices, SEO 100; CLS 0.
- Float targets are `R11F_G11F_B10F` (half the bandwidth of RGBA16F), falling back to RGBA16F, then 8-bit.
  Programs compile with `KHR_parallel_shader_compile`: no main-thread stall.
- The loop pauses below 10% in view and on hidden tabs, and resumes with a 300 ms ramp.
- **Low power**: `prefers-reduced-data`, or a battery under 20% and not charging, starts at half resolution with no
  bloom and slower streaks; the picker shows a "Reduce effects" switch either way.
- **Reduced motion**: streaks drift at 15% speed; no pulses, block settles, parallax, scroll reaction, digit flips or
  marquee (the ticker becomes a row you scroll); the entrance is a plain 300 ms fade.
- **No WebGL2** (or a lost context): the `poster` with a slow CSS shimmer; `webglcontextrestored` brings the shader
  back. Unmounting frees every GPU object and releases the context.
- CLS 0: stats reserve their final width; the ticker band has a fixed height; fonts come from your page.

## Accessibility

The canvas is `aria-hidden`; the hero is a `<section aria-labelledby>` its heading; everything said is DOM text. The
legibility scrim (a darkening toward the bottom and a soft pool behind the copy) keeps **text at 4.5:1 or better
against the brightest light that passes behind it** — verified by sampling the composited page in both themes
(`shader.spec.ts`). The picker is a `button[aria-haspopup=listbox]` with a roving listbox (↑ ↓ Home End, Enter or
Space, Esc returns focus) and announces the choice; on phones it's a single chip that cycles. Every control is
keyboard-operable with a visible focus ring.

## Tests

- `pnpm test` — Vitest: OKLab round-trips and mixing, palettes and inks, the uniform store, pulses, the block
  envelope, lane baking, digit flips (only changed digits), the ticker (summary, pause, moves, streams), the hero
  (semantics, reduced motion, the no-WebGL fallback, the listbox by mouse and keyboard, palette persistence, phones).
- `pnpm test:gl` — Playwright in your installed Chrome: every shader compiles and links with no warnings; ≥ 50 fps at
  `medium` over 60 frames; a golden image per palette and theme; the contrast sampling above.

## Files

```
index.ts                exports
LightfallHero.tsx       the section: layers, copy, entrance, scroll, ticker → pulses
LightfallCanvas.tsx     the shader as a React layer: lifecycle, look crossfades, blocks, pointer, fallbacks
PalettePicker.tsx  MarketTicker.tsx  HashTicker.tsx  StatCounter.tsx  FlipText.tsx
gl/  engine.ts (the loop) renderer.ts (passes, targets) proxy.ts + lightfall.worker.ts (off the main thread)
     uniforms.ts lanes.ts palettes.ts (OKLab) *.glsl shaders*.ts
format.ts               cached number formatting
hooks/  usePointerSpring useScrollReact useReducedMotion useVisibilityPause useAdaptiveQuality useLowPower useLightfall
adapters/  mockTickerStream.ts  exampleWebsocketAdapter.ts
styles.css  types.ts  __tests__/
```

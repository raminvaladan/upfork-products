# Lightfall — a GPU-rendered crypto exchange hero for React

A full-viewport hero for an exchange or a Web3 product. Its background is a hand-written WebGL2 shader: neon lanes of
light fall down a wall, bend through a soft cove at the horizon and race toward you across a floor. Over it sit an
eyebrow with a live block counter, the headline, CTAs, stats that count up, a trust row and a market ticker whose
**price moves pulse the light**. Every few seconds a block settles — the lanes draw in, a fine bar of light crosses
the horizon, a ring sweeps the floor, the counter flips — like a heartbeat. Six palettes crossfade in OKLab; dark,
light (the light drawn as ink on paper) and auto themes.

The component is `components/lightfall-hero/` — its own README has every prop, the imperative handle, palettes,
adapters, the tuning guide, performance, accessibility, and how the shader works. This folder is the complete demo
project around it.

Next.js 16 (App Router), React 19, TypeScript strict, `motion`, raw WebGL2 + GLSL ES 3.00 (no 3D library), Tailwind
CSS 4 for the demo page only, Geist through `next/font`. The component itself needs only React and motion.

## Run it

```bash
pnpm install
pnpm dev              # http://localhost:3000
pnpm build && pnpm start
```

On a phone (same Wi-Fi): `pnpm dev:lan` (or `pnpm build && pnpm start:lan`), then `http://<this computer's IP>:3000`.

The demo page is a made-up exchange, **Halden**: the exchange hero (Ledger palette, a live mock market, the page's
light / system / dark switch in the navigation), a section on what the light means with buttons that settle a block
or drop a pulse and a palette strip, a chain's launch hero (centred, Orchid, a faster heartbeat), the usage code, and
the plain background mode. A **Tune** panel (bottom left, in development or with `?tune`) live-tunes every visual
prop, fires `pulse()` and `block()`, and reads fps, scene resolution and GPU time.

`/lab` is the shader alone, full screen: `?palette=ledger&theme=light&quality=medium&still=41.5` (`still` pins
every clock, for posters and visual tests).

## Checks

```bash
pnpm test         # Vitest: OKLab, palettes, uniforms, lanes, the block envelope, flips, ticker, hero, a11y paths
pnpm test:gl      # Playwright in your installed Chrome: GLSL compiles without warnings, ≥ 50 fps at medium,
                  #   12 golden images (6 palettes × dark/light), text contrast ≥ 4.5:1 sampled in both themes
pnpm lint         # ESLint (Next's config, React Compiler rules)
pnpm typecheck
pnpm size         # the component's JS + GLSL gzipped (React and motion excluded)
pnpm glsl         # gl/*.glsl → gl/shaders.ts (+ the annotated copy); --check to verify
pnpm posters      # bake public/lightfall/poster-{palette}-{theme}.webp from the shader (needs a running server)
pnpm registry     # write registry/ for UpFork
```

Measured on this demo (production build, Chrome, an Intel Iris Plus G7 laptop):

- 35 unit tests and 16 GPU tests pass; ESLint and TypeScript clean; axe 0 violations (dark, light, picker open, phone).
- Lighthouse desktop: Performance 98–99, Accessibility 100, Best Practices 100, SEO 100; LCP 0.6 s, CLS 0.
  Mobile (4× CPU): Performance 73–76 (hydrating three heroes), the rest 100, CLS 0.
- 21.8 kB gzipped for what a browser loads: the page's part 12.5 kB + the render worker 9.3 kB (shaders included);
  styles 6.2 kB. The shader renders in a Web Worker (OffscreenCanvas), falling back to the main thread.
- GPU 4.9 ms a frame at 1440×900, 6.2 ms at 1440×900 × 1.5 DPR (quality medium); 60 fps.
- Worst text contrast over eight moments: about 5.8:1 dark, 7:1 light (it varies with what passes behind).
- Zero React renders per frame: the render loop reads a mutable uniform store.

## Where things live

| What | Where |
| --- | --- |
| The component | `components/lightfall-hero/` (shader sources: `gl/*.glsl`) |
| The demo page, its navigation, Tune panel and theme switch | `app/page.tsx`, `components/demo/` |
| The shader lab | `app/lab/` |
| No-WebGL posters (12) | `public/lightfall/`, from `scripts/render-poster.ts` |
| Mock market (14 pairs) | `components/lightfall-hero/adapters/mockTickerStream.ts` |
| Captures | `docs/lightfall-desktop.mp4`, `docs/lightfall-phone.mp4`; palette swatches `docs/palettes.png` |
| UpFork listing files | `registry/` (from `scripts/registry.mjs`), text in `LISTING.md` |

## Re-skin it

Pass `palette` (a built-in id or your own four stops + accent), `theme`, `align`, and your copy, stats and ticker.
Wire your trade feed to `pulse()`. Every colour of the DOM layer is a `--lf-*` custom property (see the component
README); the shader's look is the palette plus `intensity`, `density`, `speed`, `horizon` and `columnWidth`.

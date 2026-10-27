# OrbitGallery: build plan

The plan written before the first line of code, as the brief asks. It records the architecture, the decisions that
depart from the brief and why, and the milestones. The milestone list is kept up to date as the work goes.

## Architecture in one picture

```text
                    ┌──────────────────────── useOrbitGallery (headless) ────────────────────────┐
 pointer, wheel,    │  createOrbitStore: discrete state (index, mode, filter, layout, hovered)   │
 keys, Lenis  ───►  │  + motion (position, velocity, open, intro), mutated in step(dt)           │
 (useInertialDrag)  │  actions: next / prev / goTo / select / open / close / toggleFilter / …    │
                    └───────────────┬───────────────────────────────────┬─────────────────────┘
                                    │ reads motion every frame          │ subscribes to state
                         ┌──────────▼───────────┐            ┌──────────▼─────────────────────┐
                         │ Scene (R3F, lazy)    │            │ Overlay, Cursor, DetailView,   │
                         │ cards, floor, rig,   │            │ A11yList (DOM, server-rendered)│
                         │ effects              │            └────────────────────────────────┘
                         └──────────────────────┘
```

- **One source of truth.** `createOrbitStore` is plain TypeScript (no React, no three): it owns the physics and the
  state machine and is what the unit tests drive. `useOrbitGallery` wraps it for React with
  `useSyncExternalStore`. The 3D layer calls `step(dt)` from its frame loop and reads `motion`; it never writes
  state. It registers a picker (pointer → card) so a tap can be resolved synchronously.
- **Two kinds of change.** Discrete state (the active index, the mode, the filter) re-renders the DOM layer. Motion
  (position, velocity, transition progress) changes every frame and is read from a mutable object, so dragging
  never re-renders React.
- **Layouts are pure functions** `(i, n, params) → { position, rotation, scale, bend, opacity }`. A morph between
  two layouts is a per-card lerp between both functions' results, evaluated every frame against the live position,
  so a morph stays correct while the carousel moves.
- **Cards are bound to items, not to screen slots.** That keeps a card's identity through a filter change (it folds
  or slides to its new place) and through a layout morph (it flies to its grid cell). An infinite arc with few
  items needs repeats so the wrap point stays behind the ring: every item gets as many copies as the smaller of the
  two filter states needs, decided once, and copies that are not needed are folded away.
- **Physics.** Drag is 1:1 under the pointer. A release or a wheel burst coasts with exponential damping (λ = 4).
  Snapping never springs past a card: after a fling the carousel glides on an exponential whose rate is re-solved
  so it comes to rest exactly on a card (velocity stays continuous at release); from rest (keys, autoplay, clicks)
  a critically damped spring takes over. Both are monotonic, so neither can overshoot or jitter.
- **The scene is code-split.** `OrbitGallery` renders the overlay and the accessible list on the server and in the
  first client render; the R3F scene is loaded with `React.lazy` after mount, and only when WebGL is there.
  Without WebGL the CSS scroller renders instead.

## File tree

```text
orbit-gallery/
  package/                      the library (tsup: ESM + CJS + .d.ts)
    src/
      OrbitGallery.tsx          public component: Scene + Overlay + A11yList (+ fallback)
      Scene.tsx                 <Canvas>, camera rig, lights, environment, fog, quality tiers
      Cards/Card.tsx            one curved card: layout target, hover, fold, open transition
      Cards/CardMaterial.ts     shared shader program: bend, wind, rounded SDF, parallax, RGB split, sweep
      Cards/useTextureLoader.ts lazy textures, LQIP blur-up, video swap, accent extraction, disposal
      Floor/ReflectiveGrid.tsx  reflector floor + shader grid that draws in and scrolls with the arc
      Effects.tsx               bloom on HDR glows, vignette, grain, chromatic aberration, depth of field
      Rig/CameraRig.tsx         framing per aspect, pointer parallax, idle breathing, dolly on open
      hooks/store.ts            createOrbitStore: state machine + physics (no React)
      hooks/useOrbitGallery.ts  the headless hook
      hooks/useInertialDrag.ts  DOM input → store (pointer, wheel, touch, keys, Lenis)
      layouts/arc.ts, grid.ts, stack.ts, index.ts
      dom/Overlay.tsx, Cursor.tsx, DetailView.tsx, A11yList.tsx
      fallback/CssScroller.tsx
      styles.ts                 the component's CSS as a string, rendered in a <style> (no CSS import needed)
      theme.ts, types.ts, index.ts
    test/                       vitest: layouts, wrap, snap, state machine
  demo/                         Vite landing page, prerendered to static HTML, leva panel, Copy props
    e2e/                        Playwright smoke test (installed Chrome)
    screenshots/                the final screenshots
  registry/                     the same component as flat files for UpFork's editor and the shadcn CLI
```

## Decisions that depart from the brief

| Brief | Built | Why |
| --- | --- | --- |
| React 18 | React 19 | `@react-three/fiber` 9, `drei` 10 and `@react-three/postprocessing` 3 (the current majors) require React 19; it is also what Next.js 15/16 ship. |
| `MeshReflectorMaterial` + `Environment preset="city"` | Reflector kept; the environment is made of `Lightformer`s | drei's presets download an HDR file from a CDN at runtime. A component that is sold must not depend on a third-party host (and that host is unreachable on some networks). |
| Selective bloom on glow layers, threshold 0.85 | Bloom with a luminance threshold of 1.0; glows are drawn in HDR (> 1) | Same result without a second render of the selection: photos never exceed 1.0, so only the glows bloom. |
| `theme: 'dark' \| 'light' \| tokens` | adds `'auto'` | Follows the host page (`.dark` class, then `prefers-color-scheme`). |
| Corner navigation, fixed | `brand`, `nav`, `cta` props | The corners are the buyer's own content. The filter toggle sits bottom-left when `filter` is given. |
| Wheel always rotates | `wheel: 'all' \| 'horizontal' \| 'off'`, default `'all'` | A gallery inside a long page must be able to hand vertical scrolling back to the page. Touch always leaves vertical swipes to the page. |
| `OrbitItem` | adds `placeholder` (LQIP data URI or colour) | The blur-up needs a source; without one the card starts from its accent colour. |
| UpFork's own licence | MIT `LICENSE.md` (2026-10-27) | First sold under UpFork's licence; since 2026-10-27 all of UpFork's own products are free and MIT. Third-party licences are listed. |
| maath for damping | the store's own exact integrals | Velocity decay, glides and the spring are solved exactly over each step (frame-rate independent and unit-testable without three.js); maath added nothing. |
| `MeshReflectorMaterial` mixStrength ≈ 1.2 | 60 on the dark stage | drei multiplies the floor's own colour by the reflection, so on a near-black floor 1.2 shows nothing. |
| DepthOfField in the cinematic preset | defocus in the card shader; the real pass only with `quality="high"` | The post-processing bokeh ran at about 20 fps on an integrated GPU at 2×. A mip-bias blur in the card shader looks close and costs nothing. |
| three (latest) | three 0.182 in the demo and dev builds (peer range ≥ 0.170) | three r183+ makes React Three Fiber 9 print a `THREE.Clock` warning; the brief asks for a silent console. |
| picsum.photos placeholders | cover art drawn in code (`demo/art`) | Unsplash, Pexels and picsum are blocked or geo-blocked from where this was built; shader-drawn covers are original, need no licence and look of a piece. |

## Milestones

Each one is verified in the installed Chrome (real GPU) with screenshots and a self-critique before the next.

- [x] **M1** Headless store + hook, pure layouts, unit tests for the math.
- [x] **M2** Cards on the arc: bend shader, drag / wheel / touch / keys, damping, snap, infinite wrap.
- [x] **M3** Floor (reflective + grid), lighting, fog, post-processing presets, adaptive quality.
- [x] **M4** Overlay: title reveal, index + progress arc, corner nav, magnetic cursor, intro.
- [x] **M5** Open transition + DetailView, filter fold, layout morph, autoplay.
- [x] **M6** Accessibility, A11yList, reduced motion, CSS fallback, SEO markup and prerendering in the demo.
- [x] **M7** Performance and memory pass, Playwright smoke test, README / CHANGELOG, screenshots, UpFork listing.

## How the acceptance criteria were checked

| Criterion | How | Result |
| --- | --- | --- |
| No seam at the wrap point; snapping never overshoots or jitters | unit tests: a card crossing the wrap point moves continuously; 300 random flings land on a card with at most one turn and never pass it | pass |
| Hover, drag, select, filter, morph without frame drops at 2× | frame timing in the installed Chrome (Intel Iris Plus): balanced 54–85 fps uncapped at 2×, cinematic 68 | pass on this machine |
| Open/close reversible and interruptible | unit test reverses mid-flight and spams clicks and Enter; the smoke test opens and closes | pass |
| `effects="off"` mounts no composer, `floor="none"` no floor mesh | both are conditional renders in `Scene.tsx` | pass |
| Lighthouse desktop: Performance ≥ 85, Accessibility ≥ 95, SEO 100 | production build, quiet machine, two runs | 91–92 / 100 / 100 (best practices 100) |
| Zero TypeScript errors, zero console warnings, no memory growth after 20 open/close cycles | `pnpm typecheck`; console captured in the smoke test and the screenshot runs; `renderer.info` before and after 20 cycles | pass (6 geometries, 36 textures, heap 9 → 10 MB) |
| Works in a Next.js App Router page via `next/dynamic` | a Next 16 app with the built package: `next/dynamic` page and a plain server-rendered page both build (statically) and run | pass |
| Final screenshots | `demo/screenshots`, made by `demo/scripts/screenshots.mjs` | nine shots |

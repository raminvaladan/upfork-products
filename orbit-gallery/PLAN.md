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
| MIT `LICENSE` | `LICENSE.md` with UpFork's licence | The component is sold on UpFork; an MIT licence would let anyone redistribute it. Third-party licences are listed. |

## Milestones

Each one is verified in the installed Chrome (real GPU) with screenshots and a self-critique before the next.

- [ ] **M1** Headless store + hook, pure layouts, unit tests for the math.
- [ ] **M2** Cards on the arc: bend shader, drag / wheel / touch / keys, damping, snap, infinite wrap.
- [ ] **M3** Floor (reflective + grid), lighting, fog, post-processing presets, adaptive quality.
- [ ] **M4** Overlay: title reveal, index + progress arc, corner nav, magnetic cursor, intro.
- [ ] **M5** Open transition + DetailView, filter fold, layout morph, autoplay.
- [ ] **M6** Accessibility, A11yList, reduced motion, CSS fallback, SEO markup and prerendering in the demo.
- [ ] **M7** Performance and memory pass, Playwright smoke test, README / CHANGELOG, screenshots, UpFork listing.

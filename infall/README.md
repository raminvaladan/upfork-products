# Infall — Black Hole Hero

A ray-traced black hole that runs live in the browser, the centrepiece of a hero section. Milestones 1 and 2:
the black hole with its dust and its opening. The hero around it (navigation, headline, buttons) comes in
milestone 3.

- **Real light bending:** every pixel follows its ray of light round a Schwarzschild black hole. The arch over
  the top is the far side of the disk, bent up and over. The crescent under the shadow is light that went
  round underneath. Stars behind are lensed too. All of it comes from the physics, not from a painting.
- **A disk that turns:** inner gas laps outer gas at Kepler speeds. Each thread orbits rigidly at its own
  speed, so the pattern never winds up into noise, however long the page stays open.
- **Light-trail threads:** distinct bright threads with dark gaps between them. Each has its own width and a
  brightness that swells and fades along its length. Threads thinner than a pixel blur into an even glow
  instead of shimmering.
- **Gold dust:** tens of thousands of sparks on Kepler orbits, in clusters strung along a thin band. Each is
  bent by the thin-lens equation, so nothing behind the hole shows through its shadow. Sparks far from the
  focus (the hole) open into soft bokeh discs. The band shows mostly to the sides of the hole, as in a
  long-lens photograph.
- **Dust lane:** a blue-grey band along the disk's plane, like the Milky Way seen from inside the galaxy. It is
  drawn from each ray's elevation above that plane (tilted a little against the disk), so it stays straight
  while the camera moves.
- **The opening:** stars first. Then the gas lights from the inside out: the crescent under the shadow, then the
  inner disk, then the band. The light runs on through the dust and the dust lane arrives last.
- **Pointer swing:** with a mouse or pen, the camera leans a few degrees toward the pointer and eases back when it
  leaves. The bending is recomputed every frame, so the arch and crescent change shape as you move.
- **Film look:** HDR, Doppler brightening (one side runs hotter), a warm bloom pyramid, ACES or AgX tone
  mapping, grain and a one-level dither so dark gradients never band.
- **Fast:** the light paths are tabulated once (about 0.2 s, on the CPU) and the noise is baked once (on the
  GPU), so a frame is a few texture reads per pixel. A governor trades traced resolution for a steady frame
  rate. On an Intel Iris Plus laptop it holds 60 fps at 1440 × 900 with every pixel traced. On bigger or
  high-DPI screens it traces fewer pixels; the composite stays at full resolution.
- **Polite:** three.js loads after the page has painted. Rendering pauses off screen and in hidden tabs.
  With `prefers-reduced-motion` it draws a single still frame, fully lit, with no opening and no swing.

Built with Next.js 16 (App Router), React 19, three.js, Tailwind CSS 4 and TypeScript.

## Run it

```bash
pnpm install
pnpm build
pnpm start
```

- <http://localhost:3000> shows the black hole full screen, with the opening and the pointer swing.
- <http://localhost:3000/compare> puts the live render and a reference picture in one frame, with a divider
  you can drag. **Space** flips between the two whole pictures, **S** goes back to the split, and **G** opens a
  tuning panel with every setting. *Copy changed settings* puts the values you moved on the clipboard as JSON.
  The reference is read from `public/_reference/black-hole.webp`. That folder is git-ignored and never ships;
  without the file, the page says so and shows the render alone.

`next dev` works too, but on a laptop it can take a while to compile the three.js chunk; judge motion and
timing on the production build. `pnpm lint` runs ESLint.

## Use it

```tsx
import { BlackHole } from "@/components/black-hole/BlackHole";

<section className="relative h-svh">
  <BlackHole className="absolute inset-0" settings={{ roll: -10, doppler: 0.3 }} />
</section>;
```

The box is sized by `className` and the canvas fills it. `settings` overrides any default in
`components/black-hole/engine/settings.ts`, and later changes apply live. Other props:

- `intro={false}` starts fully lit.
- `parallax={false}` keeps the camera still.
- `adaptive={false}` traces every pixel whatever the frame rate (useful for stills).

`onReady` hands you the engine (`setSettings`, `getSettings`, `setActive`, `setPointer`, `replayIntro`, `dispose`).
`onStats` reports the frame rate once a second.

## How it works

| File | What it holds |
| --- | --- |
| `engine/geodesics.ts` | The light-path tables. Paths from infinity are integrated with RK4 in the Binet equation `u'' = 1.5u² − u`, one per impact parameter. The rows crowd in near the critical `b = 3√3/2`, and each path is resampled along its own length. Only the camera's starting angle depends on its distance. |
| `engine/shaders.ts` | The bake passes (thread table, slow fields), the scene pass, the bloom pyramid and the composite. Per pixel, the scene finds where the ray pierces the disk plane: every π along its path, read from the tables. It shades each crossing front to back, then the stars where the light came from. |
| `engine/sparkles.ts` | The gold dust: clustered sparks on Kepler orbits, projected with the ray tracer's camera, bent by the thin-lens equation, drawn as points or bokeh discs into the HDR frame. |
| `engine/engine.ts` | three.js plumbing: render targets, the passes, the camera and its pointer swing, the opening, the frame-rate governor and the loop. |
| `engine/settings.ts` | Every setting, documented, with the tuned defaults. |
| `BlackHole.tsx` | The React wrapper: lazy loading, pausing off screen, reduced motion. |

Lengths are in Schwarzschild radii (horizon 1, photon sphere 1.5). The picture is tuned for looks where
physics and taste disagree. The crescent under the shadow is kept smooth and shown only below the band, and the
photon ring (thinner than a pixel at hero size) is off by default (`photonRing`). Stars are fully lensed near
the rim, less so further out (`starLens`), because seen this close the whole frame lies inside the Einstein
radius.

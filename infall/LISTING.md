# Infall on UpFork

What goes into Admin → New product for Infall, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component (the hero is one section; its demos fill the preview themselves) |
| Title | Infall — Black Hole Hero |
| URL name | `infall-black-hole-hero` |
| Summary | A landing hero round a black hole ray-traced live in the browser: real light bending, a scroll dive into the shadow, and light and dark themes. |
| Categories | Heroes, Shaders, Backgrounds |
| Tags | hero, black hole, three.js, webgl, ray tracing, scroll animation, web worker, landing page, light and dark |
| Plan | Your call |
| Preview theme | Dark (the product's details: its previews open dark; viewers can switch) |
| Files | the 17 files in `registry/components/`, imported in one go (made from the source by `node scripts/registry.mjs`) |
| Demos | `registry/demos/`: `default` (Infall, an AI product), `launch` (Darkwell, a waiting list), `studio` (Lensmark, a design studio), `black-hole` (the black hole alone) |
| Package | `three`, found from the imports |

The preview was built and checked with the site's own builder (`builder/build.mjs`, layout "centered", 843 KB): all four
demos, both themes, the dive, and the card's 960 × 684 frame.

## Description

```markdown
A hero section built round a black hole that is ray-traced live in the browser, not a video and not a picture.
Every pixel follows its own ray of light round the hole, so the arch over the top, the thin crescent under the
shadow and the lensed stars all come from the physics. Scroll on and the camera falls in.

### What you get

- **A black hole that's alive.** The disk turns at Kepler speeds (inner gas laps outer gas), gold dust orbits it with
  soft bokeh, a dust lane crosses the sky, and the camera leans toward your pointer while the light bends anew.
- **An opening.** Stars first, then the disk lights from the inside out, once your words are in.
- **The dive.** Scrolling on, the hero stays pinned while the camera falls in a spiral. The words lift away, the
  golden ring sweeps past the edges, the light reddens and dies at the horizon, and the page carries on out of the
  dark. It's eased, so a wheel's steps never jump, and it plays backwards too.
- **A button that's a black hole.** Hover *Start free* and it turns into a little eclipse, while the big disk flares
  and spins faster.
- **Dark by default, light or auto.** Pass `theme="light"`, or `theme="auto"` to follow your site's `.dark` class. The
  light theme draws it all in sepia ink on paper, with the hole left as a window onto the night, like an eclipse.
- **Three layouts.** Desktop, tablet and phone each frame the black hole their own way, with a menu on small screens.
- **Three uses in one.** Demos for an AI product, a launch page with a waiting list and a design studio, all from
  the same props. Every word, link and readout is yours to change.

### Fast and polite

- It renders in a Web Worker on an OffscreenCanvas, started as soon as the page's script runs: the page's own thread
  never waits on the GPU, so loading has no long tasks.
- A governor holds 60 fps on an integrated laptop GPU (tested on Intel Iris Plus) by tracing fewer pixels when it has
  to.
- It pauses off screen, in hidden tabs and past the horizon.
- With reduced motion it's one still frame and the hero is one screen tall.
- Without WebGL 2 it shows an SVG drawing of the black hole, framed and themed the same way. If the GPU takes the
  context away, the drawing stands in and the black hole starts again by itself.

### Install

Installs with the shadcn CLI and adds `three`. Built and tested with Next.js. Bundlers that understand
`new Worker(new URL(…, import.meta.url))` (Next.js, Vite, webpack) bundle its two worker files; where they can't, it
draws on the page instead. It was designed with Geist, Geist Mono and Instrument Serif: set them with next/font
(`--font-geist`, `--font-geist-mono`, `--font-instrument-serif`) or load the families, and the hero picks them up.
```

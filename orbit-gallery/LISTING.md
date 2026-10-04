# OrbitGallery on UpFork

What goes into Admin → New product for OrbitGallery, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component (its demos fill the preview themselves) |
| Title | OrbitGallery — 3D WebGL Curved Carousel |
| URL name | `orbit-gallery-3d-webgl-carousel` |
| Summary | Project cards on a curved arc over a reflective floor: drag, scroll, open. A 3D WebGL carousel for React with three layouts, light and dark themes and an accessible list. |
| Categories | Carousels, Galleries, Heroes |
| Tags | carousel, 3d carousel, webgl, three.js, react three fiber, gallery, portfolio, showcase, shaders, light and dark |
| Plan | Your call |
| Files | the 19 files in `registry/components/`, imported in one go (made from `package/src` by `node scripts/registry.mjs`) |
| Demos | `registry/demos/`: `default` (a studio's home page, dark), `light` (the same on paper), `layouts` (arc, grid and stack), `photos` (photographs from picsum.photos) |
| Packages | `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`, `postprocessing`, `gsap`, found from the imports |

The preview was built and checked with the site's own builder (`builder/build.mjs`, layout "centered", 1.4 MB, all four
demos). `default`, `light` and `layouts` paint their covers on a canvas, so they need no image host. `photos` loads
its pictures from picsum.photos, which doesn't answer from Iran without a VPN; the other three always work. The demos
load Instrument Serif and Geist Mono from Google Fonts and fall back to system fonts without them.

The npm package (`package/`, built with tsup) and the full demo site (`demo/`) are the same component; the registry
files are for UpFork's live preview and the shadcn CLI install.

## Description

```markdown
A 3D carousel for the front page of a portfolio, a studio or a product line. Project cards stand on a curved arc
above a reflective floor; drag them, scroll them or use the arrow keys, and click the front card: it flies to fill the
screen, un-bending as it comes, and the project opens over it. Escape plays it back.

### What you get

- **Physics that feel right.** Drags follow your finger 1:1, flings glide and come to rest exactly on a card (never
  past it), the keys and autoplay use a soft spring, and the endless arc has no visible seam. A press catches a
  spinning carousel.
- **Cards with depth.** Bent with the arc, rounded corners and a hairline edge drawn in the shader, a tilt toward the
  pointer with a sweep of light, a colour split and a ripple when you spin it fast, a rim glow in each project's own
  colour, and a muted video loop on the front card when the project has one.
- **A stage.** A blurred reflective floor with a 1 px grid that draws in from the horizon and turns with the arc, fog,
  film grain, bloom on the glow only, and a cinematic preset that defocuses the cards away from the front.
- **The page around it.** An editorial title that rolls in letter by letter, the index with a progress arc in the
  project's colour, four corners for your logo, links and call to action, a Featured / Full switch, and a magnetic
  cursor that says Drag, Open or View.
- **Three layouts.** Arc, grid and stack, switched with one prop; every card morphs from where it is.
- **Light, dark or auto.** Auto follows your site's `.dark` class or the system. Eight design tokens, your fonts.
- **Accessible and indexable.** A server-rendered list of every project (search engines read it), keyboard control
  with a visible focus ring, live announcements, a proper dialog for the open project, reduced-motion support, and a
  scroll-snap strip when WebGL isn't available.
- **Headless core.** All the state and physics in one hook, so you can build your own look on it.

### Fast

Shaders compile off the main thread before the first frame, pictures decode off the main thread and load front first,
and quality adapts to the device. About 39 KB gzipped on top of three.js. The demo site scores 91 for performance and
100 for accessibility, best practices and SEO on Lighthouse (desktop).

### Install

Installs with the shadcn CLI and adds `three`, `@react-three/fiber`, `@react-three/drei`,
`@react-three/postprocessing`, `postprocessing` and `gsap`. React 19. Built and tested with Next.js (App Router, as a
client component or through `next/dynamic`) and Vite. Give it a parent with a height:
`<div className="h-svh"><OrbitGallery items={items} /></div>`.
```

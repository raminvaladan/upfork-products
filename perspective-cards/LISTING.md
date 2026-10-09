# Perspective Cards on UpFork

What goes into Admin → New product for Perspective Cards, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Perspective Cards — 3D Hero Gallery with Lightbox |
| URL name | `perspective-cards-3d-hero-gallery` |
| Summary | Image cards float in 3D round your headline, move with the cursor like a camera, turn to face you on hover and grow into a cinematic lightbox. React and motion, light and dark. |
| Categories | Heroes, Galleries |
| Tags | hero section, gallery, 3d cards, perspective, parallax, lightbox, motion, framer motion, light and dark |
| Plan | Your call |
| Files | the 20 files in `registry/components/perspective-cards/` (made by `node scripts/registry.mjs`) |
| Demos | `registry/demos/`: `default` (orbit, follows the site's theme), `dark` (dark, warm accent, scatter), `arc` (the arc over a low headline); each starts with `// @upfork layout=full-page` |
| Assets | the 20 WebP photos in `public/cards/` (named in the demos as `/cards/…`) |
| Packages | `motion`, found from the imports |

Checked locally with the site's own builder (`builder/build.mjs`, all three demos, `ok`, no runtime errors). Drop the
whole project folder (or a ZIP of it) on the wizard: `registry/` is picked up as is, `public/` supplies the photos.

## Description

```markdown
A hero section that makes a collection feel like a place. Your image cards float in 3D round the headline, each
turned toward it, and the whole scene moves with the cursor like a camera: near cards travel more than far ones and
the headline drifts gently the other way.

### What you get

- **Cards that feel physical.** Hover one and it lifts toward you and turns to face you, a highlight follows the
  pointer across it, its shadow deepens and its caption upgrades with a one-line description. Idle cards breathe;
  the two farthest sit softly out of focus.
- **A real deal.** On first view the cards are dealt outward from the headline, nearest first, and land with a spring.
- **A cinematic lightbox.** Click a card and that exact card grows into the lightbox, then flies back into its place.
  Arrow keys, Home and End, swipe sideways to browse and down to dismiss, thumbnails, a counter, neighbours
  preloaded, scroll locked without a jump.
- **Three layouts.** Orbit (the default), scatter and arc, all deterministic for a seed. Tablets get a two-row arc
  under the headline; phones a fanned deck over a snap-scrolling strip, with tilt-to-move after a tap.
- **Light, dark or auto.** Auto follows your site's `.dark` class or the system. Six design tokens; any accent colour.
- **Accessible.** Real buttons in reading order, keyboard focus that lifts a card like hover, a proper dialog with a
  focus trap and announcements, reduced-motion support (nothing flies, everything still works). axe: 0 violations.

### Fast

No React renders while anything moves: pointer, float, hover and scroll run on motion values and only transform and
opacity change, so the browser composites and never repaints. One observer of each kind, one pointer listener. The
stage is under 12 kB gzipped; the lightbox is its own small chunk, fetched before the first click. The demo scores 98+
for performance and 100 for accessibility, best practices and SEO on Lighthouse (desktop), with zero layout shift.

### Install

Works in the Next.js App Router and plain Vite React. Needs React 18+ and `motion`; Tailwind is optional (the
component brings its own stylesheet). Pass `renderImage` to use next/image.
```

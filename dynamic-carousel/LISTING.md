# Dynamic Carousel on UpFork

What goes into Admin → New product for Dynamic Carousel, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Dynamic Carousel — Editorial 3D Carousel for React & Next.js |
| URL name | `dynamic-3d-carousel-react` |
| Summary | An editorial carousel of photo, video and typographic cards on a shallow 3D arc, with its own physics: drag 1:1, flicks that land on a card, a seamless loop and a detail view the card morphs into. Light and dark. |
| Categories | Carousels, Sliders, Galleries, Cards |
| Tags | carousel, slider, 3d-carousel, editorial, image-gallery, video, drag, physics, nextjs, motion, dark-mode, accessibility |
| Plan | Your call |
| Files | the 20 files in `registry/components/dynamic-carousel/` (the component, its stylesheet included), plus 4 demo files in `registry/components/demo/` that only the previews use — all made by `pnpm registry` |
| Demos | `registry/demos/`: `default` (ten mixed slides, follows the site's theme, the card's picture), `glass` (seven pictures on a dark band at full strength), `minimal` (a flat, straight rail), `page` (a studio's whole page with all three) — each says its own layout in an `@upfork` comment |
| Assets | 40 files from `public/carousel/` (39 WebP pictures and a 12 s MP4), 2.05 MB, found from the paths in `components/demo/media.ts` |
| Packages | `motion`, found from the imports |

Drop `dynamic-carousel.zip` (or the whole folder) on Admin → New product: with `registry/` there, only it is listed. The
import was checked with the site's own importer (`planImport`: 20 files, 4 demo files, 4 demos with their layouts,
40 assets, no warnings) and the preview with its builder (`builder/build.mjs`: all four demos build, posters taken).
Pictures could not load in the local posters (the poster page is https and refuses an http picture host); on the site
they are hosted over https.

## Description

```markdown
An editorial carousel for a studio's front page, a portfolio, a product drop or a magazine: large cards that mix
photographs, video and typography sit on a shallow 3D arc and move like real objects. It runs on its own small physics
engine, written for this, with no carousel library underneath.

### What you get

- **Physics that feel right.** Cards follow your finger or cursor 1:1 with no lag. Let go and the flick carries them
  with weight, then lands exactly on a card; a quick flick moves one card, a hard one several (never more than half
  the set). The loop has no seam at any speed: nothing is cloned or jumped back.
- **Real depth.** The row is a gentle curve: neighbours turn towards you, step back and dim a little. While the
  cards move fast they lean into the motion, and when they stop they settle with a small overshoot. Pictures slide
  inside their frames as they pass.
- **Six kinds of card.** Photos and video with a tag, title and caption that rise only on the active card; a
  statement card with one huge word bleeding off the edge; a text card with a script, serif or sans title; a stat
  card whose number counts up when it arrives; and your own content.
- **A detail view.** Click the card in the middle and it morphs into a large view with its story and a link; ← and →
  move through the slides inside it, and closing lands you back on the card you were looking at.
- **Every input.** Drag, flick, horizontal trackpad and Shift + wheel, a vertical wheel that never traps the page,
  touch swipes that leave vertical scrolling alone, and the keyboard (← → Home End, Space, Enter).
- **Autoplay done right.** A segmented progress bar fills as it plays; it pauses on hover, keyboard focus, a hidden
  tab or when the carousel is out of view, and stops for good once the visitor takes over. The pause button is always
  there.
- **The finishing touches.** A "Drag" cursor that reads "Open" over the active card, magnetic arrow buttons, paper
  grain on the colour cards, baked shadows that deepen as a card arrives, a blurred placeholder while each picture loads.
- **Light, dark or auto.** Auto follows your site's `.dark` class or colour scheme; your fonts and accent through CSS
  variables. Typographic cards keep their own colours.
- **Accessible.** A labelled carousel region with one tab stop for the active card, a live region that says "Slide 3
  of 9", visible focus rings, a proper dialog with its focus kept and given back, and reduced-motion support (no
  springs, no autoplay, a still arc). axe finds nothing; captions keep 4.5:1 contrast over the photos.

### Fast

Nothing in React re-renders while it moves: every frame runs on motion values. Transforms and opacity only, pictures
promoted to their own layers only while the cards move, cards far off stage hidden but kept (pictures never reload),
the first screen laid out before any script runs (no layout shift). 13 KB gzipped on top of React and motion.

### Install

Installs with the shadcn CLI and adds `motion`. React 18 or 19; works in Next.js (App Router) and Vite. Plain CSS with
`dc-` classes, so it sits beside Tailwind without touching it.

`<DynamicCarousel slides={slides} label="Selected work" />`
```

## Credits

Demo photographs from Unsplash and the ink clip from Pexels (both free for commercial use); the list is in PHOTOS.md.
All titles, captions and names in the demos are invented.

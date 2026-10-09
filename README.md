# UpFork products

The source of the products UpFork sells under its own name on [upfork.dev](https://upfork.dev): one folder per
product, each a complete, self-contained project with its own README. The marketplace itself lives in
[myclover-win/upfork](https://github.com/myclover-win/upfork); nothing here is part of the site.

This repository is private: the products are sold, and a buyer gets a product's source through UpFork, not from
here.

| Folder | Product | Kind | What it is |
| --- | --- | --- | --- |
| [`marketly/`](marketly/) | Marketly | Landing page (template) | A market-data landing page with its dependent pages: Next.js, Tailwind CSS, shadcn/ui, a Three.js Earth hero |
| [`aptwork/`](aptwork/) | Aptwork | Landing page (template) | An automation-product landing page with scroll-driven scenes and workflows that run live: Next.js, Tailwind CSS, GSAP, Lenis |
| [`crowdwall/`](crowdwall/) | Crowdwall | Component | A community hero over an endless photo wall whose rows slide in alternating directions, light and dark: Next.js, Tailwind CSS, pure CSS motion |
| [`border-beam-button/`](border-beam-button/) | Border Beam Button | Component | A pill call to action with a comet of light on its border, cursor effects and async loading, success and error states, dark and light: Next.js, Tailwind CSS, SVG |
| [`aurora-glass-testimonials/`](aurora-glass-testimonials/) | Aurora Glass Testimonials | Section (single HTML file) | A draggable 3D stack of glass review cards over a drifting aurora, with autoplay, JSON-LD, light and dark: Tailwind CSS and vanilla JS, no build step needed |
| [`spotlight-bento-feature-showcase/`](spotlight-bento-feature-showcase/) | Spotlight Bento Feature Showcase | Section (single HTML file) | A timeline feature list linked to a bento image grid with a spotlight, Ken Burns and autoplay, light and dark: Tailwind CSS and vanilla JS, no build step needed |
| [`interactive-saas-hero/`](interactive-saas-hero/) | Interactive SaaS Hero | Section (Next.js) | A cinematic hero whose app window runs a small working demo of a website builder (undo, publish, a self-playing tour), light and dark: Next.js, Tailwind CSS, motion |
| [`pulse-bento-feature-highlights/`](pulse-bento-feature-highlights/) | Pulse Bento Feature Highlights | Section (single HTML file) | Four feature cards that are working product demos (live KPIs, a looping client list, an integration flow, a team workspace), light and dark: Tailwind CSS and vanilla JS, no build step needed |
| [`infall/`](infall/) | Infall — Black Hole Hero | Section (Next.js) | A landing hero round a black hole ray-traced live in the browser, off the main thread: real light bending, a disk of light-trail threads turning at Kepler speeds, gold dust with bokeh, an eclipse button that makes the disk flare, a scroll dive into the shadow, an SVG stand-in without WebGL, desktop, tablet and phone layouts, light, dark and auto themes, three ready-made uses: Next.js, three.js (milestones 1–4; listing files in `registry/`, text in `LISTING.md`) |
| [`orbit-gallery/`](orbit-gallery/) | OrbitGallery — 3D WebGL Curved Carousel | Component (React package) | Project cards on a curved arc over a reflective floor: physics drag and scroll, a shared-element open transition with a case-study view, arc / grid / stack layouts that morph, Featured / Full, a magnetic cursor, light, dark and auto themes, an accessible server-rendered list and a CSS fallback: React 19, three.js, React Three Fiber, a headless core, published as an npm package (tsup) with a prerendered Vite demo (listing files in `registry/`, text in `LISTING.md`) |
| [`commander-hero/`](commander-hero/) | Commander — Interactive Pet-Shop Hero | Section (Next.js) | A pet-shop hero whose mascot, an AI-filmed Maine Coon in a beret, follows the visitor's attention: 90 video frames scrubbed on a canvas (a blurred plate plus a sharp feathered crop per frame, motion-equalised, coarse-to-fine loading, an LRU of decoded bitmaps), gaze from the pointer, hovered or focused elements, scrolling and tilt, a nod when something goes in the cart, an accessible search combobox, pet-type chips, product cards that fly to the cart, light, dark and auto themes, reduced-motion still: Next.js, motion, a Node frame pipeline (sharp, ffmpeg-static) |
| [`perspective-cards/`](perspective-cards/) | Perspective Cards — 3D Hero Gallery | Component (Next.js) | Image cards floating in 3D round a headline: a camera-like cursor parallax, cards that lift and turn to face you with a glare that follows the pointer, a deal-out entrance, idle float, a lightbox the clicked card grows into (keys, swipe, thumbnails, focus trap), orbit / scatter / arc layouts from a seeded engine, a two-row arc on tablets and a fanned deck with a snap strip on phones, light, dark and auto themes, reduced motion, zero React renders while moving: Next.js, motion (listing files in `registry/`, text in `LISTING.md`) |
| [`dynamic-carousel/`](dynamic-carousel/) | Dynamic Carousel — Editorial 3D Carousel | Component (Next.js) | An editorial carousel of photo, video and typographic cards (statement, text, stat) on a shallow 3D arc, on its own physics engine: 1:1 drag, flicks with weight that land on a card, a loop with no seam, cards that lean into motion, pictures that slide inside their frames, captions that rise on the active card, wheel and trackpad, keyboard and screen-reader support, autoplay with a segmented progress bar, a "Drag" cursor, a detail view the card morphs into, light, dark and auto themes, reduced motion; zero React renders while it moves: React, motion, plain CSS |

## Adding a product

1. Make a folder named after the product's slug on UpFork (`animated-pricing-table`, not `Animated Pricing Table`).
2. Put a complete project in it, with a README that says what it is, how to run it, how to re-skin it and where
   its mock data lives.
3. Commit it, then publish it on UpFork from Admin → Products → New.

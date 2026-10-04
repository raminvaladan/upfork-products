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
| [`infall/`](infall/) | Infall — Black Hole Hero | Section (Next.js) | A landing hero round a black hole ray-traced live in the browser, off the main thread: real light bending, a disk of light-trail threads turning at Kepler speeds, gold dust with bokeh, a lensed backdrop word, an eclipse button that makes the disk flare, a scroll dive into the shadow, an SVG stand-in without WebGL, desktop, tablet and phone layouts, light, dark and auto themes, three ready-made uses: Next.js, three.js (milestones 1–4; listing files in `registry/`, text in `LISTING.md`) |

## Adding a product

1. Make a folder named after the product's slug on UpFork (`animated-pricing-table`, not `Animated Pricing Table`).
2. Put a complete project in it, with a README that says what it is, how to run it, how to re-skin it and where
   its mock data lives.
3. Commit it, then publish it on UpFork from Admin → Products → New.

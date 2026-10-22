# Maple on UpFork

What to enter in Admin → New product for Maple, and where its files come from.

> **Ready to list** (2026-10-22): all twelve steak photographs are in, and Maple's frames are restored with
> Real-ESRGAN (sharp fur and knit at the same size). One optional remake: the A5 wagyu's slices look lean, not
> marbled (`assets/photos/README.md` says how; then `pnpm photos:build`, `pnpm registry` and rebuild the ZIP).

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Maple — Steakhouse & Restaurant Hero Section for React with an Interactive Mascot |
| URL name | `restaurant-hero-section-react` |
| Summary | Steakhouse & restaurant hero section for React and Next.js. Maple, a filmed cartoon cow in a knitted scarf, follows your guest's cursor across six photographed steaks, smiles at their pick and has her say. Brass doneness probe, kitchen ticket, five palettes in light and dark. (276 of the 280 characters UpFork allows) |
| Categories | Heroes, Restaurants, Cursors, Sliders (in that order: the first shows on the card; 4 is the maximum) |
| Tags | restaurant, steakhouse, hero-section, interactive-mascot, cursor-follow, webgl, food-menu, nextjs (8 tags + 4 categories = the API's 12) |
| Plan | Your call (Pro suggested: a flagship hero with a filmed character, like Commander) |
| Preview theme | Dark |
| Files | the 39 files in `registry/components/maple-hero/` (made by `pnpm registry`) and 2 demo-only files in `registry/components/demo/` (the palette switcher) |
| Demos | `registry/demos/`: `default` (the full hero on Red Banquette with the palette switcher), `butcher` (Butcher Paper, the light palette, fixed); each starts with `// @upfork layout=full-page background=plain` |
| Assets | 19 frame atlases and 16 posters in `public/maple/` (named by `maple-manifest.ts`), 12 plate cut-outs in `public/maple/plates/` and 12 doneness slices in `public/maple/doneness/` (named by `photo-manifest.ts`), 4 fonts in `registry/components/maple-hero/fonts/` (named by `maple-hero.css`): 63 assets, 7.1 MB |
| Packages | `motion`, found from the imports |

The ZIP to drop on the wizard: `maple-steakhouse-hero/maple-steakhouse-hero.zip`, made from the files git tracks
plus the untracked ones it does not ignore. Checked locally with the site's importer (component, codeRoot
`registry/`, 38 files of which 2 demo-only, 2 demos laid out full-page, 63 assets, no warnings) and its builder
(`builder/build.mjs`: `ok`, a 596 kB preview, rendered in Chrome at 1280×800, 1024 and 1519×629 with no errors).

The title and summary lead with what buyers search for ("restaurant hero section", "steakhouse", "React",
"interactive mascot"); the URL name is the strongest of them, `restaurant-hero-section-react` (it stays when the
title changes, so it carries no brand).

## Description

```markdown
Maple is a restaurant hero section for React and Next.js with a character in it, made for a premium steakhouse. Maple, a cartoon Hereford cow in a chunky knitted scarf, stands on the counter and has opinions about your steak: she looks down at the plate your guest points at, follows the cursor along the board, lifts her head into a big warm smile when they pick a cut or a doneness, and says what she thinks. "Hi, I'm Maple. Don't worry, I'm the critic, not the special."

## What it does

- **A character that pays attention.** Maple is a filmed character, not a drawing: an AI-generated video, restored frame by frame, keyed and scrubbed live in WebGL with a light sharpening pass. Her head turns along a measured gaze axis to the plate under the pointer and flows into the smile on one smooth track, starting and stopping gently: no jump cuts, ever.
- **She has lines.** Pick a cut and she lifts her head into a big smile and has her say, set like a quotation beside her head with a brass leader drawn from her cheek: on every cut ("The fat cap is the whole point.") and every doneness ("Well done? I'll tell the chef gently."), with a nod when she is already smiling. It never covers her face.
- **The doneness card.** A brass probe springs between six detents on one continuous gradient (drag, click or arrow keys), a lens crossfades between six photographed cross-sections of the same steak, the temperature counts in °F or °C, and the chef's pick is marked for each cut.
- **A kitchen ticket.** It prints out of a brass slot in a monospace receipt, with the time in New York and a rubber stamp: MAPLE APPROVED. In short heroes it prints a shorter slip: the cut, its price and the temperature.
- **The board.** Six photographed plates sit on a walnut counter seen at 45°, with a brass rail and a drifting glint along its edge: hover lifts a plate off the counter and the board's caption reads its tasting note; a pick sends up embers.
- **Five palettes.** Red Banquette (tufted oxblood leather), Butcher Paper, Tribeca Night, Gramercy Sage and Hudson Smoke, each with its own texture, cross-faded over 600 ms; Maple's scarf is recoloured live to match. `auto` follows your site's `.dark` class or the system.
- **Everywhere.** A desktop layout that scales with the hero's own height down to 600 px, a tablet layout from 600 px wide with the doneness card beside Maple, and a phone layout with the plates in rows and a bottom sheet for the doneness card. Every plate is in view at every width: nothing scrolls sideways.

## Built to ship

60 fps while the pointer sweeps the board (p95 17 ms on an integrated-GPU laptop), no React renders per pointer move, and 32 kB of eager JavaScript gzipped: the frame engine and the animation features load after first paint, the frames load lazily, coarse to fine, inside a memory budget by device. The first image is a 36 kB poster, preloaded. Brass buttons with a sliding arrow. A real `<h1>`, plates as buttons, the probe as a slider with spoken values, 4.5:1 contrast on every palette, SVG focus rings, reduced motion (a still smile, no scrubbing), a no-JavaScript fallback and a Canvas 2D fallback without WebGL.

## What's included

- The `MapleHero` component in TypeScript with its own stylesheet (no Tailwind needed) and its fonts (Fraunces, Inter Tight, JetBrains Mono)
- Every word, price, palette, timing and the gaze calibration in one settings file
- `SteakhouseJsonLd`: schema.org Restaurant data from the same settings
- Maple's frames (desktop and mobile tiers) and posters for every palette
- Twelve steak photographs: six plates and six doneness cross-sections, ready to swap for your own (a script cuts out new plates by their rim)
- Two demos: the full hero with a palette switcher, and Butcher Paper

## Stack and requirements

- React 18 or 19, TypeScript
- `motion` is the only dependency
- Copperhorn is an invented restaurant: replace the brand data marked PLACEHOLDER
```

## Screens

`dist/screens/` (git-ignored): 2880×1800 captures, Red Banquette and Butcher Paper, plus the hover, approval and
phone states. Re-make them with the review server running (`pnpm build && pnpm start`).

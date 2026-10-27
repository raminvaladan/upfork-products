# Aptwork

A **landing page template for an automation product**, built as a single long-scroll page with cinematic,
scroll-driven scenes. It was bred from two design languages: the product system of a workflow-automation
platform (floating glass header, mega menus, glowing cards, bento grids, integration walls) and the editorial
motion of a designer's portfolio (giant split-letter type, a hero that shrinks into a card, a pinned project
switcher, a sideways rail, pluckable strings, a 3D fly-through). Its own idea is the workflows: they are not
pictures, they **run** in front of the visitor.

| | |
| --- | --- |
| **Stack** | Next.js 16 (App Router, TypeScript strict) · React 19 · Tailwind CSS 4 · GSAP 3.15 (ScrollTrigger, SplitText, Flip, MotionPath) · Lenis smooth scroll · three.js (the hero scene, custom GLSL) · lucide-react |
| **Page** | Header · Hero · Workflows ("Watch it work") · Principles + proof · Building blocks · AI grid · Code & debug stack · Integrations · Results · Enterprise · Testimonials · Pricing · FAQ · Footer · "Talk to sales" dialog |
| **Responsive** | 360px phones to 1920px+ desktops; editorial type scales with the viewport and is clamped at both ends |
| **A11y** | One `h1`, labelled landmarks, keyboard menus (`role="menubar"`/`menu`, `aria-expanded`), accordion and dialog semantics, focus trap and restore, `inert` closed panels, visible focus rings |
| **Reduced motion** | Honoured everywhere: no scroll lock, no smooth scrolling, pinned scenes become static grids or cross-fades, text appears without splitting, the strings are silent |

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:3000
pnpm lint && pnpm build && pnpm start
```

Node.js 20.9+ (22 recommended) and pnpm. The build fetches Host Grotesk and Geist Mono from Google Fonts once; to
go fully offline, switch `app/layout.tsx` to `next/font/local`.

## What happens on the page

| Section | What it does |
| --- | --- |
| **Intro** | Scrolling waits about two seconds: the headline rises letter by letter, the side notes and buttons follow, the header drops in, then scrolling unlocks, while the 3D terrain rises out of a flat, dark field and its data pins start firing. |
| **Hero** (300vh) | A 3D "data terrain" (three.js, custom shaders): about 45,000 dots in rows form a landscape of light that flows slowly toward the viewer, with a glowing peak whose crest burns white-hot. Data pins shoot up from the surface like runs firing (some in "succeeded" green), sparks rise off the ridge, and the field bulges and brightens under the pointer while the camera drifts with it. Pins and sparks fade out wherever the text is. On scroll the card shrinks to half size and rounds into a card while a wall of running automations sharpens behind it, and the camera glides in. Customer logos roll like a slot machine. |
| **Watch it work** (400vh) | A fire dome rises over the wall, the section pins, and every scroll step snaps to the next use case: its product window slides up, the previous one dims, and the window on top *runs its workflow* — steps light up, a data packet travels along the edges, checks pop in, an approval note appears, and the execution log fills in with timings. On phones the canvas is zoomed and the camera follows the run. |
| **Principles** | Three promises; hovering one draws a fire line under it from the left and wipes it away to the right. Proof tiles below. |
| **Building blocks** (275vh) | A rail of five cards slides sideways while pinned; fire grows from the centre of the card you hover. |
| **AI grid** | Agent console with status pills that pop in (hover replays them), the self-hosting stack, and a chat that rises line by line. The grid eases back to 90% as it leaves. |
| **Build & debug** (300vh) | A pinned deck of two cards. The first tilts up into place as you arrive; scrolling on, it leans back, sinks and dims while the second rises in front, its copy following, with a 01 → 02 progress line. Both product views are live: a code step whose run cursor walks the JavaScript while the input rows light up and the output fills in, and a workflow where one step fails (429, rate limited), "Re-run this step" is pressed, only that step runs again and the run carries on. Below 1024px (and with reduced motion) the cards stack. |
| **Integrations** (240vh) | Tiles fly out of deep space, through the headline and past the camera; then two rows tilt up from the floor and run in opposite directions. |
| **Results** | Rows split by strings you can pluck with the mouse (they play a note after the first click anywhere). A case-study card springs to the row under the cursor. |
| **Enterprise** | Capabilities, a row of server racks rising in over a soft light, a quote card. |
| **Testimonials** | One voice at a time; the avatars reorder around the speaker (GSAP Flip). Arrows, avatar clicks or a drag switch quotes. |
| **Pricing** | Monthly/yearly toggle with counting prices; the fire fill moves to whichever plan you hover. |
| **FAQ** | Single-open accordion; the plus turns into a minus inside a fire disk. |
| **Footer** | The closing call to action on a fire-lit horizon with drifting stars, then a glass card with the big wordmark, contacts, socials and links. |

## Project layout

```
app/                 layout (fonts, metadata), page (section order), globals.css (tokens + effects), icon.svg
components/
  brand/             Logo, Mark (an AI spark with a run looping round it)
  hero/              Hero (intro, shrink, wall), DataTerrain (loads the 3D scene), LogoSlots
    terrain/         scene.ts (three.js setup, layouts per screen shape, pointer, scroll), shaders.ts (GLSL),
                     palettes.ts (colour presets)
  workflow/          WorkflowWindow (the run timeline, incl. fail + re-run), WorkflowCanvas (the SVG),
                     CodeStepWindow (a code step that runs), HintArea
  sections/          Workflows, Principles, Blocks, AiGrid (+ OrchestratorArt), FeatureStack (the deck),
                     Integrations, Results, Enterprise, Testimonials, Pricing, Faq
  layout/            Header (menus, drawer), Footer
  modal/             ContactModal, ContactForm (with the phone country picker)
  providers/         SmoothScroll (Lenis on GSAP's ticker), ContactModalProvider
  ui/                RollButton, Button, TextReveal, SectionHeading, Collapse, StringLine, InitialsAvatar, icons
data/
  site.ts            every word on the page, menus, plans, people, links
  workflows.ts       the live workflows (nodes, edges, run steps, an optional failing step) and the deck's syncFlow
lib/                 gsap (plugin registration), anim (timeline helpers), hooks, pluck (the string sound), cn
public/              images/ (workflow diagrams, illustrations, star fields), logos/, icons/, og-image.jpg
```

## Re-skin it

1. **Brand.** `data/site.ts` → `brand` (name, two-part wordmark, legal name, contacts, GitHub stars). The mark is
   `components/brand/Logo.tsx` (the spark takes the fire gradient, the loop and its node take the text color); the
   browser icon is `app/icon.svg`; the share image is `public/og-image.jpg` (1200×630). The hero core's tools are
   The hero scene's colours are a preset: `data/site.ts` → `hero.scene` is `"ember"` (matches the page) or `"ocean"`
   (blue-teal); add your own in `components/hero/terrain/palettes.ts`. For a fully cool hero, also change the warm
   tints of `.hero-card-bg` in `globals.css`. Its composition per screen shape (camera, peak position, dot density,
   where the text is) is `layoutFor()` in `components/hero/terrain/scene.ts`.
2. **Palette.** `app/globals.css` → the `@theme` block: surfaces (`ink`, `night`, `navy-*`), fire (`fire-*`),
   electric (`volt-*`) and text roles. `bg-fire` / `text-fire` are the brand gradient. Components never carry a hex
   (the workflow SVG's node tints live at the top of `WorkflowCanvas.tsx`).
3. **Type.** `app/layout.tsx` loads the fonts. Editorial sizes are utilities in `globals.css`: `text-display`
   (hero), `text-section`, `text-heading`, `text-title`, `text-lead`, `text-meta` — each is phone / tablet /
   desktop and clamped.
4. **Copy.** Everything a visitor reads is in `data/site.ts`, including menus, plans, FAQ, testimonials and the
   form's labels and messages. Headlines are two-tone: `{ dim, bright }`.
5. **Workflows.** `data/workflows.ts`. A flow is nodes on a 1000×400 canvas (`trigger`, `square` or `wide` for AI
   steps with `tools`), edges between them (with optional branch labels) and a `run`: the steps in order, what the
   log says each did, how long it took and how long it glows. Icons are names looked up in `components/ui/icons.ts`.
6. **Contact form.** `ContactForm` takes `onSubmit(data)`; it currently only shows "Demo only. No message was sent."
   Wire it to your CRM, an email API or a Server Action.

## Media and placeholders

| What | Where | Replace with |
| --- | --- | --- |
| Hero scene, mark, product views | Drawn in code (three.js + GLSL, SVG, HTML): nothing to replace, everything re-colours with the presets and tokens | Pick a palette in `data/site.ts`, change the flows in `data/workflows.ts`, the code in `CodeStepWindow.tsx` |
| Wall snapshots | `public/images/workflows/*.svg`, `data/site.ts → wallTiles`, `wallCode`, `wallLog` | Your own screens |
| Enterprise racks | `public/images/enterprise-racks.webp` (1609×1178, transparent) | Any cut-out illustration; keep a transparent background |
| Customers, case studies | `public/logos/*.svg` (white wordmarks) | Real logos once you have permission |
| People | Initials avatars drawn in code (`InitialsAvatar`) | Photos, if you have the rights |
| Integrations | `public/icons/tiles/*.svg` (generic line icons) | Your integrations' logos |

All companies, people, quotes, numbers and prices are fictional placeholders. Customer wordmarks are invented;
nothing implies an affiliation.

## Notes

- **Smooth scroll.** Lenis runs on GSAP's ticker and feeds ScrollTrigger, so pinned scenes stay in sync. Elements
  that should scroll natively inside the page (the dialog, the country list, the mobile menu) carry
  `data-lenis-prevent`.
- **Sound.** The strings in Results synthesize a plucked note with the Web Audio API (no audio files). Browsers only
  allow sound after a user gesture, so the strings stay silent until the visitor has clicked or pressed a key once.
- **No video, no heavy images.** The hero, the logo, the console and every product view are drawn in code, so they
  stay sharp at any size and the page ships under 1 MB of static assets. three.js (about 140 KB gzipped) loads after
  the page has painted. Everything that animates pauses while it is off screen.
- **The hero scene** runs at 60 fps on an integrated laptop GPU (Intel Iris Plus, tested). It draws about 45,000 dots
  on desktops and 16,000 on phones, caps the pixel ratio (1.75 desktop, 1.5 phones), stops rendering when the hero is
  off screen or the tab is hidden, draws one still frame for `prefers-reduced-motion`, and falls back to its soft
  CSS light when WebGL is unavailable.
- **Licenses.** Aptwork itself is MIT (`LICENSE`). Host Grotesk and Geist Mono: SIL Open Font License. lucide: ISC. Lenis: MIT. three.js: MIT. The
  simplex noise in `shaders.ts` is Ashima Arts / Stefan Gustavson's (MIT). GSAP and its plugins:
  GSAP's standard no-charge license (commercial use allowed; see gsap.com/standard-license). The images, videos,
  logos and icons in `public/` were made for this template.

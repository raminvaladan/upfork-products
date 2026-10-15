# Aptwork on UpFork

Aptwork is already listed and published: <https://upfork.dev/products/aptwork> (Pro plan, release 1.0.0 in Extra
downloads). This adds its **Code & live preview**, and the description gets an "Install" section for it.

## Code & live preview

Admin → Products → Aptwork → Code, then drop `aptwork.zip` (or this folder) on the editor. With `registry/` there,
only it is imported (made from the source by `pnpm registry`, `scripts/registry.mjs`).

| What | Value |
| --- | --- |
| Files | 46: `app/page.tsx` (the landing page, installed as the buyer's home page), the components in `components/aptwork/`, the data and helpers in `lib/aptwork/` |
| Demo | 1, `default`: the whole page, layout full page, background plain (set by the demo's `@upfork` comment) |
| Styles | `registry/app/globals.css`: Aptwork's tokens and effects with Lenis's rules in it; the importer leaves out only `@import "tailwindcss"` |
| Assets | 36, found from the code: icons, workflow SVGs, the AI pictures, the server racks, star fields, customer logos |
| Packages | found from the imports: `gsap`, `@gsap/react`, `lenis`, `lucide-react`, `three` |
| Preview font | Host Grotesk (the page loads it itself; this sets it for anything outside the page, such as the dialog) |
| Preview theme | Dark (the page is dark only) |
| Extra downloads | keep the 1.0.0 ZIP release as it is |

Checked with the site's importer (no warnings) and builder (1.4 MB preview), and against the real page at 1440 px: the
same page; only the moving terrain and the rolling logos differ between two screenshots.

## Listing fields (as they are now; only the description changes)

| Field | Value |
| --- | --- |
| Kind | Landing page |
| Title | Aptwork – AI automation SaaS landing page |
| URL name | `aptwork` |
| Summary | A dark, motion-rich landing page for an automation or AI SaaS: a three.js data-terrain hero, workflows that actually run, a pinned 3D feature deck, pricing and FAQ. Next.js 16, Tailwind 4, GSAP. |
| Categories | none (landing pages only offer Themes) |
| Tags | automation, ai, saas, nextjs, threejs, gsap, 3d, dark-mode |
| License | UpFork Standard License |
| Plan | Pro |

## Description

```markdown
**Aptwork** is a landing page template for an automation or AI SaaS: a cinematic, scroll-driven single page where the
product demonstrates itself.

## Highlights

- **3D data-terrain hero** (three.js, custom shaders): about 45,000 dots form a landscape of light that flows toward
  the viewer, data pins fire like workflow runs, and the field ripples under the pointer. Runs at 60 fps on an
  integrated laptop GPU.
- **Workflows that actually run**: product windows where steps light up, data travels along the edges and the
  execution log fills in, on a pinned, snapping scroll.
- **A pinned 3D feature deck**: a live code step, and a flow where one step fails, is re-run on its own and the run
  carries on.
- Split-letter headlines, a sideways rail with a radial fill, pluckable strings that play a note, a 3D integrations
  fly-through, avatar testimonials, a pricing toggle with counting prices, an FAQ and a "Talk to sales" dialog with
  validation.

## What's included

- Header with mega menus and a mobile drawer, hero, use-case switcher, principles and proof, building-blocks rail, AI
  bento, build & debug deck, integrations, results, enterprise, testimonials, pricing, FAQ and footer.
- Every word in one file, the workflows as data, two colour presets for the 3D scene (ember and ocean), and design
  tokens in one CSS file.
- A README that shows how to re-skin it, replace the copy and wire up the contact form.

## Install

- **Into your project:** the install command (or the MCP's install) adds the page as `app/page.tsx`, its components in
  `components/aptwork/` and its data in `lib/aptwork/` (the words in `lib/aptwork/data/site.ts`, the workflows in
  `lib/aptwork/data/workflows.ts`), and its styles to your stylesheet. It brings its own fonts (Host Grotesk and Geist
  Mono) and dark background, so it looks the same whatever your layout does. Built and tested with Next.js.
- **As a standalone project:** download the ZIP under Extra downloads, then `pnpm install` and `pnpm dev` (Node.js
  20.9+).

## Stack

Next.js 16 (App Router, TypeScript) · React 19 · Tailwind CSS 4 · GSAP 3 (ScrollTrigger, SplitText, Flip) · Lenis ·
three.js · lucide-react

## Quality

- Responsive from 360 px phones to wide desktops, with no horizontal scroll.
- Keyboard-accessible menus, dialog and accordion; `prefers-reduced-motion` is honoured everywhere.
- three.js loads after the page has painted, animations pause off screen, and the static assets are under 1 MB.

All names, companies, people and figures are fictional placeholders.
```

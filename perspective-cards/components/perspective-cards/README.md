# Perspective Cards

A hero gallery for React. Image cards float in 3D round your headline and react like physical objects: the scene
moves with the cursor like a camera, a hovered card lifts and turns to face you while a highlight follows the pointer
across it, idle cards breathe, and a click grows that exact card into a cinematic lightbox. Tablets get an arc of
cards under the headline, phones a fanned deck over a snap-scrolling strip. Light, dark and auto themes; keyboard,
touch, screen readers and reduced motion are first-class.

![Perspective Cards: the cards deal outward from the headline, a hover lifts one, a click opens it](../../docs/perspective-cards.gif)

## Install

Copy this folder (`components/perspective-cards/`) into your project. It needs:

- React 18 or 19 (TypeScript strict-clean)
- [`motion`](https://motion.dev) 12 or later (`npm i motion`) — Framer Motion's current package
- Tailwind CSS 3 or 4 is optional: the component ships its own `styles.css` (imported by `PerspectiveCards.tsx`, all
  classes prefixed `pc-`), so it looks the same with or without Tailwind.

It works in the Next.js App Router (every file that needs it is a client component) and in plain Vite React. Nothing
in it imports from Next.

```tsx
import PerspectiveCards, { type PerspectiveCardItem } from "@/components/perspective-cards";

const items: PerspectiveCardItem[] = [
  { id: "studio-kit", src: "/cards/studio-kit-1600.webp", srcSet: "/cards/studio-kit-640.webp 640w, /cards/studio-kit-1600.webp 1600w",
    width: 1600, height: 2000, title: "Studio Kit", alt: "Three ceramic vases against a burnt-orange wall",
    description: "Lights, surfaces and props for product shots.", href: "/library/studio-kit" },
  // … 6 to 14 items; 10 is the sweet spot
];

export default function Hero() {
  return (
    <PerspectiveCards
      items={items}
      headingAs="h1"
      eyebrow="The library · 120+ resources"
      headline={<>Everything you need,<br /><span style={{ color: "var(--pc-muted)" }}>in one place.</span></>}
      subheadline="A growing library of tools, guides and resources to help you build better."
      cta={{ label: "Browse the library", href: "/library", secondary: { label: "How it works", href: "/how" } }}
    />
  );
}
```

### With next/image

```tsx
import Image from "next/image";

<PerspectiveCards
  items={items}
  headline="…"
  renderImage={({ item, className, sizes, priority }) => (
    <Image src={item.src} alt="" fill sizes={sizes} priority={priority} className={className}
      placeholder={item.blurDataURL ? "blur" : "empty"} blurDataURL={item.blurDataURL} />
  )}
/>
```

The card's accessible name and description come from its visible caption and `alt`, so the image itself takes
`alt=""`. The lightbox always uses a plain `<img>` with your `src`/`srcSet`.

## Props

| Prop | Type | Default | What it does |
| --- | --- | --- | --- |
| `items` | `PerspectiveCardItem[]` | — | The cards (6–14). See the item fields below. |
| `headline` | `ReactNode` | — | Line breaks and spans are kept; words animate in one by one. |
| `subheadline` | `ReactNode` | — | A short paragraph under the headline. |
| `eyebrow` | `ReactNode` | — | A small pill above the headline, with an accent dot. |
| `cta` | `{ label, href, secondary?: { label, href } }` | — | A primary pill button and a quiet secondary link. |
| `headingAs` | `"h1" \| "h2" \| "h3"` | `"h2"` | Use `"h1"` when this is the page's hero. |
| `depth` | `number` 0–1 | `0.6` | Overall 3D intensity: base tilts, depth spread, soft focus on the farthest cards. |
| `parallax` | `number` 0–1 | `0.5` | How far the cursor moves the scene. |
| `tilt` | `number` (degrees) | `14` | How far the scene leans with the cursor (half each way). |
| `float` | `boolean` | `true` | Idle breathing. |
| `layout` | `"orbit" \| "scatter" \| "arc"` | `"orbit"` | Desktop placement. Tablets always use the arc, phones the deck. |
| `seed` | `number` | `7` | Deterministic randomness: the same seed always gives the same composition. |
| `theme` | `"light" \| "dark" \| "auto"` | `"auto"` | See Theming. |
| `accent` | CSS colour | indigo | Focus rings, call to action, glare tint. Any colour works. |
| `className` | `string` | — | On the section. |
| `galleryLabel` | `string` | `"Gallery"` | Accessible name of the group of cards. |
| `lightbox` | `boolean` | `true` | Off: cards with an `href` become links, others call `onCardClick`. |
| `onCardClick` | `(item, index) => void \| boolean` | — | Return `false` to skip the lightbox for that click. |
| `renderImage` | `({ item, className, sizes, priority }) => ReactNode` | — | Plug in next/image or any image component. |

**`PerspectiveCardItem`**: `id`, `src`, `alt` (real, descriptive), `title` (the caption), `width` and `height`
(intrinsic px: the card keeps this aspect ratio, and bigger photos tend to get bigger cards), and optionally
`srcSet`, `description` (shown on hover and in the lightbox), `href` + `hrefLabel` (a button in the lightbox) and
`blurDataURL` (a tiny placeholder for blur-up).

Named exports: `PerspectiveCard`, `PerspectiveLightbox` (usable on its own: `items`, `index`, `onIndexChange`,
`onClose`), `usePointerParallax`, `useReducedMotion`, and the pure layout functions `placeCards`, `orbit`, `scatter`,
`arc`.

## Tuning guide

The defaults are the values that felt best after tuning them live (the demo page has a Tune panel).

- **`depth` — 0.6.** At 0.6 cards tilt up to ±26° (sideways) and ±14° (up and down) toward the headline, scale from
  0.86 at the back to 1.08 at the front, and the two farthest go slightly out of focus. That is deep enough to read as
  space at a glance and shallow enough that every photo stays legible. **Range: 0.4–0.75.** Below 0.4 it becomes a
  flat collage; above 0.8 the photos skew and the far cards shrink too much.
- **`parallax` — 0.5.** Near cards travel about 20 px with the cursor, far ones about 6 px, and the headline drifts a
  few pixels the other way — the difference is what sells the depth. **Range: 0.3–0.7.** More, and the cards seem to
  chase the pointer instead of the eye; less, and the scene feels painted on.
- **`tilt` — 14.** The scene leans ±7° with the cursor; a hovered card adds its own ±8° under the pointer. **Range:
  8–18.** Above 18 the two add up to a seasick wobble on wide screens.
- **`seed`.** Try a few: each gives a different, deterministic composition. Pick the one where your strongest photos
  land nearest the headline.

## Theming

Colours are custom properties on the section (and the lightbox), defined with `light-dark()`:

| Token | Light | Dark |
| --- | --- | --- |
| `--pc-bg` | `#faf9f7` | `#0b0b0d` |
| `--pc-fg` | `#0d0e11` | `#f5f5f7` |
| `--pc-muted` | `#5b5f69` | `#9a9aa3` |
| `--pc-accent` | your accent | your accent, mixed toward white |
| `--pc-card-edge` | white 35 % | white 8 % |
| `--pc-shadow-color` | `rgb(15 18 24)` | black |

Override any of them on the section (`className` or a parent rule), e.g. `--pc-bg: transparent` to show your page
behind it. `theme="auto"` follows `prefers-color-scheme` and a `.dark` or `[data-theme="dark"]` ancestor (Tailwind's
convention); a `.light` or `[data-theme="light"]` ancestor wins over a dark system setting. Dark is designed, not
inverted: a warmer spotlight, hairline rings and deep drops instead of soft shadows you couldn't see.

## Accessibility

- Cards are `<button>`s (links when the lightbox is off) in reading order — left to right, top to bottom, computed
  from where they land, not from your array. Each is named by its visible caption and described by its `alt`.
- Keyboard focus gets the same lift as hover and a 2 px accent ring with a 3 px offset.
- The lightbox is a modal dialog in a portal: focus moves in and is trapped, ← → Home End navigate, Escape closes,
  focus returns to the card of the image you closed on, and every change is announced ("Image 3 of 10, Studio Kit").
- `prefers-reduced-motion: reduce`: nothing flies or drifts. Cards and headline fade in; hover changes shadows and
  captions only; the lightbox cross-fades. The base tilts stay — they are composition, not motion.
- Touch never leaves a hover state behind. Phones get device-tilt parallax only after a tap on "Enable motion".
- Captions and body text meet 4.5:1 contrast in both themes; decorative layers are `aria-hidden`. axe reports no
  violations on the demo (light, dark, lightbox open).

## Performance

- **No React renders while anything moves.** Pointer, idle float, hover springs and scroll all run on motion
  values; React renders on layout changes and clicks only.
- **Composite-only motion.** Cards, captions and the glare move by `transform`, shadows and highlights cross-fade by
  `opacity`. A Chrome trace of the pointer moving across the scene, or inside a hovered card, shows no layout and no
  paint (only the one-off hover enter and leave restack).
- **One** `IntersectionObserver`, **one** `ResizeObserver`, **one** `pointermove` listener per gallery. Float and
  scroll stop when the section is off screen or the tab is hidden. `will-change` is on only while cards animate.
- **Small.** The stage is 11.8 kB gzipped (React and motion excluded). The lightbox (4 kB) is a separate chunk,
  fetched after the entrance and on the first hover, focus or touch of a card, so it is ready before any click; the
  phone deck (2 kB) loads on phones only. `npm run size` prints the numbers.
- **LCP is the headline**, which renders on the server and animates in with CSS before JavaScript arrives. The
  nearest three photos load eagerly with `fetchpriority="high"`, the farthest four lazily. Card boxes are reserved,
  so CLS is 0. A gallery further down the page mounts its cards only when it first reaches the screen.

## Why it looks good

- **One vanishing point.** All cards share a single `perspective` on the stage, so they read as objects in one room,
  not ten separately rotated pictures.
- **They face the headline.** Left cards turn right, top cards tip down: the composition points at your message.
- **Depth is layered, not faked once.** Scale, travel, stacking, shadow softness and focus all follow each card's
  depth, so near and far agree.
- **Physical edges.** A hairline inner edge and a faint top light make cards look printed, not pasted; two baked
  shadows cross-fade for lift.
- **Captions stay crisp.** They live in a flat layer moved by whole device pixels, never rasterised in 3D.
- **Nothing snaps.** Every change — layout on resize, hover, the deal, the lightbox open and close — is a spring or an
  eased tween, and the lightbox photo grows out of, and flies back into, the exact card.

## Files

```
PerspectiveCards.tsx     the stage, the layout engine's caller, the headline, the orchestration
PerspectiveCard.tsx      one card: 3D transform, shadows, glare, caption
PerspectiveLightbox.tsx  the dialog: morph, navigation, swipe, thumbnails, focus trap (own chunk)
PerspectiveDeck.tsx      phones: the fanned deck and the snap strip (own chunk)
rig.ts                   each card's motion values and how they compose into one transform
layout/                  orbit, scatter, arc, separation, PRNG: pure functions, unit-tested
hooks/                   usePointerParallax, useIdleFloat, useFocusTrap, useScrollLock, useReducedMotion
styles.css               tokens, the 3D stage, shadows, grain, glass, keyframes
__tests__/               Vitest: layout determinism and overlaps; Testing Library: render, keyboard, focus, reduced motion
```

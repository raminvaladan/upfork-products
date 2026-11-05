# Floodlit

A night showroom for sports shoes, as a React component, in raw WebGL2 with no 3D library. Pairs stand on clear acrylic shelves against a plaster wall. Point at a shelf and a strip of light in the acrylic comes up in the shoe's own colour. Click, and one camera walks up to the shoe, with the wall, the slab and the shoe moving against each other. Then you choose a size and buy, in a panel that belongs to the room.

It is for a small range: 6 to 12 pairs. It is not a catalogue.

## Install

Copy `registry/floodlit/` into your project, and `public/wall/`. React 19 is the only dependency (it uses the `inert` attribute as React 19 passes it, and React 18 has not been tested). There is no CSS framework.

```tsx
import { Floodlit } from "./floodlit";

<Floodlit shoes={shoes} theme="auto" syncUrl onAddToBag={addToCart} onCheckout={goToCheckout} />;
```

Fonts: the component loads none. It reads `--font-floodlit-display` and `--font-floodlit-text`, and falls back to Archivo if you have it, then the system font. Archivo has no Persian or Arabic: a right-to-left store should pass its own.

## What your pictures must be

This is the part that matters. **The room needs a transparent side view of each shoe**, because the shoe stands on a shelf and light falls on it:

- PNG or WebP with real alpha, about 2000 px wide, and smaller copies for the wall. The shoe faces the same way in every picture.
- Square-on from the side. A photograph at an angle looks wrong on the shelf.
- `baseline`: 0 to 1 from the top, where the sole meets the slab. `contact`: the part of the sole that touches it.

`scripts/photos/` is the pipeline that made the demo's set: cut-out, levelling, sizes, the blurred-alpha shadow atlas that soft shadows read, and `baseline`, `contact`, `ledColor`. Read it, and adapt it to your own pictures.

`fromShopifyProducts` maps Shopify products to `Shoe` objects. It is a plain mapper and makes no network calls. Be realistic about it: **a shop's own product photos are usually not transparent side views**, and on those the room will not look right until the pictures are redone. It also cannot know `baseline` or `contact`, so it leaves them at a guess.

## The demo's pictures are not covered by MIT

The code is MIT. **The pictures are not.** They keep their own licences or terms, and each one has a row in `PHOTOS.md`.

- 5 of the 10 shoes are real photographs (Pexels License, Burst Some Rights Reserved).
- 5 of the 10 shoes are AI-generated images (Grok, ChatGPT). They look a little like very good renders. We have not verified those tools' terms for this use: check them yourself, or replace the pictures.
- The wall is a real plaster scan from Poly Haven, CC0.

Replace the shoes with your own before you sell anything. Varsa, its model names and its prices are invented, and nothing in the demo is for sale.

## Props

| Prop | What it does |
|---|---|
| `shoes` | The range. Each has `id`, `slug`, `href`, `name`, `price`, `currency`, `photo`, `sizes`; optional `series`, `colourName`, `compareAtPrice`, `views`, `ledColor`, `ledInk`, `description`, `returnsNote` |
| `wall` | `{ albedo, normal, detail?, noise? }`. Defaults to `/wall/…` |
| `theme` | `"dark"` (default), `"light"`, or `"auto"`: your `dark` or `light` class on `<html>`, then the system |
| `ledMode`, `ledColor` | `"shoe"` lights each shelf in its shoe's colour. `"brand"` uses one colour for all |
| `openSlug`, `defaultOpenSlug`, `onOpenChange` | Which shoe is open, controlled or not |
| `syncUrl` | Keeps the open shoe in the address (`true` or `{ param }`), with back and deep links |
| `heading`, `eyebrow` | Over the wall |
| `detailTop` | Height of your site's header, so nothing goes under it |
| `bag`, `onBagChange`, `bagOpen`, `onBagOpenChange` | Control the bag from outside. Left out, it keeps its own |
| `onAddToBag` | May return a promise. A rejected one shows its message and keeps the size |
| `onCheckout` | The bag's checkout button |
| `labels`, `formatPrice`, `dir` | All words, all prices, and right to left |
| `worker` | `false` keeps the room on the page's own thread, for a host whose rules forbid workers |

Also exported: `SizeTiles`, `AddToBagPill`, `BagDrawer`, `fromShopifyProducts`.

## How it behaves

- **Real links underneath.** The wall is a `<ul>` of real `<a href>`, in the server's markup, placed by CSS alone. Crawlers, middle-click and screen readers need no WebGL. The first paint is those posters. The canvas fades in over them within 1 px of the same place.
- **It draws only when something changes.** At rest: zero draw calls.
- **In a worker.** Context, shaders, pictures and frames run off the page's thread where the browser allows, and fall back to the page's thread where it does not.
- **Without WebGL, or after a lost context:** the posters stay, and buying works with a plain slide-in. The room comes back if the context does.
- **Without JavaScript:** the wall and its links work.
- **Reduced motion:** no walk and no torch. States crossfade. Light still answers hover.
- **Phones:** two columns, and ordinary page scrolling moves the camera down the wall. In focus, the shoe is above and the panel is a sheet below. Swipe sideways to walk, down to step back.
- **Keyboard:** everything is reachable. Arrow keys walk along. Esc takes off the zoom, then the bag, then the shoe.

## What was measured, and what was not

Checked on one laptop with an Intel Iris Plus, in installed Chrome, on a production build:

- No sideways scroll at ten sizes from 320 px to 3440×1440. The canvas lands within 1 px of the server's posters.
- Text measured against the lit pixels actually behind it, in 67 states and both themes: all at least 4.5:1. Controls at least 3:1. axe: no violations.
- Zero draw calls at rest, and none in a hidden tab. A walk up takes about 1.1 s.
- Phone and tablet sizes on the move, with mouse and with touch: opening, walking along, swipes, the bag, closing, scrolling. Also a computer's view of a phone-width frame, with real scrollbars, and a frame resized in mid-walk.
- 26.5 KB of JavaScript, gzipped, without React. 863 KB of pictures for the first view at 1440×900. About 80 MB of GPU textures on a desktop, 30 MB at phone size.

**Frame times were not measured on a quiet machine**: the laptop was busy with other work throughout, so no frame-rate figure is given here. Not tested on a real phone, a real tablet, Safari or Firefox, or with a real screen reader. Phone results are Chrome's emulation, with touch events sent through DevTools.

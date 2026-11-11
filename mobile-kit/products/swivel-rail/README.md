# Turnrail

A garment rail for clothing shop apps, in React Native (Expo). Garments hang on hangers along a short rail across a softly lit wall; the piece in front wears its price on a paper swing tag, and any other shows its own when you point at it. The piece in front faces you and can be bought right under the rail. Its neighbours hang side-on, and the rest bunch up at the brackets like hangers pushed aside. Drag the rail and the pieces turn as they pass the front, swing a little as it stops, and settle. Open a piece and it flies off its hook into a sheet: every view, zoom, colours, sizes with stock, a size guide, and the bag.

It runs on iOS, Android and the web from one codebase, in light and dark, left to right and right to left, and with reduced motion.

## Install

The packages are Expo SDK 57's own. Install them with `npx expo install` so the versions match your SDK:

```bash
npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler react-native-svg react-native-safe-area-context expo-haptics
```

Copy `components/turnrail/` and `lib/use-scheme.ts` into your app. `expo-font` is only needed if you load a display font, as the demos do. Your app needs Gesture Handler's root view (`GestureHandlerRootView`) and Reanimated's Babel plugin, as Expo sets up.

## Use

```tsx
import Turnrail from './components/turnrail';

<Turnrail
  garments={garments}
  storeName="Your shop"
  fonts={{ display: 'YourSerif' }}
  onAddToBag={async (garment, { colour, size }) => { await api.add(garment.id, colour, size.variantId); }}
  onCheckout={() => router.push('/checkout')}
/>
```

Turnrail fills the box it is given and takes its sizes from its own layout, never from the window: full screen, as a section of a scrolling page, rotated, or on a tablet, where the detail opens as a side panel beside a rail that stays live.

## Props

| Prop | What it does |
|---|---|
| `garments` | The pieces, in rail order (see "Data"). |
| `scheme` | `'light'` or `'dark'`; the phone's setting if left out. |
| `theme` | Colours to replace (`COLOURS` has the full set, light and dark): the wall and its light, ink, the accent (the button, the chosen size, the bag's count), the tags' paper and print. |
| `accent` | One accent for both schemes instead of the theme's, lifted for dark. |
| `skin` | How the controls and the wall are drawn, as one family (`SKIN` has the defaults): `radius` (points, or `'pill'`), `swatch` (`'circle'` or `'square'`), `labelCase` (`'sentence'` or `'upper'`), `wall` (`'limewash'`, `'linen'` or `'plaster'`). |
| `fonts` | Font families already loaded: `display` for the store's name and the piece names, and `text`, `textMedium`, `textSemibold` for the interface, one family per weight (a phone does not pick a weight from one custom family). Without them the system's faces are used. |
| `chrome` | `'full'` (default) draws the top bar with the store's name and the bag button; `'none'` leaves the top bar to you. |
| `storeName` | The name in the top bar. |
| `index`, `defaultIndex`, `onIndexChange` | The piece in front, controlled or not. |
| `openId`, `onOpenChange` | The piece open up close (its `id`), and when it opens or closes. |
| `bag`, `onBagChange` | The bag's lines, if you keep the bag; Turnrail keeps its own otherwise. |
| `bagOpen`, `onBagOpenChange` | The bag sheet, controlled: for your own `<BagButton>` with `chrome="none"`. |
| `onAddToBag` | Called with the piece, its colour and its size. Return a promise: the pill shows progress for as long as it runs, and a rejected promise shows its message in the pill. |
| `onCheckout` | Called from the bag's Checkout button. |
| `saved`, `onSavedChange` | The saved pieces' ids (the heart in the detail). |
| `insets` | Safe-area insets, if you do not use `react-native-safe-area-context`'s provider. |
| `haptics` | A light tick as each piece settles in front, and a tap when an add succeeds (phones only). Default on. |
| `labels` | Every word Turnrail shows or speaks (`LABELS` has them all), to translate or change. |
| `formatPrice` | `(amount, currency) => string`. Default: whole amounts with no decimals ("€139"). |
| `dir` | `'rtl'` runs the rail right to left and mirrors the layout. Garment photos are never mirrored. |
| `style` | The outer box's style. |

## Exports

`Turnrail` (default); `BagButton`, which you place yourself with `chrome="none"` (an add flies into it wherever it is, and it bumps once and rolls its count); `AddToBagPill`, `SizeChips`, `SizeGuideSheet`, `BagSheet`; `fromShopifyProducts`; `COLOURS`, `LABELS`, `ACCENT`, `accentFor`, `SKIN`, `defaultFormatPrice`; and the types (`TurnrailSkin`, `TurnrailFonts`…).

## Data

```ts
type Garment = {
  id: string; name: string; kind: string; category?: string;
  price: number; compareAtPrice?: number; currency: string;
  badge?: 'new' | 'last-sizes';
  length?: number;               // hanger to hem, cm: pieces hang at their real lengths
  colourways: Colourway[];       // each with its own photos and sizes
  description?: string; material?: string; care?: string; sizeChart?: SizeChart;
};
type Colourway = { name: string; swatch: string; front: GarmentPhoto; side?: GarmentPhoto; gallery: GalleryShot[]; sizes: Size[] };
type GarmentPhoto = { source; rail?; width: number; height: number; hook: [number, number]; shadow?; average? };
type Size = { label: string; stock: number; variantId?: string };
```

Sizes show in your order and none is chosen until the shopper chooses (a single size is chosen for them). A size with 2 or fewer left says so; a size at 0 is struck through but can still be read out. `lib/demo-garments.ts` is a complete example.

## Photos: what the turn needs

The best result needs, for each garment:

- **a front photo and a side photo** of the same piece on its hanger, from one camera height and one light, at one scale;
- each **cut out** on transparency (PNG or WebP with no background), with its **hook point** `[x, y]` (0..1, where the hanger's neck meets its hook), and the photo's own hook removed above that point. Turnrail draws one hook per hanger, so every hook meets the rail;
- its real **length** in cm (hanger to hem), so a cropped jacket hangs shorter than a long coat.

From front to side the piece turns in perspective, with a narrow edge drawn from its own outline. Near side-on it hands over to the side photo through a short wipe. Both pictures are opaque in every frame, so nothing is ever see-through.

**Without a side photo** a piece uses the front-only turn and rests at 70°, so its front is still recognisable (see the "front only" demo). A product photo on white, not cut out, hangs as a white card: cut it out first.

Optional, and worth having: a blurred **shadow** mask (the blur in its alpha, over black, covering the photo's box grown by 12% on every side); an **average colour**, used if a picture fails to load; a smaller **rail** picture; and back, worn and close-up photos for the gallery. Give pictures for 1x and 2x screens (`name.webp`, `name@2x.webp`; Metro picks).

## From Shopify

`fromShopifyProducts(products, options)` turns products from Shopify's Storefront API, as its GraphQL answers them, into garments. It makes no network calls. Colourways come from the colour option and sizes from the size option, with `quantityAvailable` as the stock when your token can read it. Shopify has no side photos, so these garments use the front-only turn; give them cut-out pictures. Options: `hook`, `lengthOf(product)`, `kindOf(image, i)`, `colourOption`, `sizeOption`.

## Tags

Prices hang on small paper tags, each on a thread from its hanger's neck, moving and swinging with the piece.

- **At rest** only the piece in front shows one: the full tag (price, the old price struck through, "New" or "Last sizes") beside the neck. It narrows as the piece turns and hands over at edge-on, as the piece does.
- **A mouse** on any other piece (the web, a tablet's pointer) unfurls that piece's price under its hook, opaque, above everything; moving to the next piece hands the tag over, and it goes a moment after the mouse leaves. On the web the pieces are told apart by their pictures' own outlines, so the price is the one of the garment under the mouse, even a sliver in a bunch.
- **A finger** resting on a piece shows its price the same way; lifting it as a tap brings that piece to the front.
- **A keyboard** moves the rail with the arrows, and the piece in front always shows its tag.

Tags never lie on one another, the card or the words. Each piece's price is also in what a screen reader says for the rail.

## The bag

The bag is a sheet sized to its lines: quantity up to the size's stock, Remove with five seconds to Undo, the subtotal, and Checkout, which calls `onCheckout`. Turnrail never takes payment. The bag opens only when asked: after an add, the pill says "In your bag" and offers "View bag" for a few seconds.

## Access

- The rail is one adjustable control for screen readers: swipe up or down to move a piece ("4 of 14, Pelnar denim jacket, €98"), double tap to open it. On the web it takes focus, and the arrow keys move it.
- The detail and the bag are modal sheets; focus moves in, and back to the rail or the bag button when they close. Android's back button and Esc close the top sheet first.
- Sizes are read in words ("Medium, 2 left"); an add is announced ("In your bag").
- With reduced motion, nothing swings or flies: the rail snaps and sheets appear with a short fade of the dimmed rail. Timers such as Undo keep their length.
- Text grows with the phone's text size. Names wrap to two lines, then shrink, and are never cut off; the swing tags on the rail stop at 1.15×, since the card under the rail says the same in full.
- On the web a keyboard focus shows a ring around the control; a tap or a click leaves none.

## Performance

Only the pieces near the front are mounted (the front, its neighbours, and about eight in each bunch), so a rail of 40 moves like a rail of 14. On the web, each moving part is its own layer, and pieces away from the front stop updating. At rest nothing runs.

## Demos

- `demos/store.tsx`: the whole store, with the top bar, rail, detail, size guide and bag.
- `demos/in-a-page.tsx`: Turnrail as one section of a scrolling page, with the page's own header and bag button (`chrome="none"`).
- `demos/front-only.tsx`: the same store with no side photos, as a shop with only front pictures would have.

## Licence

MIT, © UpFork (upfork.dev). The demo's photographs and fonts have their own terms and are **not** covered by MIT: see `PHOTOS.md` and `assets/fonts/OFL.txt` (Instrument Serif and Geist, SIL Open Font Licence). The photographs are AI-generated demo pictures. Replace them with your shop's own.

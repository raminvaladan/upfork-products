# Turnrail on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.
The description below has no code fence, so it can be copied as it is; the same words are in
`work/swivel-rail/LISTING-description.md` (outside the ZIP). Pick the categories in this order, Commerce last: the form makes the last one picked the card's.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Turnrail — Fashion Shop Product Carousel & Detail Sheet for React Native and Expo |
| URL name | `fashion-shop-product-carousel-react-native` |
| Summary | A clothing shop's rail for React Native and Expo: garments hang on a curved rail and turn to face you as they pass the front. Open one and it flies into a detail sheet with views, zoom, colours and sizes; add it and it flies into the bag. Light and dark. |
| Categories | Carousels, Gestures, Commerce |
| Tags | react-native, expo, reanimated, ecommerce, clothing-store, product-detail, shopping-bag, shared-element |
| License | MIT; free |
| Files | `components/turnrail/` (18 files) and `lib/use-scheme.ts`; the demos also use `lib/demo-garments.ts` and `lib/use-demo-fonts.ts` |
| Demos | `demos/store.tsx`, `demos/in-a-page.tsx`, `demos/front-only.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-svg`, `react-native-safe-area-context`, `expo-haptics` (the demos also use `expo-font`) |

## Description

Turnrail is a clothing store's rail for your app: garments hang on hangers along a short, curved rail across the top of the screen. The piece in front faces you and can be bought right under the rail; its neighbours hang side-on, and the rest bunch at the brackets like hangers pushed aside.

- **A rail that moves like one.** Drag it 1:1 from the first pixel, flick it, tap a piece or step with the arrows: pieces turn as they pass the front, the bunches give and take, and each piece swings a little as the rail stops. Steps chain into one move, and a hand on a moving rail catches it where it is.
- **Pieces at their real lengths.** Give each garment its length in cm and a cropped jacket hangs shorter than a long coat, with soft shadows from one light.
- **Prices on swing tags.** The piece in front wears its price on a small paper tag beside its hanger, with the old price struck through and "New" or "Last sizes". Point at any other piece, with a mouse or a resting finger, and its own price unfurls under its hook; on the web the rail knows each garment by its picture's outline, so even a sliver in a bunch shows its own price.
- **Up close, the same piece.** Open one and it lifts off its hook into a sheet: front, side, back, worn and close-up views, double-tap or pinch to zoom, swipe down to close and it flies back onto its hook.
- **Buying, right there.** Colours that swap the piece on the rail, sizes in your order with stock ("Medium, 2 left"), a size guide in cm or inches, and a pill that shows your request's progress and its error if it fails.
- **A bag that never opens by itself.** An add flies into the bag button, which bumps and rolls its count. The bag has quantities up to the stock, five seconds to undo a removal, and a Checkout callback.
- **Everywhere.** Phones from 320 pt wide, landscape, and tablets with a side panel beside a rail that stays live; as one section of a scrolling page with your own bag button; light and dark; right to left; reduced motion; screen readers and the keyboard.
- **Your catalogue.** A plain data shape with pictures for 1x and 2x screens, front and side photos with a hook point each (the README says how to make them), and `fromShopifyProducts` for Storefront API products, which hang with a front-only turn.

Three demos: the whole store, the rail as one section of a scrolling page, and the rail for a shop with only front photos. The demo garments are AI-generated pictures; replace them with your own.

## The ZIP

| | |
| --- | --- |
| File | `mobile-kit/dist/swivel-rail.zip` (git-ignored, kept locally), made with `npm run pack` and `core.autocrlf` off for that one command |
| Date | 2026-11-12 |
| From | commit `5c06d51`: look a (Gallery) only, light and dark, with the listing values above; no names or internal notes in the shipped files |
| Size | 324 files, 9,748,209 bytes; 0 of its 29 text files has a CR |
| sha256 | `563218a160c7b065f424f4c7fcc396917c14b09c7527f534df95ef58319c5ae2` |
| UpFork's planner on it (irinlayer 346068d) | 0 problems, 0 warnings; the title, URL name and categories above; 21 files, 3 demos (store, in-a-page, front-only), **295 assets, under the 300 cap**: 150 base files (4 of them fonts), 113 @2x, 32 @3x; 9 packages. Skipped only `OFL.txt`, `LISTING.md`, `package.json`, `PHOTOS.md`, `README.md` |
| Code | 24 files, 284,035 characters (UpFork's cap is 400,000) |
| Free on upfork.dev | `fashion-shop-product-carousel-react-native` is free on upfork.dev (its page answers 404; checked 2026-11-12) |

The paste-ready description, without code fences, is `work/swivel-rail/LISTING-description.md`. The ZIP's own copy of this file comes from `5c06d51`, before this record, so its record is of an earlier ZIP (sha256 `f23fdb70…`); every listing field above is the same. The same code, demos and pictures are public in the free-components repo, folder `turnrail/`.

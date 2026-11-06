# Turnrail

A garment rail for clothing shop apps, in React Native (Expo). Garments hang on hangers along a short rail across the top of the screen. The piece in front faces you and can be bought right under the rail. Its neighbours hang side-on, and the rest bunch up at the brackets like hangers pushed aside. Open a piece to see it from every side and up close, choose a colour and a size, and drop it in the bag.

> **Work in progress.** This folder is being built in phases. The still pictures and the turn are in place. Dragging, flicking and the sway as pieces stop come next, followed by the opening flight, the flight to the bag and the access work. Some of what is described below is not built yet.

## Install

The packages are Expo SDK 57's own. Install them with `npx expo install` so the versions match your SDK:

```bash
npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler react-native-svg react-native-safe-area-context expo-haptics
```

Copy `components/turnrail/` and `lib/use-scheme.ts` into your app. `expo-font` is only needed if you load a display font, as the demo does.

## Use

```tsx
import Turnrail from './components/turnrail';

<Turnrail
  garments={garments}
  scheme="light"
  fonts={{ display: 'YourSerif' }}
  onAddToBag={async (garment, { colour, size }) => { await api.add(garment.id, colour, size.label); }}
  onCheckout={() => router.push('/checkout')}
/>
```

Sizes come from the component's own layout, never from the window. Turnrail works full screen, in part of a screen, rotated, and on tablets.

## Photos: what the turn needs

The best result needs, for each garment:

- **a front photo and a side photo** of the same piece on its hanger, from one camera height and one light, at one scale;
- each **cut out** on transparency, with its **hook point** `[x, y]` (0..1, where the hanger's neck meets its hook), and the photo's own hook removed above it. Turnrail draws one hook per hanger, so every hook meets the rail;
- its real **length** in cm (hanger to hem), so a cropped cardigan hangs shorter than a dress.

From front to side the piece turns in perspective, with a narrow edge drawn from its own outline. Near side-on it hands over to the side photo through a short wipe. Both pictures are opaque in every frame, so nothing is ever see-through. Without a side photo, a piece uses the front-only turn and rests at 70°, so its front is still recognisable.

Optional: a blurred **shadow** mask (the blur in its alpha, over black, covering the photo's box grown by 12% on every side), an **average colour** for placeholders, a smaller **rail** picture, and back, worn and close-up photos for the gallery.

## Licence

MIT, © UpFork (upfork.dev). The demo's photographs and font have their own licences and are **not** covered by MIT: see `PHOTOS.md`. The photographs are AI-generated demo pictures. Replace them with your shop's own.

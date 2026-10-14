# Arc Picker on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Arc Picker — Curved Dial Carousel & Filter Picker for React Native & Expo |
| URL name | `arc-picker-react-native` |
| Summary | A curved dial carousel for React Native: items ride a true circular arc and the one under the ring is chosen. Momentum, detent haptics and an exact landing, with a live fractional index to blend the screen above, like a camera's filter dial. Touch, mouse and wheel, light and dark, 60 fps. |
| Categories | Pickers, Carousels, Photos & Media |
| Tags | react-native, expo, reanimated, carousel, picker, dial, camera, filters |
| Plan | Ramin's choice |
| Files | `components/arc-picker/` (3 files) and `lib/use-scheme.ts` |
| Demos | `demos/camera.tsx` (first: the poster), `demos/avatar.tsx`, `demos/mood.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (the demos also use `@shopify/react-native-skia`, `react-native-svg` and `react-native-safe-area-context`) |

## Description

```markdown
Arc Picker is the dial behind camera filters, avatar builders, mood check-ins and theme choosers. Items ride a true circular arc, and the one under the fixed ring is chosen. It turns like a physical dial: weight, momentum, a click as each item passes, and an exact landing under the ring.

- **A real arc.** Items sit on a circle by angle, upright or turned along the curve, with the ends falling away (or rising, with a top arc) and fading as the dial turns away from you.
- **Live blend.** A fractional index follows every frame, so the screen above can blend between neighbouring choices while you turn. The camera demo blends its viewfinder between two filters' colour matrices.
- **Feels physical.** A fling keeps your speed and decelerates onto the nearest item; detents tick (throttled, so a fast spin isn't a buzz) and the ring flashes with each one, with a firmer tick on settle.
- **Touch, mouse and wheel.** Your own drag, a mouse drag and one wheel notch per item all drive the same dial. Tap any item to turn to it, tap the chosen one for its action (a shutter).
- **Loop or ends.** Endless, or bounded with a rubber band. Light and dark, RTL, reduced motion, and an adjustable control for screen readers.

Three complete demos: a camera with a lakeside scene drawn in Skia and nine live filters, an avatar builder with ten drawn faces and a backdrop dial curving under them, and a mood journal whose whole screen takes the mood's colour.
```

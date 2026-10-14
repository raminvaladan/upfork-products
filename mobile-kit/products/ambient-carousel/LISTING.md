# Ambient Carousel on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Ambient Carousel — 3D Cover Carousel with a Living Colour Glow for React Native & Expo |
| URL name | `ambient-carousel-react-native` |
| Summary | A cover-flow carousel for React Native: the focused cover faces you, its neighbours fold away in depth, and the stage glows in its colours, a drifting aura that melts from palette to palette in OKLab as you swipe. Reflections, loop, touch and mouse, light and dark, 60 fps. |
| Categories | Carousels, Photos & Media |
| Tags | react-native, expo, skia, reanimated, carousel, coverflow, 3d, gradient |
| Plan | Ramin's choice |
| Files | `components/ambient-carousel/` (4 files) and `lib/use-scheme.ts` |
| Demos | `demos/albums.tsx` (first: the poster), `demos/sneakers.tsx`, `demos/themes.tsx` |
| Packages | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (the demos also use `react-native-svg` and `react-native-safe-area-context`) |

## Description

```markdown
Ambient Carousel is the shelf for new releases, colourways and themes. The cover in front faces you, its neighbours turn away in depth, and the whole stage glows in that cover's colours.

- **A living glow.** Soft blobs of the item's palette drift slowly behind the covers and melt into the next palette as you swipe, blended in OKLab so the colours stay clean. Dithered, no banding, and no edge: it fades to nothing inside its canvas. On a light stage it becomes a pastel wash.
- **Depth that's always right.** Turn, scale, darkening and stacking order all come from one value on every frame, so covers never flicker out of order, even through a hard fling.
- **Weighty swipes.** Momentum that travels several covers on a hard fling and exactly one on a gentle one; tap a side cover to bring it forward, tap the front one to open it.
- **Meta that follows the finger.** The title block slides and fades with the swipe instead of swapping when it stops.
- **Reflections, loop and more.** An optional floor reflection fading through a mask, endless looping, 3, 5 or 7 covers, light and dark, screen readers, reduced motion, and the glow on its own (`AmbientGlow`).

Three complete demos: a music app with twelve drawn album covers, a colourway picker with an original sneaker drawing, and a theme chooser whose buttons tint as you swipe.
```

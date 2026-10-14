# Focus Scroll on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Focus Scroll — Depth-of-Field Scrolling List for React Native & Expo |
| URL name | `focus-scroll-react-native` |
| Summary | A scrolling list where only the item on the focal line is sharp: the rest blur, shrink, dim and lean away like a camera's depth of field. Karaoke lyrics with a sweeping fill, stories, timelines. One Skia canvas, real blur on iOS, Android and the web, 60 fps. |
| Categories | Lists, Visual Effects |
| Tags | react-native, expo, skia, reanimated, blur, scroll, lyrics, depth-of-field |
| Plan | Ramin's choice |
| Files | `components/focus-scroll/` (5 files), `lib/use-scheme.ts`, `assets/fonts/` (Geist, OFL) |
| Demos | `demos/lyrics.tsx`, `demos/recap.tsx`, `demos/agenda.tsx` |
| Packages | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (the demos also use `react-native-svg` and `react-native-safe-area-context`) |

## Description

```markdown
Focus Scroll is a list with a lens. The item on the focal line is crisp; everything above and below it softens as it moves away — real blur, a gentle shrink, a dim, a slight lean back — so the eye always knows where to read. It's the effect behind karaoke lyrics, year-in-review stories and calm, cinematic reading screens.

- **Real depth of field.** Blur, scale, opacity and tilt follow an eased curve on both sides of the focal line, each tunable above and below.
- **Karaoke built in.** `FocusParagraph` sweeps a fill through the lines with a soft edge, and `useAutoAdvance` steps the list along a timeline — with "back to now" when someone scrolls away.
- **Any Skia content.** Text, shapes, gradients and pictures, in items of any height.
- **Feels physical.** A drag follows from the first pixel, flings keep their speed and land on an item, and a light haptic marks each new focus.
- **Mouse, wheel and keyboard on the web**, screen-reader rows for every item, and reduced-motion support.
- **Fast.** One canvas, nothing re-renders while you scroll, blur programs warmed up in advance: 60 fps in the browser on integrated graphics.

Three complete demos: a now-playing lyrics screen, a year-in-review story and a day timeline — each in light and dark.
```

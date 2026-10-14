# Gooey Tab Bar on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Gooey Tab Bar — Liquid Metaball Bottom Navigation for React Native & Expo |
| URL name | `gooey-tab-bar-react-native` |
| Summary | A bottom tab bar whose focused tab rides in a liquid bubble: it pinches off, flies and grows a new neck where it lands. A notched "cradle" style, a centre button that blooms actions, popping badges. Crisp Skia geometry with real shadows, light and dark, 60 fps. |
| Categories | Navigation & Tab Bars, Visual Effects |
| Tags | react-native, expo, skia, reanimated, tab-bar, bottom-navigation, metaball, gooey |
| Plan | Ramin's choice |
| Files | `components/gooey-tab-bar/` (4 files), `lib/use-scheme.ts` and `lib/web-colors.tsx` |
| Demos | `demos/food.tsx`, `demos/fitness.tsx`, `demos/messages.tsx` |
| Packages | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-safe-area-context`, `react-native-svg`, `expo-haptics` |

## Description

```markdown
The tab bar is the part of your app people touch most — Gooey Tab Bar makes every touch feel like liquid. The focused tab rides in a bubble held to the bar by a little neck. Tap another tab and the neck thins, pinches off, the bubble flies across stretching with its speed, and a new neck reaches up to catch it.

- **Real liquid, crisp edges.** The shapes are geometry computed every frame — not a blur filter — so they're sharp, with one soft shadow and a fine hairline over the whole surface.
- **Two styles.** `drop` floats the bubble on its neck; `cradle` sits it in a notch that flows along the bar.
- **A centre action that blooms.** Two to four quick actions bud off the centre button through stretching bridges, with labels and a scrim — and fold back in reverse.
- **Details that finish it.** Badges that pop when they grow, icons that hand over mid-flight, the focused label kept under the bubble, ten outlined-and-filled icons included.
- **Ready for your navigator.** Works standalone, or as React Navigation's or Expo Router's `tabBar`.
- **Touch and mouse, light and dark**, haptics on phones, a proper tab list for screen readers, and calm motion for reduced-motion users. 60 fps on integrated graphics in the browser.

Three complete demos: food delivery, fitness (cradle) and a messenger — each in light and dark.
```

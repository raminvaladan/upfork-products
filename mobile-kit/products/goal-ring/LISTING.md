# Goal Ring on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Goal Ring — Skia Progress Ring with Glow for React Native & Expo |
| URL name | `skia-progress-ring-react-native` |
| Summary | A progress ring for React Native drawn with Skia: a seamless gradient arc with a soft glow, a riding end dot and your content in the middle. Animate it, drive it with a shared value, or let people drag round it to set a goal. Light and dark. |
| Categories | Charts, Progress |
| Tags | react-native, expo, skia, reanimated, progress, ring, chart, fitness |
| Plan | Free for everyone |
| Files | `components/goal-ring/` (2 files), `lib/use-scheme.ts` and `lib/web-colors.tsx` |
| Demos | `demos/steps.tsx`, `demos/backup.tsx` |
| Packages | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` |

## Description

```markdown
Goal Ring draws progress the way fitness and storage apps do: a gradient arc with a soft glow and a bright dot riding its end, with whatever you like in the middle.

- **Drawn with Skia.** A real GPU-drawn arc, glow and gradient, smooth at any size. The gradient runs there and back, so a full ring never shows a seam.
- **Three ways to drive it.** Pass a number and it animates there; pass a Reanimated shared value and it follows frame by frame; or make it interactive and let people drag round it (or tap on it) to set a goal, with a haptic tick each tenth.
- **Light and dark**, any two colors, any size and thickness.
- **Accessible.** A progress bar for screen readers, or an adjustable control when it's interactive.
```

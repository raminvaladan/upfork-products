# Fluid Tab Bar on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Fluid Tab Bar — Animated Liquid Bottom Navigation for React Native & Expo |
| URL name | `fluid-tab-bar-react-native` |
| Summary | A floating bottom tab bar for React Native whose highlight stretches from tab to tab like liquid. Two styles (a pill behind the icon, or a tab that expands to show its label), badges that pop, icons that light up as the pill passes. Reanimated 4, light and dark, touch and mouse. |
| Categories | Navigation & Tab Bars |
| Tags | react-native, expo, reanimated, tab-bar, bottom-navigation, navigation, animation |
| Plan | Ramin's choice |
| Files | `components/fluid-tab-bar/` (3 files) and `lib/use-scheme.ts` |
| Demos | `demos/social.tsx`, `demos/travel.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-svg`, `expo-haptics` |

## Description

```markdown
The tab bar is the part of your app people touch most, so it should feel good. Fluid Tab Bar's highlight moves like a drop of liquid: the edge facing the new tab darts ahead, the other follows, and the pill stretches, thins a little, and settles round on arrival.

- **Two styles.** `pill` keeps the tabs equal with the highlight hugging the icon; `expand` opens the focused tab to show its label beside its icon.
- **Alive, not busy.** Icons light up as the pill sweeps past them, the focused icon lifts a touch, and badges pop when their count grows.
- **Badges that read.** Counts (99+ past 99) or plain dots, which turn the pill's colors when the pill is under them.
- **Your icons, or ours.** Any `{ color, size, focused }` component works; nine outlined-and-filled icons come with it.
- **Touch and mouse, light and dark.** Pressable everywhere, haptic ticks on phones, a tab list for screen readers, and a calm glide with reduced motion.
- **Drops into React Navigation** as a custom `tabBar`.
```

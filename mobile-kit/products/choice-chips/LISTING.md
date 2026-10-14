# Choice Chips on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Choice Chips — Animated Multi-Select Chips & Interest Picker for React Native & Expo |
| URL name | `choice-chips-react-native` |
| Summary | Choice chips that fill with colour from where you pressed, draw their check, and reflow like sliding objects. Multiple or single choice, limits with a polite refusal, wrap, scroll and grid layouts, three variants, three sizes, search. Light and dark, keyboard and screen readers. |
| Categories | Inputs & Forms, Onboarding |
| Tags | react-native, expo, reanimated, chips, tags, multi-select, filter, onboarding |
| Plan | Ramin's choice |
| Files | `components/choice-chips/` (4 files) and `lib/use-scheme.ts` |
| Demos | `demos/interests.tsx`, `demos/filters.tsx`, `demos/dietary.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-svg`, `expo-haptics` (the demos also use `react-native-safe-area-context`) |

## Description

```markdown
Every onboarding, filter sheet and tag picker has chips — Choice Chips makes them a pleasure to tap. Colour grows from the exact point you pressed, a check circle pops in and draws its stroke, and the chips after it slide to their new places instead of jumping.

- **Every choice pattern.** Multiple or single choice, `max` and `min` limits, disabled options, counts, emoji or your own icons, a colour per option.
- **A polite "no".** A tap past the limit shakes the chip, plays a warning haptic, pulses the helper line and tells screen readers why.
- **Three layouts.** Wrap, a scrolling row whose edges fade through the chips themselves, or an equal-column grid.
- **Three looks, three sizes.** Tinted, outline and solid; 32, 40 and 48 points. Selected labels are adjusted to stay readable on any accent.
- **Search built in.** Filter long lists, underline the match, keep picks pinned on top.
- **Zero reflow when you need it.** `checkPlacement="reserve"` keeps the check's space, so dense layouts never move.
- **Accessible**: checkbox and radio semantics, announced limits, keyboard focus rings on the web only when using the keyboard, reduced-motion support.

Three complete demos — interests onboarding, a shop filter sheet and a restaurant booking step — each in light and dark.
```

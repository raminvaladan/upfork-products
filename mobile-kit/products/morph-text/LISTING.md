# Morph Text on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Morph Text — Per-Character Text Transitions & Rolling Numbers for React Native & Expo |
| URL name | `morph-text-react-native` |
| Summary | Text that changes beautifully in React Native: shared letters glide to their new places, removed ones leave and new ones rise in, never overlapping. Odometer numbers formatted by Intl, and a button that morphs through loading, success and error. Persian and Arabic stay joined. |
| Categories | Text Effects, Buttons |
| Tags | react-native, expo, reanimated, text-animation, number-ticker, odometer, button, micro-interactions |
| Plan | Ramin's choice |
| Files | `components/morph-text/` (13 files) and `lib/use-scheme.ts` |
| Demos | `demos/buttons.tsx` (first: the poster), `demos/ticker.tsx`, `demos/languages.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-svg`, `expo-haptics` (the demos also use `react-native-safe-area-context`) |

## Description

```markdown
Morph Text is the detail that makes an app feel expensive: labels, numbers and buttons that change in place instead of blinking.

- **MorphText.** "Follow" becomes "Following" by keeping "Follow" and bringing in "ing". Letters both strings share glide to their new places, removed ones shrink and fade, new ones rise in with a stagger, and the width springs to fit. An arrival waits for its spot to clear, so no letter is ever drawn over another, in any frame.
- **Every script.** Emoji, flags and accents move as one piece. Persian, Arabic and the Indic scripts move by word, so joined letters keep their shapes; right-to-left text is laid out right to left.
- **MorphNumber.** An odometer for prices, counters and balances: each digit rolls by its place, "999" becomes "1,000" with "1," sliding in, and Intl formats currency, percent, compact and decimals. Optional green and red trend flashes.
- **MorphButton.** Return a promise from onPress and the pill shrinks around a spinner, then draws a check with its success label, or shakes with an error, and goes back by itself. Solid, tinted and outline; accent, neutral and danger; three sizes; haptics.
- **Calm and accessible.** One readable label for screen readers, announcements on change, reduced motion respected, light and dark, every label at 4.5:1 or better.

Three complete demos: a creator's profile and shop with follow, subscribe, add to bag and a swap card; a live portfolio with ticking prices; and one greeting in five languages.
```

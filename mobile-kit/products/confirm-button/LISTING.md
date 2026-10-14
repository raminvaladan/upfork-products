# Confirm Button on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Confirm Button — Two-Step Delete & Hold-to-Confirm Button for React Native & Expo |
| URL name | `confirm-button-react-native` |
| Summary | A button for actions that mustn't happen by accident: one press arms it and a cancel bubble buds off on a liquid neck that stretches and snaps; a second press confirms through busy, done and error, driven by your promise. It disarms itself with a countdown, or hold to confirm with a liquid fill. Skia, crisp edges, OKLab colours. |
| Categories | Buttons, Visual Effects |
| Tags | react-native, expo, skia, reanimated, button, delete, confirm, hold-to-confirm |
| Plan | Ramin's choice |
| Files | `components/confirm-button/` (7 files) and `lib/use-scheme.ts` |
| Demos | `demos/account.tsx` (first: the poster), `demos/cart.tsx`, `demos/transfer.tsx` |
| Packages | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-svg`, `expo-haptics` (the demos also use `react-native-safe-area-context`) |

## Description

```markdown
Confirm Button is for the actions people must not trigger by accident: delete an account, remove an item, leave a group, send money.

- **Arm, then confirm.** One press arms it: the label changes its mind, and a round cancel bubble buds off its side on a liquid neck that stretches, thins and snaps, then settles with a little wobble. A second press confirms; the bubble cancels.
- **Honest states.** Busy waits for your promise (the pill closes into a circle around a spinner), done draws a check, error shakes and shows the rejection's message. Then back to idle by itself.
- **Disarms itself.** Left armed, it counts down round the bubble and quietly merges back. Pressing the pill pauses it.
- **Or hold.** Hold-to-confirm mode sweeps a liquid fill with a wavy front across the pill, with haptic ticks that build up; let go early and it drains back.
- **Crisp and clean.** The pill, the neck and the bubble are one shape drawn with Skia: sharp edges and a real shadow, no blurry goo. Colours blend in OKLab, so red never turns brown on its way to black. Labels are native text, measured, never overlapping.
- **For everyone.** Danger, primary and neutral tones in light and dark, three sizes, full width; screen readers get one button with a state-aware label and a separate Cancel; reduced motion respected; useConfirm() for your own visuals.

Three complete demos: an account's danger zone (one button armed at rest), a shopping bag whose rows fold away, and a hold-to-send transfer that can fail.
```

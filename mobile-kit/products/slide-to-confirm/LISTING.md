# Slide to Confirm on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Slide to Confirm — Swipe-to-Pay Button for React Native & Expo |
| URL name | `slide-to-confirm-react-native` |
| Summary | A slide-to-confirm button for React Native: drag to pay, transfer or unlock, with a spinner while your action runs, a done state and a retryable error. Reanimated 4, Gesture Handler, haptics, light and dark, works with touch and mouse. |
| Categories | Buttons, Forms |
| Tags | react-native, expo, reanimated, gesture-handler, slider, swipe-to-confirm, payments |
| Plan | Free for everyone |
| Files | `components/slide-to-confirm/` (3 files) and `lib/use-scheme.ts` |
| Demos | `demos/checkout.tsx`, `demos/unlock.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-svg`, `expo-haptics` |

## Description

```markdown
Some actions shouldn't happen on a stray tap: paying, sending money, unlocking, deleting an account. Slide to Confirm asks for a deliberate swipe, then keeps the person informed: a spinner while your code runs, a calm "Paid" when it's done, and a clear error they can retry when it isn't.

- **Async built in.** Return a promise from `onConfirm`: the thumb waits at the end with a spinner, then shows your done label, or springs back with your error label.
- **Feels physical.** 1:1 drag, a spring back if you let go early, a fling that finishes the slide, a haptic tick at the point of no return and a success or error buzz.
- **Touch and mouse.** Built on Gesture Handler, so it works with a finger on phones and with the mouse on the web; a tap nudges the thumb to show it slides.
- **Accessible.** Screen readers get a button with an activate action, and reduced motion stills the chevrons.
- **Yours to style.** Any tint, light and dark themes, any height.
```

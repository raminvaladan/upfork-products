# Swipe Deck on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Swipe Deck — Swipeable Card Stack for React Native & Expo |
| URL name | `swipe-deck-react-native` |
| Summary | A swipeable card stack for React Native: drag a card left, right or up, with a tilt that follows your finger, stamps in your colors, the next card rising underneath, buttons that swipe for you and undo. Reanimated 4, Gesture Handler, haptics, light and dark, touch and mouse. |
| Categories | Cards, Gestures |
| Tags | react-native, expo, reanimated, gesture-handler, swipe, cards, tinder, flashcards |
| Plan | Ramin's choice |
| Files | `components/swipe-deck/` (2 files) and `lib/use-scheme.ts` |
| Demos | `demos/music.tsx`, `demos/flashcards.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (the demos also use `react-native-svg`) |

## Description

```markdown
Swipe Deck is the card stack behind discovery and review screens: matching, music and shopping picks, flashcards, triage. Cards follow your finger one to one, tilt as they go and fly off with the speed you gave them, while the card underneath rises to take their place.

- **Left, right and up.** Choose the ways a card may go; each gets a stamp in your color that fades in as you drag, with a wash of that color over the card.
- **Buttons and undo.** `swipe('left')` sends the top card off as if it had been swiped; `undo()` brings the last one back the way it left.
- **Feels physical.** 1:1 drag from where the pointer went down, a fling that keeps your speed, a spring back if you let go early, haptics at the point of no return.
- **Any card.** You draw the card; the deck rounds and clips it, stacks the next ones under it and keeps its place in your data.
- **Touch and mouse, light and dark.** Built on Gesture Handler, so it works with a mouse on the web; screen readers get an action for each way.
```

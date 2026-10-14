# Depth Drawer on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Depth Drawer — 3D Side Menu with Morphing Menu Button for React Native & Expo |
| URL name | `depth-drawer-react-native` |
| Summary | A side menu where the screen steps back into depth: it shrinks, rounds and moves aside with ghost layers behind it, swings back like a door, slides, or stays under a floating menu card. One progress scrubs it all from the first pixel of an edge swipe: the menu's stagger, the header and a menu button that morphs into a close mark. |
| Categories | Navigation & Tab Bars, Gestures |
| Tags | react-native, expo, reanimated, drawer, side-menu, navigation, hamburger, 3d |
| Plan | Ramin's choice |
| Files | `components/depth-drawer/` (5 files) and `lib/use-scheme.ts` |
| Demos | `demos/wallet.tsx` (first: the poster), `demos/music.tsx`, `demos/notes.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-svg`, `expo-haptics`, `expo-status-bar`, `react-native-safe-area-context` |

## Description

```markdown
Depth Drawer is the side menu that makes an app feel built, not assembled: the screen doesn't just slide away, it steps back.

- **Four styles.** Scale: the screen shrinks, rounds its corners and moves aside on a soft shadow, with faint ghost copies behind it for depth. Swing: it slides and turns back in perspective like a door, shading towards the edge that recedes. Push: the classic slide, refined. Float: the menu is a card over the dimmed screen.
- **Scrubbed, never timed.** One progress drives everything from the first pixel of an edge swipe to the settle: the screen, the menu items arriving one after another, the avatar, and the menu button's three bars turning into a close mark (or a back arrow).
- **Feels right.** A 1:1 drag from where the pointer went down, a release projected with its speed, a spring that keeps it, a rubber band past open. Edge swipes never block vertical scrolling. Tap the screen, drag, Android back or Esc to close.
- **A menu kit.** Header with avatar and plan badge, sections, items with icons and badges, an active pill that slides between items, a footer with a light/dark switch and sign out.
- **No navigation library.** Works with React Navigation and Expo Router (adapters in the README), either side, right-to-left too.
- **Accessible.** The open menu is modal for screen readers, focus moves to its first item, the screen becomes a "Close menu" button; reduced motion falls back to a plain slide and fade.

Three complete demos: a finance app opened in the scale style with ghost layers, a music player that swings, and a notes app with a floating menu of folders and tags.
```

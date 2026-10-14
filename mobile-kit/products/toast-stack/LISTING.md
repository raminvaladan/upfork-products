# Toast Stack on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Toast Stack — Stacked, Swipeable Toast Notifications for React Native & Expo |
| URL name | `toast-stack-react-native` |
| Summary | A complete toast system for React Native: `toast.success('Saved')` from anywhere, a collapsed stack that fans open, promise toasts that morph from spinner to check, Undo actions, upload progress, swipe to dismiss and timers that pause while you read. Light and dark, touch and mouse, 60 fps. |
| Categories | Toasts & Alerts |
| Tags | react-native, expo, reanimated, toast, notifications, snackbar, undo, alerts |
| Plan | Ramin's choice |
| Files | `components/toast-stack/` (5 files) and `lib/use-scheme.ts` |
| Demos | `demos/mail.tsx` (first: the poster), `demos/upload.tsx`, `demos/playground.tsx` |
| Packages | `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `react-native-svg`, `react-native-safe-area-context`, `expo-haptics` |

## Description

```markdown
Toast Stack is the toast system you'd build if you had a month: one `<Toaster />` at the root, and `toast(...)` from anywhere in your app. Replace the one you use today in five minutes.

- **Every kind.** Success, error, warning, info, loading, custom, and `toast.promise` that keeps one toast and turns its spinner into a drawn check (or a cross) when the promise settles.
- **A stack that feels like cards.** The newest in front, the others peeking behind it; tap or hover and it fans into a readable list, every toast travelling its own way, text never overlapping. Heights never jump.
- **Actions and updates.** Undo and cancel buttons, an upload's progress bar, `toast.update` and your own ids to change a toast in place ("You're offline" becomes "Back online").
- **Polite timers.** They pause while the stack is open, pressed, hovered or in the background, and go on with the time that was left; an optional hairline shows it.
- **Swipe to dismiss.** Towards the edge or sideways, with the speed you gave it; the next toast springs forward.
- **Everywhere.** Top or bottom, safe area and keyboard aware, room for a tab bar, light and dark with rich colours that keep their contrast, screen-reader announcements, reduced motion.

Three complete demos: an inbox with archive and Undo and a promise for sending, an upload screen with progress, retry and offline, and a playground of every call.
```

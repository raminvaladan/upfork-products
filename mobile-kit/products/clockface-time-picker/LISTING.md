# Clockface on UpFork

What goes into Admin → New product. Drop this folder (or its ZIP from `npm run pack`) on the form: the title, URL
name, summary, description, categories and tags below fill in from this file, and the code goes to the editor.

| Field | Value |
| --- | --- |
| Kind | Mobile component |
| Title | Clockface — Analog Clock Time Picker & Range Selector for React Native & Expo |
| URL name | `clockface-time-picker-react-native` |
| Summary | A time picker where a wheel of times and a live analog clock move as one: wind the wheel and the hands sweep. Single times or ranges with the booked arc on the face, unavailable slots skipped, a minute hand you can drag, a sun and moon by day and night. Skia, touch and mouse, light and dark. |
| Categories | Pickers, Calendars & Booking |
| Tags | react-native, expo, skia, reanimated, time-picker, clock, scheduling, booking |
| Plan | Ramin's choice |
| Files | `components/clockface-time-picker/` (5 files) and `lib/use-scheme.ts` |
| Demos | `demos/meeting.tsx` (first: the poster), `demos/alarm.tsx`, `demos/reservation.tsx` |
| Packages | `@shopify/react-native-skia`, `react-native-reanimated`, `react-native-worklets`, `react-native-gesture-handler`, `expo-haptics` (the demos also use `react-native-svg` and `react-native-safe-area-context`) |

## Description

```markdown
Clockface is the time picker for meetings, alarms, reservations and reminders. A wheel of times and a live analog clock are one value: winding the wheel sweeps the hands, and dragging the hands turns the wheel.

- **Winding you can feel.** A drum of times you spin with a finger, a mouse drag or the mouse wheel; momentum, an exact landing, ticks as times pass. The hands sweep continuously and keep going forwards past midnight.
- **Ranges.** Start and End tabs, a booked arc on the face with a gradient that never seams, a handle at each end and the length in the middle ("1 h 30 min"). Ranges past midnight work.
- **Availability.** Earliest and latest times, booked slots struck through and skipped with a haptic bump, minimum and maximum lengths.
- **Drag the hand.** Grab the minute hand and turn it; crossing 12 moves the hour, and the wheel follows.
- **Day and night.** The face warms by day and deepens by evening, with a sun or a moon crossing a window at six.
- **Plain values.** `{ hours, minutes }`, 12 or 24 hours, steps of 1 to 30 minutes: no dates, no time zones to trip on. Adjustable for screen readers, keyboard on the web, reduced motion, light and dark.

Three complete demos: booking a call with a range and length chips, a bedside alarm with a big day-and-night clock, and a restaurant table with taken slots skipped.
```

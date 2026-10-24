# Daybook on UpFork

What goes into Admin → New product for Daybook, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Daybook — Event Calendar & Scheduler for React, shadcn/ui & Tailwind (Drag & Drop) |
| URL name | `shadcn-event-calendar-scheduler-react` |
| Summary | A full event calendar and scheduler for React and shadcn/ui: month, week, day and agenda views, drag-and-drop to create, move and resize, recurring events, attendees with photos and RSVPs, team calendars, search and shortcuts, Undo everywhere. Light and dark, mobile to desktop. |
| Categories | Calendars, Dashboards, Lists, Forms (in that order: the first shows on the card; the form takes up to 4) |
| Tags | event-calendar, scheduler, agenda, drag-and-drop, recurring-events, shadcn, base-ui, nextjs (8, the most the form takes; the categories add calendar, dashboard, list and form) |
| Plan | Your call |
| Files | the 52 files in `registry/` (made by `npm run registry`): `components/calendar/` (the app, its demo team and data) and its 23 Base UI primitives in `components/calendar/ui/` |
| Demos | `registry/demos/`: `default` (Month), `week` (Week), `agenda` (Agenda); each starts with `// @upfork layout=full-page background=plain` |
| Assets | the 15 profile photos in `public/images/avatars/` (98 KB), named in the code as `/images/avatars/…` |
| Packages | `@base-ui/react`, `@dnd-kit/core`, `date-fns`, `zustand`, `@tiptap/react`, `@tiptap/starter-kit`, `react-day-picker`, `cmdk`, `motion`, `sonner`, `lucide-react`, `class-variance-authority`, found from the imports |

Drop the whole `daybook` folder, or `daybook.zip` (made by `npm run zip`, without `node_modules`, `.next` and
`screenshots`), on the wizard: with `registry/` there, only it is listed. Checked with the site's importer
(`planImport`: component, 52 files, 3 full-page demos, 15 assets, 347,479 of the 400,000 characters, no warnings)
and its builder (`builder/build.mjs`: `ok`; the three demos render in light and dark with no errors).

Why the primitives ship inside the component: UpFork leaves a project's own `components/ui/*` to the buyer's shadcn,
which may be the Radix flavour with different props. Daybook is written on the Base UI flavour (as the dashboard it
comes from), so `components/calendar/ui/` carries its 23 primitives and works in any shadcn project.

## Description

```markdown
Daybook is the calendar app of an admin dashboard, finished to the level of the calendars teams live in every day. A sidebar with your calendars and your team's, a sticky toolbar, and four views that scroll inside themselves while the page stays put.

## Four views, one formatter

- **Month:** a six-week grid where multi-day events run as continuous bars (rounded only where they truly start and end, the title again at the start of each week with a ← when it began earlier). Timed events are lighter chips with the time in Geist Mono. Busy days end in "+ N more", which lists every event with its full title, time and colour, plus Add event. Today, weekends and the selected day each have their own quiet tint; week numbers are a setting away.
- **Week and Day:** a time grid that opens at the current time, with the working hours lit and the rest shaded, a current-time line across the week (solid in today's column, a time pill in the gutter), an all-day row that folds away past two rows, and overlapping meetings side by side (cascading on phones so every title still reads). Day view adds a panel with the selected event, or the day's agenda.
- **Agenda:** sticky day headers with Today and Tomorrow, event rows with time, place, people and two lines of notes, "Day 2 of 4" on multi-day events, earlier events behind a button and the next 30 days loading as you scroll.
- One date and time formatter everywhere, 12- or 24-hour, in the time zone you pick.

## Drag, click, type

- **Drag** an event to move it (snapped to 15 minutes, with a floating time), its bottom edge to resize, across empty slots to create (a live "2:00 – 3:30 PM" ghost), across days in Month to make a multi-day event. The arrow keys do the same after `Space`.
- **Click** an event for its details beside it: when, where, Join video call, the organizer and every guest with a photo and their reply, the notes, and Edit, Duplicate, Copy link and Delete. Hover for a preview card. Double-click or `Enter` opens the editor.
- **Quick create** from any empty slot (title, time, calendar, Save), or More options for the full editor.
- Every create, move, resize, edit and delete comes with a toast and Undo.

## A real event editor

A large title with inline validation (Save stays off until the form is valid, `Ctrl/⌘ + Enter` saves); date and time on one row with time fields you can type into ("2:30p") and end times that show the length ("11:30 AM · 1 h 30 min"); All day and Out of office switches; Repeat (daily, weekly on the day, monthly on the 3rd Thursday, every weekday, annually, or custom with ends on a date or after a count); location; a video call link; reminders; the time zone; people picked by name or e-mail with their photos; rich-text notes (bold, italic, links, lists). Editing one date of a repeating event asks This event / This and following / All events, deleting asks first, and closing unsaved changes asks too. Two columns on wide screens, full screen on phones.

## Your calendars and your team's

Five colour-coded calendars with counts, Show only, and an All switch that goes half-checked; teammates' calendars with their photos that overlay their events, each marked with a small photo; a live Upcoming card ("in 25 min"); a mini calendar that moves the main view and bands the visible week; search (`/`) across titles, places, notes and people, grouped by date; settings for week start, 12/24 h, weekends, dimming, week numbers, working hours, time zone and density, remembered in the browser.

## Built right

- shadcn/ui on Base UI, Tailwind CSS, shadcn's neutral palette plus five category colours, light and dark.
- Keyboard first: `M` `W` `D` `A`, `T`, `J`/`K`, `C`, `/`, `[` and `?` for a cheat sheet; arrow keys through days and time slots; focus rings everywhere. Colour is never the only signal, past events stay readable at WCAG AA, and axe finds nothing on any screen in either theme.
- Lays out by its own width, so it fits inside your dashboard: sidebar and calendar on wide screens, a sheet below 940 px, and on phones Agenda first, dots in Month with a bottom sheet per day, 1 or 3 days in the time grid, swipes and a floating + button, 40 px touch targets. Reduced motion respected.
- One typed store with pure edits, time zones without a library, repeating events expanded only for the range on screen, the view and an open event kept in the URL, and `events`, `categories`, `people` and `onEventsChange` props for your backend.

## What's included

- The app in TypeScript: sidebar, toolbar, month, week, day and agenda views, hover card, quick view, quick create, the editor and its fields, dialogs, shortcuts
- Its 23 shadcn/ui primitives in the Base UI flavour, inside the component
- Demo data: a busy month of meetings, a product launch, a conference, family and personal plans, holidays and repeating events, moved to the current week so it always looks alive; a team of 12 and two clients with real photos (Unsplash)
- Three demos: Month, Week and Agenda

## Stack and requirements

- React 19, TypeScript; works in Next.js (App Router) or any React app (plain `<img>` and `<a>`, no Next-only APIs)
- Tailwind CSS 4 with shadcn/ui's theme variables
- `@base-ui/react`, `@dnd-kit/core`, `date-fns`, `zustand`, `@tiptap/react`, `react-day-picker`, `cmdk`, `motion`, `sonner`, `lucide-react`
- One sonner `<Toaster />` in your app for the Undo toasts
```

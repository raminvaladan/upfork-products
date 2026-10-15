# Mailroom on UpFork

What goes into Admin → New product for Mailroom, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Mailroom — Email Client & Inbox UI for React, shadcn/ui and Tailwind |
| URL name | `email-client-inbox-react-shadcn` |
| Summary | A complete email client for React and shadcn/ui: a resizable three-pane inbox, threaded conversations, a Gmail-style rich-text Compose window with recipient chips and attachments, snooze, bulk actions with Undo and keyboard shortcuts. Light and dark, desktop to phone. |
| Categories | Dashboards, Lists, Forms, Sidebars (in that order: the first shows on the card) |
| Tags | email, inbox, email-client, shadcn, tiptap, rich-text-editor, dashboard, react |
| Plan | Your call |
| Files | the 33 files in `registry/components/mail/` (made by `node scripts/registry.mjs`) |
| Demos | `registry/demos/`: `default` (the demo mailbox, Q4 Marketing Campaign Review open, follows the site's theme) and `your-data` (a small support inbox passed in through `data`, with `onSend` / `onReply`); each starts with `// @upfork layout=full-page` |
| Assets | 15 files in `public/`: the 14 profile photos in `public/images/avatars/` and `public/files/notification-settings.png` (the image attachment) |
| shadcn/ui | alert-dialog, avatar, button, calendar, checkbox, command, context-menu, dialog, dropdown-menu, hover-card, input, kbd, popover, resizable, scroll-area, separator, sheet, skeleton, sonner, switch, tooltip (found from the imports) |
| Packages | `@tiptap/react`, `@tiptap/starter-kit`, `@tiptap/extension-image`, `@tiptap/extensions`, `motion`, `zustand`, `cmdk`, `sonner`, `lucide-react` (found from the imports) |

Drop the ZIP (`mailroom.zip`, made with `git archive`) or the whole `mailroom` folder without `node_modules` and
`.next` on the wizard: with `registry/` there, only it is listed. Checked on 2026-10-15 with the site's importer
(component, 33 files, 2 demos full-page, 15 assets, no warnings), its preview builder (`builder/build.mjs`: both demos,
`ok`) and its install check (`builder/check.mjs`: the real shadcn CLI installs it into a fresh Next.js project and it
type-checks).

The title, URL name and summary lead with what buyers search for (email client, inbox, React, shadcn/ui, Tailwind);
the URL name stays when the title changes.

## Description

```markdown
Mailroom is the mail page your dashboard is missing: a complete, production-grade email client built on shadcn/ui. Folders and labels on the left, the conversation list in the middle, the thread on the right, in three resizable panes that remember their sizes. It takes on your theme, looks finished in light and dark, and runs from the keyboard.

## Everything a real inbox does

- **Folders and labels**: Inbox, Snoozed, Drafts, Sent, Spam, Trash and Archive with live counts; labels in five colours, a New label popover, and an icon rail when you drag the pane narrow.
- **A list that keeps up**: All / Unread, instant search with the matches highlighted, four sort orders, sticky date groups, hover quick actions, checkboxes with Shift+click ranges, a bulk bar, a right-click menu, and rows that glide away when you archive.
- **Threads**: earlier messages folded into one pill, foldable message cards, quoted text behind a toggle, attachment cards, a sender card with Copy email and New message, and a reply box that opens into Reply, Reply all or Forward with formatting, attachments and Mute this thread.
- **Compose**: a Gmail-style window docked bottom-right (expanded, minimized or full screen) with recipient chips and contact suggestions, Cc and Bcc, real rich text (TipTap: bold, italic, underline, lists, links, images), drag-and-drop attachments, autosave to Drafts, and Send with Undo. Drafts reopen right where you left off.
- **Undo everywhere**: archive, delete, spam, labels, snooze and send all come back with one click.
- **Snooze** with presets and a date picker; snoozed mail returns to the Inbox on time.
- **Keyboard first**: J and K, E, #, !, S, U, L, H, R, A, F, C, /, G I and more, with a ? cheat sheet. Shortcuts pause while you type.

## Every screen

Three panes on desktop, two on tablets, one at a time on phones, where conversations slide in, rows swipe to archive or mark read, a long press selects, and Compose opens full screen. The layout follows the component's own width, so it fits inside any dashboard shell.

## Built to ship

- One typed zustand store with pure actions and Undo snapshots; every count is derived from your data.
- Pass your own mailbox through `data` and hand outgoing mail to your API with `onSend` and `onReply`.
- Deep links (`?folder=sent&id=…`) and the Back button work when you turn on `urlState`.
- Accessible: real buttons and names, a roving tab stop through the list, visible focus, labelled fields, reduced motion, and no axe-core (WCAG 2.2 AA) issues in light or dark.
- The rich-text editor loads in the background after the page, so the inbox appears fast.

## What's included

- The `Mail` component and its parts (sidebar, list, toolbar, thread, reply box, Compose, label picker, snooze menu, shortcuts) in TypeScript
- Demo data with 14 people, real profile photos and organisation avatars, plus a second demo showing your own data
- Uses shadcn/ui's own components, installed with it

## Stack and requirements

- React 19, TypeScript, Tailwind CSS 4, shadcn/ui
- TipTap 3, motion, zustand, cmdk and sonner, installed with the component
- Works in the Next.js App Router and in Vite
```

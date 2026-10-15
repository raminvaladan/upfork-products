# Parley on UpFork

What goes into Admin → New product for Parley, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Parley — Team Chat App for React, shadcn/ui & Tailwind (Messenger UI) |
| URL name | `shadcn-chat-app-messenger-react` |
| Summary | A complete team chat for React and shadcn/ui: conversation list with tabs, threads with replies, reactions and Markdown, image lightbox, file uploads, voice notes, internal notes, @mentions, calls, contact and group details, profile and invites. Light and dark, phone to wide desktop. |
| Categories | Dashboards, Lists, Profiles, Dialogs / Modals (in that order: the first shows on the card) |
| Tags | chat, messenger, inbox, messaging, shadcn, base-ui, nextjs, tailwind |
| Plan | Your call |
| Files | the 63 files in `registry/` (made by `npm run registry`): `components/chat/` (the chat and its Base UI primitives in `components/chat/ui/`) and `lib/contacts.ts` |
| Demos | `registry/demos/`: `default` (Product Team group open, three panes), `direct-message` (Sarah Johnson), `inbox` (nothing open); each starts with `// @upfork layout=full-page` |
| Assets | 25 files from `public/` (13 profile photos, 10 image attachments, the emoji picker's 2 data files; 1.2 MB), named in the code as `/images/…` and `/emojibase/en/…` |
| Packages | `@base-ui/react`, `motion`, `zustand`, `sonner`, `frimousse`, `cmdk`, `lucide-react`, `class-variance-authority`, found from the imports |

Drop the whole `parley` folder, or `parley.zip` (made by `npm run zip`, without `node_modules`, `.next` and
`screenshots`), on the wizard: with `registry/` there, only it is listed. Checked with the site's importer (component,
63 files, 3 full-page demos, 25 assets, 392,799 of the 400,000 characters, no warnings) and its builder
(`builder/build.mjs`, all three demos, `ok`, light and dark posters).

Why the primitives ship inside the component: UpFork leaves a project's own `components/ui/*` to the buyer's shadcn,
which may be the Radix flavour with different props. Parley is written on the Base UI flavour (as the dashboard it
comes from), so `components/chat/ui/` carries those 22 primitives and works in any shadcn project. The listed copy is
indented with tabs to stay under the 400,000-character cap.

## Description

```markdown
Parley is the chat app of an admin dashboard, finished to the level of the messengers people use every day. A conversation list, the conversation and a details panel side by side on wide screens; the list, then the chat full screen on a phone.

## The conversation list

- **Tabs that count live:** All, Unread, Groups and Favourites, with Pinned always first and an Archived section at the bottom.
- **Rows that say everything:** a presence ring on every photo, group photos made from the members' faces, smart dates (time, Yesterday, weekday, date), "You:" with sent and read ticks, "Sarah is typing…", drafts, file names, bold kept in previews, pin, mute and unread badges.
- **Fast to work with:** hover actions (pin, mute, mark read), a right-click menu with mute for 1 hour, 8 hours, a week or always, search with `/`, ↑ ↓ and Enter, and Alt + ↑ ↓ to switch chats from anywhere.

## Messages

- Bubbles grouped by sender with corners that follow the run, the time tucked at the end of the last line, receipts from sending to read, sticky date chips and a "New messages" divider.
- Reply (double-click, the hover bar, R, or a long press on phones), quotes that jump to the original, reactions with who reacted, forward, pin, copy, edit and delete with "This message was deleted".
- Images in a 1–4 grid with blur placeholders and a lightbox (zoom, next and previous, download), file cards with upload progress, link previews, voice notes, code blocks with a copy button, system lines and internal notes your customers never see.
- Search inside a conversation with highlighted matches and a match count.

## The composer

Reply or Internal note (dashed, with a lock, "Add note"), Enter to send and Shift + Enter for a new line, bold, italic, strikethrough, code, links and lists with active states, an emoji picker (frequently used, recents, search, categories, skin tones), attachments by button, drag and drop or paste, @mentions in groups, suggested replies (Tab takes the first), a draft per conversation and a voice-note recorder.

## Everything around it

Contact and group details with shared media, files and links, members and roles; My profile with a photo uploader that crops to a circle, status and a custom status; invites with recipient chips and e-mail checks; new chats and new groups; a call screen; confirmations for every destructive action and Undo on every toast; a keyboard cheat sheet behind `?`.

## Built right

- shadcn/ui on Base UI, Tailwind CSS, one theme palette (no extra colours), light and dark.
- Keyboard and screen readers: labelled icon buttons, focus rings, a message log that announces new messages, no browser pop-ups.
- Reduced motion turns the animations off; touch targets grow to 40 px on phones.
- One typed store with pure actions (send, react, mute, archive, clear, block, invite, create group…) ready for your backend; the demo's typing, replies and uploads live in one file you delete.

## What's included

- The chat in TypeScript: list, conversation, composer, details, profile, invite, new chat, call, lightbox and dialogs
- Its 22 shadcn/ui primitives in the Base UI flavour, inside the component
- Demo data: 16 conversations with real photos (Unsplash), images, files, notes and reactions
- Three demos: a group open, a direct message, and the empty state

## Stack and requirements

- React 19, Next.js App Router (uses `next/image` and `next/navigation`), TypeScript
- Tailwind CSS 4 with shadcn/ui's theme variables
- `@base-ui/react`, `motion`, `zustand`, `sonner`, `frimousse`, `cmdk`, `lucide-react`
- Mount one sonner `<Toaster />` in your app, and wrap the chat in `<Suspense>` (it reads the URL: `?c=` opens a chat)
```

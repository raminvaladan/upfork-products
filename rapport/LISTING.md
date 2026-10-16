# Rapport on UpFork

What goes into Admin → New product for Rapport, and where its files come from.

| Field | Value |
| --- | --- |
| Kind | Component |
| Title | Rapport — Contacts App & CRM for React, shadcn/ui & Tailwind (Address Book UI) |
| URL name | `shadcn-contacts-app-crm-react` |
| Summary | A complete contacts manager for React and shadcn/ui: folders and labels, search with highlights, filters, list, grid and table views with an A–Z rail, contact details with activity and notes, validated forms with photo cropping, bulk actions with Undo, CSV and vCard import and export, keyboard shortcuts. Light and dark, phone to desktop. |
| Categories | Dashboards, Lists, Tables, Forms, Profiles (in that order: the first shows on the card) |
| Tags | contacts, crm, address-book, people, shadcn, base-ui, nextjs, tailwind |
| Plan | Your call |
| Files | the 48 files in `registry/` (made by `npm run registry`): `components/contacts/` (the app and its Base UI primitives in `components/contacts/ui/`) and `lib/contacts.ts` |
| Demos | `registry/demos/`: `default` (Aron Thompson open, three panes), `grid` (cards, Grace Hall open), `table` (the table); each starts with `// @upfork layout=full-page` |
| Assets | the 35 profile photos in `public/images/avatars/` (242 KB), named in the code as `/images/avatars/…` |
| Packages | `@base-ui/react`, `zustand`, `react-hook-form`, `@hookform/resolvers`, `zod`, `libphonenumber-js`, `react-easy-crop`, `motion`, `sonner`, `lucide-react`, `class-variance-authority`, found from the imports |

Drop the whole `rapport` folder, or `rapport.zip` (made by `npm run zip`, without `node_modules`, `.next` and
`screenshots`), on the wizard: with `registry/` there, only it is listed. Checked with the site's importer
(component, 48 files, 3 full-page demos, 35 assets, 279,569 of the 400,000 characters, no warnings) and its builder
(`builder/build.mjs`, `ok`; the three demos render as they do locally, light and dark).

Why the primitives ship inside the component: UpFork leaves a project's own `components/ui/*` to the buyer's shadcn,
which may be the Radix flavour with different props. Rapport is written on the Base UI flavour (as the dashboard it
comes from), so `components/contacts/ui/` carries its 23 primitives and works in any shadcn project.

## Description

```markdown
Rapport is the contacts app of an admin dashboard, finished to the level of the CRMs teams live in every day. Folders and labels, the list and a contact's details side by side on wide screens; a sheet on tablets; full screen with a back button on phones.

## Find anyone fast

- **Search that looks everywhere:** name, e-mail, phone digits ("4567" finds +1 (753) 456-7890), city, company and notes, with the match highlighted and the matching note shown under the name. Press `/` from anywhere.
- **Filters you can see:** status, labels (any or all), city, date added, has phone and favourites in one popover with a count badge, and a bar of removable chips with "12 of 25 contacts" so you always know what the list shows. The sidebar's counts follow along.
- **Sort and jump:** A–Z or Z–A, recently added, city or status; sticky letter groups with counts and an A–Z rail you can press or drag.

## Three ways to look

- **List:** photo, name, a star for favourites, a "New" badge for the last 30 days, the full e-mail, status, label chips with "+N" and the rest in a tooltip. Call, Email, Message and Favourite appear on hover; the same menu opens with a right-click.
- **Grid:** cards with the photo over a calm cover, status, labels and a Call / Email / Message row, one to four columns by width.
- **Table:** sortable columns, column visibility, comfortable or compact density, the whole width to itself.

## A contact at a glance

Call (a real `tel:` link), Email, Message and Schedule (an invite file any calendar opens, or your own Mail, Chat and Calendar apps through one prop), previous and next with `J` and `K`, and More: edit, favourite, spam, block, delete, copy e-mail or phone, export a vCard, share. Overview shows the phone formatted and the e-mail with copy buttons, city, when they were added, company and job title; Activity is a timeline of e-mails, messages, meetings, calls and labels; Notes keeps your notes (editable) and your team's.

## Forms that don't let you lose work

Edit inline in the details, add in a focused dialog. Drop or pick a photo and crop it to a circle; first and last name, e-mail checked as you go (and "already uses this email · View existing contact"), phone with a country code that formats while you type, city with suggestions, company, job title, status, labels and favourite. Save stays off until the form is valid, `Ctrl/⌘ + Enter` saves, `Esc` cancels, and you're asked before unsaved changes are thrown away.

## Work in bulk

Select with the checkbox over any photo, Shift-click a range, or press Space. "Select all" goes half-checked for part of a list, and a floating bar adds or removes labels, favourites, moves to Spam (or back), blocks or unblocks, exports and deletes, asking first with the count. Every change comes with Undo.

## Spam, Blocked and the rest

Spam and Blocked folders with their own menus and a one-click way out, labels you create, rename, recolour (from the same six hues) and delete, CSV import with a preview, column mapping and "12 new, 2 duplicates skipped", CSV and vCard export of the view or the selection, and a keyboard cheat sheet behind `?`.

## Built right

- shadcn/ui on Base UI, Tailwind CSS, shadcn's neutral palette only (labels add six dots), light and dark.
- Status never relies on colour: a solid, hollow or dashed dot with the word next to it.
- Keyboard first: rows are real buttons, arrows move, Enter opens, focus rings everywhere, labelled icon buttons, no browser pop-ups; axe finds nothing on any screen in either theme.
- Lays out by its own width, so it fits inside your dashboard; touch targets grow to 40 px on phones; reduced motion respected.
- One typed store with pure edits (create, update, remove, favourite, spam, block, labels, notes, import), `contacts`, `labels` and `onContactsChange` props for your backend, and the view kept in the URL.

## What's included

- The app in TypeScript: sidebar and label manager, toolbar and filters, list, grid and table, details with activity and notes, forms with the photo cropper, bulk bar, import dialog, shortcuts and confirmations
- Its 23 shadcn/ui primitives in the Base UI flavour, inside the component
- Demo data: 33 people (25 contacts, 4 spam, 4 blocked) with real photos (Unsplash), companies, notes and activity
- Three demos: the book with a contact open, the grid, and the table

## Stack and requirements

- React 19, TypeScript; works in Next.js (App Router) or any React app (plain `<img>` and `<a>`, no Next-only APIs)
- Tailwind CSS 4 with shadcn/ui's theme variables
- `@base-ui/react`, `zustand`, `react-hook-form`, `zod`, `libphonenumber-js`, `react-easy-crop`, `motion`, `sonner`, `lucide-react`
- Mount one sonner `<Toaster />` in your app
```

# Wisp — build plan

Built from `C:\Ramin\irinlayer\prompt\component\promptly-upgrade-prompt.md` (the prompt's "Promptly" is a third-party
template's name, so the product is **Wisp**; the name lives in `src/config/brand.ts`). One phase per commit.

| Phase | What | Done when |
| --- | --- | --- |
| 1 Foundation | Next 16 + Tailwind 4 + shadcn (Radix, RTL), the 13 presets (`scripts/themes.mjs`, contrast-checked), 20 fonts, Theme Customizer state in a cookie (no flash), next-intl with en/es/fr/de/fa/ar (cookie, `dir="rtl"`), the data model + seed + IndexedDB persistence, the streaming mock AI, the shell (sidebar, rail, sheet, header, user menu, usage meter, language menu, customizer, temporary toggle, toasts, Buy Now) | the shell runs in every preset, mode and language |
| 2 Home + Composer | aurora background + grain, the orb and its states, greeting, the unified Composer (attachments, mode chips, Style, model picker, slash commands, mentions, voice, send/stop, counter), idea cards, Prompt Library, continue row, temporary chat | a prompt from home streams into a new chat |
| 3 Conversation | virtualized messages, Markdown, Shiki code blocks, streaming + thinking + reasoning panel, research stepper + citations + sources, image results + lightbox, actions, feedback, regenerate with models, edit and branches, header (title, breadcrumb, badge, share, ⋯, export), errors, Canvas | every mode streams, stops and branches |
| 4 Dialogs | command palette with preview and actions, Archived with multi-select, Create project, Settings (6 tabs), shortcuts and the `⌘/` sheet, drag chats into projects | all keyboard shortcuts work |
| 5 Pages | `/upgrade` (billing toggle, tabs, seat slider, comparison, testimonials, trust, FAQ, phone carousel) and `/code` (terminal demo, three illustrated cards) | both pages finished in every theme |
| 6 Checks + listing | contrast, e2e, axe, 500-message performance, screenshots (Aurora light/dark + Terracotta × 4 sizes, RTL), README, LISTING.md, ZIP | everything green |

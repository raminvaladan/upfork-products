# Accessibility

- **Contrast** — every text colour is ≥ 4.5:1 on its surface and on its own tint; presets are checked in tests.
  The signal colour is a fill, never text on light backgrounds (`--signal-ink` is used for text).
- **Focus** — a 2 px ring with offset on everything interactive; skip link to the main content.
- **Status** — always icon + label; charts carry labels and accessible names; rings print their value.
- **Keyboard** — ⌘K, `g` + letter, `?`; lists move with `j`/`k`; Kanban, stop sequence and dispatch board have keyboard
  alternatives (dnd-kit keyboard sensor with announcements, arrow buttons, "Move to…" menus); the map is mirrored by the
  fleet list.
- **Live updates** — polite announcements, at most one every 10 seconds; toasts only for critical events.
- **Motion** — honours `prefers-reduced-motion` and the customizer's Reduce motion (no pulses; markers update every
  5 seconds).
- **Forms** — labels, descriptions and errors are linked; required fields say so in text; an error summary links to
  each problem.

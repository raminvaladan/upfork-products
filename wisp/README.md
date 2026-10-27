# Wisp — AI chat app template

A finished AI chat app for Next.js and shadcn/ui: a home with an animated orb, one composer for every mode, streaming
answers with reasoning, deep research with citations, image generation, code blocks with Canvas, projects, branches,
a command palette, settings, an Upgrade page and a Code page. 13 themes in light and dark, 20 fonts, six languages
including Persian and Arabic right to left. The AI is a local mock you swap for your own API in one file.

## Run it

```bash
pnpm install
pnpm dev          # http://localhost:5801
pnpm build && pnpm start   # production, http://localhost:5800
```

Node 20.9 or newer. `pnpm lint`, `pnpm typecheck` and `node scripts/themes.mjs --check` (contrast of every theme)
should all pass.

## Connect a real model

Everything the app knows about AI goes through one async generator, `respond()` in `src/lib/ai/mock.ts`:

```ts
export async function* respond(req: AiRequest, signal: AbortSignal): AsyncGenerator<StreamEvent>
```

`req` has the prompt, the mode (`reasoning`, `research`, `image` or none), the style and the model id; `signal`
aborts when the user presses Stop. Yield events as your API streams:

| Event | What the UI does |
| --- | --- |
| `{ type: "token", delta }` | appends answer text (Markdown) with the fading tail and caret |
| `{ type: "thinking", delta }` / `{ type: "thinking-done", seconds }` | fills the reasoning panel, then "Thought for 12s" |
| `{ type: "steps", steps }` / `{ type: "sources", sources }` | the research stepper and the cited sources (`[1]` in text becomes a citation) |
| `{ type: "progress", value, images }` | the image grid filling in |
| `{ type: "error", message }` | the inline error with Retry |

Replace the body with a `fetch` to your route handler (for example one that calls your provider's streaming API) and
keep the events. The runner (`src/lib/chat/runner.ts`) batches tokens, keeps one controller per answer and handles
regenerate, edit and branches; nothing else needs to change. Models shown in the picker come from
`src/config/models.ts`.

## Make it yours

| What | Where |
| --- | --- |
| Name, links, Buy Now button | `src/config/brand.ts` |
| Models in the picker | `src/config/models.ts`; each provider's mark is in `src/components/brand/provider-glyph.tsx` |
| The signed-in person, collaborators, testimonials | `src/config/people.ts` |
| Prompt Library (25 prompts) | `src/config/prompts.ts` and `messages/*.json` → `prompts` |
| Seed chats and projects | `src/lib/chat/seed.ts` |
| Themes | edit `scripts/themes.mjs`, run `node scripts/themes.mjs` (writes `src/app/themes/*.css` and `src/config/presets.ts`, checks contrast) |
| Fonts | `src/app/fonts.ts` and `src/config/fonts.ts` |
| Text in six languages | `messages/{en,es,fr,de,fa,ar}.json` (English is the fallback for any missing key) |
| Photos | `scripts/fetch-media.mjs` (credits in `public/images/CREDITS.md`) |

Chats, projects and settings live in the browser (IndexedDB through zustand `persist`, writes coalesced); temporary
chats stay in memory. To keep them on a server, replace the storage in `src/lib/chat/store.ts`.

The Theme Customizer (palette icon, top right) sets preset, light/dark/system, font, radius, layout, scale and sidebar
style; the choice is kept in a cookie and applied on the server, so pages never flash the wrong theme. The language is
a cookie too (`wisp-locale`), so URLs stay the same in every language.

## Inside

- `src/app` — routes: `/` (home), `/chat/[id]`, `/upgrade`, `/code`; the root layout reads the theme and language cookies
- `src/components/shell` — sidebar (projects, pinned, dated history, drag a chat onto a project), icon rail, phone sheet, header buttons, user menu with usage, language menu, Theme Customizer
- `src/components/composer` — the composer: attachments with drop and paste, mode chips, Style, model picker, slash commands and `@` mentions, voice input, auto-grow, character count
- `src/components/chat` — the virtualised conversation, Markdown, code blocks (Shiki in a Web Worker), reasoning, research, images and lightbox, actions and feedback, branches, header with share and export, Canvas
- `src/components/dialogs` — command palette with preview, Archived, Create project, Settings, Prompt Library, shortcuts
- `src/components/pages` — Upgrade (billing toggle, plans, seats, comparison, testimonials, FAQ) and Code
- `src/lib` — store, runner, mock AI, appearance, highlighting

## Keyboard

`⌘/Ctrl K` search and commands · `⌘/Ctrl ⇧ O` new chat · `⌘/Ctrl B` sidebar · `⌘/Ctrl ⇧ T` temporary chat ·
`⌘/Ctrl /` all shortcuts · `Esc` stops an answer · `↑` in an empty composer edits your last message.

## Checked

Every screen in Aurora light and dark and Terracotta, at 1440, 1280, 1024 and 390 px, and in Persian; axe (WCAG 2.1
AA) finds nothing on the pages or dialogs in either mode; every theme passes its contrast check; an end-to-end run
covers sending, Canvas, regenerate and versions, editing, stopping, reloading, errors, every mode, the palette,
Archived, projects, temporary chats, pricing and right-to-left.

## License

MIT: see [`LICENSE`](LICENSE). Use it, change it and sell what you build with it. Photos, fonts and media named in the LICENSE or a CREDITS file keep their own licenses.

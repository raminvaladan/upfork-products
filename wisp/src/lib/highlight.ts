/**
 * Shiki, loaded on first use with only the languages a chat needs, coloured by CSS variables so every preset
 * and mode gets its own code palette (app/globals.css maps --shiki-* to the preset's --code-* colours).
 */
import type { HighlighterCore, LanguageRegistration } from "shiki/core"

type Loader = () => Promise<{ default: LanguageRegistration[] }>

const LANGS: Record<string, Loader> = {
  ts: () => import("shiki/dist/langs/typescript.mjs"),
  tsx: () => import("shiki/dist/langs/tsx.mjs"),
  js: () => import("shiki/dist/langs/javascript.mjs"),
  jsx: () => import("shiki/dist/langs/jsx.mjs"),
  json: () => import("shiki/dist/langs/json.mjs"),
  bash: () => import("shiki/dist/langs/bash.mjs"),
  css: () => import("shiki/dist/langs/css.mjs"),
  html: () => import("shiki/dist/langs/html.mjs"),
  python: () => import("shiki/dist/langs/python.mjs"),
  diff: () => import("shiki/dist/langs/diff.mjs"),
  sql: () => import("shiki/dist/langs/sql.mjs"),
  md: () => import("shiki/dist/langs/markdown.mjs"),
}
/** The grammar names Shiki registers. */
const GRAMMAR: Record<string, string> = { ts: "typescript", js: "javascript", md: "markdown", bash: "bash" }
const ALIASES: Record<string, string> = { typescript: "ts", javascript: "js", sh: "bash", shell: "bash", shellscript: "bash", zsh: "bash", py: "python", markdown: "md", htm: "html", patch: "diff" }

export const normalizeLang = (lang: string) => {
  const l = lang.toLowerCase()
  return ALIASES[l] ?? l
}

let core: Promise<HighlighterCore> | null = null
const loaded = new Set<string>()

async function highlighter() {
  core ??= (async () => {
    const [{ createHighlighterCore, createCssVariablesTheme }, { createJavaScriptRegexEngine }] = await Promise.all([import("shiki/core"), import("shiki/engine/javascript")])
    return createHighlighterCore({
      themes: [createCssVariablesTheme({ name: "wisp", variablePrefix: "--shiki-", variableDefaults: {}, fontStyle: true })],
      langs: [],
      engine: createJavaScriptRegexEngine(),
    })
  })()
  return core
}

/** HTML for `code` (Shiki escapes it), or null when the language isn't bundled. */
export async function highlight(code: string, lang: string): Promise<string | null> {
  const id = normalizeLang(lang)
  const load = LANGS[id]
  if (!load) return null
  const h = await highlighter()
  if (!loaded.has(id)) {
    await h.loadLanguage((await load()).default)
    loaded.add(id)
  }
  const name = GRAMMAR[id] ?? id
  return h.codeToHtml(code, {
    lang: name,
    theme: "wisp",
    transformers:
      id === "diff"
        ? [
            {
              line(node, line) {
                const text = code.split("\n")[line - 1] ?? ""
                if (text.startsWith("+")) this.addClassToHast(node, "diff add")
                else if (text.startsWith("-")) this.addClassToHast(node, "diff remove")
              },
            },
          ]
        : [],
  })
}

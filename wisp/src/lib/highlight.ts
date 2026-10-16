/**
 * The page's side of code highlighting: asks the worker (lib/highlight.worker.ts) for Shiki's HTML and keeps
 * recent results. Without workers it falls back to running Shiki on the main thread.
 */

const BUNDLED = new Set(["ts", "tsx", "js", "jsx", "json", "bash", "css", "html", "python", "diff", "sql", "md"])
const ALIASES: Record<string, string> = { typescript: "ts", javascript: "js", sh: "bash", shell: "bash", shellscript: "bash", zsh: "bash", py: "python", markdown: "md", htm: "html", patch: "diff" }

export const normalizeLang = (lang: string) => {
  const l = lang.toLowerCase()
  return ALIASES[l] ?? l
}

// Long chats are virtualised, so a block mounts again every time it scrolls back into view:
// keep recent results so it never pays for highlighting twice.
const cache = new Map<string, string>()
const CACHE_MAX = 300
const keyOf = (code: string, id: string) => `${id}\u0000${code}`

/** Highlighted HTML already made for this block, if any (lets a remounted block paint coloured at once). */
export function cachedHighlight(code: string, lang: string): string | null {
  return cache.get(keyOf(code, normalizeLang(lang))) ?? null
}

let worker: Worker | null | undefined
let nextId = 0
const waiting = new Map<number, (html: string | null) => void>()

function getWorker(): Worker | null {
  if (worker !== undefined) return worker
  try {
    worker = new Worker(new URL("./highlight.worker.ts", import.meta.url), { type: "module" })
    worker.onmessage = (e: MessageEvent<{ id: number; html: string | null }>) => {
      waiting.get(e.data.id)?.(e.data.html)
      waiting.delete(e.data.id)
    }
    worker.onerror = () => {
      // The worker couldn't start (or died): finish what it held on the main thread from now on.
      worker = null
      for (const done of waiting.values()) done(null)
      waiting.clear()
    }
  } catch {
    worker = null
  }
  return worker
}

async function onMainThread(code: string, id: string) {
  const { renderHtml } = await import("./shiki")
  return renderHtml(code, id)
}

/** HTML for `code` (Shiki escapes it), or null when the language isn't bundled. */
export async function highlight(code: string, lang: string): Promise<string | null> {
  const id = normalizeLang(lang)
  if (!BUNDLED.has(id)) return null
  const key = keyOf(code, id)
  const hit = cache.get(key)
  if (hit) return hit
  const w = getWorker()
  let html = w
    ? await new Promise<string | null>((resolve) => {
        const n = ++nextId
        waiting.set(n, resolve)
        w.postMessage({ id: n, code, lang: id })
      })
    : null
  html ??= await onMainThread(code, id)
  if (html) {
    cache.set(key, html)
    if (cache.size > CACHE_MAX) cache.delete(cache.keys().next().value!)
  }
  return html
}

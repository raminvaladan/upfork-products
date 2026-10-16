/**
 * The mock AI: streams mode-aware answers as events, honours an AbortSignal (Stop) and never touches the network.
 * Swap `respond` for a call to your provider that yields the same events and the whole UI keeps working.
 */
import { GENERATIONS, type GenerationTheme } from "@/config/media"
import type { ImageResult, Mode, ResearchStep, ResponseStyle, Source } from "@/lib/chat/types"
import {
  CODE_HINT,
  IDEA_ANSWERS,
  brainstormAnswer,
  codeAnswer,
  defaultAnswer,
  quickAnswer,
  reasoningAnswer,
  reasoningSummary,
  researchReport,
  researchSources,
  sensitiveAnswer,
  summaryAnswer,
} from "./content"

export type StreamEvent =
  | { type: "thinking"; delta: string }
  | { type: "thinking-done"; seconds: number }
  | { type: "steps"; steps: ResearchStep[] }
  | { type: "sources"; sources: Source[] }
  | { type: "token"; delta: string }
  | { type: "progress"; value: number; images: ImageResult[] }
  | { type: "error"; message: string }

export interface AiRequest {
  prompt: string
  mode: Mode | null
  style: ResponseStyle
  model: string
  /** Bumps on Regenerate so the answer differs a little. */
  attempt?: number
}

const sleep = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(new DOMException("Stopped", "AbortError"))
    const t = setTimeout(resolve, ms)
    signal.addEventListener("abort", () => (clearTimeout(t), reject(new DOMException("Stopped", "AbortError"))), { once: true })
  })

/** Words with their trailing spaces, so streamed Markdown never splits a token. */
const words = (text: string) => text.match(/\S+\s*|\s+/g) ?? []

async function* stream(text: string, signal: AbortSignal, pace: number) {
  const parts = words(text)
  for (let i = 0; i < parts.length; i += 2) {
    yield { type: "token", delta: parts.slice(i, i + 2).join("") } as StreamEvent
    // Short jitter, a longer pause after a line, like a model finishing a thought.
    await sleep(pace + Math.random() * pace * 0.8 + (/\n\s*$/.test(parts[i + 1] ?? parts[i]) ? pace * 2 : 0), signal)
  }
}

const IDEAS: [RegExp, string][] = [
  [/responsive/i, "responsive"],
  [/css framework/i, "frameworks"],
  [/accessib/i, "accessibility"],
]

const THEMES: [RegExp, GenerationTheme][] = [
  [/office|desk|workspace|room|cozy|interior/i, "workspace"],
  [/product|mug|bottle|packag|studio shot|minimal/i, "product"],
  [/mountain|sunrise|landscape|valley|nature|forest/i, "mountain"],
  [/city|street|neon|futur|skyline|night/i, "city"],
]

export function imagesFor(prompt: string, attempt = 0, count = 4): ImageResult[] {
  const theme = THEMES.find(([re]) => re.test(prompt))?.[1]
  const pool = theme ? GENERATIONS.filter((g) => g.theme === theme) : GENERATIONS
  const list = pool.length ? pool : GENERATIONS
  if (!list.length) return []
  return Array.from({ length: Math.min(count, list.length) }, (_, i) => {
    const g = list[(i + attempt) % list.length]
    return { id: `${g.id}-${attempt}-${i}`, src: g.src, thumb: g.thumb, blur: g.blur, width: g.width, height: g.height, alt: g.alt, credit: g.credit }
  })
}

export async function* respond(req: AiRequest, signal: AbortSignal): AsyncGenerator<StreamEvent> {
  const prompt = req.prompt.trim()
  const slash = /^\/(image|research|code|summarize)\b/i.exec(prompt)?.[1]?.toLowerCase()
  const mode: Mode | null = slash === "image" ? "image" : slash === "research" ? "research" : req.mode
  const pace = req.style === "quick" ? 14 : 24

  await sleep(380 + Math.random() * 300, signal)

  if (/simulate (a |an )?(network )?error/i.test(prompt) || (typeof navigator !== "undefined" && navigator.onLine === false)) {
    yield { type: "error", message: "Network error: the response couldn't be completed." }
    return
  }

  if (mode === "image") {
    const images = imagesFor(prompt, req.attempt ?? 0)
    for (let v = 0.05; v < 1; v += 0.05) {
      yield { type: "progress", value: v, images }
      await sleep(140, signal)
    }
    yield { type: "progress", value: 1, images }
    yield* stream(`Here ${images.length === 1 ? "is an image" : `are ${images.length} images`} for “${prompt.replace(/^\/image\s*/i, "")}”. Pick one to download, or ask for variations.`, signal, pace)
    return
  }

  if (mode === "research") {
    const sources = researchSources(prompt)
    const steps: ResearchStep[] = [
      { label: "Searching", detail: "14 sources", done: false },
      { label: "Reading", detail: "6 sources", done: false },
      { label: "Writing report", done: false },
    ]
    for (let i = 0; i < steps.length; i++) {
      yield { type: "steps", steps: steps.map((s, j) => ({ ...s, done: j < i })) }
      if (i === 1) yield { type: "sources", sources }
      await sleep(i === 0 ? 1400 : 1100, signal)
    }
    yield { type: "steps", steps: steps.map((s) => ({ ...s, done: true })) }
    yield* stream(researchReport(prompt), signal, pace - 6)
    return
  }

  if (mode === "reasoning") {
    const started = Date.now()
    for await (const e of stream(reasoningSummary(prompt), signal, 30)) yield { type: "thinking", delta: (e as { delta: string }).delta }
    await sleep(500, signal)
    yield { type: "thinking-done", seconds: Math.max(2, Math.round((Date.now() - started) / 1000) + 8) }
    yield* stream(reasoningAnswer(prompt), signal, pace)
    return
  }

  let text: string
  const idea = IDEAS.find(([re]) => re.test(prompt))?.[1]
  if (slash === "summarize") text = summaryAnswer(prompt)
  else if (slash === "code" || CODE_HINT.test(prompt)) text = codeAnswer(prompt).text
  else if (idea && req.style === "default") text = IDEA_ANSWERS[idea]
  else if (req.style === "quick") text = quickAnswer(prompt)
  else if (req.style === "brainstorm") text = brainstormAnswer(prompt)
  else if (req.style === "sensitive") text = sensitiveAnswer(prompt)
  else text = defaultAnswer(prompt)
  if ((req.attempt ?? 0) > 0 && !slash) text = `${["Here's another take.", "Let me approach it differently.", "A second version, a little more concise."][(req.attempt ?? 1) % 3]}\n\n${text}`
  yield* stream(text, signal, pace)
}

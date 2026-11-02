/**
 * The Concierge's contract (brief §7.4). `MockAIProvider` answers from the book; a real model plugs in by implementing `AiProvider` and
 * yielding the same events, so the panel doesn't change.
 */

export type AiTour = {
  id: string
  slug: string
  title: string
  place: string
  days: number
  fromCents: number
  rating: number
  reviews: number
  photoId: string
}

export type AiBlock =
  | { kind: "text"; text: string }
  | { kind: "tours"; tours: AiTour[] }
  | { kind: "plan"; title: string; href: string; days: { day: number; title: string }[] }
  | { kind: "compare"; columns: { title: string; href: string }[]; rows: { label: string; values: string[] }[] }
  | { kind: "chips"; chips: string[] }
  | { kind: "cta"; label: string; href: string }

export type AiEvent = { type: "text"; delta: string } | { type: "block"; block: AiBlock } | { type: "done" }

export type AiTurn = { role: "user" | "assistant"; blocks: AiBlock[] }

export type AiRequest = {
  question: string
  history: AiTurn[]
  /** Ends the reply early: the Stop button, or the panel closing. */
  signal: AbortSignal
}

export interface AiProvider {
  stream(request: AiRequest): AsyncIterable<AiEvent>
}

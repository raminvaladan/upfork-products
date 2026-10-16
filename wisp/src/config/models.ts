/**
 * The model picker's list. The names are sample data for a demo: Wisp is not affiliated with any of these
 * providers, and ships generic monochrome glyphs instead of their logos (using a provider's logo is up to you and
 * their brand rules). Point `id` at your own backend's model ids.
 */
export interface ModelInfo {
  id: string
  name: string
  provider: string
  /** Which generic glyph to draw (components/brand/provider-glyph.tsx). */
  glyph: "spark" | "hex" | "orbit"
  description: string
  /** 1 (slow) – 5 (fast) */
  speed: number
  /** 1 – 5 */
  intelligence: number
  /** Tokens. */
  context: number
  badge?: "New" | "Pro"
}

export const MODELS: ModelInfo[] = [
  {
    id: "gpt-5.1",
    name: "ChatGPT 5.1",
    provider: "OpenAI",
    glyph: "spark",
    description: "Balanced for everyday writing, analysis and code.",
    speed: 4,
    intelligence: 5,
    context: 400_000,
    badge: "New",
  },
  {
    id: "claude-4",
    name: "Claude 4",
    provider: "Anthropic",
    glyph: "hex",
    description: "Careful long-form reasoning and large codebases.",
    speed: 3,
    intelligence: 5,
    context: 200_000,
    badge: "Pro",
  },
  {
    id: "gemini-2",
    name: "Gemini 2",
    provider: "Google",
    glyph: "orbit",
    description: "Fast answers with a very long context window.",
    speed: 5,
    intelligence: 4,
    context: 1_000_000,
  },
]

export const DEFAULT_MODEL = MODELS[0].id
export const modelById = (id: string) => MODELS.find((m) => m.id === id) ?? MODELS[0]

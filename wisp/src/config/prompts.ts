/** The Prompt Library: each prompt's text is in messages/<locale>.json under "prompts" (p1Title / p1, …). */
export const PROMPT_CATEGORIES = ["coding", "writing", "research", "design", "learning", "productivity"] as const
export type PromptCategory = (typeof PROMPT_CATEGORIES)[number]

export const PROMPTS: { id: string; category: PromptCategory }[] = [
  { id: "p1", category: "coding" },
  { id: "p2", category: "coding" },
  { id: "p3", category: "coding" },
  { id: "p4", category: "coding" },
  { id: "p5", category: "coding" },
  { id: "p6", category: "writing" },
  { id: "p7", category: "writing" },
  { id: "p8", category: "writing" },
  { id: "p9", category: "writing" },
  { id: "p10", category: "research" },
  { id: "p11", category: "research" },
  { id: "p12", category: "research" },
  { id: "p13", category: "research" },
  { id: "p14", category: "design" },
  { id: "p15", category: "design" },
  { id: "p16", category: "design" },
  { id: "p17", category: "design" },
  { id: "p18", category: "learning" },
  { id: "p19", category: "learning" },
  { id: "p20", category: "learning" },
  { id: "p21", category: "learning" },
  { id: "p22", category: "productivity" },
  { id: "p23", category: "productivity" },
  { id: "p24", category: "productivity" },
  { id: "p25", category: "productivity" },
]

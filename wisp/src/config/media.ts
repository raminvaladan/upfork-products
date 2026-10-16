// Written by scripts/fetch-media.mjs: the image-generation results (1600 w + 640 w WebP, blurred placeholders).
import type { ImageResult } from "@/lib/chat/types"

export type GenerationTheme = "workspace" | "product" | "mountain" | "city"

export const GENERATIONS: (ImageResult & { theme: GenerationTheme; prompt: string })[] = []

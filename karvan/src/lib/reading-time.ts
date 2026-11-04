import type { Locale } from "@/lib/i18n/locales"
import type { ArticleBlock } from "@/lib/schemas/content"

/**
 * Honest in each language: the same story isn't the same length twice, and Persian reads slower per word, because its script joins letters and the words are shorter. These are the usual figures for adults
 * reading on a screen; a gallery or a map costs a few seconds of looking and a card nothing. One function, so the index, the home, a destination page and the article can't disagree.
 */
const WORDS_PER_MINUTE: Record<Locale, number> = { en: 230, fa: 180 }
const LOOKING_SECONDS: Partial<Record<ArticleBlock["type"], number>> = { gallery: 12, map: 8 }

const countWords = (text: string) => text.trim().split(/[\s‌]+/u).filter(Boolean).length

/** The words a block puts in front of a reader, in one language. */
export function blockWords(block: ArticleBlock, locale: Locale): string {
  switch (block.type) {
    case "paragraph":
    case "heading":
    case "tip":
    case "quote":
      return block.text[locale]
    case "list":
      return block.items.map((item) => item[locale]).join(" ")
    case "gallery":
    case "map":
      return block.caption[locale]
    case "tours":
      return block.title[locale]
  }
}

export function readingMinutes(blocks: readonly ArticleBlock[], locale: Locale) {
  const words = blocks.reduce((sum, block) => sum + countWords(blockWords(block, locale)), 0)
  const looking = blocks.reduce((sum, block) => sum + (LOOKING_SECONDS[block.type] ?? 0), 0)
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE[locale] + looking / 60))
}

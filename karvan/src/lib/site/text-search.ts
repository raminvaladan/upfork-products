import { toLatinDigits } from "@/lib/digits"

/**
 * One spelling for searching, in both languages. A Persian keyboard, an Arabic one and a paste all differ on letters that a reader sees as one: ی/ي, ک/ك. A half-space may be typed as a space, or not at all, so
 * «پیش‌پرداخت», «پیش پرداخت» and «پیشپرداخت» must find one another; digits come in three scripts; and a hamza or a mark shouldn't lose a match. No imports beyond the digits, so a client takes this cheaply.
 */
export function foldText(text: string) {
  return toLatinDigits(text)
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ةۀ]/g, "ه")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    .replace(/[ـءً-ٰٟٕٔ]/g, "")
    .replace(/[‌‍‎‏ ]/g, " ")
    .toLocaleLowerCase("en")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
}

const compact = (text: string) => text.replace(/[\s-]/g, "")

export type SearchRow = { title: string; summary: string; text: string }

/** Every word must be somewhere, spaced or not. A word in the title counts more than one in the summary, and that more than the body. Returns 0 for no match. */
export function scoreRow(row: SearchRow, query: string) {
  const words = foldText(query).split(" ").filter(Boolean)
  if (words.length === 0) return 0
  const fields = [
    { text: foldText(row.title), weight: 6 },
    { text: foldText(row.summary), weight: 3 },
    { text: row.text, weight: 1 },
  ].map((field) => ({ ...field, compact: compact(field.text) }))
  let score = 0
  for (const word of words) {
    const hit = fields.find((field) => field.text.includes(word) || field.compact.includes(word))
    if (!hit) {
      // «پیش پرداخت» typed as two words against «پیشپرداخت» in the text: the whole query, closed up, may still be there.
      const whole = compact(foldText(query))
      const joined = fields.find((field) => field.compact.includes(whole))
      return joined ? joined.weight * words.length : 0
    }
    score += hit.weight
  }
  return score
}

export function searchRows<T extends SearchRow>(rows: readonly T[], query: string, limit = 12) {
  return rows
    .map((row) => ({ row, score: scoreRow(row, query) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((hit) => hit.row)
}

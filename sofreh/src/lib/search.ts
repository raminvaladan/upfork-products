/** Search helpers that work the same in English and Persian (typing «کباب» finds Koobideh Kebab). */

const persianDigits = "۰۱۲۳۴۵۶۷۸۹";
const arabicDigits = "٠١٢٣٤٥٦٧٨٩";

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[ً-ٰٟ̀-ͯ]/g, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/ة/g, "ه")
    .replace(/[‌‏‎]/g, " ")
    .replace(/[۰-۹]/g, (d) => String(persianDigits.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String(arabicDigits.indexOf(d)))
    .replace(/\s+/g, " ")
    .trim();
}

/** 0 = no match; higher is better. Every query word must match the start of a word, or anywhere for 3+ letters. */
export function matchScore(haystack: string, query: string): number {
  const q = normalize(query);
  if (!q) return 1;
  const h = normalize(haystack);
  let score = 0;
  for (const word of q.split(" ")) {
    const at = h.indexOf(word);
    if (at < 0) return 0;
    const wordStart = at === 0 || h[at - 1] === " " || h[at - 1] === "-" || h[at - 1] === "#";
    if (!wordStart && word.length < 3) return 0;
    score += wordStart ? 3 : 1;
    if (at === 0) score += 2;
  }
  return score;
}

export function rank<T>(items: T[], query: string, text: (x: T) => string, limit = 8): T[] {
  if (!normalize(query)) return items.slice(0, limit);
  return items
    .map((x) => ({ x, s: matchScore(text(x), query) }))
    .filter((r) => r.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((r) => r.x);
}

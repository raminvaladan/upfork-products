/**
 * Persian for `next/og` (LESSONS P5b). Its renderer (satori) does join Persian letters, but it measures a word as if they weren't joined
 * (Vazirmatn's "کیوتو" is 4,281 units wide shaped and 7,047 unshaped), so every joined word gets a gap after it that grows with its
 * letters; it lays words out left to right; it splits a word at a zero-width non-joiner and puts the halves in that wrong order; and it
 * draws a Latin full stop, colon or exclamation mark at a Persian word's end on the wrong side.
 *
 * So the line is built here: each letter becomes its contextual form from Unicode's presentation forms (which Vazirmatn maps), so what's
 * measured is what's drawn; the ZWNJ has done its job and goes; each word is put in visual order, since satori draws presentation forms
 * left to right; and the words are flex items in a `row-reverse` row that wraps. Guillemets are dropped: a title on a picture doesn't need them.
 */

/** isolated, final, initial, medial. Two forms for a letter that joins only to the letter before it. */
const FORMS: Record<string, number[]> = {
  "ا": [0xfe8d, 0xfe8e], "آ": [0xfe81, 0xfe82], "أ": [0xfe83, 0xfe84], "إ": [0xfe87, 0xfe88], "ؤ": [0xfe85, 0xfe86],
  "ب": [0xfe8f, 0xfe90, 0xfe91, 0xfe92], "پ": [0xfb56, 0xfb57, 0xfb58, 0xfb59], "ت": [0xfe95, 0xfe96, 0xfe97, 0xfe98],
  "ث": [0xfe99, 0xfe9a, 0xfe9b, 0xfe9c], "ج": [0xfe9d, 0xfe9e, 0xfe9f, 0xfea0], "چ": [0xfb7a, 0xfb7b, 0xfb7c, 0xfb7d],
  "ح": [0xfea1, 0xfea2, 0xfea3, 0xfea4], "خ": [0xfea5, 0xfea6, 0xfea7, 0xfea8], "د": [0xfea9, 0xfeaa], "ذ": [0xfeab, 0xfeac],
  "ر": [0xfead, 0xfeae], "ز": [0xfeaf, 0xfeb0], "ژ": [0xfb8a, 0xfb8b], "س": [0xfeb1, 0xfeb2, 0xfeb3, 0xfeb4],
  "ش": [0xfeb5, 0xfeb6, 0xfeb7, 0xfeb8], "ص": [0xfeb9, 0xfeba, 0xfebb, 0xfebc], "ض": [0xfebd, 0xfebe, 0xfebf, 0xfec0],
  "ط": [0xfec1, 0xfec2, 0xfec3, 0xfec4], "ظ": [0xfec5, 0xfec6, 0xfec7, 0xfec8], "ع": [0xfec9, 0xfeca, 0xfecb, 0xfecc],
  "غ": [0xfecd, 0xfece, 0xfecf, 0xfed0], "ف": [0xfed1, 0xfed2, 0xfed3, 0xfed4], "ق": [0xfed5, 0xfed6, 0xfed7, 0xfed8],
  "ک": [0xfb8e, 0xfb8f, 0xfb90, 0xfb91], "ك": [0xfed9, 0xfeda, 0xfedb, 0xfedc], "گ": [0xfb92, 0xfb93, 0xfb94, 0xfb95],
  "ل": [0xfedd, 0xfede, 0xfedf, 0xfee0], "م": [0xfee1, 0xfee2, 0xfee3, 0xfee4], "ن": [0xfee5, 0xfee6, 0xfee7, 0xfee8],
  "ه": [0xfee9, 0xfeea, 0xfeeb, 0xfeec], "و": [0xfeed, 0xfeee], "ی": [0xfbfc, 0xfbfd, 0xfbfe, 0xfbff], "ي": [0xfef1, 0xfef2, 0xfef3, 0xfef4],
  "ئ": [0xfe89, 0xfe8a, 0xfe8b, 0xfe8c], "ة": [0xfe93, 0xfe94],
}
/** Lam with an alef after it is one glyph: isolated and final. */
const LAM_ALEF: Record<string, [number, number]> = { "ا": [0xfefb, 0xfefc], "آ": [0xfef5, 0xfef6], "أ": [0xfef7, 0xfef8], "إ": [0xfef9, 0xfefa] }
const ZWNJ = "\u{200c}"
const HARAKAT = /[\u{64b}-\u{65f}\u{670}]/gu

const joinsAfter = (char: string | undefined) => char !== undefined && (FORMS[char]?.length ?? 0) === 4
const joinsBefore = (char: string | undefined) => char !== undefined && FORMS[char] !== undefined

/** Each letter as its contextual form, so the text needs no shaping to look joined. Anything else passes through. */
export function shapePersian(text: string): string {
  const chars = Array.from(text.replace(HARAKAT, ""))
  let out = ""
  for (let i = 0; i < chars.length; i++) {
    const char = chars[i] as string
    const forms = FORMS[char]
    if (char === ZWNJ) continue
    if (!forms) {
      out += char
      continue
    }
    const before = chars[i - 1]
    const joinedBefore = joinsAfter(before) && before !== ZWNJ
    const next = chars[i + 1]
    if (char === "ل" && next && LAM_ALEF[next]) {
      out += String.fromCodePoint(LAM_ALEF[next][joinedBefore ? 1 : 0])
      i += 1
      continue
    }
    const joinedAfter = forms.length === 4 && joinsBefore(next) && next !== ZWNJ
    const form = joinedBefore ? (joinedAfter ? 3 : 1) : joinedAfter ? 2 : 0
    out += String.fromCodePoint(forms[form] as number)
  }
  return out
}

const PERSIAN = /[\u{600}-\u{6ff}]/u
/** One Arabic-script letter or mark, or a run of anything else: digits (Persian ones included) and Latin keep their own order. */
const ARABIC_CHAR = /[\u{600}-\u{65f}\u{66a}-\u{6ef}\u{6fa}-\u{6ff}\u{fb50}-\u{feff}]|[^\u{600}-\u{65f}\u{66a}-\u{6ef}\u{6fa}-\u{6ff}\u{fb50}-\u{feff}]+/gu

/**
 * A word in visual order, for one text node: satori draws presentation forms left to right, so each Arabic-script character is reversed
 * here and a run of digits or Latin letters is kept as it is. A full stop or colon at the word's end lands on its left, where a reader
 * expects it. One text node per word: several nodes in a word lost the gap between words.
 */
export function rtlWord(word: string): string {
  const clean = word.replace(/[«»]/g, "")
  if (!PERSIAN.test(clean)) return clean
  return (shapePersian(clean).match(ARABIC_CHAR) ?? []).reverse().join("")
}

/** Words in reading order, for a `row-reverse` row of padded items that don't shrink. */
export const rtlWords = (text: string) => text.trim().split(/s+/).filter(Boolean).map(rtlWord)

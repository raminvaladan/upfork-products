/**
 * What a form must do with Persian digits: a phone keyboard in Iran types ۰۹۱۲, and a paste from a message may mix ٠١٢ and 345. Every number a visitor types goes through here before it's read, so
 * `Number("۲")` (NaN) can't turn into a validation error about a perfectly good number. No imports: a form takes this without the concierge's parser.
 */
const PERSIAN = "۰۱۲۳۴۵۶۷۸۹"
const ARABIC = "٠١٢٣٤٥٦٧٨٩"

export const toLatinDigits = (text: string) => text.replace(/[۰-۹]/g, (digit) => String(PERSIAN.indexOf(digit))).replace(/[٠-٩]/g, (digit) => String(ARABIC.indexOf(digit)))

/** A whole number as typed: any digits, with thousands separators of any kind. Null if anything else is in it. */
export function parseWhole(text: string) {
  const plain = toLatinDigits(text).replace(/[\s,٬،.'’]/g, "")
  return /^\d{1,13}$/.test(plain) ? Number(plain) : null
}

/** A phone number as typed, kept to a plus and digits: `۰۹۱۲ ۳۴۵ ۶۷۸۹` and `+98 (912) 345-6789` both read. */
export const normalizePhone = (text: string) => {
  const plain = toLatinDigits(text).replace(/[^\d+]/g, "")
  return plain.startsWith("+") ? `+${plain.slice(1).replace(/\+/g, "")}` : plain.replace(/\+/g, "")
}

/** Long enough to be a number and short enough to be one (E.164 stops at 15). */
export const isPhone = (text: string) => {
  const digits = normalizePhone(text).replace("+", "")
  return digits.length >= 7 && digits.length <= 15
}

/** One spelling of a name: Persian ی and ک, no half-spaces or direction marks, lower case. So «احمدي» finds «احمدی». */
export const normalizeName = (text: string) =>
  toLatinDigits(text)
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌‎‏]/g, " ")
    .toLocaleLowerCase("en")
    .replace(/\s+/g, " ")
    .trim()

/** Plain enough to catch a typo and never to turn someone away: anything@anything.anything, after trimming. */
/** What someone typed, read the same on any keyboard: Persian or Arabic digits are digits, and ي/ك are ی/ک. */
export const readTyped = (text: string) => toLatinDigits(text).replace(/ي/g, "ی").replace(/ك/g, "ک")

export const isEmail =(text: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toLatinDigits(text).trim())

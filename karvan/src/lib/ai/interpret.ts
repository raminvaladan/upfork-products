import { RATES } from "@/lib/currency"
import type { TravelStyle } from "@/lib/schemas/common"

/**
 * Reads a traveler's sentence, in English or Persian, into what the book can answer. No model: a real LLM replaces all of this behind
 * `AiProvider`. No `\b`: it never matches Persian (lesson P2a.6), so words are found with Unicode lookarounds.
 */

export type TripAsk = {
  places: string[]
  styles: TravelStyle[]
  /** Calendar months, 1 to 12, any of which will do. */
  months: number[]
  /** The month or season as written, when it was written in Persian. */
  monthWord: string | null
  minDays?: number
  maxDays?: number
  budgetCents?: number
  wantsPlan: boolean
  wantsCompare: boolean
  wantsDeal: boolean
}

export type PlaceWords = { slug: string; words: string[] }

const PERSIAN_DIGITS = "۰۱۲۳۴۵۶۷۸۹"
const ARABIC_DIGITS = "٠١٢٣٤٥٦٧٨٩"

/** One spelling of everything: Latin digits, Persian ی and ک, a plain space for the half-space, lower case. */
export function normalize(text: string) {
  return text
    .replace(/[۰-۹]/g, (digit) => String(PERSIAN_DIGITS.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String(ARABIC_DIGITS.indexOf(digit)))
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[‌‏‎]/g, " ")
    .replace(/[،؟!?.]/g, " ")
    .toLocaleLowerCase("en")
    .replace(/\s+/g, " ")
    .trim()
}

const word = (text: string) => new RegExp(`(?<![\\p{L}\\p{N}])${text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "u")
const hasWord = (text: string, candidates: readonly string[]) => candidates.some((candidate) => word(candidate).test(text))

const STYLE_WORDS: Record<TravelStyle, readonly string[]> = {
  adventure: ["adventure", "adventurous", "hike", "hiking", "trek", "trekking", "ماجراجویی", "کوهنوردی", "طبیعت گردی", "پیاده روی"],
  cultural: ["culture", "cultural", "history", "historic", "temples", "museums", "فرهنگ", "فرهنگی", "تاریخ", "تاریخی"],
  beach: ["beach", "beaches", "sea", "island", "islands", "ساحل", "ساحلی", "دریا", "جزیره"],
  honeymoon: ["honeymoon", "romantic", "ماه عسل", "عاشقانه"],
  wildlife: ["safari", "wildlife", "animals", "سافاری", "حیات وحش"],
  family: ["family", "kids", "children", "خانواده", "خانوادگی", "بچه", "بچه ها", "کودک"],
  wellness: ["wellness", "spa", "yoga", "retreat", "اسپا", "یوگا", "تندرستی", "آرامش"],
  luxury: ["luxury", "luxurious", "لوکس", "لاکچری"],
}

const MONTH_WORDS: [readonly string[], readonly number[]][] = [
  [["january", "jan", "ژانویه"], [1]],
  [["february", "feb", "فوریه"], [2]],
  [["march", "mar", "مارس"], [3]],
  [["april", "apr", "آوریل"], [4]],
  [["may", "مه", "می"], [5]],
  [["june", "jun", "ژوئن"], [6]],
  [["july", "jul", "ژوئیه", "جولای"], [7]],
  [["august", "aug", "اوت", "آگوست"], [8]],
  [["september", "sep", "sept", "سپتامبر"], [9]],
  [["october", "oct", "اکتبر"], [10]],
  [["november", "nov", "نوامبر"], [11]],
  [["december", "dec", "دسامبر"], [12]],
  // A Jalali month lies across two of ours.
  [["فروردین"], [3, 4]],
  [["اردیبهشت"], [4, 5]],
  [["خرداد"], [5, 6]],
  [["تیر"], [6, 7]],
  [["مرداد"], [7, 8]],
  [["شهریور"], [8, 9]],
  [["مهر"], [9, 10]],
  [["آبان"], [10, 11]],
  [["آذر"], [11, 12]],
  [["دی"], [12, 1]],
  [["بهمن"], [1, 2]],
  [["اسفند"], [2, 3]],
  [["spring", "بهار"], [3, 4, 5]],
  [["summer", "تابستان"], [6, 7, 8]],
  [["autumn", "fall", "پاییز"], [9, 10, 11]],
  [["winter", "زمستان"], [12, 1, 2]],
]

const NUMBER_WORDS: Record<string, number> = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, یک: 1, دو: 2, سه: 3, چهار: 4 }

function readDays(text: string): Pick<TripAsk, "minDays" | "maxDays"> {
  if (hasWord(text, ["weekend", "آخر هفته"])) return { minDays: 1, maxDays: 2 }
  const days = /(\d+)\s*(?:-|to|تا)?\s*(?:\d+\s*)?(?:days?|day|روزه|روز|nights?|شب)/u.exec(text)
  if (days) {
    const count = Number(days[1])
    return { minDays: Math.max(1, count - 2), maxDays: count + 2 }
  }
  const weeks = /(\d+|a|an|one|two|three|four|یک|دو|سه|چهار)\s*(?:weeks?|هفته)/u.exec(text)
  if (weeks) {
    const count = Number(weeks[1]) || NUMBER_WORDS[weeks[1] as string] || 1
    return { minDays: count * 7 - 2, maxDays: count * 7 + 2 }
  }
  return {}
}

const LIMIT_WORDS = "under|below|less than|up to|max|maximum|budget|within|زیر|کمتر از|تا|حداکثر|بودجه"

/** A budget in any currency we show, as USD cents. Needs a limit word or a currency, so "10 days" can never be read as money. */
function readBudget(text: string): number | undefined {
  const money =
    /(?:(\$|€|£)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(k|هزار|میلیون|million|m)?\s*(dollars?|usd|euros?|eur|pounds?|gbp|dirhams?|aed|lira|try|دلار|یورو|پوند|درهم|لیر|تومان|تومن)?/gu
  const limit = new RegExp(`(?:${LIMIT_WORDS})\\s*$`, "u")
  for (const match of text.matchAll(money)) {
    const [whole, sign, digits, scale, unit] = match
    if (!digits || whole.trim() === "") continue
    const before = text.slice(0, match.index).trimEnd()
    const hasCurrency = Boolean(sign || unit)
    if (!hasCurrency && !limit.test(before)) continue
    let amount = Number(digits.replace(/,/g, ""))
    if (scale === "k" || scale === "هزار") amount *= 1000
    if (scale === "میلیون" || scale === "million" || scale === "m") amount *= 1_000_000
    const currency =
      sign === "€" || unit === "eur" || unit?.startsWith("euro") || unit === "یورو"
        ? "EUR"
        : sign === "£" || unit === "gbp" || unit?.startsWith("pound") || unit === "پوند"
          ? "GBP"
          : unit === "aed" || unit?.startsWith("dirham") || unit === "درهم"
            ? "AED"
            : unit === "try" || unit === "lira" || unit === "لیر"
              ? "TRY"
              : unit === "تومان" || unit === "تومن" || (scale === "میلیون" && !unit)
                ? "IRT"
                : "USD"
    return Math.round((amount / RATES[currency]) * 100)
  }
  return undefined
}

export function interpret(question: string, places: readonly PlaceWords[]): TripAsk {
  const text = normalize(question)
  return {
    places: places.filter((place) => place.words.some((candidate) => word(normalize(candidate)).test(text))).map((place) => place.slug),
    styles: (Object.entries(STYLE_WORDS) as [TravelStyle, readonly string[]][]).filter(([, words]) => hasWord(text, words)).map(([style]) => style),
    months: [...new Set(MONTH_WORDS.filter(([words]) => hasWord(text, words)).flatMap(([, months]) => months))],
    monthWord: MONTH_WORDS.flatMap(([words]) => words).find((candidate) => /[؀-ۿ]/.test(candidate) && word(candidate).test(text)) ?? null,
    ...readDays(text),
    budgetCents: readBudget(text),
    wantsPlan: hasWord(text, ["plan", "itinerary", "day by day", "day-by-day", "برنامه", "روز به روز", "برنامه سفر"]),
    wantsCompare: hasWord(text, ["compare", "comparison", "versus", "vs", "difference", "مقایسه", "فرق", "تفاوت"]),
    wantsDeal: hasWord(text, ["deal", "deals", "discount", "offer", "offers", "cheap", "cheapest", "تخفیف", "پیشنهاد", "ارزان", "ارزون"]),
  }
}

/** True when the sentence gave the book nothing to go on. */
export const isEmptyAsk = (ask: TripAsk) =>
  ask.places.length === 0 && ask.styles.length === 0 && ask.months.length === 0 && ask.minDays === undefined && ask.budgetCents === undefined && !ask.wantsDeal && !ask.wantsPlan && !ask.wantsCompare

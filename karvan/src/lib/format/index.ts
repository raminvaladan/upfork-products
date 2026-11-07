import { diffDays, OPERATOR_TIME_ZONE, toUtcMs, type ISODate, type ISOInstant } from "@/lib/clock"
import { formatNumber, formatRelative, pluralCategory } from "@/lib/i18n/format"
import { intlTag, type Locale } from "@/lib/i18n/locales"
import type { LocalizedText } from "@/lib/schemas/common"

/**
 * Formatting for the book's dates, durations and counts, on top of src/lib/i18n/format.ts (brief §13). Numbers in `fa` come out
 * in Persian digits, dates in the Jalali calendar.
 *
 * Hydration: `i18n/format.ts`'s `formatDate` reads the machine's time zone, so the same moment can print differently on the
 * server and in Tehran. Everything here pins it: a calendar day is formatted in UTC, an instant in the operator's zone. Use
 * these for anything from the book.
 */

export { formatNumber, formatRelative, pluralCategory }

export const t = (text: LocalizedText, locale: Locale) => text[locale]

type DayStyle = "short" | "medium" | "long" | "weekday" | "dayMonth" | "monthYear" | "year"

const DAY_FORMATS: Record<DayStyle, Intl.DateTimeFormatOptions> = {
  short: { dateStyle: "short" },
  medium: { dateStyle: "medium" },
  long: { dateStyle: "long" },
  weekday: { weekday: "long", day: "numeric", month: "long" },
  dayMonth: { day: "numeric", month: "short" },
  monthYear: { month: "long", year: "numeric" },
  year: { year: "numeric" },
}

/** Building a formatter costs about 90 µs, and a table of a thousand rows asks a thousand times. */
const formatters = new Map<string, Intl.DateTimeFormat>()

function dateFormat(tag: string, options: Intl.DateTimeFormatOptions) {
  const key = tag + JSON.stringify(options)
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(tag, options)
    formatters.set(key, formatter)
  }
  return formatter
}

const dayFormat = (locale: Locale, style: DayStyle) => dateFormat(intlTag(locale), { ...DAY_FORMATS[style], timeZone: "UTC" })

/** A year in the reader's calendar: 2017 and, in Persian, ۱۳۹۶. Read at midsummer, so the one Gregorian year maps to one Jalali year. */
export const formatYear = (locale: Locale, year: number) => dayFormat(locale, "year").format(Date.UTC(year, 6, 1))

/** A calendar day from the book. */
export const formatDay = (locale: Locale, day: ISODate, style: DayStyle = "medium") => dayFormat(locale, style).format(toUtcMs(day))

/** "Nov 12 – 18, 2026", "۲۱ تا ۲۷ آبان ۱۴۰۵". */
export const formatDayRange = (locale: Locale, from: ISODate, to: ISODate, style: DayStyle = "medium") =>
  // Node's ICU puts thin spaces around the dash and Chrome's doesn't: left alone, every date range is a hydration error (docs/LESSONS.md, P4b).
  dayFormat(locale, style).formatRange(toUtcMs(from), toUtcMs(to)).replace(/[\u2009\u202f]/g, " ")

/** A moment from the book, in the operator's zone, so server and browser print the same words. */
export const formatInstant = (locale: Locale, instant: ISOInstant, options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) =>
  dateFormat(intlTag(locale), { ...options, timeZone: OPERATOR_TIME_ZONE }).format(new Date(instant))

/** "Tomorrow", "in 23 days", "3 days ago", measured in whole days from `today` (useToday() in a component). */
export const formatRelativeDay = (locale: Locale, day: ISODate, today: ISODate) => formatRelative(locale, diffDays(today, day), "day")

/** "5 minutes ago", "yesterday". Client pages only: it needs a real now (useNow()). */
export function formatTimeAgo(locale: Locale, instant: ISOInstant, now: number) {
  const seconds = Math.round((new Date(instant).getTime() - now) / 1000)
  const abs = Math.abs(seconds)
  // `useNow()` ticks once a minute, so something stamped a moment ago can be up to a minute ahead of it: within a minute either side is
  // "now", never "in 21 seconds" (LESSONS P6b.15).
  if (abs < 60) return formatRelative(locale, 0, "second")
  if (abs < 3_600) return formatRelative(locale, Math.round(seconds / 60), "minute")
  if (abs < 86_400) return formatRelative(locale, Math.round(seconds / 3_600), "hour")
  if (abs < 2_592_000) return formatRelative(locale, Math.round(seconds / 86_400), "day")
  if (abs < 31_536_000) return formatRelative(locale, Math.round(seconds / 2_592_000), "month")
  return formatRelative(locale, Math.round(seconds / 31_536_000), "year")
}

/** A month of the Gregorian year by number, in the locale's script: the book's best months are Gregorian (1 is January). */
export const monthName = (locale: Locale, month: number, width: "long" | "short" = "long") =>
  dateFormat(locale === "fa" ? "fa-IR-u-nu-arabext-ca-gregory" : intlTag(locale), { month: width, timeZone: "UTC" }).format(Date.UTC(2026, month - 1, 15))

/**
 * A best-month chip: short in English, and in Persian the Jalali month that covers most of this Gregorian one, because «مارس» on a Persian page reads as a foreign calendar and the
 * Jalali months have no short form. March is mostly اسفند, and a run still reads right: «اسفند–اردیبهشت».
 */
export const bestMonthName = (locale: Locale, month: number) =>
  locale === "fa" ? dateFormat("fa-IR-u-nu-arabext-ca-persian", { month: "long", timeZone: "UTC" }).format(Date.UTC(2026, month - 1, 15)) : monthName(locale, month, "short")

/**
 * The year's Gregorian months in reading order: January first in English, and in Persian from April, the month called فروردین there, because that's where a Persian year starts. The chart and every month picker read this one list,
 * so a column and a chip called «مهر» always mean the same month's numbers (October, which Mehr covers most of).
 */
export const monthOrder = (locale: Locale) => (locale === "fa" ? [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])

/** "7 days", "۷ روز". */
export const formatDays = (locale: Locale, days: number) =>
  new Intl.NumberFormat(intlTag(locale), { style: "unit", unit: "day", unitDisplay: "long" }).format(days)

/** "6 nights", "۶ شب". Persian keeps the noun singular after a number. */
export const formatNights = (locale: Locale, nights: number) => {
  const count = formatNumber(locale, nights)
  if (locale === "fa") return `${count} شب`
  return `${count} ${nights === 1 ? "night" : "nights"}`
}

export const formatPercent = (locale: Locale, ratio: number, maximumFractionDigits = 0) =>
  formatNumber(locale, ratio, { style: "percent", maximumFractionDigits })

/** "1.2K", "۱٫۲ هزار". */
export const formatCompact = (locale: Locale, value: number) => formatNumber(locale, value, { notation: "compact", maximumFractionDigits: 1 })

/** One decimal, for a rating: "4.8", "۴٫۸". */
export const formatRating = (locale: Locale, rating: number) => formatNumber(locale, rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 })

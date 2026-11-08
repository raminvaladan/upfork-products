import { addDays, toUtcMs, weekdayOf, type ISODate } from "@/lib/clock"
import type { Locale } from "@/lib/i18n/locales"

/**
 * Days for the console's calendars (P7b): a Gregorian month in English, a Jalali month in Persian, weeks from Monday in English and from
 * Saturday in Persian. Days are the demo's ISO days throughout and never the machine's clock or zone (LESSONS P2a.12, P3.22); formatters are
 * made once (LESSONS P2a.2: one per call froze a dashboard).
 */

const jalaliParts = new Intl.DateTimeFormat("en-u-ca-persian-nu-latn", { timeZone: "UTC", year: "numeric", month: "numeric", day: "numeric" })
const cache = new Map<ISODate, { year: number; month: number; day: number }>()

/** The Jalali year, month and day of an ISO day. */
export function jalaliOf(day: ISODate) {
  let parts = cache.get(day)
  if (!parts) {
    const found = Object.fromEntries(jalaliParts.formatToParts(toUtcMs(day)).map((part) => [part.type, part.value]))
    parts = { year: Number(found.year), month: Number(found.month), day: Number(found.day) }
    cache.set(day, parts)
  }
  return parts
}

/** The day of the month in the reader's calendar. */
export const dayOfMonth = (day: ISODate, locale: Locale) => (locale === "fa" ? jalaliOf(day).day : Number(day.slice(8, 10)))

/** The first and last day of the reader's month that holds `day`. */
export function monthBounds(day: ISODate, locale: Locale): { first: ISODate; last: ISODate } {
  if (locale !== "fa") {
    const first = `${day.slice(0, 7)}-01`
    const next = Number(day.slice(5, 7)) === 12 ? `${Number(day.slice(0, 4)) + 1}-01-01` : `${day.slice(0, 5)}${String(Number(day.slice(5, 7)) + 1).padStart(2, "0")}-01`
    return { first, last: addDays(next, -1) }
  }
  const first = addDays(day, 1 - jalaliOf(day).day)
  let last = addDays(first, 28)
  while (jalaliOf(addDays(last, 1)).day !== 1) last = addDays(last, 1)
  return { first, last }
}

/** The week's first day: Monday in English, Saturday in Persian. */
export const weekStartOf = (day: ISODate, locale: Locale) => addDays(day, -((weekdayOf(day) - (locale === "fa" ? 6 : 1) + 7) % 7))

export const daysFrom = (first: ISODate, count: number) => Array.from({ length: count }, (_, index) => addDays(first, index))

/** A month as weeks: whole weeks around the reader's month, so the grid starts on its week's first day. */
export function monthWeeks(day: ISODate, locale: Locale) {
  const { first, last } = monthBounds(day, locale)
  const start = weekStartOf(first, locale)
  const weeks: ISODate[][] = []
  for (let week = start; week <= last; week = addDays(week, 7)) weeks.push(daysFrom(week, 7))
  return { first, last, weeks }
}

/** The month after or before, in the reader's calendar. */
export function shiftMonth(day: ISODate, locale: Locale, by: 1 | -1) {
  const { first, last } = monthBounds(day, locale)
  return by === 1 ? addDays(last, 1) : monthBounds(addDays(first, -1), locale).first
}

const monthLabels = new Map<Locale, Intl.DateTimeFormat>()
/** "November 2026", «آبان ۱۴۰۵». */
export function monthLabel(day: ISODate, locale: Locale) {
  let format = monthLabels.get(locale)
  if (!format) {
    format = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR-u-nu-arabext-ca-persian" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    monthLabels.set(locale, format)
  }
  return format.format(toUtcMs(day))
}

const weekdayLabels = new Map<Locale, Intl.DateTimeFormat>()
export function weekdayLabel(day: ISODate, locale: Locale) {
  let format = weekdayLabels.get(locale)
  if (!format) {
    format = new Intl.DateTimeFormat(locale === "fa" ? "fa-IR" : "en-GB", { weekday: "short", timeZone: "UTC" })
    weekdayLabels.set(locale, format)
  }
  return format.format(toUtcMs(day))
}

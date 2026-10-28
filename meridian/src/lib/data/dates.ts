import { today } from "@/lib/data/clock"
import { formatDefaults } from "@/lib/format"

/**
 * Calendar days for the data layer. Every record date is an ISO day ("2026-10-28") counted from the app clock's day in
 * the workspace time zone (§13: no hard-coded years). format.ts shows these as calendar days, never shifted by a zone.
 */

export type ISODay = string

const DAY_MS = 86_400_000

const toDay = (utc: number): ISODay => new Date(utc).toISOString().slice(0, 10)
const toUtc = (day: ISODay) => Date.parse(`${day}T00:00:00Z`)

/** The calendar day `now` falls on in the workspace time zone. */
export function workspaceDay(now: Date = today()): ISODay {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: formatDefaults.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now)
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
  return toDay(Date.UTC(get("year"), get("month") - 1, get("day")))
}

export const addDays = (day: ISODay, days: number): ISODay => toDay(toUtc(day) + days * DAY_MS)

/** Whole days from `b` to `a` (positive when `a` is later). */
export const diffDays = (a: ISODay, b: ISODay) => Math.round((toUtc(a) - toUtc(b)) / DAY_MS)

export const parts = (day: ISODay) => {
  const date = new Date(toUtc(day))
  return { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate(), weekday: date.getUTCDay() }
}

export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month + 1, 0)).getUTCDate()

/** The same day of the month `months` away, clamped to that month's length (Jan 31 + 1 month = Feb 28). */
export function addMonths(day: ISODay, months: number): ISODay {
  const { year, month, day: date } = parts(day)
  const target = new Date(Date.UTC(year, month + months, 1))
  const clamped = Math.min(date, daysInMonth(target.getUTCFullYear(), target.getUTCMonth()))
  return toDay(Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), clamped))
}

export const startOfMonth = (day: ISODay): ISODay => `${day.slice(0, 7)}-01`
export const endOfMonth = (day: ISODay): ISODay => {
  const { year, month } = parts(day)
  return toDay(Date.UTC(year, month, daysInMonth(year, month)))
}

/** "2026-10": the month a day belongs to. */
export const monthKey = (day: ISODay) => day.slice(0, 7)

/** A day of `monthStart`'s month, clamped (day 31 in September is the 30th). */
export function dayInMonth(monthStart: ISODay, dayOfMonth: number): ISODay {
  const { year, month } = parts(monthStart)
  return toDay(Date.UTC(year, month, Math.min(dayOfMonth, daysInMonth(year, month))))
}

/** The months from `count − 1` months ago up to `day`'s month, oldest first, as month starts. */
export function lastMonths(day: ISODay, count: number): ISODay[] {
  const start = startOfMonth(day)
  return Array.from({ length: count }, (_, index) => addMonths(start, index - count + 1))
}

/** A local-midnight Date (what date-fns, react-day-picker and lib/period.ts use) as an ISO day. */
export const isoFromLocal = (date: Date): ISODay =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`

/** An ISO day as a local-midnight Date. */
export function localFromIso(day: ISODay): Date {
  const { year, month, day: date } = parts(day)
  return new Date(year, month, date)
}

export type DayRange = { from: ISODay; to: ISODay }

/** A range from lib/period.ts (local-midnight Dates) as ISO days. */
export const dayRange = (range: { from: Date; to: Date }): DayRange => ({
  from: isoFromLocal(range.from),
  to: isoFromLocal(range.to),
})

export const inRange = (day: ISODay, range: DayRange) => day >= range.from && day <= range.to

/**
 * The range a change is measured against ("vs last month"):
 * - within one calendar month (this month so far, or a whole month): the whole previous month — the brief's "this
 *   month vs last month" (income $34,600 vs September's $30,838 is +12.2%);
 * - whole months: the same number of whole months before;
 * - year to date: the same days last year;
 * - other ranges starting on the 1st (quarter to date, last 12 months): shifted back by the months they span;
 * - anything else: the same number of days just before.
 */
export function previousRange(range: DayRange): DayRange {
  const from = parts(range.from)
  const to = parts(range.to)
  if (from.day === 1) {
    if (monthKey(range.from) === monthKey(range.to)) {
      const previous = addMonths(range.from, -1)
      return { from: previous, to: endOfMonth(previous) }
    }
    const months = (to.year - from.year) * 12 + (to.month - from.month) + 1
    if (range.to === endOfMonth(range.to)) return { from: addMonths(range.from, -months), to: addDays(range.from, -1) }
    if (from.month === 0) return { from: addMonths(range.from, -12), to: addMonths(range.to, -12) }
    return { from: addMonths(range.from, -months), to: addMonths(range.to, -months) }
  }
  const length = diffDays(range.to, range.from) + 1
  return { from: addDays(range.from, -length), to: addDays(range.from, -1) }
}

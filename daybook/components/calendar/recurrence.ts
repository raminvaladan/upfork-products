/**
 * Repeating events without a library: daily, weekly on chosen days, monthly / yearly on a date or on the nth
 * weekday, ending never, on a date or after a count. A series expands only over the range a view shows.
 */
import { addDays, addMonths, addWeeks, addYears, differenceInCalendarDays, getDay, startOfMonth, startOfWeek } from "date-fns"
import { dateKey, monthDayYear, monthName, parseDateKey, weekdayLong } from "./format"
import type { Recurrence, Weekday } from "./types"

const ORDINAL = ["", "first", "second", "third", "fourth", "fifth"]
const ORD_SHORT = ["", "1st", "2nd", "3rd", "4th", "5th"]

/** The nth (1–5, or -1 for the last) given weekday of a month, or null when the month has none. */
export function nthWeekday(monthStart: Date, weekday: number, nth: number): Date | null {
  if (nth === -1) {
    const last = addDays(addMonths(monthStart, 1), -1)
    return addDays(last, -((getDay(last) - weekday + 7) % 7))
  }
  const first = addDays(monthStart, (weekday - getDay(monthStart) + 7) % 7)
  const d = addDays(first, (nth - 1) * 7)
  return d.getMonth() === monthStart.getMonth() ? d : null
}

/** Which weekday of its month a date is: 1–4, or -1 when it is the last (the 5th). */
export function nthOf(d: Date) {
  const n = Math.ceil(d.getDate() / 7)
  return n >= 5 ? -1 : n
}

const ordinal = (nth: number, short = false) => (nth === -1 ? "last" : (short ? ORD_SHORT : ORDINAL)[nth])

function* walk(rule: Recurrence, start: Date): Generator<Date> {
  const every = Math.max(1, rule.interval || 1)
  for (let k = 0; k < 20000; k++) {
    switch (rule.freq) {
      case "daily":
        yield addDays(start, k * every)
        break
      case "weekly": {
        const days = rule.byWeekday?.length ? [...rule.byWeekday].sort() : [getDay(start) as Weekday]
        const base = addWeeks(startOfWeek(start), k * every)
        for (const wd of days) {
          const d = addDays(base, wd)
          if (d >= start) yield d
        }
        break
      }
      case "monthly":
      case "yearly": {
        const month = rule.freq === "monthly" ? addMonths(startOfMonth(start), k * every) : addYears(startOfMonth(start), k * every)
        if (rule.nth) {
          const d = nthWeekday(month, getDay(start), rule.nth)
          if (d && d >= start) yield d
        } else {
          const d = new Date(month.getFullYear(), month.getMonth(), start.getDate())
          if (d.getMonth() === month.getMonth() && d >= start) yield d
        }
        break
      }
    }
  }
}

/**
 * The dates (YYYY-MM-DD) a series starts on from `first` (its first date) up to `to`, keeping those on or after
 * `from` and not taken out by `exdates`.
 */
export function seriesDates(rule: Recurrence, first: string, from: string, to: string, exdates: string[] = []): string[] {
  const start = parseDateKey(first)
  const out: string[] = []
  const skip = new Set(exdates)
  let n = 0
  for (const d of walk(rule, start)) {
    const key = dateKey(d)
    if (key > to || (rule.until && key > rule.until)) break
    n++
    if (rule.count && n > rule.count) break
    if (key >= from && !skip.has(key)) out.push(key)
  }
  return out
}

/** How many dates of the series come before `date` (to carry a count over when a series is split). */
export function countBefore(rule: Recurrence, first: string, date: string) {
  return seriesDates({ ...rule, count: undefined, until: undefined }, first, first, dateKey(addDays(parseDateKey(date), -1))).length
}

const WEEKDAYS = [1, 2, 3, 4, 5]
export const isWeekdays = (r: Recurrence) =>
  r.freq === "weekly" && (r.interval || 1) === 1 && r.byWeekday?.length === 5 && WEEKDAYS.every((d) => r.byWeekday!.includes(d as Weekday))

/** "Weekly on Thursday", "Every weekday", "Monthly on the 3rd Thursday", "Every 2 weeks on Mon, Wed, until Dec 1, 2026". */
export function describe(rule: Recurrence, start: Date) {
  const every = Math.max(1, rule.interval || 1)
  const days = (rule.byWeekday?.length ? [...rule.byWeekday].sort() : [getDay(start)]).map((d) => weekdayLong(addDays(startOfWeek(start), d)))
  let text: string
  if (isWeekdays(rule)) text = "Every weekday"
  else if (rule.freq === "daily") text = every === 1 ? "Daily" : `Every ${every} days`
  else if (rule.freq === "weekly") {
    const list = days.length > 2 ? days.map((d) => d.slice(0, 3)).join(", ") : days.join(" and ")
    text = every === 1 ? `Weekly on ${list}` : `Every ${every} weeks on ${list}`
  } else if (rule.freq === "monthly") {
    const on = rule.nth ? `the ${ordinal(rule.nth, true)} ${weekdayLong(start)}` : `day ${start.getDate()}`
    text = every === 1 ? `Monthly on ${on}` : `Every ${every} months on ${on}`
  } else {
    const on = rule.nth ? `the ${ordinal(rule.nth, true)} ${weekdayLong(start)} of ${monthName(start)}` : `${monthName(start)} ${start.getDate()}`
    text = every === 1 ? `Annually on ${on}` : `Every ${every} years on ${on}`
  }
  if (rule.until) text += `, until ${monthDayYear(parseDateKey(rule.until))}`
  else if (rule.count) text += `, ${rule.count} times`
  return text
}

export type RepeatPreset = "none" | "daily" | "weekly" | "monthly" | "weekdays" | "yearly" | "custom"

/** The Repeat menu for an event starting on `start`. */
export function presets(start: Date): { id: RepeatPreset; label: string; rule: Recurrence | null }[] {
  const nth = nthOf(start)
  const wd = getDay(start) as Weekday
  return [
    { id: "none", label: "Does not repeat", rule: null },
    { id: "daily", label: "Daily", rule: { freq: "daily", interval: 1 } },
    { id: "weekly", label: `Weekly on ${weekdayLong(start)}`, rule: { freq: "weekly", interval: 1, byWeekday: [wd] } },
    { id: "monthly", label: `Monthly on the ${ordinal(nth, true)} ${weekdayLong(start)}`, rule: { freq: "monthly", interval: 1, nth } },
    { id: "weekdays", label: "Every weekday (Monday to Friday)", rule: { freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] } },
    { id: "yearly", label: `Annually on ${monthName(start)} ${start.getDate()}`, rule: { freq: "yearly", interval: 1 } },
    { id: "custom", label: "Custom…", rule: null },
  ]
}

/** Which menu entry a rule is, or "custom". */
export function presetOf(rule: Recurrence | undefined, start: Date): RepeatPreset {
  if (!rule) return "none"
  if (rule.until || rule.count || (rule.interval || 1) !== 1) return "custom"
  if (isWeekdays(rule)) return "weekdays"
  if (rule.freq === "daily") return "daily"
  if (rule.freq === "weekly") return rule.byWeekday?.length === 1 && rule.byWeekday[0] === getDay(start) ? "weekly" : "custom"
  if (rule.freq === "monthly") return rule.nth === nthOf(start) ? "monthly" : "custom"
  return rule.nth ? "custom" : "yearly"
}

/**
 * A rule moved with its event to a new first date: weekly days shift by the same number of days, a monthly nth
 * follows the new date.
 */
export function moveRule(rule: Recurrence, from: Date, to: Date): Recurrence {
  const days = differenceInCalendarDays(to, from)
  const next = { ...rule }
  if (rule.freq === "weekly" && rule.byWeekday?.length && days % 7 !== 0)
    next.byWeekday = rule.byWeekday.map((d) => ((((d + days) % 7) + 7) % 7) as Weekday)
  if ((rule.freq === "monthly" || rule.freq === "yearly") && rule.nth) next.nth = nthOf(to)
  return next
}

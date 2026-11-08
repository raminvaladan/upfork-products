import { addDays, diffDays, weekdayOf, type ISODate } from "@/lib/clock"

/**
 * A recurrence rule for bulk-creating departures (§10.5: "every Monday, April to October"): weekdays, a first and a last day, and every
 * one, two, three or four weeks counted from the week of the first day. Days only, never a clock: the demo's days (P2a.12). No imports with
 * weight, so the preview runs on the dialog before the book loads.
 */
export type RecurrenceRule = { weekdays: readonly number[]; from: ISODate; to: ISODate; every: 1 | 2 | 3 | 4 }

/** At most this many dates in one rule: a year of every day would be a mistake, not a schedule. */
export const MAX_RECURRENCE_DATES = 120

export function recurrenceDates(rule: RecurrenceRule): ISODate[] {
  if (rule.to < rule.from || rule.weekdays.length === 0) return []
  // Weeks counted from the Sunday on or before the first day, so "every two weeks" keeps its rhythm across weekdays.
  const weekStart = addDays(rule.from, -weekdayOf(rule.from))
  const out: ISODate[] = []
  for (let day = rule.from; day <= rule.to && out.length < MAX_RECURRENCE_DATES; day = addDays(day, 1)) {
    const week = Math.floor(diffDays(weekStart, day) / 7)
    if (week % rule.every === 0 && rule.weekdays.includes(weekdayOf(day))) out.push(day)
  }
  return out
}

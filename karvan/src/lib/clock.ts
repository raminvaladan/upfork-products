/**
 * The one source of "today" (docs/DECISIONS.md, P2a.1). The whole product measures time from `demoToday()`:
 *
 *   - It is a calendar day ("2026-11-02"), never a Date, so it can't drift by a time zone between server and browser.
 *   - It is the operator's day, in `OPERATOR_TIME_ZONE`, whatever zone the server or the visitor sits in.
 *   - NEXT_PUBLIC_DEMO_TODAY=2026-11-02 freezes it, for stable screenshots and tests.
 *
 * ESLint fails on `new Date()` and `Date.now()` anywhere else in src/. In a component use `useToday()` from
 * src/lib/clock-react.tsx, which gives the server's day during hydration and the browser's right after.
 *
 * Everything below is whole-day arithmetic on UTC, so no local time zone can reach the result. No imports, so server
 * and client can both take this file without paying for anything.
 */

/** A calendar day, "YYYY-MM-DD". Sorts correctly as a string. */
export type ISODate = string
/** A moment, "YYYY-MM-DDTHH:mm:ss.sssZ". Sorts correctly as a string. */
export type ISOInstant = string

/** The operator sits in Istanbul (brief §10.1), which is also within half an hour of Iran's clock. */
export const OPERATOR_TIME_ZONE = "Europe/Istanbul"
/**
 * Türkiye has kept UTC+3 all year since 2016, so the day of a moment is plain arithmetic. An Intl formatter per call cost 92 µs,
 * and the dashboard asks thousands of times: 3.9 s of frozen main thread (docs/LESSONS.md, P2a). If you move the operator
 * somewhere with daylight saving, this and the zone above change together.
 */
const OPERATOR_OFFSET_MS = 3 * 3_600_000

const DAY_MS = 86_400_000
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

/**
 * The moment, for stamping records a visitor creates. Not for anything rendered during hydration. With today frozen it's that day at
 * this time: a booking made on a frozen day must land on that day, or the demo's own numbers lose it (docs/LESSONS.md, P3.22).
 */
export function nowInstant(): ISOInstant {
  const now = new Date()
  const fixed = process.env.NEXT_PUBLIC_DEMO_TODAY
  if (!fixed || !DATE_PATTERN.test(fixed)) return now.toISOString()
  // On the operator's wall clock, since that's whose day the books count in: a plain UTC time after 21:00 would land on the next day.
  const wallClock = new Date(now.getTime() + OPERATOR_OFFSET_MS).toISOString().slice(10)
  return new Date(Date.parse(`${fixed}${wallClock}`) - OPERATOR_OFFSET_MS).toISOString()
}

/** The moment as a number, for what is measured in real seconds: a hold's end, a window's end. Not for anything rendered during hydration. */
export const nowMs = () => Date.now()

/** The calendar day of a moment in the operator's zone. */
export const operatorDayOf = (moment: Date): ISODate => new Date(moment.getTime() + OPERATOR_OFFSET_MS).toISOString().slice(0, 10)

/** The demo's today. The only function that decides it. */
export function demoToday(): ISODate {
  const fixed = process.env.NEXT_PUBLIC_DEMO_TODAY
  if (fixed && DATE_PATTERN.test(fixed)) return fixed
  return operatorDayOf(new Date())
}

export const isISODate = (value: unknown): value is ISODate => typeof value === "string" && DATE_PATTERN.test(value)

/** Milliseconds at UTC midnight of a calendar day. */
export const toUtcMs = (day: ISODate) => Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)))

export const fromUtcMs = (ms: number): ISODate => new Date(ms).toISOString().slice(0, 10)

export const addDays = (day: ISODate, days: number): ISODate => fromUtcMs(toUtcMs(day) + days * DAY_MS)

/** Whole days from `from` to `to`: positive when `to` is later. */
export const diffDays = (from: ISODate, to: ISODate) => Math.round((toUtcMs(to) - toUtcMs(from)) / DAY_MS)

/** 1 (January) to 12. */
export const monthOf = (day: ISODate) => Number(day.slice(5, 7))
export const yearOf = (day: ISODate) => Number(day.slice(0, 4))
/** 0 (Sunday) to 6. */
export const weekdayOf = (day: ISODate) => new Date(toUtcMs(day)).getUTCDay()
export const monthKeyOf = (day: ISODate) => day.slice(0, 7)

/** The same day-of-month `months` later, or the month's last day when it has fewer days. */
export function addMonths(day: ISODate, months: number): ISODate {
  const year = yearOf(day)
  const monthIndex = monthOf(day) - 1 + months
  const target = new Date(Date.UTC(year, monthIndex, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(Number(day.slice(8, 10)), lastDay))
  return target.toISOString().slice(0, 10)
}

/** A moment on a calendar day, at the operator's local time, so it can't slip onto the next date: `instantOn(day, 23)` is still `day`. */
export const instantOn = (day: ISODate, hour = 12, minute = 0): ISOInstant =>
  new Date(toUtcMs(day) + hour * 3_600_000 + minute * 60_000 - OPERATOR_OFFSET_MS).toISOString()

/** The calendar day a stored instant belongs to, in the operator's zone. */
export const dayOfInstant = (instant: ISOInstant): ISODate => operatorDayOf(new Date(instant))

/**
 * Every date and time the calendar shows goes through here, so the month chips, the time grid, the agenda, the
 * dialogs and the tooltips all agree, and all follow the 12h / 24h setting.
 */
import { addDays, differenceInCalendarDays, isSameDay, isSameMonth, isSameYear, subMilliseconds } from "date-fns"
import type { Occurrence } from "./types"

const cache = new Map<string, Intl.DateTimeFormat>()
function fmt(opts: Intl.DateTimeFormatOptions) {
  const key = JSON.stringify(opts)
  let f = cache.get(key)
  if (!f) cache.set(key, (f = new Intl.DateTimeFormat("en-US", opts)))
  return f
}

/** "10:00 AM" / "14:30". */
export function time(d: Date, hour12: boolean) {
  if (!hour12) return `${pad(d.getHours())}:${pad(d.getMinutes())}`
  return `${d.getHours() % 12 || 12}:${pad(d.getMinutes())} ${d.getHours() < 12 ? "AM" : "PM"}`
}

/** Chip times: "10am", "2:30pm" / "10:00", "14:30". */
export function timeShort(d: Date, hour12: boolean) {
  if (!hour12) return time(d, false)
  const h = d.getHours() % 12 || 12
  return `${h}${d.getMinutes() ? `:${pad(d.getMinutes())}` : ""}${d.getHours() < 12 ? "am" : "pm"}`
}

/** "10:00 – 11:30 AM", "11:30 AM – 1:00 PM" / "10:00 – 11:30". */
export function timeRange(a: Date, b: Date, hour12: boolean) {
  if (!hour12) return `${time(a, false)} – ${time(b, false)}`
  const sameHalf = a.getHours() < 12 === b.getHours() < 12 && isSameDay(a, b)
  return sameHalf ? `${time(a, true).slice(0, -3)} – ${time(b, true)}` : `${time(a, true)} – ${time(b, true)}`
}

/** The gutter: "1 AM", "12 PM" / "01:00". */
export function hourLabel(h: number, hour12: boolean) {
  if (!hour12) return `${pad(h)}:00`
  return `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`
}

/** The current-time pill: "11:42" (no AM/PM: it sits next to the hour labels). */
export function clock(d: Date, hour12: boolean) {
  return hour12 ? `${d.getHours() % 12 || 12}:${pad(d.getMinutes())}` : time(d, false)
}

const pad = (n: number) => String(n).padStart(2, "0")

/** "2026-10-15" (local fields of a wall date). */
export function dateKey(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/** "2026-10-15" → a wall date at midnight. */
export function parseDateKey(key: string) {
  const [y, m, d] = key.split("-").map(Number)
  return new Date(y, (m || 1) - 1, d || 1)
}

export const monthYear = (d: Date) => fmt({ month: "long", year: "numeric" }).format(d)
export const monthName = (d: Date) => fmt({ month: "long" }).format(d)
export const monthShort = (d: Date) => fmt({ month: "short" }).format(d)
/** "Thursday, October 15, 2026". */
export const dateFull = (d: Date) => fmt({ weekday: "long", month: "long", day: "numeric", year: "numeric" }).format(d)
/** "Thursday, October 15". */
export const dateLong = (d: Date) => fmt({ weekday: "long", month: "long", day: "numeric" }).format(d)
/** "Thu, Oct 15". */
export const dateShort = (d: Date) => fmt({ weekday: "short", month: "short", day: "numeric" }).format(d)
/** "Oct 15". */
export const monthDay = (d: Date) => fmt({ month: "short", day: "numeric" }).format(d)
/** "Oct 15, 2026". */
export const monthDayYear = (d: Date) => fmt({ month: "short", day: "numeric", year: "numeric" }).format(d)
export const weekdayShort = (d: Date) => fmt({ weekday: "short" }).format(d)
export const weekdayLong = (d: Date) => fmt({ weekday: "long" }).format(d)
export const weekdayNarrow = (d: Date) => fmt({ weekday: "short" }).format(d).slice(0, 2)

/** "Oct 18 – 24, 2026", "Oct 25 – Nov 1, 2026", "Dec 27, 2026 – Jan 2, 2027". */
export function rangeTitle(a: Date, b: Date) {
  if (!isSameYear(a, b)) return `${monthDayYear(a)} – ${monthDayYear(b)}`
  if (isSameDay(a, b)) return monthDayYear(a)
  if (isSameMonth(a, b)) return `${monthDay(a)} – ${b.getDate()}, ${b.getFullYear()}`
  return `${monthDay(a)} – ${monthDay(b)}, ${b.getFullYear()}`
}

/** "30 min", "1 h", "1 h 30 min", "2 days". */
export function duration(minutes: number) {
  if (minutes >= 24 * 60 && minutes % (24 * 60) === 0) {
    const d = minutes / (24 * 60)
    return `${d} day${d === 1 ? "" : "s"}`
  }
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (!h) return `${m} min`
  return m ? `${h} h ${m} min` : `${h} h`
}

/** "in 25 min", "in 3 h", "now", "tomorrow", "in 4 days". */
export function countdown(target: Date, now: Date) {
  const min = Math.round((target.getTime() - now.getTime()) / 60000)
  if (min <= 0) return "now"
  if (min < 60) return `in ${min} min`
  const days = differenceInCalendarDays(target, now)
  if (days === 0) {
    const h = Math.round(min / 60)
    return `in ${h} h`
  }
  if (days === 1) return "tomorrow"
  return `in ${days} days`
}

/** "Today", "Tomorrow", "Yesterday" or null. */
export function relativeDay(d: Date, now: Date) {
  const diff = differenceInCalendarDays(d, now)
  return diff === 0 ? "Today" : diff === 1 ? "Tomorrow" : diff === -1 ? "Yesterday" : null
}

/** The last day an occurrence covers (its end is exclusive). */
export function lastDay(o: Pick<Occurrence, "start" | "end">) {
  return o.end > o.start ? subMilliseconds(o.end, 1) : o.start
}

/** Spans more than one calendar day (all-day over several days, or a timed event past midnight). */
export function spansDays(o: Pick<Occurrence, "start" | "end">) {
  return !isSameDay(o.start, lastDay(o))
}

/**
 * When an event happens, in one line: "Thursday, October 15 · 10:00 – 11:00 AM", "Thursday, October 15 · All day",
 * "Oct 18 – 21 · All day", "Nov 10, 9:00 AM – Nov 11, 5:00 PM".
 */
export function when(o: Pick<Occurrence, "start" | "end" | "allDay">, hour12: boolean) {
  const last = lastDay(o)
  if (o.allDay) return isSameDay(o.start, last) ? `${dateLong(o.start)} · All day` : `${rangeTitle(o.start, last)} · All day`
  if (isSameDay(o.start, last)) return `${dateLong(o.start)} · ${timeRange(o.start, o.end, hour12)}`
  return `${monthDay(o.start)}, ${time(o.start, hour12)} – ${monthDay(o.end)}, ${time(o.end, hour12)}`
}

/** Day n of m for an event that spans days. */
export function dayOfSpan(o: Pick<Occurrence, "start" | "end">, day: Date) {
  const total = differenceInCalendarDays(lastDay(o), o.start) + 1
  return { n: differenceInCalendarDays(day, o.start) + 1, total }
}

/** "Thursday, October 15, 2 events, today" (month grid cells). */
export function cellLabel(d: Date, count: number, isToday: boolean) {
  return `${dateLong(d)}, ${count ? `${count} event${count === 1 ? "" : "s"}` : "no events"}${isToday ? ", today" : ""}`
}

export const nextDay = (d: Date) => addDays(d, 1)

import { siteConfig } from "@/config/site"
import { addDays, nowInstant, weekdayOf, type ISODate, type ISOInstant } from "@/lib/clock"
import { intlTag, type Locale } from "@/lib/i18n/locales"

/**
 * The operator's working hours as a clock: is the desk open, and which video-call slots are left. All of it from `siteConfig.company.hours`, which is what the footer says, and the operator's fixed zone. Everything here takes `now` as an argument and runs after hydration, since "now" and the visitor's zone exist only in a browser.
 */

const { hours } = siteConfig.company
/** Istanbul keeps UTC+3 all year: the same offset as the demo's day (src/lib/clock.ts). */
const OFFSET_HOURS = 3
export const SLOT_MINUTES = 30
export const SLOT_DAYS = 6
/** A call can't be booked into the next half hour: someone has to be there to answer it. */
const LEAD_MINUTES = 30

const instantAt = (day: ISODate, hour: number, minute = 0): ISOInstant => new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)), hour - OFFSET_HOURS, minute)).toISOString()

/** The moment's day and hour on the operator's wall clock. */
export function operatorClock(now: number) {
  const wall = new Date(now + OFFSET_HOURS * 3_600_000)
  return { day: wall.toISOString().slice(0, 10), hour: wall.getUTCHours() + wall.getUTCMinutes() / 60 }
}

export const isWorkingDay = (day: ISODate) => (hours.days as readonly number[]).includes(weekdayOf(day))

/** The next `count` working days that still have an hour worth booking, starting today. */
export function workingDays(today: ISODate, count = SLOT_DAYS) {
  const days: ISODate[] = []
  for (let day = today; days.length < count; day = addDays(day, 1)) if (isWorkingDay(day)) days.push(day)
  return days
}

export type Slot = { day: ISODate; at: ISOInstant; minutes: number }

/** The day's half hours, the last one ending at closing, without those already gone. */
export function slotsOn(day: ISODate, now: number): Slot[] {
  const slots: Slot[] = []
  for (let minutes = hours.open * 60; minutes < hours.close * 60; minutes += SLOT_MINUTES) {
    const at = instantAt(day, Math.floor(minutes / 60), minutes % 60)
    if (Date.parse(at) >= now + LEAD_MINUTES * 60_000) slots.push({ day, at, minutes })
  }
  return slots
}

/** This run's "now", which respects a frozen demo day. */
export const demoNow = () => Date.parse(nowInstant())

/** The wall clock in the operator's zone and the visitor's. A time only ever in a browser. */
export function timeIn(locale: Locale, at: ISOInstant, zone?: string) {
  return new Intl.DateTimeFormat(intlTag(locale), { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: zone }).format(Date.parse(at))
}

export type DeskState = { open: true; closesAt: ISOInstant } | { open: false; opensAt: ISOInstant; opensDay: ISODate }

/** The honest version of "online now": whether the desk is inside its hours. It can't say someone's at a keyboard, so it doesn't. */
export function deskState(now: number): DeskState {
  const { day, hour } = operatorClock(now)
  if (isWorkingDay(day) && hour >= hours.open && hour < hours.close) return { open: true, closesAt: instantAt(day, hours.close) }
  let next = hour < hours.open && isWorkingDay(day) ? day : addDays(day, 1)
  while (!isWorkingDay(next)) next = addDays(next, 1)
  return { open: false, opensAt: instantAt(next, hours.open), opensDay: next }
}

export const CONTACT_TOPICS = ["booking", "payment", "documents", "change", "complaint", "general"] as const
export type ContactTopic = (typeof CONTACT_TOPICS)[number]

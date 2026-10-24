/**
 * Pure edits on the event list: create, update, move, resize, duplicate and delete, with the three scopes a
 * repeating event offers (this event / this and following / all events). Each returns the new list.
 */
import { addDays, differenceInCalendarDays, startOfDay } from "date-fns"
import { dateKey, parseDateKey } from "./format"
import { MINUTE } from "./logic"
import { countBefore, moveRule } from "./recurrence"
import type { Attendee, CalendarEvent, EventKind, Occurrence, Recurrence, Scope } from "./types"
import { fromWall, toWall } from "./tz"

/** The event form's fields. Dates and times are wall-clock in `timeZone`. */
export interface Draft {
  title: string
  description: string
  location: string
  categoryId: string
  kind: EventKind
  allDay: boolean
  startDate: string
  /** Minutes after midnight. */
  startTime: number
  endDate: string
  endTime: number
  timeZone: string
  recurrence: Recurrence | null
  reminders: number[]
  videoUrl: string
  organizerId: string
  attendees: Attendee[]
}

export const newId = () => `evt_${Math.random().toString(36).slice(2, 10)}`

const minutesOf = (d: Date) => d.getHours() * 60 + d.getMinutes()
const atMinutes = (date: string, minutes: number) => {
  const d = parseDateKey(date)
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0)
  return d
}

/** A blank form from a time range (wall times in the calendar's time zone). */
export function draftFromRange(start: Date, end: Date, allDay: boolean, o: { tz: string; me: string; categoryId: string; kind?: EventKind }): Draft {
  const last = allDay ? addDays(end, -1) : end
  return {
    title: "",
    description: "",
    location: "",
    categoryId: o.categoryId,
    kind: o.kind ?? "event",
    allDay,
    startDate: dateKey(start),
    startTime: allDay ? 9 * 60 : minutesOf(start),
    endDate: dateKey(allDay ? (last < start ? start : last) : end),
    endTime: allDay ? 10 * 60 : minutesOf(end),
    timeZone: o.tz,
    recurrence: null,
    reminders: allDay ? [] : [10],
    videoUrl: "",
    organizerId: o.me,
    attendees: [],
  }
}

/** The form for an occurrence (a series' date shows that date's times). */
export function draftFromOccurrence(o: Occurrence, tz: string, me: string): Draft {
  const e = o.event
  const etz = e.timeZone ?? tz
  let start: Date
  let end: Date
  if (e.allDay) {
    start = o.start
    end = addDays(o.end, -1)
  } else {
    const length = Date.parse(e.end) - Date.parse(e.start)
    const instant = fromWall(o.start, tz)
    start = toWall(instant, etz)
    end = toWall(instant + length, etz)
  }
  return {
    title: e.title,
    description: e.description ?? "",
    location: e.location ?? "",
    categoryId: e.categoryId,
    kind: e.kind ?? "event",
    allDay: !!e.allDay,
    startDate: dateKey(start),
    startTime: e.allDay ? 9 * 60 : minutesOf(start),
    endDate: dateKey(end),
    endTime: e.allDay ? 10 * 60 : minutesOf(end),
    timeZone: etz,
    recurrence: e.recurrence ?? null,
    reminders: e.reminders ?? [],
    videoUrl: e.videoUrl ?? "",
    organizerId: e.organizerId ?? me,
    attendees: e.attendees ?? [],
  }
}

/** Start and end as wall dates in the draft's own zone (end exclusive for all-day). */
export function draftSpan(d: Draft) {
  if (d.allDay) return { start: parseDateKey(d.startDate), end: addDays(parseDateKey(d.endDate), 1) }
  return { start: atMinutes(d.startDate, d.startTime), end: atMinutes(d.endDate, d.endTime) }
}

export function validate(d: Draft) {
  const errors: { title?: string; end?: string } = {}
  if (!d.title.trim()) errors.title = "Title is required"
  const { start, end } = draftSpan(d)
  if (d.allDay ? end <= start : end <= start) errors.end = d.allDay ? "The end date can't be before the start date" : "The end must be after the start"
  return errors
}

/** The event fields a draft describes. */
function fieldsOf(d: Draft): Omit<CalendarEvent, "id"> {
  const base = {
    title: d.title.trim(),
    description: d.description || undefined,
    location: d.location.trim() || undefined,
    categoryId: d.categoryId,
    kind: d.kind === "event" ? undefined : d.kind,
    reminders: d.reminders,
    videoUrl: d.videoUrl || undefined,
    organizerId: d.organizerId,
    attendees: d.attendees.length ? d.attendees : undefined,
    recurrence: d.recurrence ?? undefined,
  }
  if (d.allDay) return { ...base, allDay: true, start: d.startDate, end: d.endDate < d.startDate ? d.startDate : d.endDate }
  return {
    ...base,
    allDay: undefined,
    timeZone: d.timeZone,
    start: new Date(fromWall(atMinutes(d.startDate, d.startTime), d.timeZone)).toISOString(),
    end: new Date(fromWall(atMinutes(d.endDate, d.endTime), d.timeZone)).toISOString(),
  }
}

const clean = (e: CalendarEvent): CalendarEvent =>
  Object.fromEntries(Object.entries(e).filter(([, v]) => v !== undefined)) as unknown as CalendarEvent

export function createEvent(events: CalendarEvent[], d: Draft): { events: CalendarEvent[]; event: CalendarEvent } {
  const event = clean({ id: newId(), ...fieldsOf(d) })
  return { events: [...events, event], event }
}

const masterOf = (events: CalendarEvent[], o: Occurrence) => events.find((e) => e.id === o.event.id) ?? o.event

/** The day before a series date, for ending a series there. */
const dayBefore = (key: string) => dateKey(addDays(parseDateKey(key), -1))

/** Ends a series before `date` (or removes it when that is its first date). */
function endSeriesBefore(events: CalendarEvent[], master: CalendarEvent, date: string, tz: string) {
  const first = firstDate(master, tz)
  if (date <= first) return events.filter((e) => e.id !== master.id && e.recurringEventId !== master.id)
  const rule = master.recurrence!
  const capped: Recurrence = rule.count ? { ...rule, count: countBefore(rule, first, date) } : { ...rule, until: dayBefore(date) }
  return events
    .filter((e) => !(e.recurringEventId === master.id && e.originalDate && e.originalDate >= date))
    .map((e) => (e.id === master.id ? { ...e, recurrence: capped } : e))
}

/** The first date of a series, in its own zone. */
function firstDate(e: CalendarEvent, tz: string) {
  return dateKey(e.allDay ? parseDateKey(e.start) : toWall(e.start, e.timeZone ?? tz))
}

/** Save the form over an occurrence. */
export function updateEvent(events: CalendarEvent[], o: Occurrence, d: Draft, scope: Scope, tz: string): CalendarEvent[] {
  const master = masterOf(events, o)
  const fields = fieldsOf(d)
  if (!master.recurrence || !o.date) return events.map((e) => (e.id === master.id ? clean({ ...e, ...fields, id: e.id }) : e))

  if (scope === "this") {
    const single = clean({ ...fields, recurrence: undefined, id: newId(), recurringEventId: master.id, originalDate: o.date })
    return [...events.map((e) => (e.id === master.id ? { ...e, exdates: [...(e.exdates ?? []), o.date!] } : e)), single]
  }
  const first = firstDate(master, tz)
  if (scope === "following" && o.date > first) {
    const rule = fields.recurrence
    const ended = endSeriesBefore(events, master, o.date, tz)
    const remaining = rule?.count ? Math.max(1, rule.count - countBefore(rule, first, o.date)) : undefined
    const next = clean({ ...fields, id: newId(), recurrence: rule ? { ...rule, count: remaining } : undefined })
    return [...ended, next]
  }
  // All events: the times and fields apply to the series; a date change moves the whole series by as many days.
  const shift = differenceInCalendarDays(parseDateKey(d.startDate), parseDateKey(o.date))
  const newFirst = dateKey(addDays(parseDateKey(first), shift))
  let start = fields.start
  let end = fields.end
  if (fields.allDay) {
    const span = differenceInCalendarDays(parseDateKey(d.endDate), parseDateKey(d.startDate))
    start = newFirst
    end = dateKey(addDays(parseDateKey(newFirst), Math.max(0, span)))
  } else {
    const length = Date.parse(fields.end) - Date.parse(fields.start)
    const startAt = fromWall(atMinutes(newFirst, d.startTime), d.timeZone)
    start = new Date(startAt).toISOString()
    end = new Date(startAt + length).toISOString()
  }
  const rule = fields.recurrence ? moveRule(fields.recurrence, parseDateKey(first), parseDateKey(newFirst)) : undefined
  return events.map((e) => (e.id === master.id ? clean({ ...e, ...fields, start, end, recurrence: rule, exdates: shift ? undefined : e.exdates, id: e.id }) : e))
}

/**
 * Move an occurrence to a new start (wall time in the calendar's zone), keeping its length; `end` resizes instead.
 * All-day events move by whole days.
 */
export function moveOccurrence(events: CalendarEvent[], o: Occurrence, newStart: Date, newEnd: Date, scope: Scope, tz: string): CalendarEvent[] {
  const master = masterOf(events, o)
  const shifted = (e: CalendarEvent, s: Date, en: Date): Partial<CalendarEvent> =>
    e.allDay
      ? { start: dateKey(s), end: dateKey(addDays(en, -1) < s ? s : addDays(en, -1)) }
      : { start: new Date(fromWall(s, tz)).toISOString(), end: new Date(fromWall(en, tz)).toISOString() }

  if (!master.recurrence || !o.date) return events.map((e) => (e.id === master.id ? { ...e, ...shifted(e, newStart, newEnd) } : e))

  if (scope === "this") {
    const single = clean({ ...master, ...shifted(master, newStart, newEnd), id: newId(), recurrence: undefined, exdates: undefined, recurringEventId: master.id, originalDate: o.date })
    return [...events.map((e) => (e.id === master.id ? { ...e, exdates: [...(e.exdates ?? []), o.date!] } : e)), single]
  }
  const first = firstDate(master, tz)
  const days = differenceInCalendarDays(startOfDay(newStart), startOfDay(o.start))
  if (scope === "following" && o.date > first) {
    const ended = endSeriesBefore(events, master, o.date, tz)
    const rule = master.recurrence
    const remaining = rule.count ? Math.max(1, rule.count - countBefore(rule, first, o.date)) : undefined
    const nextFirst = addDays(parseDateKey(o.date), days)
    const next = clean({
      ...master,
      ...shifted(master, newStart, newEnd),
      id: newId(),
      exdates: undefined,
      recurrence: { ...moveRule(rule, parseDateKey(o.date), nextFirst), count: remaining },
    })
    return [...ended, next]
  }
  // The whole series: shift its first date by the same amount of time.
  const delta = newStart.getTime() - o.start.getTime()
  const length = newEnd.getTime() - newStart.getTime()
  const firstStart = master.allDay ? parseDateKey(master.start) : toWall(master.start, tz)
  const s = new Date(firstStart.getTime() + delta)
  const moved = shifted(master, s, new Date(s.getTime() + length))
  const rule = moveRule(master.recurrence, parseDateKey(first), addDays(parseDateKey(first), days))
  return events.map((e) => (e.id === master.id ? { ...e, ...moved, recurrence: rule, exdates: days ? undefined : e.exdates } : e))
}

export function deleteOccurrence(events: CalendarEvent[], o: Occurrence, scope: Scope, tz: string): CalendarEvent[] {
  const master = masterOf(events, o)
  if (!master.recurrence || !o.date || scope === "all") return events.filter((e) => e.id !== master.id && e.recurringEventId !== master.id)
  if (scope === "this") return events.map((e) => (e.id === master.id ? { ...e, exdates: [...(e.exdates ?? []), o.date!] } : e))
  return endSeriesBefore(events, master, o.date, tz)
}

/** A copy of one occurrence as a single event, right after the original. */
export function duplicateOccurrence(events: CalendarEvent[], o: Occurrence, tz: string, me: string) {
  const d = draftFromOccurrence(o, tz, me)
  const copy = clean({ ...fieldsOf({ ...d, recurrence: null, title: `${d.title} (copy)` }), id: newId() })
  return { events: [...events, copy], event: copy }
}

export function setRsvp(events: CalendarEvent[], id: string, personId: string, rsvp: Attendee["rsvp"]) {
  return events.map((e) =>
    e.id === id ? { ...e, attendees: (e.attendees ?? []).map((a) => (a.personId === personId ? { ...a, rsvp } : a)) } : e
  )
}

/** Undo for any edit: put back exactly the events it changed, leaving later, unrelated changes alone. */
export function undoOf(before: CalendarEvent[], after: CalendarEvent[]) {
  const was = new Map(before.map((e) => [e.id, e]))
  const now = new Map(after.map((e) => [e.id, e]))
  return (current: CalendarEvent[]) => {
    const out: CalendarEvent[] = []
    for (const e of current) {
      if (!was.has(e.id) && now.has(e.id)) continue
      out.push(now.get(e.id) === e && was.has(e.id) ? was.get(e.id)! : e)
    }
    for (const [id, e] of was) if (!now.has(id) && !out.some((x) => x.id === id)) out.push(e)
    return out
  }
}

export const snapMinutes = (m: number, step = 15) => Math.round(m / step) * step
export const minutesBetween = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / MINUTE)

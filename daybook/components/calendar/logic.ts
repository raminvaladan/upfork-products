/** Pure calendar logic: expanding events into a range, view ranges and titles, filters, layouts, search. */
import {
  addDays,
  addMonths,
  addWeeks,
  differenceInCalendarDays,
  endOfMonth,
  isSameDay,
  isWeekend,
  max as maxDate,
  min as minDate,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from "date-fns"
import { dateFull, dateKey, lastDay, monthYear, parseDateKey, rangeTitle } from "./format"
import { seriesDates } from "./recurrence"
import type { CalendarEvent, Occurrence, Person, Settings, View } from "./types"
import { fromWall, toWall } from "./tz"

export const MINUTE = 60_000
export const DAY_MS = 24 * 60 * MINUTE

// ── Events → occurrences ──────────────────────────────────────────────────────────────────────────────────────────

/** An event's own start and end as wall times (all-day: midnight to midnight after its last day). */
export function wallSpan(e: CalendarEvent, tz: string) {
  if (e.allDay) return { start: parseDateKey(e.start), end: addDays(parseDateKey(e.end), 1) }
  const start = toWall(e.start, tz)
  const end = toWall(e.end, tz)
  return { start, end: end > start ? end : new Date(start.getTime() + 15 * MINUTE) }
}

/** Every occurrence overlapping [from, to) (wall times in `tz`), series expanded. */
export function expand(events: CalendarEvent[], from: Date, to: Date, tz: string): Occurrence[] {
  const out: Occurrence[] = []
  for (const e of events) {
    if (!e.recurrence) {
      const { start, end } = wallSpan(e, tz)
      if (start < to && end > from) out.push({ key: e.id, event: e, start, end, allDay: !!e.allDay })
      continue
    }
    if (e.allDay) {
      const first = parseDateKey(e.start)
      const span = differenceInCalendarDays(parseDateKey(e.end), first) + 1
      for (const key of seriesDates(e.recurrence, e.start, dateKey(addDays(from, -span)), dateKey(to), e.exdates)) {
        const start = parseDateKey(key)
        const end = addDays(start, span)
        if (start < to && end > from) out.push({ key: `${e.id}@${key}`, event: e, start, end, allDay: true, date: key })
      }
      continue
    }
    const etz = e.timeZone ?? tz
    const first = toWall(e.start, etz)
    const length = Math.max(15 * MINUTE, Date.parse(e.end) - Date.parse(e.start))
    const fromKey = dateKey(addDays(toWall(fromWall(from, tz) - length, etz), -1))
    const toKey = dateKey(addDays(toWall(fromWall(to, tz), etz), 1))
    for (const key of seriesDates(e.recurrence, dateKey(first), fromKey, toKey, e.exdates)) {
      const wall = parseDateKey(key)
      wall.setHours(first.getHours(), first.getMinutes(), 0, 0)
      const instant = fromWall(wall, etz)
      const start = toWall(instant, tz)
      const end = toWall(instant + length, tz)
      if (start < to && end > from) out.push({ key: `${e.id}@${key}`, event: e, start, end, allDay: false, date: key })
    }
  }
  return out.sort(compareOccurrences)
}

export function compareOccurrences(a: Occurrence, b: Occurrence) {
  return (
    Number(b.allDay) - Number(a.allDay) ||
    a.start.getTime() - b.start.getTime() ||
    b.end.getTime() - a.end.getTime() ||
    a.event.title.localeCompare(b.event.title)
  )
}

/** All-day, or timed but lasting a day or more: these go in the all-day row and across month cells. */
export const isSpanning = (o: Occurrence) => o.allDay || o.end.getTime() - o.start.getTime() >= DAY_MS

// ── Whose calendar ────────────────────────────────────────────────────────────────────────────────────────────────

export const isMine = (e: CalendarEvent, me: string) => (e.organizerId ?? me) === me || !!e.attendees?.some((a) => a.personId === me)

/**
 * Which calendar shows an event: yours (null), a teammate's whose calendar is switched on (their id), or none
 * (undefined) when you are not on it and none of its people are switched on.
 */
export function ownerOf(e: CalendarEvent, me: string, team: string[]): string | null | undefined {
  if (isMine(e, me)) return null
  if (e.organizerId && team.includes(e.organizerId)) return e.organizerId
  return e.attendees?.find((a) => team.includes(a.personId))?.personId
}

export interface Visibility {
  me: string
  hidden: string[]
  team: string[]
}

/** The occurrences a view shows: your calendars that are switched on, plus the teammates' you overlay. */
export function visibleIn(occurrences: Occurrence[], v: Visibility) {
  const out: Occurrence[] = []
  for (const o of occurrences) {
    if (v.hidden.includes(o.event.categoryId)) continue
    const owner = ownerOf(o.event, v.me, v.team)
    if (owner === undefined) continue
    out.push(owner ? { ...o, owner } : o)
  }
  return out
}

// ── Views ─────────────────────────────────────────────────────────────────────────────────────────────────────────

export const AGENDA_DAYS = 30

export interface Range {
  start: Date
  /** Exclusive. */
  end: Date
  /** The day columns (weekends left out when hidden). */
  days: Date[]
}

export function viewRange(view: View, date: Date, s: Settings, phone: boolean, agendaDays = AGENDA_DAYS): Range {
  const opts = { weekStartsOn: s.weekStartsOn }
  const keep = (d: Date) => s.showWeekends || !isWeekend(d)
  if (view === "month") {
    const start = startOfWeek(startOfMonth(date), opts)
    const days = Array.from({ length: 42 }, (_, i) => addDays(start, i))
    return { start, end: addDays(start, 42), days: days.filter(keep) }
  }
  if (view === "week") {
    const start = phone ? startOfDay(date) : startOfWeek(date, opts)
    const count = phone ? 3 : 7
    const days = Array.from({ length: count }, (_, i) => addDays(start, i))
    return { start, end: addDays(start, count), days: phone ? days : days.filter(keep) }
  }
  if (view === "day") {
    const start = startOfDay(date)
    return { start, end: addDays(start, 1), days: [start] }
  }
  const start = startOfDay(date)
  return { start, end: addDays(start, agendaDays), days: [] }
}

/** ‹ and ›: a month, a week (3 days on phones), a day (skipping hidden weekends) or 30 days. */
export function step(view: View, date: Date, dir: 1 | -1, s: Settings, phone: boolean) {
  if (view === "month") return addMonths(startOfMonth(date), dir)
  if (view === "week") return phone ? addDays(date, 3 * dir) : addWeeks(date, dir)
  if (view === "agenda") return addDays(date, AGENDA_DAYS * dir)
  let next = addDays(date, dir)
  while (!s.showWeekends && isWeekend(next)) next = addDays(next, dir)
  return next
}

/** "October 2026", "Oct 18 – 24, 2026", "Thursday, October 15, 2026", "Oct 15 – Nov 14, 2026". */
export function viewTitle(view: View, date: Date, s: Settings, phone: boolean) {
  if (view === "month") return monthYear(date)
  if (view === "day") return dateFull(date)
  const r = viewRange(view, date, s, phone)
  if (view === "week") return rangeTitle(r.days[0] ?? r.start, r.days[r.days.length - 1] ?? addDays(r.end, -1))
  return rangeTitle(r.start, addDays(r.end, -1))
}

/** The week number (ISO-like, counted from the week's first day). */
export function weekNumber(d: Date, weekStartsOn: 0 | 1) {
  const start = startOfWeek(d, { weekStartsOn })
  const thursday = addDays(start, weekStartsOn === 1 ? 3 : 4)
  const yearStart = new Date(thursday.getFullYear(), 0, 1)
  return Math.floor(differenceInCalendarDays(thursday, yearStart) / 7) + 1
}

/** The weeks of a month grid (each a list of its visible days). */
export function weeksOf(range: Range) {
  const weeks: Date[][] = []
  for (const d of range.days) {
    const i = Math.floor(differenceInCalendarDays(d, range.start) / 7)
    ;(weeks[i] ??= []).push(d)
  }
  return weeks.filter(Boolean)
}

export const occursOn = (o: Occurrence, day: Date) => o.start < addDays(startOfDay(day), 1) && o.end > startOfDay(day)

export function inMonth(d: Date, month: Date) {
  return d >= startOfMonth(month) && d <= endOfMonth(month)
}

// ── Layout ────────────────────────────────────────────────────────────────────────────────────────────────────────

export interface Placed<T> {
  item: T
  /** Minutes from the day's start. */
  top: number
  bottom: number
  col: number
  cols: number
  /** Columns it stretches over (to the right) where nothing overlaps it. */
  span: number
}

/**
 * Side-by-side columns for overlapping timed events (one day). Events shorter than `minMinutes` count as that
 * long, so a 15-minute meeting never hides under the next one's title.
 */
export function layoutDay<T extends { start: Date; end: Date }>(items: T[], day: Date, minMinutes = 30): Placed<T>[] {
  const dayStart = startOfDay(day).getTime()
  const rows = items
    .map((item) => {
      const top = Math.max(0, (item.start.getTime() - dayStart) / MINUTE)
      const bottom = Math.min(24 * 60, (item.end.getTime() - dayStart) / MINUTE)
      return { item, top, bottom, end: Math.max(bottom, top + minMinutes), col: 0, cols: 1, span: 1 }
    })
    .sort((a, b) => a.top - b.top || b.end - a.end)
  const out: typeof rows = []
  let cluster: typeof rows = []
  let clusterEnd = -1
  const close = () => {
    const ends: number[] = []
    for (const r of cluster) {
      let c = ends.findIndex((e) => e <= r.top)
      if (c === -1) c = ends.push(0) - 1
      ends[c] = r.end
      r.col = c
    }
    for (const r of cluster) {
      r.cols = ends.length
      let span = 1
      while (r.col + span < ends.length && !cluster.some((o) => o.col === r.col + span && o.top < r.end && o.end > r.top)) span++
      r.span = span
    }
    out.push(...cluster)
    cluster = []
  }
  for (const r of rows) {
    if (cluster.length && r.top >= clusterEnd) close()
    cluster.push(r)
    clusterEnd = Math.max(clusterEnd, r.end)
  }
  if (cluster.length) close()
  return out.map(({ item, top, bottom, col, cols, span }) => ({ item, top, bottom, col, cols, span }))
}

export interface Segment<T> {
  item: T
  /** First and last column (inclusive) in the row. */
  from: number
  to: number
  lane: number
  /** It began before this row, or ends after it. */
  continues: boolean
  continued: boolean
}

/** Lanes for bars across a row of day columns (the all-day row, a month week). */
export function laneBars<T extends Occurrence>(items: T[], days: Date[]): Segment<T>[] {
  if (!days.length) return []
  const first = startOfDay(days[0])
  const last = addDays(startOfDay(days[days.length - 1]), 1)
  const col = (d: Date) => days.findIndex((x) => isSameDay(x, d))
  const segs: Segment<T>[] = []
  for (const item of items) {
    if (item.start >= last || item.end <= first) continue
    const s = maxDate([item.start, first])
    const e = minDate([lastDay(item), addDays(last, -1)])
    let from = col(s)
    let to = col(e)
    // A hidden weekend at either end: snap to the nearest shown day.
    if (from === -1) from = days.findIndex((d) => d > s)
    if (to === -1) to = days.findLastIndex((d) => d < e)
    if (from === -1 || to === -1 || to < from) continue
    segs.push({ item, from, to, lane: 0, continues: item.start < first, continued: lastDay(item) >= last })
  }
  segs.sort((a, b) => a.from - b.from || b.to - b.from - (a.to - a.from) || compareOccurrences(a.item, b.item))
  const laneEnds: number[] = []
  for (const s of segs) {
    let lane = laneEnds.findIndex((end) => end < s.from)
    if (lane === -1) lane = laneEnds.push(-1) - 1
    laneEnds[lane] = s.to
    s.lane = lane
  }
  return segs
}

// ── Search, upcoming, counts ──────────────────────────────────────────────────────────────────────────────────────

/** Plain text of a description (the rich text without its tags). */
export function plainText(html = "") {
  return html
    .replace(/<\/(p|li|ul|ol)>/g, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()
}

/**
 * Events matching a search (title, location, description, attendees), one result per event: a series shows its
 * next date (or its last one if all are past). Sorted from the soonest upcoming, past matches last.
 */
export function searchEvents(events: CalendarEvent[], query: string, people: Person[], tz: string, now: Date, v: Visibility) {
  const q = query.trim().toLowerCase()
  if (!q) return []
  const names = new Map(people.map((p) => [p.id, `${p.name} ${p.email}`.toLowerCase()]))
  const hits = events.filter((e) => {
    if (v.hidden.includes(e.categoryId) || ownerOf(e, v.me, v.team) === undefined) return false
    const hay = [e.title, e.location ?? "", plainText(e.description), ...(e.attendees ?? []).map((a) => names.get(a.personId) ?? ""), names.get(e.organizerId ?? "") ?? ""]
      .join(" ")
      .toLowerCase()
    return q.split(/\s+/).every((word) => hay.includes(word))
  })
  const out: Occurrence[] = []
  for (const e of hits) {
    if (!e.recurrence) {
      out.push(...expand([e], new Date(-8.64e15), new Date(8.64e15), tz).slice(0, 1))
      continue
    }
    const next = expand([e], startOfDay(now), addDays(now, 400), tz)[0]
    const prev = expand([e], addDays(now, -400), startOfDay(now), tz).at(-1)
    const o = next ?? prev
    if (o) out.push(o)
  }
  const upcoming = out.filter((o) => o.end > startOfDay(now)).sort((a, b) => a.start.getTime() - b.start.getTime())
  const past = out.filter((o) => o.end <= startOfDay(now)).sort((a, b) => b.start.getTime() - a.start.getTime())
  return visibleIn([...upcoming, ...past], v).slice(0, 40)
}

/** The next `n` events on your calendars: timed ones under way, then whatever starts next. */
export function upcoming(events: CalendarEvent[], now: Date, tz: string, v: Visibility, n = 3) {
  const list = visibleIn(expand(events, startOfDay(now), addDays(now, 60), tz), { ...v, team: [] })
  return list
    .filter((o) => (o.allDay ? o.start >= now : o.end > now))
    .sort((a, b) => a.start.getTime() - b.start.getTime())
    .slice(0, n)
}

/** Category id → how many of the occurrences belong to it (your calendars only). */
export function countByCategory(list: Occurrence[]) {
  const counts: Record<string, number> = {}
  for (const o of list) if (!o.owner) counts[o.event.categoryId] = (counts[o.event.categoryId] ?? 0) + 1
  return counts
}

/** The day keys that have something on them (for the mini calendar's dots). */
export function dotsByDay(list: Occurrence[], from: Date, to: Date) {
  const map = new Map<string, Occurrence[]>()
  for (const o of list) {
    let d = maxDate([startOfDay(o.start), from])
    const end = minDate([o.end, to])
    while (d < end) {
      const key = dateKey(d)
      const arr = map.get(key)
      if (arr) arr.push(o)
      else map.set(key, [o])
      d = addDays(d, 1)
    }
  }
  return map
}

/** An occurrence by its key (event id, or id@date for one date of a series), from the current events. */
export function findOccurrence(events: CalendarEvent[], key: string, tz: string, v?: Visibility): Occurrence | null {
  const [id, date] = key.split("@")
  const e = events.find((x) => x.id === id)
  if (!e) return null
  let o: Occurrence | null
  if (!date || !e.recurrence) {
    const { start, end } = wallSpan(e, tz)
    o = { key: e.id, event: e, start, end, allDay: !!e.allDay }
  } else {
    const d = parseDateKey(date)
    o = expand([e], addDays(d, -2), addDays(d, 3), tz).find((x) => x.key === key) ?? null
  }
  if (o && v) {
    const owner = ownerOf(e, v.me, v.team)
    if (owner) o = { ...o, owner }
  }
  return o
}

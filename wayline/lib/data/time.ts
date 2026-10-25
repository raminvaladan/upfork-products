/**
 * Time in the organisation's time zone. All operational times are shown in the network's zone (Settings ›
 * Regional), not the viewer's, because the trucks run on New York time wherever the dispatcher sits.
 */
export const DEFAULT_TZ = "America/New_York"
export const MINUTE = 60_000
export const HOUR = 3_600_000
export const DAY = 86_400_000

const partsCache = new Map<string, Intl.DateTimeFormat>()

function fmt(tz: string) {
  let f = partsCache.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      weekday: "short",
    })
    partsCache.set(tz, f)
  }
  return f
}

export interface ZonedParts {
  year: number
  month: number
  day: number
  hour: number
  minute: number
  second: number
  weekday: number
}

const WEEKDAYS: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 }

function zonedSlow(ms: number, tz: string): ZonedParts {
  const p: Record<string, string> = {}
  for (const part of fmt(tz).formatToParts(new Date(ms))) p[part.type] = part.value
  return {
    year: +p.year,
    month: +p.month,
    day: +p.day,
    hour: +p.hour,
    minute: +p.minute,
    second: +p.second,
    weekday: WEEKDAYS[p.weekday] ?? 0,
  }
}

// Offsets only change on the hour (DST), so cache them per zone per UTC hour; Intl is slow.
const offsetCache = new Map<string, number>()

/** Offset of the zone from UTC at `ms`, in ms (New York in summer: −4 h). */
export function zoneOffset(ms: number, tz = DEFAULT_TZ): number {
  const hour = Math.floor(ms / HOUR)
  const k = `${tz}|${hour}`
  let off = offsetCache.get(k)
  if (off === undefined) {
    const at = hour * HOUR
    const z = zonedSlow(at, tz)
    off = Date.UTC(z.year, z.month - 1, z.day, z.hour, z.minute, z.second) - at
    if (offsetCache.size > 50_000) offsetCache.clear()
    offsetCache.set(k, off)
  }
  return off
}

export function zoned(ms: number, tz = DEFAULT_TZ): ZonedParts {
  const d = new Date(ms + zoneOffset(ms, tz))
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    second: d.getUTCSeconds(),
    weekday: d.getUTCDay(),
  }
}

/** Local midnight of the day containing `ms`. */
export function dayStart(ms: number, tz = DEFAULT_TZ): number {
  const z = zoned(ms, tz)
  const guess = Date.UTC(z.year, z.month - 1, z.day) - zoneOffset(ms, tz)
  // Correct for a DST change between midnight and `ms`.
  return Date.UTC(z.year, z.month - 1, z.day) - zoneOffset(guess, tz)
}

/** `minutes` after local midnight of the day starting at `start`. */
export function atLocal(start: number, minutes: number, tz = DEFAULT_TZ): number {
  const naive = start + minutes * MINUTE
  return naive + (zoneOffset(start, tz) - zoneOffset(naive, tz))
}

export function localMinutes(ms: number, tz = DEFAULT_TZ): number {
  const z = zoned(ms, tz)
  return z.hour * 60 + z.minute + z.second / 60
}

/**
 * The demo's "now". Real time while the network is operating (07:30–20:00 local); outside those hours the demo
 * starts at 11:20 local so there is always a living operation to look at. `NEXT_PUBLIC_DEMO_NOW` pins it.
 */
export function resolveDemoNow(real: number, tz = DEFAULT_TZ): { now: number; pinned: boolean } {
  const env = typeof process !== "undefined" ? process.env.NEXT_PUBLIC_DEMO_NOW : undefined
  if (env) {
    const t = Date.parse(env)
    if (!Number.isNaN(t)) return { now: t, pinned: true }
  }
  const m = localMinutes(real, tz)
  if (m >= 7.5 * 60 && m < 20 * 60) return { now: real, pinned: false }
  return { now: atLocal(dayStart(real, tz), 11 * 60 + 20, tz), pinned: true }
}

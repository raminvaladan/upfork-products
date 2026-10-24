/**
 * Time zones without a library. The views work on "wall" dates: Date objects whose local fields (year … minute)
 * are the clock time in the calendar's time zone, so date-fns can do all the day and week arithmetic. Events keep
 * real instants; these two functions convert between the two.
 */

const formatters = new Map<string, Intl.DateTimeFormat>()

function formatter(tz: string) {
  let f = formatters.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
    formatters.set(tz, f)
  }
  return f
}

function fields(ms: number, tz: string) {
  const out: Record<string, number> = {}
  for (const p of formatter(tz).formatToParts(new Date(ms))) if (p.type !== "literal") out[p.type] = Number(p.value)
  return out
}

/** Minutes the zone is ahead of UTC at that instant (Tehran: 210). */
export function offsetMinutes(ms: number, tz: string) {
  const f = fields(ms, tz)
  const asUtc = Date.UTC(f.year, f.month - 1, f.day, f.hour % 24, f.minute, f.second)
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000)
}

/** The wall-clock time in `tz` at that instant. */
export function toWall(instant: number | string, tz: string): Date {
  const ms = typeof instant === "string" ? Date.parse(instant) : instant
  const f = fields(ms, tz)
  return new Date(f.year, f.month - 1, f.day, f.hour % 24, f.minute, f.second, ms % 1000)
}

/** The instant a wall-clock time in `tz` stands for. */
export function fromWall(wall: Date, tz: string): number {
  const guess = Date.UTC(wall.getFullYear(), wall.getMonth(), wall.getDate(), wall.getHours(), wall.getMinutes(), wall.getSeconds())
  const first = guess - offsetMinutes(guess, tz) * 60000
  const second = guess - offsetMinutes(first, tz) * 60000
  return second
}

/** "GMT+3:30", "GMT-5", "GMT". */
export function offsetLabel(ms: number, tz: string) {
  const m = offsetMinutes(ms, tz)
  if (m === 0) return "GMT"
  const h = Math.floor(Math.abs(m) / 60)
  const rest = Math.abs(m) % 60
  return `GMT${m < 0 ? "-" : "+"}${h}${rest ? `:${String(rest).padStart(2, "0")}` : ""}`
}

export function localTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC"
  } catch {
    return "UTC"
  }
}

export function isValidTimeZone(tz: string) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz })
    return true
  } catch {
    return false
  }
}

let zones: string[] | null = null

/** Every IANA zone the browser knows, the visitor's own first. */
export function allTimeZones() {
  if (!zones) {
    let list: string[] = []
    try {
      list = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf?.("timeZone") ?? []
    } catch {}
    if (!list.length) list = ["UTC", "America/New_York", "America/Chicago", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Tehran", "Asia/Dubai", "Asia/Tokyo", "Australia/Sydney"]
    zones = list.includes("UTC") ? list : ["UTC", ...list]
  }
  const own = localTimeZone()
  return [own, ...zones.filter((z) => z !== own)]
}

/** "Asia/Tehran" → "Tehran", "America/Argentina/Buenos_Aires" → "Buenos Aires". */
export function cityOf(tz: string) {
  return (tz.split("/").pop() ?? tz).replace(/_/g, " ")
}

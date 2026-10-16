import type { Chat } from "./types"

export type DateGroup = "today" | "yesterday" | "previous7" | "older"

const startOfDay = (t: number) => {
  const d = new Date(t)
  d.setHours(0, 0, 0, 0)
  return d.getTime()
}

export function dateGroupOf(t: number, now: number): DateGroup {
  const today = startOfDay(now)
  if (t >= today) return "today"
  if (t >= today - 86_400_000) return "yesterday"
  if (t >= today - 7 * 86_400_000) return "previous7"
  return "older"
}

/** Newest first, grouped Today · Yesterday · Previous 7 days · Older (empty groups left out). */
export function groupByDate(chats: Chat[], now: number) {
  const order: DateGroup[] = ["today", "yesterday", "previous7", "older"]
  const groups = new Map<DateGroup, Chat[]>(order.map((g) => [g, []]))
  for (const c of [...chats].sort((a, b) => b.updatedAt - a.updatedAt)) groups.get(dateGroupOf(c.updatedAt, now))!.push(c)
  return order.map((g) => ({ group: g, chats: groups.get(g)! })).filter((g) => g.chats.length)
}

const rtf = (locale: string) => new Intl.RelativeTimeFormat(`${locale}-u-nu-latn`, { numeric: "auto" })
/** "3 minutes ago", "yesterday", "2 weeks ago" in the interface language. */
export function relativeTime(t: number, now: number, locale: string) {
  const diff = t - now
  const abs = Math.abs(diff)
  const f = rtf(locale)
  if (abs < 60_000) return f.format(0, "second")
  if (abs < 3_600_000) return f.format(Math.round(diff / 60_000), "minute")
  if (abs < 86_400_000) return f.format(Math.round(diff / 3_600_000), "hour")
  if (abs < 7 * 86_400_000) return f.format(Math.round(diff / 86_400_000), "day")
  if (abs < 30 * 86_400_000) return f.format(Math.round(diff / (7 * 86_400_000)), "week")
  if (abs < 365 * 86_400_000) return f.format(Math.round(diff / (30 * 86_400_000)), "month")
  return f.format(Math.round(diff / (365 * 86_400_000)), "year")
}

/** The first `limit` chats across the groups, in order (the sidebar's "Show more"). */
export function capGroups<T extends { chats: Chat[] }>(groups: T[], limit: number): T[] {
  const out: T[] = []
  let left = limit
  for (const g of groups) {
    if (left <= 0) break
    const chats = g.chats.slice(0, left)
    left -= chats.length
    out.push({ ...g, chats })
  }
  return out
}

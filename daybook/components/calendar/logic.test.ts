import { describe, expect, it } from "vitest"
import { createEvent, deleteOccurrence, draftFromRange, moveOccurrence, undoOf, updateEvent, validate } from "./actions"
import { buildDemoEvents } from "./data"
import { parseTime } from "./fields"
import { countdown, dateKey, duration, rangeTitle, time, timeRange, timeShort } from "./format"
import { expand, findOccurrence, laneBars, layoutDay, searchEvents, viewTitle } from "./logic"
import { describe as describeRule, presetOf, seriesDates } from "./recurrence"
import type { CalendarEvent, Settings } from "./types"
import { fromWall, offsetLabel, toWall } from "./tz"

const TZ = "Asia/Tehran"
const settings: Settings = { weekStartsOn: 0, hour12: true, showWeekends: true, dimPast: true, workStart: 9, workEnd: 18, timeZone: TZ, density: "comfortable", weekNumbers: false }
const d = (y: number, m: number, day: number, h = 0, min = 0) => new Date(y, m - 1, day, h, min)

describe("time zones", () => {
  it("round-trips wall times through instants", () => {
    const wall = d(2026, 10, 20, 9, 45)
    expect(toWall(fromWall(wall, TZ), TZ).getTime()).toBe(wall.getTime())
    expect(toWall(fromWall(wall, "America/New_York"), "America/New_York").getTime()).toBe(wall.getTime())
  })
  it("labels offsets like the gutter does", () => {
    expect(offsetLabel(Date.UTC(2026, 9, 20), TZ)).toBe("GMT+3:30")
    expect(offsetLabel(Date.UTC(2026, 0, 20), "America/New_York")).toBe("GMT-5")
    expect(offsetLabel(Date.UTC(2026, 0, 20), "UTC")).toBe("GMT")
  })
})

describe("one formatter everywhere", () => {
  it("12h and 24h", () => {
    expect(time(d(2026, 10, 20, 13, 0), true)).toBe("1:00 PM")
    expect(time(d(2026, 10, 20, 9, 5), false)).toBe("09:05")
    expect(timeShort(d(2026, 10, 20, 10, 0), true)).toBe("10am")
    expect(timeShort(d(2026, 10, 20, 14, 30), true)).toBe("2:30pm")
    expect(timeRange(d(2026, 10, 20, 10), d(2026, 10, 20, 11, 30), true)).toBe("10:00 – 11:30 AM")
    expect(timeRange(d(2026, 10, 20, 11, 30), d(2026, 10, 20, 13), true)).toBe("11:30 AM – 1:00 PM")
  })
  it("ranges, durations, countdowns", () => {
    expect(rangeTitle(d(2026, 10, 18), d(2026, 10, 24))).toBe("Oct 18 – 24, 2026")
    expect(rangeTitle(d(2026, 10, 25), d(2026, 10, 31))).toBe("Oct 25 – 31, 2026")
    expect(rangeTitle(d(2026, 11, 29), d(2026, 12, 5))).toBe("Nov 29 – Dec 5, 2026")
    expect(rangeTitle(d(2026, 12, 27), d(2027, 1, 2))).toBe("Dec 27, 2026 – Jan 2, 2027")
    expect(duration(90)).toBe("1 h 30 min")
    expect(countdown(d(2026, 10, 20, 10, 25), d(2026, 10, 20, 10))).toBe("in 25 min")
  })
  it("titles per view", () => {
    expect(viewTitle("month", d(2026, 10, 15), settings, false)).toBe("October 2026")
    expect(viewTitle("week", d(2026, 10, 20), settings, false)).toBe("Oct 18 – 24, 2026")
    expect(viewTitle("day", d(2026, 10, 15), settings, false)).toBe("Thursday, October 15, 2026")
    expect(viewTitle("agenda", d(2026, 10, 15), settings, false)).toBe("Oct 15 – Nov 13, 2026")
  })
})

describe("typed times", () => {
  it("accepts the usual ways of writing a time", () => {
    expect(parseTime("2:30p")).toBe(14 * 60 + 30)
    expect(parseTime("2p")).toBe(14 * 60)
    expect(parseTime("14:30")).toBe(14 * 60 + 30)
    expect(parseTime("1430")).toBe(14 * 60 + 30)
    expect(parseTime("12am")).toBe(0)
    expect(parseTime("noon")).toBe(12 * 60)
    expect(parseTime("25:00")).toBeNull()
    expect(parseTime("tea")).toBeNull()
  })
})

describe("recurrence", () => {
  it("weekly on Mon and Wed", () => {
    expect(seriesDates({ freq: "weekly", interval: 1, byWeekday: [1, 3] }, "2026-10-05", "2026-10-05", "2026-10-18")).toEqual([
      "2026-10-05",
      "2026-10-07",
      "2026-10-12",
      "2026-10-14",
    ])
  })
  it("Thanksgiving: the 4th Thursday of November, yearly", () => {
    const dates = seriesDates({ freq: "yearly", interval: 1, nth: 4 }, "2020-11-26", "2026-01-01", "2027-12-31")
    expect(dates).toEqual(["2026-11-26", "2027-11-25"])
  })
  it("until, count and exdates", () => {
    expect(seriesDates({ freq: "daily", interval: 1, count: 3 }, "2026-10-01", "2026-10-01", "2026-12-01")).toEqual(["2026-10-01", "2026-10-02", "2026-10-03"])
    expect(seriesDates({ freq: "daily", interval: 2, until: "2026-10-05" }, "2026-10-01", "2026-10-01", "2026-12-01", ["2026-10-03"])).toEqual(["2026-10-01", "2026-10-05"])
  })
  it("describes rules the way the menu does", () => {
    const thu = d(2026, 10, 15)
    expect(describeRule({ freq: "weekly", interval: 1, byWeekday: [4] }, thu)).toBe("Weekly on Thursday")
    expect(describeRule({ freq: "monthly", interval: 1, nth: 3 }, thu)).toBe("Monthly on the 3rd Thursday")
    expect(describeRule({ freq: "weekly", interval: 1, byWeekday: [1, 2, 3, 4, 5] }, thu)).toBe("Every weekday")
    expect(presetOf({ freq: "weekly", interval: 1, byWeekday: [4] }, thu)).toBe("weekly")
  })
})

describe("layout", () => {
  it("puts overlapping meetings side by side (9:00 and 9:45)", () => {
    const day = d(2026, 10, 20)
    const placed = layoutDay(
      [
        { key: "a", start: d(2026, 10, 20, 9), end: d(2026, 10, 20, 10, 30) },
        { key: "b", start: d(2026, 10, 20, 9, 45), end: d(2026, 10, 20, 11) },
        { key: "c", start: d(2026, 10, 20, 14), end: d(2026, 10, 20, 15) },
      ],
      day
    )
    const by = Object.fromEntries(placed.map((p) => [p.item.key, p]))
    expect(by.a.cols).toBe(2)
    expect(by.a.col).not.toBe(by.b.col)
    expect(by.c.cols).toBe(1)
  })
  it("lays multi-day bars into lanes", () => {
    const week = Array.from({ length: 7 }, (_, i) => d(2026, 10, 18 + i))
    const ev = (id: string, s: Date, e: Date) => ({ key: id, event: { id } as CalendarEvent, start: s, end: e, allDay: true })
    const segs = laneBars([ev("launch", d(2026, 10, 18), d(2026, 10, 22)), ev("sales", d(2026, 10, 19), d(2026, 10, 21))], week)
    expect(segs.map((s) => [s.item.key, s.from, s.to, s.lane])).toEqual([
      ["launch", 0, 3, 0],
      ["sales", 1, 2, 1],
    ])
  })
})

describe("the demo data", () => {
  const events = buildDemoEvents(d(2026, 10, 24, 12), TZ)
  const v = { me: "john-admin", hidden: [] as string[], team: [] as string[] }
  it("keeps the prompt's fixes: Sales Conference is two all-day days, categories match", () => {
    const sales = events.find((e) => e.id === "sales-conference")!
    expect(sales.allDay && sales.start === "2026-10-19" && sales.end === "2026-10-20").toBe(true)
    expect(events.find((e) => e.id === "team-meeting-a")!.categoryId).toBe("business")
    expect(events.find((e) => e.id === "review-contracts")!.description).toBe("Review vendor and client contracts")
  })
  it("every category has at least two events", () => {
    const mine = events.filter((e) => !["sarah", "michael", "emma", "david", "jessica", "alex", "lisa", "priya", "marcus", "nora", "ryan", "tom"].includes(e.id.split("-")[0]))
    for (const c of ["family", "business", "personal", "holiday", "etc"]) expect(mine.filter((e) => e.categoryId === c).length).toBeGreaterThanOrEqual(2)
  })
  it("expands the gym series into the week", () => {
    const week = expand(events, d(2026, 10, 18), d(2026, 10, 25), TZ).filter((o) => o.event.id === "gym")
    expect(week.map((o) => dateKey(o.start))).toEqual(["2026-10-19", "2026-10-21"])
  })
  it("search finds by person and by place", () => {
    expect(searchEvents(events, "daniel", [{ id: "daniel-scott", name: "Daniel Scott", email: "daniel@x" }], TZ, d(2026, 10, 24), v)[0]?.event.id).toBe("lunch-client")
    expect(searchEvents(events, "innovation lab", [], TZ, d(2026, 10, 24), v)[0]?.event.id).toBe("dev-workshop")
  })
})

describe("edits", () => {
  const events = buildDemoEvents(d(2026, 10, 24, 12), TZ)
  it("validates title and order", () => {
    const draft = draftFromRange(d(2026, 10, 20, 9), d(2026, 10, 20, 10), false, { tz: TZ, me: "john-admin", categoryId: "business" })
    expect(validate(draft).title).toBe("Title is required")
    expect(validate({ ...draft, title: "x", endTime: 8 * 60 }).end).toBeDefined()
    expect(validate({ ...draft, title: "x" })).toEqual({})
  })
  it("moves one date of a series out on its own, and undo puts it back", () => {
    const o = findOccurrence(events, "one-on-one-sarah@2026-10-22", TZ)!
    const after = moveOccurrence(events, o, d(2026, 10, 22, 16), d(2026, 10, 22, 16, 30), "this", TZ)
    const master = after.find((e) => e.id === "one-on-one-sarah")!
    expect(master.exdates).toContain("2026-10-22")
    expect(after.length).toBe(events.length + 1)
    expect(undoOf(events, after)(after)).toEqual(events)
  })
  it("deletes this and following by ending the series", () => {
    const o = findOccurrence(events, "gym@2026-10-21", TZ)!
    const after = deleteOccurrence(events, o, "following", TZ)
    expect(after.find((e) => e.id === "gym")!.recurrence!.until).toBe("2026-10-20")
  })
  it("creates and updates a single event", () => {
    const draft = { ...draftFromRange(d(2026, 10, 20, 9), d(2026, 10, 20, 10), false, { tz: TZ, me: "john-admin", categoryId: "business" }), title: "Roadmap" }
    const { events: withNew, event } = createEvent(events, draft)
    const o = findOccurrence(withNew, event.id, TZ)!
    expect(o.start.getHours()).toBe(9)
    const updated = updateEvent(withNew, o, { ...draft, title: "Roadmap v2" }, "all", TZ)
    expect(updated.find((e) => e.id === event.id)!.title).toBe("Roadmap v2")
  })
})

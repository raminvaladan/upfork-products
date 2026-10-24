import { addDays, differenceInCalendarDays, startOfWeek } from "date-fns"
import { dateKey, parseDateKey } from "./format"
import { ME } from "./people"
import type { Attendee, CalendarCategory, CalendarEvent, CategoryColor, Recurrence, Rsvp, Settings } from "./types"
import { fromWall, localTimeZone } from "./tz"

export const DEFAULT_CATEGORIES: CalendarCategory[] = [
  { id: "family", name: "Family", color: "amber" },
  { id: "business", name: "Business", color: "violet" },
  { id: "personal", name: "Personal", color: "rose" },
  { id: "holiday", name: "Holiday", color: "emerald" },
  { id: "etc", name: "Etc", color: "sky" },
]

/**
 * The five category recipes, written out in full so Tailwind sees every class. `chip` is the filled look (all-day
 * events), `soft` the lighter one for timed chips in the month grid; time-grid blocks lay `fill` over an opaque
 * base and take `text` (so overlapping blocks never show through); `bar` is the 500-shade accent bar, `dot` the
 * dots, `check` the filter checkbox.
 */
export const COLORS: Record<CategoryColor, { chip: string; soft: string; hover: string; fill: string; fillHover: string; text: string; bar: string; dot: string; check: string; ring: string }> = {
  amber: {
    chip: "bg-amber-200/50 text-amber-950/80 dark:bg-amber-400/25 dark:text-amber-200",
    soft: "bg-amber-200/25 text-amber-950/80 dark:bg-amber-400/12 dark:text-amber-200",
    hover: "hover:bg-amber-200/70 dark:hover:bg-amber-400/35",
    fill: "bg-amber-200/50 dark:bg-amber-400/25",
    fillHover: "group-hover/event:bg-amber-200/70 dark:group-hover/event:bg-amber-400/35",
    text: "text-amber-950/80 dark:text-amber-200",
    bar: "before:bg-amber-500",
    dot: "bg-amber-500",
    check: "data-checked:border-amber-400 data-checked:bg-amber-400 dark:data-checked:bg-amber-400 data-checked:text-amber-950",
    ring: "ring-amber-500",
  },
  violet: {
    chip: "bg-violet-200/50 text-violet-950/80 dark:bg-violet-400/25 dark:text-violet-200",
    soft: "bg-violet-200/25 text-violet-950/80 dark:bg-violet-400/12 dark:text-violet-200",
    hover: "hover:bg-violet-200/70 dark:hover:bg-violet-400/35",
    fill: "bg-violet-200/50 dark:bg-violet-400/25",
    fillHover: "group-hover/event:bg-violet-200/70 dark:group-hover/event:bg-violet-400/35",
    text: "text-violet-950/80 dark:text-violet-200",
    bar: "before:bg-violet-500",
    dot: "bg-violet-500",
    check: "data-checked:border-violet-400 data-checked:bg-violet-400 dark:data-checked:bg-violet-400 data-checked:text-violet-950",
    ring: "ring-violet-500",
  },
  rose: {
    chip: "bg-rose-200/50 text-rose-950/80 dark:bg-rose-400/25 dark:text-rose-200",
    soft: "bg-rose-200/25 text-rose-950/80 dark:bg-rose-400/12 dark:text-rose-200",
    hover: "hover:bg-rose-200/70 dark:hover:bg-rose-400/35",
    fill: "bg-rose-200/50 dark:bg-rose-400/25",
    fillHover: "group-hover/event:bg-rose-200/70 dark:group-hover/event:bg-rose-400/35",
    text: "text-rose-950/80 dark:text-rose-200",
    bar: "before:bg-rose-500",
    dot: "bg-rose-500",
    check: "data-checked:border-rose-400 data-checked:bg-rose-400 dark:data-checked:bg-rose-400 data-checked:text-rose-950",
    ring: "ring-rose-500",
  },
  emerald: {
    chip: "bg-emerald-200/50 text-emerald-950/80 dark:bg-emerald-400/25 dark:text-emerald-200",
    soft: "bg-emerald-200/25 text-emerald-950/80 dark:bg-emerald-400/12 dark:text-emerald-200",
    hover: "hover:bg-emerald-200/70 dark:hover:bg-emerald-400/35",
    fill: "bg-emerald-200/50 dark:bg-emerald-400/25",
    fillHover: "group-hover/event:bg-emerald-200/70 dark:group-hover/event:bg-emerald-400/35",
    text: "text-emerald-950/80 dark:text-emerald-200",
    bar: "before:bg-emerald-500",
    dot: "bg-emerald-500",
    check: "data-checked:border-emerald-400 data-checked:bg-emerald-400 dark:data-checked:bg-emerald-400 data-checked:text-emerald-950",
    ring: "ring-emerald-500",
  },
  sky: {
    chip: "bg-sky-200/50 text-sky-950/80 dark:bg-sky-400/25 dark:text-sky-200",
    soft: "bg-sky-200/25 text-sky-950/80 dark:bg-sky-400/12 dark:text-sky-200",
    hover: "hover:bg-sky-200/70 dark:hover:bg-sky-400/35",
    fill: "bg-sky-200/50 dark:bg-sky-400/25",
    fillHover: "group-hover/event:bg-sky-200/70 dark:group-hover/event:bg-sky-400/35",
    text: "text-sky-950/80 dark:text-sky-200",
    bar: "before:bg-sky-500",
    dot: "bg-sky-500",
    check: "data-checked:border-sky-400 data-checked:bg-sky-400 dark:data-checked:bg-sky-400 data-checked:text-sky-950",
    ring: "ring-sky-500",
  },
}

export function defaultSettings(): Settings {
  return {
    weekStartsOn: 0,
    hour12: true,
    showWeekends: true,
    dimPast: true,
    workStart: 9,
    workEnd: 18,
    timeZone: localTimeZone(),
    density: "comfortable",
    weekNumbers: false,
  }
}

/** The demo's busiest week (Product Launch, the overlapping meetings of the 20th) is the week of Oct 18, 2026. */
const ANCHOR = new Date(2026, 9, 18)

/**
 * The demo calendar, moved by whole weeks so its busiest week is the visitor's current week (weekdays stay right:
 * the 1:1 is always a Thursday). Holidays are yearly series on their real dates.
 */
export function buildDemoEvents(now: Date, timeZone: string): CalendarEvent[] {
  const shift = 7 * Math.round(differenceInCalendarDays(startOfWeek(now), ANCHOR) / 7)
  const day = (md: string) => addDays(parseDateKey(`2026-${md}`), shift)
  const date = (md: string) => dateKey(day(md))
  const at = (md: string, hm: string) => {
    const d = day(md)
    const [h, m] = hm.split(":").map(Number)
    d.setHours(h, m, 0, 0)
    return new Date(fromWall(d, timeZone)).toISOString()
  }
  const people = (...ids: string[]): Attendee[] => ids.map((id) => ({ personId: id, rsvp: "accepted" as Rsvp }))
  const rsvp = (list: Attendee[], id: string, r: Rsvp) => list.map((a) => (a.personId === id ? { ...a, rsvp: r } : a))
  const weekly = (...days: number[]): Recurrence => ({ freq: "weekly", interval: 1, byWeekday: days as Recurrence["byWeekday"] })
  const timed = (id: string, title: string, md: string, from: string, to: string, rest: Partial<CalendarEvent>, endMd = md): CalendarEvent => ({
    id,
    title,
    start: at(md, from),
    end: at(endMd, to),
    timeZone,
    categoryId: "business",
    organizerId: ME.id,
    reminders: [10],
    ...rest,
  })
  const allDay = (id: string, title: string, from: string, to: string, rest: Partial<CalendarEvent>): CalendarEvent => ({
    id,
    title,
    start: from,
    end: to,
    allDay: true,
    categoryId: "business",
    organizerId: ME.id,
    ...rest,
  })
  const meet = (code: string) => `https://meet.example.com/${code}`
  const holiday = (id: string, title: string, start: string, rule: Recurrence, description: string) =>
    allDay(id, title, start, start, { categoryId: "holiday", recurrence: rule, description, organizerId: undefined })

  return [
    allDay("budget-review", "Quarterly Budget Review", date("10-02"), date("10-02"), {
      location: "Main Conference Hall",
      description: "Strategic planning for next year",
      attendees: people("jessica-martinez", "michael-chen", "tom-bradley"),
    }),
    timed("project-deadline", "Project Deadline", "10-06", "13:00", "15:30", {
      location: "Office",
      description: "Submit final deliverables",
      attendees: people("michael-chen", "david-park", "emma-wilson"),
    }),
    timed("team-meeting-a", "Team Meeting", "10-15", "10:00", "11:00", {
      location: "Conference Room A",
      description: "Weekly team sync",
      videoUrl: meet("ktw-rmqa-fhp"),
      attendees: people("michael-chen", "sarah-johnson", "emma-wilson", "david-park"),
    }),
    timed("lunch-client", "Lunch with Client", "10-16", "12:00", "13:15", {
      location: "Downtown Cafe",
      description: "Discuss new project requirements",
      attendees: people("sarah-johnson", "daniel-scott"),
      reminders: [30],
    }),
    allDay("product-launch", "Product Launch", date("10-18"), date("10-21"), {
      description: "<p>New product release</p><ul><li>Launch post and changelog go live on day one</li><li>Press briefings on day two</li></ul>",
      organizerId: "sarah-johnson",
      attendees: [...people("michael-chen", "emma-wilson", "lisa-nguyen", "marcus-webb"), { personId: ME.id, rsvp: "accepted" }],
    }),
    allDay("sales-conference", "Sales Conference", date("10-19"), date("10-20"), {
      location: "Downtown Cafe",
      description: "Meet new clients and partners",
      attendees: rsvp(people("sarah-johnson", "marcus-webb", "grace-hall"), "grace-hall", "tentative"),
    }),
    timed("team-meeting-b", "Team Meeting", "10-20", "09:00", "10:30", {
      location: "Conference Room A",
      description: "Weekly team sync",
      videoUrl: meet("ktw-rmqa-fhp"),
      attendees: rsvp(people("michael-chen", "sarah-johnson", "emma-wilson", "david-park"), "david-park", "tentative"),
    }),
    timed("design-sync", "Design Sync", "10-20", "09:45", "11:00", {
      location: "Conference Room A",
      description: "Weekly team sync",
      organizerId: "emma-wilson",
      videoUrl: meet("dsn-vqpl-wze"),
      attendees: [...people("priya-patel", "alex-thompson"), { personId: ME.id, rsvp: "tentative" }],
    }),
    timed("review-contracts", "Review contracts", "10-20", "14:00", "15:30", {
      location: "Conference Room A",
      description: "Review vendor and client contracts",
      categoryId: "etc",
      attendees: rsvp(people("tom-bradley", "jessica-martinez"), "jessica-martinez", "pending"),
    }),
    timed("kids-play", "Kids' school play", "10-22", "18:00", "19:30", {
      location: "Riverside Elementary, auditorium",
      description: "Sam plays the narrator. Doors open at 5:30, get there early for seats.",
      categoryId: "family",
      reminders: [60],
    }),
    timed("dentist", "Dentist appointment", "10-23", "16:00", "16:45", {
      location: "Bright Smile Dental",
      description: "Six-month checkup",
      categoryId: "personal",
      reminders: [60, 24 * 60],
    }),
    timed("marketing-strategy", "Marketing Strategy Session", "10-24", "10:00", "15:30", {
      location: "Marketing Department",
      description: "<p>Quarterly marketing planning</p><ul><li>Review last quarter's campaigns</li><li>Agree on <strong>three</strong> priorities for next quarter</li></ul>",
      attendees: rsvp(people("sarah-johnson", "lisa-nguyen", "marcus-webb"), "marcus-webb", "declined"),
    }),
    timed("family-dinner", "Family dinner", "10-25", "19:00", "21:00", {
      location: "Mom and Dad's",
      description: "Bring dessert.",
      categoryId: "family",
    }),
    allDay("shareholders", "Annual Shareholders Meeting", date("11-01"), date("11-01"), {
      location: "Grand Conference Center",
      description: "Presentation of yearly results",
      categoryId: "etc",
      attendees: people("jessica-martinez", "tom-bradley", "michael-chen"),
    }),
    timed(
      "dev-workshop",
      "Product Development Workshop",
      "11-10",
      "09:00",
      "17:00",
      {
        location: "Innovation Lab",
        description: "Brainstorming for new features",
        attendees: rsvp(people("david-park", "emma-wilson", "priya-patel", "alex-thompson", "ryan-obrien"), "ryan-obrien", "pending"),
      },
      "11-11"
    ),
    timed("gym", "Gym session", "10-05", "07:00", "08:00", {
      location: "Northside Fitness",
      categoryId: "personal",
      recurrence: weekly(1, 3),
      reminders: [],
    }),
    timed("one-on-one-sarah", "1:1 with Sarah", "10-01", "15:00", "15:30", {
      description: "Weekly check-in: priorities, blockers, anything on your mind.",
      videoUrl: meet("oon-sjhn-qpd"),
      recurrence: weekly(4),
      attendees: people("sarah-johnson"),
    }),
    holiday("halloween", "Halloween", "2020-10-31", { freq: "yearly", interval: 1 }, "Costume party in the office at 4 PM."),
    holiday("thanksgiving", "Thanksgiving", "2020-11-26", { freq: "yearly", interval: 1, nth: 4 }, "Office closed."),
    holiday("christmas", "Christmas Day", "2020-12-25", { freq: "yearly", interval: 1 }, "Office closed."),
    holiday("new-year", "New Year's Day", "2021-01-01", { freq: "yearly", interval: 1 }, "Office closed."),

    // Teammates' own calendars (Team calendars): you are not on these.
    ...[
      timed("sarah-pipeline", "Pipeline review", "10-08", "11:00", "12:00", { recurrence: weekly(4), attendees: people("marcus-webb") }),
      timed("sarah-onboarding", "Onboarding call · Lumen Analytics", "10-20", "13:00", "14:00", { attendees: people("grace-hall"), videoUrl: meet("onb-lmna-xtr") }),
      timed("michael-hiring", "Hiring panel", "10-21", "14:00", "16:00", { attendees: people("nora-kim", "david-park") }),
      timed("michael-architecture", "Architecture review", "10-09", "10:00", "11:30", { recurrence: weekly(5), attendees: people("david-park", "alex-thompson") }),
      timed("emma-critique", "Design critique", "10-05", "15:00", "16:00", { recurrence: weekly(1), attendees: people("priya-patel") }),
      timed("emma-interviews", "User interviews", "10-22", "10:00", "12:00", { attendees: people("priya-patel") }),
      timed("david-planning", "Sprint planning", "10-05", "10:00", "11:00", { recurrence: { freq: "weekly", interval: 2, byWeekday: [1] }, attendees: people("alex-thompson", "michael-chen") }),
      timed("jessica-close", "Month-end close", "10-29", "13:00", "16:00", { attendees: people("tom-bradley") }),
      allDay("alex-ooo", "Out of office", date("10-23"), date("10-23"), { kind: "out-of-office", categoryId: "personal", description: "Moving day." }),
      timed("alex-oncall", "On-call handover", "10-09", "16:00", "16:30", { recurrence: weekly(5), attendees: people("david-park") }),
      timed("lisa-campaign", "Campaign review", "10-21", "11:00", "12:00", { attendees: people("sarah-johnson", "ryan-obrien") }),
      timed("priya-readout", "Research readout", "10-20", "16:00", "17:00", { attendees: people("emma-wilson") }),
      timed("marcus-partner", "Partner call · Brightline", "10-07", "09:00", "09:45", { recurrence: weekly(3), videoUrl: meet("prt-brgt-lnm") }),
      timed("nora-brand", "Brand workshop", "10-23", "13:00", "15:00", { attendees: people("lisa-nguyen") }),
      timed("ryan-editorial", "Editorial planning", "10-06", "10:00", "10:45", { recurrence: weekly(2), attendees: people("sarah-johnson") }),
      timed("tom-redlines", "Contract redlines", "10-22", "14:00", "15:00", { attendees: people("jessica-martinez") }),
    ].map((e) => ({ ...e, organizerId: e.id.startsWith("alex") ? "alex-thompson" : TEAM_OWNER[e.id.split("-")[0]], reminders: [] })),
  ]
}

const TEAM_OWNER: Record<string, string> = {
  sarah: "sarah-johnson",
  michael: "michael-chen",
  emma: "emma-wilson",
  david: "david-park",
  jessica: "jessica-martinez",
  lisa: "lisa-nguyen",
  priya: "priya-patel",
  marcus: "marcus-webb",
  nora: "nora-kim",
  ryan: "ryan-obrien",
  tom: "tom-bradley",
}

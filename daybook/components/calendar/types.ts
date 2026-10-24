export type View = "month" | "week" | "day" | "agenda"

export type CategoryColor = "amber" | "violet" | "rose" | "emerald" | "sky"

/** A calendar of your own ("Family", "Business"…): the event's category and its colour. */
export interface CalendarCategory {
  id: string
  name: string
  color: CategoryColor
}

export interface Person {
  id: string
  name: string
  email: string
  /** Path or URL of the profile photo. Initials show only when it fails to load. */
  avatar?: string
  role?: string
  /** A guest from outside the team (a client), shown with "(client)". */
  external?: boolean
}

export type Rsvp = "accepted" | "tentative" | "declined" | "pending"

export interface Attendee {
  personId: string
  rsvp: Rsvp
}

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6

export interface Recurrence {
  freq: "daily" | "weekly" | "monthly" | "yearly"
  /** Every `interval` days, weeks, months or years. */
  interval: number
  /** Weekly: the days of the week (0 = Sunday). */
  byWeekday?: Weekday[]
  /** Monthly or yearly on the nth weekday of the month (1–4, or -1 for the last); without it, on the same date. */
  nth?: number
  /** The last date an occurrence may start on, YYYY-MM-DD in the event's time zone. */
  until?: string
  /** Stop after this many occurrences. */
  count?: number
}

export type EventKind = "event" | "out-of-office"

export interface CalendarEvent {
  id: string
  title: string
  /** Basic rich text (p, strong, em, a, ul, ol, li) or plain text. */
  description?: string
  /** Timed events: an ISO instant. All-day events: the first day, YYYY-MM-DD. */
  start: string
  /** Timed events: an ISO instant (exclusive). All-day events: the last day, YYYY-MM-DD (inclusive). */
  end: string
  allDay?: boolean
  /** The time zone the times were entered in (IANA). Defaults to the calendar's. */
  timeZone?: string
  location?: string
  /** One of the calendars (categories). */
  categoryId: string
  kind?: EventKind
  /** Defaults to the signed-in user. */
  organizerId?: string
  attendees?: Attendee[]
  videoUrl?: string
  /** Minutes before the start. */
  reminders?: number[]
  recurrence?: Recurrence
  /** Dates (YYYY-MM-DD, event time zone) taken out of the series. */
  exdates?: string[]
  /** An occurrence edited on its own: the series it came from and the date it replaced. */
  recurringEventId?: string
  originalDate?: string
}

/** One appearance of an event in a range: a single event, or one date of a series. Times are wall-clock times in the calendar's time zone. */
export interface Occurrence {
  /** event.id, or event.id@YYYY-MM-DD for one date of a series. */
  key: string
  event: CalendarEvent
  start: Date
  /** Exclusive. All-day events end at midnight after their last day. */
  end: Date
  allDay: boolean
  /** The series date (recurring events only). */
  date?: string
  /** Shown from a teammate's calendar (Team calendars), not yours. */
  owner?: string
}

export interface Settings {
  weekStartsOn: 0 | 1
  hour12: boolean
  showWeekends: boolean
  /** Past events are drawn at 60% opacity. */
  dimPast: boolean
  /** Working hours, 0–24. */
  workStart: number
  workEnd: number
  /** IANA time zone the calendar is shown in. */
  timeZone: string
  density: "comfortable" | "compact"
  weekNumbers: boolean
}

export type Scope = "this" | "following" | "all"

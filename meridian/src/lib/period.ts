import { endOfMonth, startOfMonth, startOfQuarter, startOfYear, subMonths } from "date-fns"

import { formatDate, formatDefaults } from "@/lib/format"

/**
 * The global period (§10.2): one choice in the header, stored in `?period=` (custom ranges add `?from=` and `?to=`).
 * Period-aware pages read the resolved range from `useWorkspace()`.
 */

export const periods = ["this-month", "last-month", "qtd", "ytd", "last-12-months", "custom"] as const
export type Period = (typeof periods)[number]
export const defaultPeriod: Period = "this-month"

export const periodLabels: Record<Period, string> = {
  "this-month": "This month",
  "last-month": "Last month",
  qtd: "Quarter to date",
  ytd: "Year to date",
  "last-12-months": "Last 12 months",
  custom: "Custom…",
}

/** Shorter labels for the header button. */
export const periodShortLabels: Record<Period, string> = {
  "this-month": "This month",
  "last-month": "Last month",
  qtd: "QTD",
  ytd: "YTD",
  "last-12-months": "Last 12 months",
  custom: "Custom",
}

/** The period in a sentence: "Revenue this month", "Company-wide performance for this quarter so far". */
export const periodPhrases: Record<Exclude<Period, "custom">, string> = {
  "this-month": "this month",
  "last-month": "last month",
  qtd: "this quarter so far",
  ytd: "this year so far",
  "last-12-months": "the last 12 months",
}

/** The period as words, or its dates for a custom range ("Oct 5 – Oct 18, 2026"). */
export function periodPhrase(period: Period, range: DateRange) {
  return period === "custom" ? formatRange(range) : periodPhrases[period]
}

export type DateRange = { from: Date; to: Date }

/** The calendar day `now` falls on in the workspace time zone, as a local-midnight Date (what date-fns works in). */
function workspaceDay(now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: formatDefaults.timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now)
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
  return new Date(get("year"), get("month") - 1, get("day"))
}

/** Inclusive date range of a period, in calendar days. `custom` uses the given range (or falls back to this month). */
export function periodRange(period: Period, now: Date, custom?: Partial<DateRange>): DateRange {
  const day = workspaceDay(now)
  switch (period) {
    case "last-month": {
      const previous = subMonths(day, 1)
      return { from: startOfMonth(previous), to: endOfMonth(previous) }
    }
    case "qtd":
      return { from: startOfQuarter(day), to: day }
    case "ytd":
      return { from: startOfYear(day), to: day }
    case "last-12-months":
      return { from: startOfMonth(subMonths(day, 11)), to: day }
    case "custom":
      if (custom?.from && custom.to) {
        return custom.from <= custom.to ? { from: custom.from, to: custom.to } : { from: custom.to, to: custom.from }
      }
      return { from: startOfMonth(day), to: day }
    default:
      return { from: startOfMonth(day), to: day }
  }
}

/** "Oct 1 – Oct 28, 2026" (or "Nov 3, 2025 – Feb 2, 2026" across years). Calendar days, never shifted by a zone. */
export function formatRange(range: DateRange) {
  const iso = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`
  const sameYear = range.from.getFullYear() === range.to.getFullYear()
  return `${formatDate(iso(range.from), sameYear ? "short" : "medium")} – ${formatDate(iso(range.to), "medium")}`
}

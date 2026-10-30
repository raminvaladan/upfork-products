import { today } from "@/lib/data/clock"

/**
 * Every number, amount, date and identifier on screen goes through this file (§9.1–§9.2). No `toFixed`, no string
 * concatenation for money. Negative numbers use the true minus sign (U+2212); deltas always show their sign.
 *
 * Defaults come from `formatDefaults` below. Settings → General's date and number formats replace them app-wide
 * (`applyFormatPreferences`, called by FormatPreferences in components/providers.tsx); the entity switcher passes its
 * currency. The interface language stays English whatever the number format: dates are written in English.
 */

export const MINUS = "−"
const BULLET = "•"
const DASH = "—"

/** Settings → General → Date format: "Oct 31, 2026", "31 Oct 2026" or "2026-10-31". */
export type DateOrder = "medium" | "day-first" | "iso"

export const formatDefaults = {
  /** Numbers and money: grouping, decimal mark, where the currency symbol goes (Settings → Number format). */
  locale: "en-US",
  /** Dates (Settings → Date format). */
  dateFormat: "medium" as DateOrder,
  currency: "USD",
  /** Settings → General → Timezone default: (UTC−05:00) Eastern Time — New York. Saved, not applied (README). */
  timeZone: "America/New_York",
}

/** The formats the app starts with — what the server renders and what the first client render must match. */
export const defaultFormatPreferences = { locale: "en-US", dateFormat: "medium" as DateOrder }
export type FormatPreferences = typeof defaultFormatPreferences

/**
 * Makes these the formats every formatter uses from now on. Formatted text already on screen doesn't change by
 * itself: FormatPreferences re-renders the app (and refetches the queries, whose labels were formatted) on a change.
 */
export function applyFormatPreferences(preferences: FormatPreferences) {
  formatDefaults.locale = preferences.locale
  formatDefaults.dateFormat = preferences.dateFormat
}

/** English either way: month first (en-US) or day first (en-GB); ISO dates are assembled from parts. */
const dateLocaleFor = (order: DateOrder) => (order === "day-first" ? "en-GB" : "en-US")

type Locale = { locale?: string }

// Intl formatters are costly to build and tables format thousands of cells: build each one once.
const numberFormats = new Map<string, Intl.NumberFormat>()
function numberFormat(locale: string, options: Intl.NumberFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`
  let format = numberFormats.get(key)
  if (!format) {
    format = new Intl.NumberFormat(locale, options)
    numberFormats.set(key, format)
  }
  return format
}

const dateFormats = new Map<string, Intl.DateTimeFormat>()
function dateFormat(locale: string, options: Intl.DateTimeFormatOptions) {
  const key = `${locale}|${JSON.stringify(options)}`
  let format = dateFormats.get(key)
  if (!format) {
    format = new Intl.DateTimeFormat(locale, options)
    dateFormats.set(key, format)
  }
  return format
}

/** Joins Intl parts, with the true minus sign wherever the locale used a hyphen-minus. */
function joinParts(parts: Intl.NumberFormatPart[]) {
  return parts.map((part) => (part.type === "minusSign" ? MINUS : part.value)).join("")
}

// ---------------------------------------------------------------------------------------------------------------
// Money

export type MoneyOptions = Locale & {
  currency?: string
  /** `$1.1M`, `$336.4K` (one decimal, trailing .0 dropped). Values under 1,000 keep their normal form. */
  compact?: boolean
  /** Always show the sign: `+$12.00`, `−$8.40` (zero has none). */
  sign?: boolean
  /** Decimal places, or "auto" for prices: ≥ 1 → 2, 0.01–1 → 4, below 0.01 → 3 significant digits (fixes D18). */
  precision?: number | "auto"
}

function moneyOptions(value: number, options: MoneyOptions): Intl.NumberFormatOptions {
  const { currency = formatDefaults.currency, compact = false, sign = false, precision = 2 } = options
  const base: Intl.NumberFormatOptions = {
    style: "currency",
    currency,
    signDisplay: sign ? "exceptZero" : "negative",
  }
  const magnitude = Math.abs(value)
  if (compact && magnitude >= 1000) {
    return { ...base, notation: "compact", maximumFractionDigits: 1, minimumFractionDigits: 0 }
  }
  if (precision === "auto") {
    if (magnitude === 0 || magnitude >= 1) return { ...base, minimumFractionDigits: 2, maximumFractionDigits: 2 }
    if (magnitude >= 0.01) return { ...base, minimumFractionDigits: 4, maximumFractionDigits: 4 }
    return { ...base, maximumSignificantDigits: 3 }
  }
  return { ...base, minimumFractionDigits: precision, maximumFractionDigits: precision }
}

/** The parts of a formatted amount, for components that style the symbol and cents apart (<Money>). */
export function formatMoneyParts(value: number, options: MoneyOptions = {}): Intl.NumberFormatPart[] {
  const locale = options.locale ?? formatDefaults.locale
  return numberFormat(locale, moneyOptions(value, options)).formatToParts(value)
}

export function formatMoney(value: number, options: MoneyOptions = {}): string {
  if (!Number.isFinite(value)) return DASH
  return joinParts(formatMoneyParts(value, options))
}

const SUBSCRIPT_DIGITS = "₀₁₂₃₄₅₆₇₈₉"
const subscript = (n: number) => [...String(n)].map((d) => SUBSCRIPT_DIGITS[Number(d)]).join("")

/**
 * A price with adaptive precision (§9.1). With `subscript`, tiny prices fold their run of zeros:
 * 0.0000121 → `$0.0₄121` (four zeros after the point), for dense tables.
 */
export function formatPrice(
  value: number,
  options: Omit<MoneyOptions, "precision" | "compact"> & { subscript?: boolean } = {},
): string {
  if (!Number.isFinite(value)) return DASH
  const parts = formatMoneyParts(value, { ...options, precision: "auto" })
  if (options.subscript) {
    const fraction = parts.find((part) => part.type === "fraction")
    const zeros = fraction?.value.match(/^0*/)?.[0].length ?? 0
    if (fraction && Math.abs(value) < 0.01 && zeros >= 4) {
      fraction.value = `0${subscript(zeros)}${fraction.value.slice(zeros)}`
    }
  }
  return joinParts(parts)
}

// ---------------------------------------------------------------------------------------------------------------
// Numbers, percentages, quantities

export function formatNumber(
  value: number,
  options: Locale & { decimals?: number; compact?: boolean; sign?: boolean } = {},
): string {
  if (!Number.isFinite(value)) return DASH
  const { locale = formatDefaults.locale, decimals, compact = false, sign = false } = options
  const format = numberFormat(locale, {
    notation: compact && Math.abs(value) >= 1000 ? "compact" : "standard",
    minimumFractionDigits: decimals ?? 0,
    maximumFractionDigits: decimals ?? (compact ? 1 : 2),
    signDisplay: sign ? "exceptZero" : "negative",
  })
  return joinParts(format.formatToParts(value))
}

/** `value` is in percent: formatPercent(12.2) → "12.2%"; with sign → "+12.2%", "−8.4%". */
export function formatPercent(value: number, options: Locale & { decimals?: number; sign?: boolean } = {}): string {
  if (!Number.isFinite(value)) return DASH
  const { locale = formatDefaults.locale, decimals = 1, sign = false } = options
  const format = numberFormat(locale, {
    style: "percent",
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
    signDisplay: sign ? "exceptZero" : "negative",
  })
  return joinParts(format.formatToParts(value / 100))
}

/** Holdings quantities (crypto units, fund units): up to 4 decimals, trailing zeros trimmed; dust keeps 3 digits. */
export function formatQuantity(value: number, options: Locale & { maxDecimals?: number } = {}): string {
  if (!Number.isFinite(value)) return DASH
  const { locale = formatDefaults.locale, maxDecimals = 4 } = options
  const magnitude = Math.abs(value)
  const format =
    magnitude > 0 && magnitude < 10 ** -maxDecimals
      ? numberFormat(locale, { maximumSignificantDigits: 3, signDisplay: "negative" })
      : numberFormat(locale, { maximumFractionDigits: maxDecimals, signDisplay: "negative" })
  return joinParts(format.formatToParts(value))
}

// ---------------------------------------------------------------------------------------------------------------
// Dates (one style app-wide, fixes D24)

export type DateInput = Date | string | number
/** `weekday` → "Fri, Oct 30" (feeds and day headers); add `year: true` for another year's day. */
export type DateStyle = "short" | "medium" | "relative" | "weekday"

type DateOptions = Locale & {
  timeZone?: string
  /** "now" for relative dates; defaults to the app clock (lib/data/clock.ts). */
  now?: Date
  /** How a past date reads in relative style: "3 days ago" (default) or "3 days overdue" (due dates). */
  past?: "ago" | "overdue"
  /** Relative style shows dates up to this many days away; further ones fall back to the medium date. */
  within?: number
  /** Short and weekday styles: add the year (a day in another year). */
  year?: boolean
  /** One date format for this call (the Settings preview); defaults to Settings → Date format. */
  order?: DateOrder
}

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/
const DAY_MS = 86_400_000

/**
 * A date-only string ("2026-10-31") is a calendar day, not an instant: it is read and shown in UTC so no time zone
 * moves it to the day before. Anything else is an instant, shown in the workspace time zone.
 */
function toInstant(input: DateInput, timeZone: string): { date: Date; zone: string } {
  if (typeof input === "string" && DATE_ONLY.test(input)) return { date: new Date(`${input}T00:00:00Z`), zone: "UTC" }
  return { date: input instanceof Date ? input : new Date(input), zone: timeZone }
}

/** Days since the epoch of the calendar day `date` falls on in `timeZone`. */
function calendarDay(date: Date, timeZone: string) {
  const parts = dateFormat("en-US", { timeZone, year: "numeric", month: "numeric", day: "numeric" }).formatToParts(date)
  const get = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((part) => part.type === type)?.value)
  return Date.UTC(get("year"), get("month") - 1, get("day")) / DAY_MS
}

/** Whole calendar days from `now` to `input` (negative = past), in the workspace time zone. */
export function daysFromNow(input: DateInput, options: { now?: Date; timeZone?: string } = {}) {
  const timeZone = options.timeZone ?? formatDefaults.timeZone
  const { date, zone } = toInstant(input, timeZone)
  return calendarDay(date, zone) - calendarDay(options.now ?? today(), timeZone)
}

const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1)

/**
 * In the default format: `short` → "Oct 31", `medium` → "Oct 31, 2026", `weekday` → "Fri, Oct 30", `relative` →
 * "Today", "Tomorrow", "In 4 days", "3 days ago" or, with `past: "overdue"`, "3 days overdue" (overdue dates always
 * read relative: the count is the point). Day first: "31 Oct", "31 Oct 2026", "Fri 30 Oct". ISO: "10-31",
 * "2026-10-31", "Fri 10-30".
 */
export function formatDate(input: DateInput, style: DateStyle = "medium", options: DateOptions = {}): string {
  const { timeZone = formatDefaults.timeZone, past = "ago", within = 30, order = formatDefaults.dateFormat } = options
  const locale = options.locale ?? dateLocaleFor(order)
  const { date, zone } = toInstant(input, timeZone)
  if (Number.isNaN(date.getTime())) return DASH

  if (style === "relative") {
    const days = daysFromNow(input, { now: options.now, timeZone })
    if (days < 0 && past === "overdue") return `${-days} ${-days === 1 ? "day" : "days"} overdue`
    if (Math.abs(days) <= within) {
      return capitalize(dateFormatRelative(locale).format(days, "day"))
    }
    style = "medium"
  }
  const withYear = style === "medium" || options.year === true
  if (order === "iso" && !options.locale) {
    const parts = dateFormat("en-US", { year: "numeric", month: "2-digit", day: "2-digit", weekday: "short", timeZone: zone }).formatToParts(date)
    const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? ""
    const day = withYear ? `${get("year")}-${get("month")}-${get("day")}` : `${get("month")}-${get("day")}`
    return style === "weekday" ? `${get("weekday")} ${day}` : day
  }
  const shape: Intl.DateTimeFormatOptions = {
    ...(style === "weekday" ? { weekday: "short" } : {}),
    month: "short",
    day: "numeric",
    ...(withYear ? { year: "numeric" } : {}),
  }
  return dateFormat(locale, { ...shape, timeZone: zone }).format(date)
}

/**
 * A month: "Nov 2026" on a long time axis, `long` → "November 2026" (page titles). Months keep their names in every
 * date format: a month has no day to put first, and "2026-11" reads poorly on an axis.
 */
export function formatMonthYear(input: DateInput, options: { timeZone?: string; long?: boolean } = {}): string {
  const { timeZone = formatDefaults.timeZone } = options
  const { date, zone } = toInstant(input, timeZone)
  if (Number.isNaN(date.getTime())) return DASH
  return dateFormat("en-US", { month: options.long ? "long" : "short", year: "numeric", timeZone: zone }).format(date)
}

const relativeFormats = new Map<string, Intl.RelativeTimeFormat>()
function dateFormatRelative(locale: string, style: Intl.RelativeTimeFormatStyle = "long") {
  const key = `${locale}|${style}`
  let format = relativeFormats.get(key)
  if (!format) {
    format = new Intl.RelativeTimeFormat(locale, { numeric: "auto", style })
    relativeFormats.set(key, format)
  }
  return format
}

/**
 * When something happened, for feeds (notifications, activity): "Just now", "12m ago", "3h ago", then calendar days
 * ("Yesterday", "3 days ago") and, after a week, the short date ("Oct 21").
 */
export function formatTimeAgo(input: DateInput, options: Locale & { now?: Date; timeZone?: string } = {}): string {
  const { locale = "en-US", timeZone = formatDefaults.timeZone } = options
  const now = options.now ?? today()
  const date = input instanceof Date ? input : new Date(input)
  if (Number.isNaN(date.getTime())) return DASH
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60_000)
  if (minutes < 1) return "Just now"
  const days = -daysFromNow(date, { now, timeZone })
  if (minutes < 60 && days === 0) return dateFormatRelative(locale, "narrow").format(-minutes, "minute")
  if (days === 0) return dateFormatRelative(locale, "narrow").format(-Math.floor(minutes / 60), "hour")
  if (days <= 7) return capitalize(dateFormatRelative(locale).format(-days, "day"))
  return formatDate(date, "short", { locale: options.locale, timeZone })
}

// ---------------------------------------------------------------------------------------------------------------
// Masking & identifiers (§9.2) — render these in Geist Mono, `small`, muted.

const digitsOf = (value: string) => value.replace(/\D/g, "")

/** Account numbers: `•• 1234`. */
export function maskAccount(number: string, visible = 4) {
  return `${BULLET.repeat(2)} ${digitsOf(number).slice(-visible)}`
}

/** Card numbers: `•••• 4242`. */
export function maskCard(number: string) {
  return `${BULLET.repeat(4)} ${digitsOf(number).slice(-4)}`
}

/** E-mail addresses: `f•••@meridian.example`. */
export function maskEmail(email: string) {
  const at = email.lastIndexOf("@")
  if (at < 1) return email
  return `${email[0]}${BULLET.repeat(3)}${email.slice(at)}`
}

/** IBANs in groups of four: `GB82 MRDN 0000 1234 5678 90`. */
export function formatIban(iban: string) {
  return iban
    .replace(/\s+/g, "")
    .toUpperCase()
    .replace(/(.{4})(?=.)/g, "$1 ")
}

"use client"

/**
 * Formatting bound to the organisation's settings (time zone, locale, currency, date style, 12/24 h and units).
 * Every number, date, distance and weight on screen goes through here.
 */
import { useMemo } from "react"
import { useSettings, type OrgSettings } from "@/lib/settings"
import { zoned } from "@/lib/data/time"

const KM_PER_MI = 1.609344
const KG_PER_LB = 0.45359237
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

export type Formatter = ReturnType<typeof makeFormatter>

export function makeFormatter(s: Pick<OrgSettings, "timeZone" | "locale" | "currency" | "dateStyle" | "hour12" | "distanceUnit" | "weightUnit">) {
  const nf = new Intl.NumberFormat(s.locale)
  const nf1 = new Intl.NumberFormat(s.locale, { maximumFractionDigits: 1 })
  const compact = new Intl.NumberFormat(s.locale, { notation: "compact", maximumFractionDigits: 1 })
  const money = new Intl.NumberFormat(s.locale, { style: "currency", currency: s.currency })
  const money0 = new Intl.NumberFormat(s.locale, { style: "currency", currency: s.currency, maximumFractionDigits: 0 })
  const moneyCompact = new Intl.NumberFormat(s.locale, { style: "currency", currency: s.currency, notation: "compact", maximumFractionDigits: 1 })
  const pct = new Intl.NumberFormat(s.locale, { style: "percent", maximumFractionDigits: 1 })
  const pct0 = new Intl.NumberFormat(s.locale, { style: "percent", maximumFractionDigits: 0 })
  const tz = s.timeZone
  const pad = (n: number) => String(n).padStart(2, "0")

  const time = (ms: number) => {
    const z = zoned(ms, tz)
    if (!s.hour12) return `${pad(z.hour)}:${pad(z.minute)}`
    const h = z.hour % 12 || 12
    return `${h}:${pad(z.minute)} ${z.hour < 12 ? "AM" : "PM"}`
  }
  const timeShort = (ms: number) => {
    const z = zoned(ms, tz)
    if (!s.hour12) return `${pad(z.hour)}:${pad(z.minute)}`
    const h = z.hour % 12 || 12
    return `${h}:${pad(z.minute)}${z.hour < 12 ? "a" : "p"}`
  }
  const date = (ms: number, withYear = true) => {
    const z = zoned(ms, tz)
    switch (s.dateStyle) {
      case "MMM d, yyyy":
        return withYear ? `${MONTHS[z.month - 1]} ${z.day}, ${z.year}` : `${MONTHS[z.month - 1]} ${z.day}`
      case "d MMM yyyy":
        return withYear ? `${z.day} ${MONTHS[z.month - 1]} ${z.year}` : `${z.day} ${MONTHS[z.month - 1]}`
      case "MM/dd/yyyy":
        return withYear ? `${pad(z.month)}/${pad(z.day)}/${z.year}` : `${pad(z.month)}/${pad(z.day)}`
      case "dd/MM/yyyy":
        return withYear ? `${pad(z.day)}/${pad(z.month)}/${z.year}` : `${pad(z.day)}/${pad(z.month)}`
      case "yyyy-MM-dd":
        return withYear ? `${z.year}-${pad(z.month)}-${pad(z.day)}` : `${pad(z.month)}-${pad(z.day)}`
    }
  }
  const weekday = (ms: number) => DAYS[zoned(ms, tz).weekday]
  const sameDay = (a: number, b: number) => {
    const x = zoned(a, tz)
    const y = zoned(b, tz)
    return x.year === y.year && x.month === y.month && x.day === y.day
  }

  return {
    settings: s,
    number: (v: number) => nf.format(v),
    number1: (v: number) => nf1.format(v),
    compact: (v: number) => (Math.abs(v) < 10_000 ? nf.format(Math.round(v)) : compact.format(v)),
    money: (v: number) => money.format(v),
    money0: (v: number) => money0.format(v),
    moneyCompact: (v: number) => (Math.abs(v) < 10_000 ? money0.format(v) : moneyCompact.format(v)),
    percent: (v: number) => pct.format(v),
    percent0: (v: number) => pct0.format(v),
    time,
    timeShort,
    date,
    weekday,
    dateTime: (ms: number) => `${date(ms)}, ${time(ms)}`,
    /** "Today 2:30 PM", "Tomorrow 9:00 AM", "Mon 9:00 AM" within a week, else the date. */
    when: (ms: number, now: number) => {
      if (sameDay(ms, now)) return `Today ${time(ms)}`
      if (sameDay(ms, now + 86_400_000)) return `Tomorrow ${time(ms)}`
      if (sameDay(ms, now - 86_400_000)) return `Yesterday ${time(ms)}`
      if (Math.abs(ms - now) < 6 * 86_400_000) return `${weekday(ms)} ${time(ms)}`
      return date(ms, zoned(ms, tz).year !== zoned(now, tz).year)
    },
    day: (ms: number, now: number) => {
      if (sameDay(ms, now)) return "Today"
      if (sameDay(ms, now + 86_400_000)) return "Tomorrow"
      if (sameDay(ms, now - 86_400_000)) return "Yesterday"
      return `${weekday(ms)}, ${date(ms, zoned(ms, tz).year !== zoned(now, tz).year)}`
    },
    relative: (ms: number, now: number) => relative(ms, now),
    window: (from: number, to: number) => `${timeShort(from)}–${timeShort(to)}`,
    distance: (meters: number, digits?: number) => {
      const v = s.distanceUnit === "mi" ? meters / 1000 / KM_PER_MI : meters / 1000
      const d = digits ?? (v < 10 ? 1 : 0)
      return `${v.toLocaleString(s.locale, { maximumFractionDigits: d, minimumFractionDigits: 0 })} ${s.distanceUnit}`
    },
    distanceValue: (meters: number) => (s.distanceUnit === "mi" ? meters / 1000 / KM_PER_MI : meters / 1000),
    weight: (kg: number) => {
      const v = s.weightUnit === "lb" ? kg / KG_PER_LB : kg
      return `${v.toLocaleString(s.locale, { maximumFractionDigits: v < 100 ? 1 : 0 })} ${s.weightUnit}`
    },
    weightValue: (kg: number) => (s.weightUnit === "lb" ? kg / KG_PER_LB : kg),
    speed: (kmh: number) => (s.distanceUnit === "mi" ? `${Math.round(kmh / KM_PER_MI)} mph` : `${Math.round(kmh)} km/h`),
    temp: (c: number) => `${c.toFixed(1)} °C`,
    duration: (minutes: number) => {
      const m = Math.max(0, Math.round(minutes))
      if (m < 60) return `${m} min`
      const h = Math.floor(m / 60)
      const r = m % 60
      return r ? `${h} h ${r} min` : `${h} h`
    },
    /** "in 12 min", "8 min late". */
    eta: (ms: number, now: number) => {
      const m = Math.round((ms - now) / 60_000)
      if (m <= 0) return "Due now"
      if (m < 60) return `in ${m} min`
      const h = Math.floor(m / 60)
      return `in ${h} h ${m % 60} min`
    },
  }
}

export function relative(ms: number, now: number): string {
  const s = Math.round((now - ms) / 1000)
  const future = s < 0
  const a = Math.abs(s)
  const unit = a < 45 ? "now" : a < 3600 ? `${Math.round(a / 60)} min` : a < 86_400 ? `${Math.round(a / 3600)} h` : a < 86_400 * 30 ? `${Math.round(a / 86_400)} d` : a < 86_400 * 365 ? `${Math.round(a / (86_400 * 30))} mo` : `${Math.round(a / (86_400 * 365))} y`
  if (unit === "now") return "just now"
  return future ? `in ${unit}` : `${unit} ago`
}

export function useFormat(): Formatter {
  const tz = useSettings((s) => s.timeZone)
  const locale = useSettings((s) => s.locale)
  const currency = useSettings((s) => s.currency)
  const dateStyle = useSettings((s) => s.dateStyle)
  const hour12 = useSettings((s) => s.hour12)
  const distanceUnit = useSettings((s) => s.distanceUnit)
  const weightUnit = useSettings((s) => s.weightUnit)
  return useMemo(
    () => makeFormatter({ timeZone: tz, locale, currency, dateStyle, hour12, distanceUnit, weightUnit }),
    [tz, locale, currency, dateStyle, hour12, distanceUnit, weightUnit],
  )
}

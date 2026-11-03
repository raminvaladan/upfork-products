import { addDays, type ISODate } from "@/lib/clock"
import { intlTag, type Locale } from "@/lib/i18n/locales"

/** The months ahead in the visitor's calendar: Jalali in Persian. It reads the days, so it needs no calendar of its own, and a month is only ever a first and a last day. */
export function monthsAhead(locale: Locale, today: ISODate, count = 12) {
  const name = new Intl.DateTimeFormat(intlTag(locale), { month: "short", year: "2-digit", timeZone: "UTC" })
  const months: { label: string; from: ISODate; to: ISODate }[] = []
  for (let offset = 0; offset < 366; offset++) {
    const day = addDays(today, offset)
    const label = name.format(Date.parse(`${day}T00:00:00Z`))
    const last = months[months.length - 1]
    if (last?.label === label) last.to = day
    else months.push({ label, from: day, to: day })
  }
  return months.slice(0, count)
}

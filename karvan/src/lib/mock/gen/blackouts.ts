import { addDays, yearOf, type ISODate } from "@/lib/clock"
import type { Blackout } from "@/lib/schemas/catalog"

/**
 * The days no tour leaves (§10.5, P7b): the office's two closures, at their next date from today, so the console's bulk-create always has
 * something to skip. A blackout is a rule for new departures: one the seed already scheduled inside it is shown as such, not moved.
 */
export function buildBlackouts(today: ISODate): Blackout[] {
  const next = (monthDay: string) => {
    const thisYear = `${yearOf(today)}-${monthDay}`
    return thisYear >= today ? thisYear : `${yearOf(today) + 1}-${monthDay}`
  }
  const nowruz = next("03-20")
  const yearEnd = next("12-31")
  return [
    { id: "blk-nowruz", tourId: null, from: nowruz, to: addDays(nowruz, 4), reason: { en: "Nowruz: both offices closed", fa: "نوروز: هر دو دفتر تعطیل‌اند" } },
    { id: "blk-year-end", tourId: null, from: yearEnd, to: addDays(yearEnd, 1), reason: { en: "Year end: no guides on duty", fa: "پایان سال میلادی: راهنمایی سر کار نیست" } },
  ]
}

"use client"

import { useTranslations } from "next-intl"
import { useState } from "react"
import type { DateRange } from "react-day-picker"

import { Button } from "@/components/ui/button"
import { LocaleCalendar } from "@/components/ui/date-picker"
import { useToday } from "@/lib/clock-react"
import type { ISODate } from "@/lib/clock"
import { dateOf, dayOf } from "@/lib/site/trip-search"

/**
 * Custom days for the console's range, on P3's calendar (Gregorian in English, Jalali in Persian). Days go in and out as the local calendar
 * day (`dayOf`, `dateOf`), never through toISOString, which lands a day early east of UTC (UpFork L-VHAN). Loaded when "Custom" is pressed.
 */
export function RangeCalendar({ value, onPick }: { value: { from: ISODate; to: ISODate } | null; onPick: (from: ISODate, to: ISODate) => void }) {
  const t = useTranslations("admin.range")
  const today = useToday()
  const [picked, setPicked] = useState<DateRange | undefined>(value ? { from: dateOf(value.from), to: dateOf(value.to) } : undefined)
  return (
    <div className="grid grid-cols-1 gap-2" data-range-calendar="">
      <LocaleCalendar mode="range" selected={picked} onSelect={setPicked} disabled={{ after: dateOf(today) }} defaultMonth={picked?.from ?? dateOf(today)} numberOfMonths={1} className="mx-auto" />
      <Button type="button" size="sm" disabled={!picked?.from || !picked.to} onClick={() => picked?.from && picked.to && onPick(dayOf(picked.from), dayOf(picked.to))} data-range-apply="">
        {t("apply")}
      </Button>
    </div>
  )
}

"use client"

import { LocaleCalendar } from "@/components/ui/date-picker"
import { dateOf, dayOf } from "@/lib/site/trip-search"

/** P3's picker, on intent and in its own chunk: Jalali in Persian, Gregorian otherwise. A picked day goes through `dayOf`, its local parts, never `toISOString`, so Tehran keeps the day it clicked. */
export function GiftCalendar({ value, min, max, onChange }: { value: string; min: string; max: string; onChange: (day: string) => void }) {
  return (
    <LocaleCalendar
      mode="single"
      numberOfMonths={1}
      selected={dateOf(value)}
      defaultMonth={dateOf(value)}
      disabled={{ before: dateOf(min), after: dateOf(max) }}
      startMonth={dateOf(min)}
      endMonth={dateOf(max)}
      onSelect={(date: Date | undefined) => {
        if (date) onChange(dayOf(date))
      }}
      className="bg-transparent p-0"
    />
  )
}

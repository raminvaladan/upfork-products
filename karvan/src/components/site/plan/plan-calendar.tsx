"use client"

import { LocaleCalendar } from "@/components/ui/date-picker"
import { addDays } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { dateOf, dayOf } from "@/lib/site/trip-search"

/** P3's picker, on intent: Jalali in Persian, and its own chunk, so nobody who chose "a month" pays for a calendar. A picked day goes through `dayOf`, its local parts, never `toISOString`, so Tehran gets the day that was clicked (UpFork L-VHAN). */
export function PlanCalendar({ from, to, onChange }: { from: string | null; to: string | null; onChange: (from: string | null, to: string | null) => void }) {
  const today = useToday()
  const selected = from && to ? { from: dateOf(from), to: dateOf(to) } : undefined
  return (
    <LocaleCalendar
      mode="range"
      numberOfMonths={1}
      selected={selected}
      defaultMonth={selected?.from ?? dateOf(today)}
      disabled={{ before: dateOf(today) }}
      startMonth={dateOf(today)}
      endMonth={dateOf(addDays(today, 500))}
      onSelect={(range: { from?: Date; to?: Date } | undefined) => {
        const start = range?.from ? dayOf(range.from) : null
        onChange(start, start ? (range?.to ? dayOf(range.to) : start) : null)
      }}
      className="mx-auto bg-transparent p-0"
    />
  )
}

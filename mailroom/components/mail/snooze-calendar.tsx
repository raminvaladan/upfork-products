"use client"

import { Calendar } from "@/components/ui/calendar"

/** The month grid for "Pick date & time", in its own chunk: the date library loads only when it's opened. */
export default function SnoozeCalendar({
  day,
  onDay,
  from,
}: {
  day: Date | undefined
  onDay: (day: Date | undefined) => void
  from: Date
}) {
  return (
    <Calendar
      mode="single"
      selected={day}
      onSelect={onDay}
      disabled={{ before: from }}
      defaultMonth={day}
      className="rounded-md border p-2"
    />
  )
}

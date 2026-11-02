"use client"

import { DayPicker } from "@daypicker/persian"

import { Calendar } from "@/components/ui/calendar"

type PersianCalendarProps = React.ComponentProps<typeof Calendar>

/** The Jalali calendar for `fa` (docs/STACK.md §4). Loaded on demand, so English pages never download it. */
export function PersianCalendar(props: PersianCalendarProps) {
  return <Calendar picker={DayPicker as unknown as PersianCalendarProps["picker"]} {...props} />
}

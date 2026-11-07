"use client"

import { CalendarDays } from "lucide-react"
import { useLocale } from "next-intl"
import dynamic from "next/dynamic"
import { useState } from "react"

import { MiniSelect } from "@/components/site/tours/mini-select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Skeleton } from "@/components/ui/skeleton"
import type { ISODate } from "@/lib/clock"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { FieldProblem } from "@/lib/site/checkout"
import { dateOf, dayOf } from "@/lib/site/trip-search"
import { cn } from "@/lib/utils"

import { FieldError, FieldLabel, FieldWarning, type ErrorScope } from "./fields"

// P3's Jalali-aware picker, on the first open: a calendar is a fair weight for a form that may never need one more than twice.
const LocaleCalendar = dynamic(() => import("@/components/ui/date-picker").then((module) => module.LocaleCalendar), { ssr: false, loading: () => <Skeleton className="m-2 h-80 w-[21.5rem]" /> })

const CALENDAR = { en: "en-GB-u-ca-gregory-nu-latn", fa: "fa-IR-u-ca-persian-nu-arabext" } as const
const DAY_MS = 86_400_000

/** The reader's year of a date, as a number, in their calendar. */
const yearIn = (locale: Locale, date: Date) => Number(new Intl.DateTimeFormat(CALENDAR[locale].replace(/nu-\w+/, "nu-latn"), { year: "numeric" }).formatToParts(date).find((part) => part.type === "year")?.value)
const monthIn = (locale: Locale, date: Date) => new Intl.DateTimeFormat(CALENDAR[locale].replace(/nu-\w+/, "nu-latn"), { month: "numeric" }).format(date)

/** The first day of each month of a year in the reader's calendar, found by walking the days, so one code path serves both calendars and leap years need no table. */
function monthsOf(locale: Locale, year: number) {
  const noon = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12)
  let day = noon(new Date(locale === "fa" ? year + 621 : year, 0, 1))
  while (yearIn(locale, day) < year) day = new Date(day.getTime() + DAY_MS)
  while (yearIn(locale, day) > year) day = new Date(day.getTime() - DAY_MS)
  while (yearIn(locale, new Date(day.getTime() - DAY_MS)) === year) day = new Date(day.getTime() - DAY_MS)
  const months: { start: Date; name: string }[] = []
  const name = new Intl.DateTimeFormat(CALENDAR[locale], { month: "long" })
  let last = ""
  for (; yearIn(locale, day) === year; day = new Date(day.getTime() + DAY_MS)) {
    const month = monthIn(locale, day)
    if (month !== last) months.push({ start: new Date(day.getFullYear(), day.getMonth(), day.getDate()), name: name.format(day) })
    last = month
  }
  return months
}

/**
 * A date in a form, through P3's picker: Gregorian in English, Jalali in Persian. A birth date can be sixty years back, so a calendar that only pages by month is no use: two themed lists above it jump the year and the month. A day goes in and out as the local calendar day (`dayOf`, `dateOf`), never through `toISOString`, which lands a day early anywhere east of UTC, and Iran is (UpFork L-VHAN).
 */
export function DateField({
  id,
  label,
  value,
  onValue,
  placeholder,
  problem,
  warning,
  action,
  from,
  to,
  defaultDay,
  optional,
  errorScope,
}: {
  id: string
  label: string
  value: ISODate | null
  onValue: (day: ISODate) => void
  placeholder: string
  problem?: FieldProblem
  warning?: React.ReactNode
  /** A button under the error: "Count them as a child". */
  action?: React.ReactNode
  /** First and last selectable days. */
  from: ISODate
  to: ISODate
  /** Where the calendar opens with no value. */
  defaultDay: ISODate
  optional?: string
  errorScope?: ErrorScope
}) {
  const locale = useLocale() as Locale
  const [open, setOpen] = useState(false)
  const [month, setMonth] = useState<Date | null>(null)
  const shown = value ? formatDay(locale, value) : placeholder
  const fromDate = dateOf(from)
  const toDate = dateOf(to)
  const viewed = month ?? dateOf(value ?? defaultDay)
  const viewedYear = open ? yearIn(locale, viewed) : 0
  const months = open ? monthsOf(locale, viewedYear) : []
  const viewedMonth = open ? months.find((item, index) => viewed >= item.start && (!months[index + 1] || viewed < (months[index + 1] as { start: Date }).start)) : undefined
  const firstYear = open ? yearIn(locale, fromDate) : 0
  const lastYear = open ? yearIn(locale, toDate) : 0
  const years = open ? Array.from({ length: lastYear - firstYear + 1 }, (_, index) => lastYear - index) : []
  return (
    <div className="min-w-0" data-date-field={id}>
      <FieldLabel htmlFor={id} optional={optional}>
        {label}
      </FieldLabel>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (next) setMonth(null)
        }}
      >
        <PopoverTrigger
          id={id}
          aria-invalid={problem ? true : undefined}
          aria-describedby={problem ? `${id}-error` : undefined}
          className={cn("checkout-select-button", !value && "text-muted-foreground", problem && "border-destructive")}
          data-date-trigger={value ?? ""}
        >
          <span className="truncate">{shown}</span>
          <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <div className="grid grid-cols-[1fr_auto] gap-2 p-2 pb-0" data-date-nav="">
            <MiniSelect
              label={label}
              value={viewedMonth ? String(months.indexOf(viewedMonth)) : null}
              options={months.map((item, index) => ({ id: String(index), label: item.name }))}
              onChange={(index) => setMonth((months[Number(index)] as { start: Date }).start)}
              align="start"
            />
            <MiniSelect
              label={label}
              value={String(viewedYear)}
              options={years.map((year) => ({ id: String(year), label: formatNumber(locale, year, { useGrouping: false }) }))}
              onChange={(year) => setMonth((monthsOf(locale, Number(year))[viewedMonth ? months.indexOf(viewedMonth) : 0] as { start: Date }).start)}
            />
          </div>
          <LocaleCalendar
            mode="single"
            selected={value ? dateOf(value) : undefined}
            onSelect={(date: Date | undefined) => {
              if (!date) return
              onValue(dayOf(date))
              setOpen(false)
            }}
            month={viewed}
            onMonthChange={setMonth}
            startMonth={fromDate}
            endMonth={toDate}
            disabled={[{ before: fromDate }, { after: toDate }]}
            autoFocus
          />
        </PopoverContent>
      </Popover>
      <FieldError id={`${id}-error`} problem={problem} scope={errorScope} />
      {action}
      {warning ? <FieldWarning id={`${id}-warning`}>{warning}</FieldWarning> : null}
    </div>
  )
}

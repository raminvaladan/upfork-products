"use client"

import { useLocale, useTranslations } from "next-intl"

import { LocaleCalendar } from "@/components/ui/date-picker"
import { addDays } from "@/lib/clock"
import { useToday } from "@/lib/clock-react"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { Flex, ListingQuery } from "@/lib/site/tour-listing"
import { dateOf, dayOf } from "@/lib/site/trip-search"

const FLEX: Flex[] = [0, 1, 2, 3]

/** Exact dates, on intent: the calendar isn't in the first load. A picked day goes through `dayOf`, its local parts, never `toISOString`, so Tehran gets the day that was clicked. */
export function DateRangePanel({ query, onChange }: { query: ListingQuery; onChange: (next: ListingQuery) => void }) {
  const t = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const today = useToday()
  const exact = !query.month && query.from && query.to
  const selected = exact ? { from: dateOf(query.from as string), to: dateOf(query.to as string) } : undefined
  return (
    <div className="mt-2 flex flex-col gap-2" data-date-range="">
      <LocaleCalendar
        mode="range"
        numberOfMonths={1}
        selected={selected}
        defaultMonth={selected?.from ?? dateOf(today)}
        disabled={{ before: dateOf(today) }}
        startMonth={dateOf(today)}
        endMonth={dateOf(addDays(today, 364))}
        onSelect={(range: { from?: Date; to?: Date } | undefined) => {
          const from = range?.from ? dayOf(range.from) : null
          onChange({ ...query, month: false, from, to: from ? (range?.to ? dayOf(range.to) : from) : null })
        }}
        className="mx-auto bg-transparent p-0"
      />
      <div role="group" aria-label={t("flexLabel")} className="flex flex-wrap gap-1.5">
        {FLEX.map((days) => (
          <button
            key={days}
            type="button"
            aria-pressed={query.flex === days}
            disabled={!exact}
            onClick={() => onChange({ ...query, flex: days })}
            className="filter-chip px-3"
          >
            {days === 0 ? t("flexNone") : t("flex", { days: formatNumber(locale, days) })}
          </button>
        ))}
      </div>
    </div>
  )
}

"use client"

import { useLocale } from "next-intl"
import { useMemo } from "react"

import { formatMoney } from "@/lib/currency"
import { formatDay, formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"

/**
 * The console's numbers, in the reader's digits and calendar. Money is the book's own currency, US dollars, in both languages: a report
 * converted at the site's display rates would disagree with its own ledger (DECISIONS P7a.7).
 */
export function useConsoleFormat() {
  const locale = useLocale() as Locale
  return useMemo(
    () => ({
      locale,
      money: (cents: number) => formatMoney(locale, cents, { currency: "USD" }),
      moneyExact: (cents: number) => formatMoney(locale, cents, { currency: "USD", precise: true }),
      moneyCompact: (cents: number) => formatMoney(locale, cents, { currency: "USD", compact: true }),
      number: (value: number) => formatNumber(locale, value),
      compact: (value: number) => formatNumber(locale, value, { notation: "compact", maximumFractionDigits: 1 }),
      percent: (ratio: number, digits = 0) => formatNumber(locale, ratio, { style: "percent", maximumFractionDigits: digits, minimumFractionDigits: digits }),
      /** "+12.4%" with its sign, for a change; zero has none. */
      delta: (ratio: number) => formatNumber(locale, ratio, { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 1 }),
      day: (iso: string, style: "dayMonth" | "medium" | "long" | "weekday" = "dayMonth") => formatDay(locale, iso, style),
    }),
    [locale],
  )
}
export type ConsoleFormat = ReturnType<typeof useConsoleFormat>

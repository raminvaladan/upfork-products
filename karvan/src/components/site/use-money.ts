"use client"

import { useLocale } from "next-intl"

import { defaultCurrency, formatMoney } from "@/lib/currency"
import type { Locale } from "@/lib/i18n/locales"
import { useCurrencyStore } from "@/stores/shell"

/** The visitor's currency, or this language's default until they choose one. */
export function useCurrency() {
  const locale = useLocale() as Locale
  const chosen = useCurrencyStore((state) => state.currency)
  return chosen ?? defaultCurrency(locale)
}

/** Money in the visitor's currency: the header's switcher changes every price in the shell at once. */
export function useMoney() {
  const locale = useLocale() as Locale
  const currency = useCurrency()
  return (cents: number, options?: { compact?: boolean }) => formatMoney(locale, cents, { currency, compact: options?.compact })
}

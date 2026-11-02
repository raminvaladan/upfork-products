import { intlTag, type Locale } from "./locales"

/**
 * Thin Intl helpers (brief §13). Numbers in `fa` come out in Persian digits and dates in the Jalali calendar. Money with
 * currencies and rates, and the full format utilities, are P2a's (src/lib/format, src/lib/currency).
 */
export const formatNumber = (locale: Locale, value: number, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(intlTag(locale), options).format(value)

export const formatDate = (locale: Locale, value: Date, options?: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(intlTag(locale), options ?? { dateStyle: "medium" }).format(value)

export const formatRelative = (locale: Locale, value: number, unit: Intl.RelativeTimeFormatUnit) =>
  new Intl.RelativeTimeFormat(intlTag(locale), { numeric: "auto" }).format(value, unit)

export const formatList = (locale: Locale, items: string[]) =>
  new Intl.ListFormat(intlTag(locale), { style: "long", type: "conjunction" }).format(items)

export const pluralCategory = (locale: Locale, value: number) => new Intl.PluralRules(intlTag(locale)).select(value)

/** Digits of a locale, 0 to 9, for the price ticker's rolling columns. */
export const digitsOf = (locale: Locale) => Array.from({ length: 10 }, (_, digit) => formatNumber(locale, digit))

import { intlTag, type Locale } from "./locales"

/**
 * Thin Intl helpers (brief §13). Numbers in `fa` come out in Persian digits and dates in the Jalali calendar. Money with
 * currencies and rates, and the full format utilities, are P2a's (src/lib/format, src/lib/currency).
 *
 * Each formatter is made once per locale and options and kept: building an `Intl.NumberFormat` costs far more than using one, and a
 * console table formats hundreds of numbers on a sort (P7b: 22 ms of a sort's 150 to 230, with the garbage it left; LESSONS P7b.14).
 */
const kept = new Map<string, unknown>()
function once<T>(kind: string, locale: Locale, options: object | undefined, make: (tag: string) => T): T {
  const key = `${kind}|${locale}|${options ? JSON.stringify(options) : ""}`
  let formatter = kept.get(key) as T | undefined
  if (!formatter) {
    formatter = make(intlTag(locale))
    kept.set(key, formatter)
  }
  return formatter
}

export const formatNumber = (locale: Locale, value: number, options?: Intl.NumberFormatOptions) =>
  once("number", locale, options, (tag) => new Intl.NumberFormat(tag, options)).format(value)

export const formatDate = (locale: Locale, value: Date, options?: Intl.DateTimeFormatOptions) =>
  once("date", locale, options, (tag) => new Intl.DateTimeFormat(tag, options ?? { dateStyle: "medium" })).format(value)

export const formatRelative = (locale: Locale, value: number, unit: Intl.RelativeTimeFormatUnit) =>
  once("relative", locale, undefined, (tag) => new Intl.RelativeTimeFormat(tag, { numeric: "auto" })).format(value, unit)

export const formatList = (locale: Locale, items: string[]) =>
  once("list", locale, undefined, (tag) => new Intl.ListFormat(tag, { style: "long", type: "conjunction" })).format(items)

export const pluralCategory = (locale: Locale, value: number) => once("plural", locale, undefined, (tag) => new Intl.PluralRules(tag)).select(value)

/** Digits of a locale, 0 to 9, for the price ticker's rolling columns. */
export const digitsOf = (locale: Locale) => Array.from({ length: 10 }, (_, digit) => formatNumber(locale, digit))

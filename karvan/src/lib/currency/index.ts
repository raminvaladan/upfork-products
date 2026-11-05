import { intlTag, type Locale } from "@/lib/i18n/locales"
import type { DisplayCurrency } from "@/lib/schemas/common"

/**
 * Display currencies (brief §4). The book holds every amount in USD minor units; this file only shows them. The rates are a
 * **mock table**, fixed so that prices don't jump between server and browser, never live and never a quote.
 *
 * IRT is the toman, which ISO 4217 doesn't list and Intl can't name, so it gets its word from here.
 */
export const CURRENCIES = ["USD", "EUR", "GBP", "AED", "TRY", "IRT"] as const satisfies readonly DisplayCurrency[]

/** Units of each currency to one US dollar. */
export const RATES: Record<DisplayCurrency, number> = { USD: 1, EUR: 0.92, GBP: 0.78, AED: 3.6725, TRY: 41, IRT: 115_000 }

const TOMAN = { en: "Toman", fa: "تومان" } as const

/** `fa` opens in tomans with Persian digits, everyone else in dollars (brief §4). */
export const defaultCurrency = (locale: Locale): DisplayCurrency => (locale === "fa" ? "IRT" : "USD")

/** The amount in that currency's whole units, unrounded. */
export const convertCents = (cents: number, currency: DisplayCurrency) => (cents / 100) * RATES[currency]

/** The whole units a charge comes to: what a payment records. */
export const chargedAmount = (cents: number, currency: DisplayCurrency) => Math.round(convertCents(cents, currency))

export type MoneyOptions = {
  currency: DisplayCurrency
  /** Shows cents on an invoice; tomans go to the unit instead of the nearest thousand. */
  precise?: boolean
  /** "$2.4K", "۲۸۵ میلیون تومان": for charts and KPI tiles. */
  compact?: boolean
}

/** The money, in parts, so a price ticker can roll the digits and hold the symbol still. */
export type MoneyParts = {
  /** The number shown, rounded the way the text is. */
  value: number
  /** Whatever comes before the digits, spaces and direction marks included. */
  prefix: string
  /** Whatever comes after them. */
  suffix: string
  text: string
}

/** Building a formatter costs about 90 µs, and a table of a thousand rows asks a thousand times. */
const formatters = new Map<string, Intl.NumberFormat>()

function numberFormat(tag: string, options: Intl.NumberFormatOptions) {
  const key = tag + JSON.stringify(options)
  let formatter = formatters.get(key)
  if (!formatter) {
    formatter = new Intl.NumberFormat(tag, options)
    formatters.set(key, formatter)
  }
  return formatter
}

export function moneyParts(locale: Locale, cents: number, { currency, precise = false, compact = false }: MoneyOptions): MoneyParts {
  const raw = convertCents(cents, currency)
  if (currency === "IRT") {
    const value = precise || compact ? Math.round(raw) : Math.round(raw / 1000) * 1000
    const number = numberFormat(intlTag(locale), compact ? { notation: "compact", maximumFractionDigits: 1 } : {}).format(value)
    const suffix = ` ${TOMAN[locale]}`
    return { value, prefix: "", suffix, text: number + suffix }
  }
  const fractionDigits = precise ? 2 : 0
  const formatter = numberFormat(intlTag(locale), {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    minimumFractionDigits: compact ? 0 : fractionDigits,
    maximumFractionDigits: compact ? 1 : fractionDigits,
    ...(compact ? { notation: "compact" as const } : {}),
  })
  const parts = formatter.formatToParts(raw)
  const isDigits = (type: string) => type === "integer" || type === "group" || type === "decimal" || type === "fraction"
  const firstDigit = parts.findIndex((part) => isDigits(part.type))
  const lastDigit = parts.findLastIndex((part) => isDigits(part.type))
  const prefix = parts.slice(0, firstDigit).map((part) => part.value).join("")
  const suffix = parts.slice(lastDigit + 1).map((part) => part.value).join("")
  const scale = 10 ** fractionDigits
  return { value: Math.round(raw * scale) / scale, prefix, suffix, text: parts.map((part) => part.value).join("") }
}

export const formatMoney = (locale: Locale, cents: number, options: MoneyOptions) => moneyParts(locale, cents, options).text

/** A whole amount already in that currency, as someone chose it: a gift card's "10,000,000 tomans" prints as that. */
export const amountText = (locale: Locale, units: number, currency: DisplayCurrency) => formatMoney(locale, (units / RATES[currency]) * 100, { currency })

/** A currency's own symbol or word, for the switcher. */
export function currencySymbol(locale: Locale, currency: DisplayCurrency) {
  if (currency === "IRT") return TOMAN[locale]
  const parts = new Intl.NumberFormat(intlTag(locale), { style: "currency", currency, currencyDisplay: "narrowSymbol" }).formatToParts(0)
  return parts.find((part) => part.type === "currency")?.value ?? currency
}

/** The smallest step a price is shown in: tomans go by the thousand, the rest by the whole unit, or by the cent where every cent counts (a checkout, an invoice). */
const displayStep = (currency: DisplayCurrency, exact?: boolean) => (currency === "IRT" ? 1000 : exact ? 0.01 : 1)

/**
 * Amounts for a breakdown, in whole steps of the currency, so the lines shown add up to the total shown. Rounding each line on its own can miss the total by a step or two in
 * any currency but dollars. The rounding error goes where it's smallest (largest remainder). Returns cents again, ready for `formatMoney`, which prints them exactly.
 */
export function shareForDisplay(amountsCents: readonly number[], currency: DisplayCurrency, options?: { exact?: boolean }) {
  const step = displayStep(currency, options?.exact)
  const raw = amountsCents.map((cents) => convertCents(cents, currency) / step)
  const floors = raw.map(Math.floor)
  const target = Math.round(raw.reduce((sum, value) => sum + value, 0))
  let left = target - floors.reduce((sum, value) => sum + value, 0)
  const order = raw.map((value, index) => ({ index, rest: value - (floors[index] as number) })).sort((a, b) => b.rest - a.rest)
  for (const { index } of order) {
    if (left <= 0) break
    floors[index] = (floors[index] as number) + 1
    left -= 1
  }
  return floors.map((units) => ((units * step) / RATES[currency]) * 100)
}

/** A whole number of the smallest steps `exactShares` shows. */
const exactSteps = (cents: number, currency: DisplayCurrency) => Math.round(convertCents(cents, currency) / displayStep(currency, true))
const stepsToCents = (steps: number, currency: DisplayCurrency) => ((steps * displayStep(currency, true)) / RATES[currency]) * 100
const printExact = (locale: Locale, cents: number, currency: DisplayCurrency) => formatMoney(locale, cents, { currency, precise: true })

/**
 * Where a wrong number is a lie (checkout, success, invoice, voucher, tracking): one booking's lines, to the cent, adding up to the total shown. Dollars keep their cents; tomans go by the thousand, as everywhere. Largest remainder, through `shareForDisplay`.
 */
export const exactShares = (locale: Locale, amountsCents: readonly number[], currency: DisplayCurrency) => shareForDisplay(amountsCents, currency, { exact: true }).map((cents) => printExact(locale, cents, currency))

/** One amount alone: a total printed by itself reads the same as the total of its lines. */
export const exactMoney = (locale: Locale, cents: number, currency: DisplayCurrency) => printExact(locale, stepsToCents(exactSteps(cents, currency), currency), currency)

/**
 * The parts of one total paid in turn (today, then later). Each is that part's own nearest step and the last takes what's left, so today's amount reads the same whether it's beside two later parts or one, and they always add up to the total shown. The one place this rounding happens.
 */
export function exactParts(amountsCents: readonly number[], currency: DisplayCurrency) {
  const total = exactSteps(amountsCents.reduce((sum, cents) => sum + cents, 0), currency)
  let used = 0
  return amountsCents.map((cents, index) => {
    const steps = index === amountsCents.length - 1 ? total - used : exactSteps(cents, currency)
    used += steps
    return stepsToCents(steps, currency)
  })
}

/** The same, in words. */
export const exactPartsText = (locale: Locale, amountsCents: readonly number[], currency: DisplayCurrency) => exactParts(amountsCents, currency).map((cents) => printExact(locale, cents, currency))

/** What a charge really comes to in `currency`, for a payment's record: the very number `exactMoney` prints, as a number. */
export const chargedUnits = (cents: number, currency: DisplayCurrency) => {
  const steps = exactSteps(cents, currency)
  return currency === "IRT" ? steps * 1000 : steps / 100
}

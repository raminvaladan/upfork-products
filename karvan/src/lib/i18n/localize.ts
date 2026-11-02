import type { LocalizedText } from "@/lib/schemas/common"

import type { Locale } from "./locales"

/** The same shape with every `{ en, fa }` reduced to one string. */
export type Localized<T> = T extends LocalizedText
  ? string
  : T extends (infer Item)[]
    ? Localized<Item>[]
    : T extends object
      ? { [K in keyof T]: Localized<T[K]> }
      : T

const isText = (value: object): value is LocalizedText => {
  const keys = Object.keys(value)
  return keys.length === 2 && typeof (value as Record<string, unknown>).en === "string" && typeof (value as Record<string, unknown>).fa === "string"
}

/**
 * Reduces a record to one language. Call it on the server before handing data to a client component, so a page ships only the
 * language it shows: about 40% off the tour cards and half off a tour's body, measured (DECISIONS P2a.3).
 */
export function localize<T>(value: T, locale: Locale): Localized<T> {
  if (Array.isArray(value)) return value.map((item) => localize(item, locale)) as Localized<T>
  if (value !== null && typeof value === "object") {
    if (isText(value)) return value[locale] as Localized<T>
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, localize(item, locale)])) as Localized<T>
  }
  return value as Localized<T>
}

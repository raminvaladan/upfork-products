/** The interface languages, with their native names. Persian and Arabic lay the app out right to left. */
export const LOCALES = [
  { id: "en", name: "English", dir: "ltr" },
  { id: "es", name: "Español", dir: "ltr" },
  { id: "fr", name: "Français", dir: "ltr" },
  { id: "de", name: "Deutsch", dir: "ltr" },
  { id: "fa", name: "فارسی", dir: "rtl" },
  { id: "ar", name: "العربية", dir: "rtl" },
] as const

export type Locale = (typeof LOCALES)[number]["id"]
export const DEFAULT_LOCALE: Locale = "en"
export const LOCALE_COOKIE = "wisp-locale"
export const isLocale = (v: unknown): v is Locale => LOCALES.some((l) => l.id === v)
export const dirOf = (l: Locale) => LOCALES.find((x) => x.id === l)?.dir ?? "ltr"

import { LOCALES, type Locale } from "../../config/routes"

/**
 * What a locale needs beyond its messages. Adding Arabic: add "ar" to LOCALES and RTL_LOCALES in
 * src/config/routes.ts and drop in messages/ar.json. Its entry below is ready, and Vazirmatn carries the Arabic letters.
 */
type LocaleInfo = {
  /** Its own name, for the language switcher. */
  label: string
  dir: "ltr" | "rtl"
  /** BCP 47 tag for <html lang> and hreflang. */
  htmlLang: string
  /** The tag handed to Intl: it fixes the digits and the calendar. */
  intl: string
}

const LOCALE_INFO: Record<Locale | "ar", LocaleInfo> = {
  en: { label: "English", dir: "ltr", htmlLang: "en", intl: "en-US" },
  fa: { label: "فارسی", dir: "rtl", htmlLang: "fa", intl: "fa-IR-u-nu-arabext-ca-persian" },
  ar: { label: "العربية", dir: "rtl", htmlLang: "ar", intl: "ar-u-nu-arab" },
}

export const localeInfo = (locale: Locale): LocaleInfo => LOCALE_INFO[locale]
export const directionOf = (locale: Locale) => localeInfo(locale).dir
/**
 * The calendar a signed-in traveler chose in My Karvan's preferences (P6b, DECISIONS P6b.8), or null for the language's own: Gregorian
 * in English, Jalali in Persian. Set in the browser only, and only where the dates are drawn after the session is read (every account
 * page's rows), so a page the server rendered never disagrees with its hydration.
 */
let calendarChoice: "gregorian" | "jalali" | null = null
export const setCalendarChoice = (choice: "gregorian" | "jalali" | null) => {
  calendarChoice = choice
}
export const calendarOf = (locale: Locale): "gregorian" | "jalali" => calendarChoice ?? (locale === "fa" ? "jalali" : "gregorian")
export const intlTag = (locale: Locale) => {
  const tag = localeInfo(locale).intl
  if (calendarChoice === null || calendarOf(locale) === (locale === "fa" ? "jalali" : "gregorian")) return tag
  return calendarChoice === "jalali" ? `${tag}-u-ca-persian` : tag.replace("-ca-persian", "-ca-gregory")
}
/**
 * What goes between items in a line. Not a middle dot in Persian: "·" beside a Persian digit is a Persian zero, so "۲ بزرگ‌سال · ۱ اتاق" reads as ten rooms (docs/LESSONS.md, P5a.2).
 */
export const separator = (locale: Locale) => (locale === "fa" ? "، " : " · ")
export { LOCALES, type Locale }

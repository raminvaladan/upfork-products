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
export const intlTag = (locale: Locale) => localeInfo(locale).intl
/**
 * What goes between items in a line. Not a middle dot in Persian: "·" beside a Persian digit is a Persian zero, so "۲ بزرگ‌سال · ۱ اتاق" reads as ten rooms (docs/LESSONS.md, P5a.2).
 */
export const separator = (locale: Locale) => (locale === "fa" ? "، " : " · ")
export { LOCALES, type Locale }

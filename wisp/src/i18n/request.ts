import { cookies } from "next/headers"
import { getRequestConfig } from "next-intl/server"
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, type Locale } from "@/config/locales"

type Messages = { [key: string]: string | Messages }

/** A translation that misses a key shows the English text instead of the key. */
function merge(base: Messages, over: Messages): Messages {
  const out: Messages = { ...base }
  for (const [k, v] of Object.entries(over)) out[k] = typeof v === "object" && typeof base[k] === "object" ? merge(base[k] as Messages, v) : v
  return out
}

const load = async (locale: Locale) => (await import(`../../messages/${locale}.json`)).default as Messages

/** No locale in the URL: the language is a cookie (set by the Language menu), so links stay the same in every language. */
export default getRequestConfig(async () => {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value
  const locale: Locale = isLocale(saved) ? saved : DEFAULT_LOCALE
  const en = await load("en")
  return {
    locale,
    messages: locale === "en" ? en : merge(en, await load(locale)),
    timeZone: "UTC",
  }
})

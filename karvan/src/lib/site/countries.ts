import { normalizeName } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import { intlTag } from "@/lib/i18n/locales"

/**
 * Every country a passport or a bill can come from, as ISO 3166 alpha-2 in lower case (what `flag-icons` and the book use). Names come from the browser's `Intl.DisplayNames`, only ever after hydration, when a list opens or a chosen value shows: Node's ICU and Chrome's can word a country differently, and the first render never asks.
 */
export const COUNTRY_CODES = [
  "af", "ax", "al", "dz", "as", "ad", "ao", "ai", "aq", "ag", "ar", "am", "aw", "au", "at", "az", "bs", "bh", "bd", "bb", "by", "be", "bz", "bj", "bm", "bt", "bo", "bq", "ba", "bw", "bv", "br", "io", "bn", "bg", "bf", "bi", "cv", "kh", "cm", "ca", "ky", "cf", "td", "cl", "cn", "cx", "cc", "co", "km", "cd", "cg", "ck", "cr", "ci", "hr", "cu", "cw", "cy", "cz", "dk", "dj", "dm", "do", "ec", "eg", "sv", "gq", "er", "ee", "sz", "et", "fk", "fo", "fj", "fi", "fr", "gf", "pf", "tf", "ga", "gm", "ge", "de", "gh", "gi", "gr", "gl", "gd", "gp", "gu", "gt", "gg", "gn", "gw", "gy", "ht", "hm", "va", "hn", "hk", "hu", "is", "in", "id", "ir", "iq", "ie", "im", "il", "it", "jm", "jp", "je", "jo", "kz", "ke", "ki", "kp", "kr", "kw", "kg", "la", "lv", "lb", "ls", "lr", "ly", "li", "lt", "lu", "mo", "mg", "mw", "my", "mv", "ml", "mt", "mh", "mq", "mr", "mu", "yt", "mx", "fm", "md", "mc", "mn", "me", "ms", "ma", "mz", "mm", "na", "nr", "np", "nl", "nc", "nz", "ni", "ne", "ng", "nu", "nf", "mk", "mp", "no", "om", "pk", "pw", "ps", "pa", "pg", "py", "pe", "ph", "pn", "pl", "pt", "pr", "qa", "re", "ro", "ru", "rw", "bl", "sh", "kn", "lc", "mf", "pm", "vc", "ws", "sm", "st", "sa", "sn", "rs", "sc", "sl", "sg", "sx", "sk", "si", "sb", "so", "za", "gs", "ss", "es", "lk", "sd", "sr", "sj", "se", "ch", "sy", "tw", "tj", "tz", "th", "tl", "tg", "tk", "to", "tt", "tn", "tr", "tm", "tc", "tv", "ug", "ua", "ae", "gb", "us", "um", "uy", "uz", "vu", "ve", "vn", "vg", "vi", "wf", "eh", "ye", "zm", "zw",
] as const

const names = new Map<Locale, Intl.DisplayNames>()

export function countryName(locale: Locale, code: string) {
  let display = names.get(locale)
  if (!display) {
    display = new Intl.DisplayNames(intlTag(locale), { type: "region" })
    names.set(locale, display)
  }
  return display.of(code.toUpperCase()) ?? code.toUpperCase()
}

/** Names people still type, or that a keyboard can't spell. Only what the browser's own names won't find. */
const ALSO_KNOWN_AS: Record<string, string> = {
  tr: "turkey",
  ae: "uae emirates",
  gb: "uk britain england scotland wales",
  us: "usa america",
  ir: "persia",
  nl: "holland",
  cz: "czech",
  ci: "ivory coast",
  cv: "cape verde",
  sz: "swaziland",
  mm: "burma",
  mk: "macedonia",
  ps: "palestine",
}

/** One spelling for a search: Persian ی and ک, lower case, and without the marks a keyboard may not have, so "turkiye" finds "Türkiye" and «المان» finds «آلمان». */
const searchForm = (text: string) =>
  normalizeName(text)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")

export type CountryOption = { code: string; name: string; search: string }

/** Sorted in the reader's language. `search` is one spelling of the name in both languages, so ي and ی, ك and ک, and Persian digits all find it. */
export function countryOptions(locale: Locale): CountryOption[] {
  return COUNTRY_CODES.map((code) => {
    const name = countryName(locale, code)
    return { code, name, search: searchForm(`${name} ${countryName(locale === "fa" ? "en" : "fa", code)} ${code} ${ALSO_KNOWN_AS[code] ?? ""}`) }
  }).sort((a, b) => a.name.localeCompare(b.name, intlTag(locale)))
}

/** Countries whose name holds what's typed, those that start with it first. */
export function searchCountries(options: readonly CountryOption[], typed: string) {
  const query = searchForm(typed)
  if (!query) return options
  const hits = options.filter((option) => option.search.includes(query))
  // A whole word first, so "uk" is the United Kingdom before Ukraine; then names that start with it; then the rest.
  const rank = (option: CountryOption) => (option.search.split(" ").includes(query) ? 0 : searchForm(option.name).startsWith(query) ? 1 : 2)
  return [...hits].sort((a, b) => rank(a) - rank(b))
}

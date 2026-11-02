"use client"

import { Check, Search } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useState } from "react"

import { Flag } from "@/components/media/flag"
import { useCurrency } from "@/components/site/use-money"
import { Input } from "@/components/ui/input"
import { LOCALES } from "@/config/routes"
import { CURRENCIES, currencySymbol, defaultCurrency } from "@/lib/currency"
import { localeInfo, type Locale } from "@/lib/i18n/locales"
import { usePathname, useRouter } from "@/lib/i18n/navigation"
import type { DisplayCurrency } from "@/lib/schemas/common"
import { cn } from "@/lib/utils"
import { useCurrencyStore } from "@/stores/shell"

const FLAGS: Record<DisplayCurrency, string> = { USD: "us", EUR: "eu", GBP: "gb", AED: "ae", TRY: "tr", IRT: "ir" }
const LANGUAGE_FLAGS: Record<Locale, string> = { en: "gb", fa: "ir" }

/** A language change keeps the route and the query (§13): `/tours?style=beach` becomes `/fa/tours?style=beach`. */
function useSwitchLanguage() {
  const router = useRouter()
  const pathname = usePathname()
  return (next: Locale) => {
    const { search, hash } = window.location
    router.replace(`${pathname}${search}${hash}`, { locale: next, scroll: false })
  }
}

/** Language and currency together (§12 row 17): compact, searchable, the recent ones first, with the calendar note for Persian. */
export function LocaleCurrency({ onDone }: { onDone?: () => void }) {
  const t = useTranslations("localeSwitch")
  const locale = useLocale() as Locale
  const current = useCurrency()
  const recent = useCurrencyStore((state) => state.recent)
  const setCurrency = useCurrencyStore((state) => state.setCurrency)
  const switchLanguage = useSwitchLanguage()
  const [query, setQuery] = useState("")

  const needle = query.trim().toLocaleLowerCase()
  const named = CURRENCIES.map((code) => ({ code, name: t(`currency.${code}`), symbol: currencySymbol(locale, code) }))
  const shown = named.filter((item) => !needle || `${item.code} ${item.name}`.toLocaleLowerCase().includes(needle))
  // This language's own currency, then the ones used lately.
  const recentShown = needle ? [] : [...new Set([defaultCurrency(locale), ...recent])].filter((code) => code !== current).slice(0, 2)

  const row = (code: DisplayCurrency, name: string, symbol: string) => (
    <button
      key={code}
      type="button"
      role="radio"
      aria-checked={code === current}
      onClick={() => {
        setCurrency(code)
        onDone?.()
      }}
      className="flex min-h-11 w-full items-center gap-2.5 rounded-control px-2 text-start text-sm transition-colors duration-150 hover:bg-muted aria-checked:bg-primary-soft aria-checked:font-medium aria-checked:text-primary-soft-foreground"
    >
      <Flag code={FLAGS[code]} className="text-base" />
      <span dir="ltr" className="w-9 text-[0.8125rem] font-medium tabular-nums">
        {code}
      </span>
      <span className="min-w-0 flex-1 truncate">{name}</span>
      <span className="text-xs text-muted-foreground">{symbol}</span>
      {code === current ? <Check aria-hidden="true" className="size-4 shrink-0" /> : null}
    </button>
  )

  return (
    <div className="flex flex-col gap-3" data-locale-panel="">
      <div>
        <h3 className="type-overline mb-1.5 text-muted-foreground">{t("language")}</h3>
        <div role="radiogroup" aria-label={t("language")} className="grid grid-cols-2 gap-1.5">
          {LOCALES.map((code) => (
            <button
              key={code}
              type="button"
              role="radio"
              aria-checked={code === locale}
              lang={localeInfo(code).htmlLang}
              onClick={() => {
                if (code !== locale) switchLanguage(code)
                onDone?.()
              }}
              className={cn("flex min-h-11 items-center justify-center gap-2 rounded-control border text-sm transition-colors duration-150 hover:bg-muted", code === locale && "border-primary bg-primary-soft font-medium text-primary-soft-foreground hover:bg-primary-soft")}
            >
              <Flag code={LANGUAGE_FLAGS[code]} className="text-base" />
              {localeInfo(code).label}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs leading-snug text-muted-foreground">{t(locale === "fa" ? "calendarJalali" : "calendarGregorian")}</p>
      </div>

      <div>
        <h3 className="type-overline mb-1.5 text-muted-foreground">{t("currencyTitle")}</h3>
        <div className="relative mb-1.5">
          <Search aria-hidden="true" className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchCurrency")} aria-label={t("searchCurrency")} className="h-9 ps-8 text-sm" />
        </div>
        <div role="radiogroup" aria-label={t("currencyTitle")} className="flex flex-col gap-0.5">
          {recentShown.length ? (
            <>
              <p className="px-2 pt-1 text-xs text-muted-foreground">{t("suggested")}</p>
              {recentShown.map((code) => {
                const item = named.find((entry) => entry.code === code)
                return item ? row(item.code, item.name, item.symbol) : null
              })}
              <p className="px-2 pt-1 text-xs text-muted-foreground">{t("all")}</p>
            </>
          ) : null}
          {shown.filter((item) => !recentShown.includes(item.code)).map((item) => row(item.code, item.name, item.symbol))}
          {shown.length === 0 ? <p className="px-2 py-3 text-center text-sm text-muted-foreground">{t("noCurrency")}</p> : null}
        </div>
        <p className="mt-2 text-xs leading-snug text-muted-foreground">{t("mockRates")}</p>
      </div>
    </div>
  )
}

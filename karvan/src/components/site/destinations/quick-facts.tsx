"use client"

import { Banknote, Clock3, Heart, Languages, Plane, Stamp } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import type { ReactNode } from "react"

import { MiniSelect } from "@/components/site/tours/mini-select"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { useVisitorCity } from "@/lib/site/use-visitor-city"
import { cityById, cityOptions, flightMinutes, greatCircleKm, zoneOffsetMinutes } from "@/lib/site/visitor-cities"
import { cn } from "@/lib/utils"
import { useWishlistStore } from "@/stores/shell"

export function SavePlace({ slug, name }: { slug: string; name: string }) {
  const t = useTranslations("cards.destination")
  const saved = useWishlistStore((state) => state.places.includes(slug))
  const toggle = useWishlistStore((state) => state.togglePlace)
  return (
    <button type="button" aria-pressed={saved} aria-label={t(saved ? "unsave" : "save", { name })} onClick={() => toggle(slug)} className="glass grid size-11 place-items-center rounded-full text-foreground transition-transform duration-150 hover:scale-105 active:scale-95">
      <Heart aria-hidden="true" className={cn("size-5 transition-colors duration-150", saved && "fill-highlight text-highlight")} />
    </button>
  )
}

function Fact({ icon, label, children, wide }: { icon: ReactNode; label: string; children: ReactNode; wide?: boolean }) {
  return (
    <div className="dest-fact" data-wide={wide ? "" : undefined}>
      <span aria-hidden="true" className="dest-fact-icon">
        {icon}
      </span>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-sm font-medium">{children}</dd>
    </div>
  )
}

/** "+3:30" as a person reads a clock difference. */
function clockGap(locale: Locale, minutes: number) {
  const whole = Math.floor(Math.abs(minutes) / 60)
  const part = Math.abs(minutes) % 60
  return part === 0 ? formatNumber(locale, whole) : `${formatNumber(locale, whole)}:${formatNumber(locale, part, { minimumIntegerDigits: 2 })}`
}

/** Closer than this, it's the same place: Istanbul from Istanbul. */
const SAME_PLACE_KM = 60

export type QuickFactsData = {
  name: string
  lat: number
  lng: number
  zone: string
  offset: number
  currency: string
  currencyName: string
  language: string
  visa: string
  money: string
  day: string
}

/**
 * §8.4's quick facts. The flight time needs the visitor's city, which the book can't know, so it asks with a small list and remembers the answer (`safeStorage`). It never asks the browser for a location: a permission prompt the moment a page opens
 * is the worst way to find out which city someone flies from. The time is great-circle distance at a jet's speed, called an estimate where it's shown.
 */
export function QuickFacts({ data }: { data: QuickFactsData }) {
  const t = useTranslations("destinations.ui.facts")
  const locale = useLocale() as Locale
  const [cityId, setCity] = useVisitorCity()
  const city = cityById(cityId)
  const minutes = city ? flightMinutes(city, data) : null
  const gap = city ? data.offset - zoneOffsetMinutes(city.zone, data.day) : null
  const hours = minutes === null ? 0 : Math.floor(minutes / 60)
  const flightText = minutes === null ? null : minutes % 60 === 0 ? t("flightHours", { hours }) : t("flightHoursHalf", { hours })
  const utc = `UTC${data.offset >= 0 ? "+" : "−"}${Math.floor(Math.abs(data.offset) / 60)}${data.offset % 60 ? `:${String(Math.abs(data.offset) % 60).padStart(2, "0")}` : ""}`
  return (
    <dl className="dest-facts" data-quick-facts="">
      <Fact icon={<Plane className="size-4" />} label={t("flight")} wide>
        <MiniSelect value={cityId} options={cityOptions(locale)} onChange={setCity} label={t("cityLabel")} placeholder={t("cityPlaceholder")} prefix={t("cityPrefix")} align="start" className="mt-1 w-full max-w-72" />
        {city ? (
          <p className="mt-2" data-flight-time="">
            {flightText ? (
              <>
                {flightText}
                <span className="block text-xs font-normal text-muted-foreground">{t("flightNote", { city: city[locale] })}</span>
              </>
            ) : (
              t(greatCircleKm(city, data) < SAME_PLACE_KM ? "flightHere" : "flightNear", { city: city[locale], name: data.name })
            )}
          </p>
        ) : (
          <p className="mt-2 text-xs font-normal text-muted-foreground">{t("flightAsk")}</p>
        )}
      </Fact>
      <Fact icon={<Clock3 className="size-4" />} label={t("time")}>
        <span dir="ltr" className="inline-block">
          {utc}
        </span>
        {city && gap !== null ? <span className="block text-xs font-normal text-muted-foreground" data-clock-gap="">{gap === 0 ? t("gapSame", { city: city[locale] }) : t(gap > 0 ? "gapAhead" : "gapBehind", { gap: clockGap(locale, gap), city: city[locale] })}</span> : null}
      </Fact>
      <Fact icon={<Languages className="size-4" />} label={t("language")}>
        {data.language}
      </Fact>
      <Fact icon={<Banknote className="size-4" />} label={t("currency")} wide>
        {data.currencyName}
        <span className="block text-xs font-normal text-muted-foreground">{data.money}</span>
      </Fact>
      <Fact icon={<Stamp className="size-4" />} label={t("visa")} wide>
        <span className="font-normal">{data.visa}</span>
      </Fact>
    </dl>
  )
}

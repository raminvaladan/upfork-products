"use client"

import { Search, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useMemo, useState } from "react"

import { DestinationCard } from "@/components/site/cards/destination-card"
import { lazyInView } from "@/components/site/lazy-in-view"
import type { GlobeIslandProps } from "@/components/site/home/destination-explorer"
import { WorldDots } from "@/components/site/home/world-dots"
import { PillTabs } from "@/components/site/pill-tabs"
import { Rail } from "@/components/site/rail"
import { useShellData } from "@/components/site/shell-context"
import { bestMonthName, formatNumber, monthOrder } from "@/lib/format"
import { normalizeName } from "@/lib/digits"
import type { Locale } from "@/lib/i18n/locales"
import type { RegionId } from "@/lib/schemas/common"
import type { DestinationIndexData } from "@/lib/site/destination-page"
import type { ShellDestination } from "@/lib/site/shell-data"

/** P4a's globe, and the same bargain: its code arrives as the box comes near, on a screen wide enough to show it. A phone never asks. */
const GlobeIsland = lazyInView<GlobeIslandProps>(() => import("@/components/site/home/globe-island").then((module) => module.GlobeIsland), { when: () => matchMedia("(min-width: 64rem)").matches })

export type RegionChoice = RegionId | "all"

/** Writes the choice to the address bar without a navigation. Next doesn't keep `useSearchParams` in step with `replaceState` (UpFork L-ZPDX), which is why this page holds its own state and only reads the URL through the server's props. */
function writeUrl(region: RegionChoice, month: number | null) {
  const url = new URL(window.location.href)
  if (region === "all") url.searchParams.delete("region")
  else url.searchParams.set("region", region)
  if (month === null) url.searchParams.delete("month")
  else url.searchParams.set("month", String(month))
  window.history.replaceState(null, "", url)
}

const placeWords = (place: ShellDestination, tagline: string) => normalizeName(`${place.name} ${place.country} ${place.slug.replace(/-/g, " ")} ${tagline}`)

/**
 * /destinations (§8.4). Region tabs, a search that reads both scripts' spellings, the globe, every place as a card, and "where to go by month", which is the book's `bestMonths` and nothing else: the picker's month is the same Gregorian month the climate chart calls that name, so a Persian
 * visitor's «مهر» here and on a destination page mean the same numbers. The first render comes from the server's reading of the URL, so a link from a mega menu never shows all 31 first.
 */
export function DestinationsIndex({ data, initialRegion, initialMonth }: { data: DestinationIndexData; initialRegion: RegionChoice; initialMonth: number | null }) {
  const t = useTranslations("destinations.ui.index")
  const e = useTranslations("cards.explorer")
  const locale = useLocale() as Locale
  const { regions, destinations } = useShellData()
  const [region, setRegionState] = useState<RegionChoice>(initialRegion)
  const [query, setQuery] = useState("")
  const [month, setMonthState] = useState<number>(initialMonth ?? Number(data.day.slice(5, 7)))
  const monthChosen = initialMonth !== null

  const setRegion = useCallback(
    (next: RegionChoice) => {
      setRegionState(next)
      writeUrl(next, monthChosen ? month : null)
    },
    [month, monthChosen],
  )
  const setMonth = (next: number) => {
    setMonthState(next)
    writeUrl(region, next)
  }

  const needle = normalizeName(query)
  const inRegion = useMemo(() => (region === "all" ? destinations : destinations.filter((place) => place.region === region)), [destinations, region])
  const shown = useMemo(() => (needle ? inRegion.filter((place) => placeWords(place, data.taglines[place.slug] ?? "").includes(needle)) : inRegion), [inRegion, needle, data.taglines])
  const elsewhere = useMemo(() => (needle && shown.length === 0 && region !== "all" ? destinations.filter((place) => placeWords(place, data.taglines[place.slug] ?? "").includes(needle)).length : 0), [needle, shown.length, region, destinations, data.taglines])
  const forMonth = useMemo(() => destinations.filter((place) => (data.bestMonths[place.slug] ?? []).includes(month)).sort((a, b) => b.tours - a.tours), [destinations, data.bestMonths, month])
  const monthLabel = bestMonthName(locale, month)
  const tabs = [{ id: "all" as RegionChoice, label: t("allRegions") }, ...regions.map((item) => ({ id: item.id as RegionChoice, label: item.name }))]
  const card = (place: ShellDestination) => ({ slug: place.slug, name: place.name, country: place.country, countryCode: place.countryCode, tours: place.tours, from: place.from, bestMonths: data.bestMonths[place.slug] ?? [] })

  return (
    <>
      <section className="container-marketing dest-index-top" aria-labelledby="dest-regions">
        <div className="min-w-0">
          <h2 id="dest-regions" className="sr-only">
            {t("regionsTitle")}
          </h2>
          <PillTabs tabs={tabs} value={region} onChange={setRegion} label={t("regions")} idPrefix="dest-region" className="w-full max-w-full" />
          <div className="relative mt-4 max-w-lg">
            <Search aria-hidden="true" className="pointer-events-none absolute start-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              aria-label={t("search")}
              placeholder={t("searchPlaceholder")}
              data-dest-search=""
              className="h-12 w-full rounded-control border border-input-strong/60 bg-card ps-10 pe-11 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-search-cancel-button]:hidden"
            />
            {query ? (
              <button type="button" aria-label={t("clearSearch")} onClick={() => setQuery("")} className="absolute end-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-control text-muted-foreground hover:bg-muted">
                <X aria-hidden="true" className="size-4" />
              </button>
            ) : null}
          </div>
          <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground" data-dest-count={shown.length}>
            {t("count", { count: shown.length })}
          </p>
        </div>
        <GlobeIsland className="explorer-globe dest-index-globe max-lg:hidden" region={region} places={destinations} onRegion={setRegion} labels={{ hint: e("hint"), tours: (count: number) => e("tours", { count }), open: e("open") }}>
          <div className="explorer-still" data-explorer-still="">
            <WorldDots places={destinations} region={region} />
          </div>
        </GlobeIsland>
      </section>

      <section id="dest-region-panel" role="tabpanel" aria-labelledby={`dest-region-${region}`} className="container-marketing mt-8">
        {shown.length > 0 ? (
          <ul className="dest-index-grid" data-dest-grid="">
            {shown.map((place) => (
              <li key={place.slug}>
                <DestinationCard destination={card(place)} sizes="(min-width: 1280px) 23vw, (min-width: 768px) 31vw, 46vw" />
              </li>
            ))}
          </ul>
        ) : (
          <div className="flex flex-col items-start gap-3 rounded-card bg-muted p-6" data-dest-empty="">
            <p className="type-h4">{t("emptyTitle", { query })}</p>
            <p className="type-body-sm text-muted-foreground">{elsewhere > 0 ? t("emptyElsewhere", { count: elsewhere }) : t("emptyBody")}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="filter-chip" onClick={() => setQuery("")}>
                {t("clearSearch")}
              </button>
              {elsewhere > 0 ? (
                <button type="button" className="filter-chip" onClick={() => setRegion("all")}>
                  {t("allRegions")}
                </button>
              ) : null}
            </div>
          </div>
        )}
      </section>

      <section className="dest-by-month" aria-labelledby="dest-month-title" data-where-by-month="">
        <div className="container-marketing">
          <p className="type-overline text-primary-text">{t("monthOverline")}</p>
          <h2 id="dest-month-title" className="type-display-lg">
            {t("monthTitle")}
          </h2>
          <p className="type-body mt-2 max-w-2xl text-muted-foreground">{t("monthLead")}</p>
          <div role="group" aria-label={t("monthPick")} className="dest-months mt-5">
            {monthOrder(locale).map((item) => (
              <button key={item} type="button" aria-pressed={item === month} onClick={() => setMonth(item)} data-month={item} className="dest-month">
                {bestMonthName(locale, item)}
              </button>
            ))}
          </div>
          <p role="status" aria-live="polite" className="mt-3 text-sm text-muted-foreground" data-month-count={forMonth.length}>
            {t("monthCount", { count: forMonth.length, month: monthLabel })}
          </p>
        </div>
        {forMonth.length > 0 ? (
          <Rail key={month} label={t("monthTitle")} className="mt-5">
            {forMonth.map((place) => (
              <li key={place.slug} className="rail-item dest-related-item" data-month-place={place.slug}>
                <DestinationCard destination={card(place)} sizes="(min-width: 1024px) 22vw, 70vw" note={t("high", { value: formatNumber(locale, data.highs[place.slug]?.[month - 1] ?? 0) })} />
              </li>
            ))}
          </Rail>
        ) : (
          <p className="container-marketing mt-5 text-sm">{t("monthNone", { month: monthLabel })}</p>
        )}
      </section>
    </>
  )
}

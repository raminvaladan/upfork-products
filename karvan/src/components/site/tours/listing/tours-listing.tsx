"use client"

import {
  Bell,
  BellRing,
  Bookmark,
  BookmarkCheck,
  Eye,
  LayoutGrid,
  List,
  Map as MapIcon,
  RotateCcw,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { NuqsAdapter } from "nuqs/adapters/next/app"
import { useQueryStates } from "nuqs"
import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react"

import { TourCard } from "@/components/site/cards/tour-card"
import { Illustration } from "@/components/media/illustrations"
import { useShellData } from "@/components/site/shell-context"
import { openPanel, preloadPanel } from "@/components/site/panels/open"
import { RecentlyViewedRail } from "@/components/site/recently-viewed-rail"
import { useMoney } from "@/components/site/use-money"
import { Button } from "@/components/ui/button"
import { networkOptions } from "@/lib/api/client"
import { formatDay, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import {
  clearFacet,
  EMPTY_QUERY,
  listingFacets,
  matchesListing,
  relaxations,
  searchListing,
  type Facet,
  type ListingData,
  type ListingQuery,
  type ListingTour,
  type ListingView,
} from "@/lib/site/tour-listing"
import { listingParsers, queryFromUrl, urlFromQuery } from "@/lib/site/tour-listing-url"
import { TOUR_SORTS, type TourSort } from "@/lib/tour-cards"
import { cn } from "@/lib/utils"
import { hydrateTourStores, useSavedSearchStore } from "@/stores/tours"

import { rememberParty } from "../detail/party"
import { MiniSelect } from "../mini-select"
import { FilterPanel } from "./filter-panel"
import { PAGE_SIZE, resetShown, setShown, useRestoreScroll, useShownCount } from "./listing-position"
import { ListingMapArea, type MapHighlight } from "./listing-map-area"
import { openTourPanel, preloadTourPanel, TourPanels } from "./tour-panels"

const FiltersSheet = dynamic(() => import("./filters-sheet").then((module) => module.FiltersSheet), { ssr: false })

/** A chip for each thing set, each with its own way out. */
function useChips(query: ListingQuery, data: ListingData) {
  const t = useTranslations("tours.filters")
  const locale = useLocale() as Locale
  const money = useMoney()
  const { destinations, regions, styles } = useShellData()
  const chips: { key: string; label: string; next: ListingQuery }[] = []
  const drop = <K extends keyof ListingQuery>(key: K, value: string | number) => ({
    ...query,
    [key]: (query[key] as unknown as (string | number)[]).filter((item) => item !== value),
  })
  if (query.q) chips.push({ key: "q", label: t("chipSearch", { text: query.q }), next: { ...query, q: "" } })
  for (const id of query.region)
    chips.push({
      key: `region-${id}`,
      label: regions.find((item) => item.id === id)?.name ?? id,
      next: drop("region", id),
    })
  for (const slug of query.dest)
    chips.push({
      key: `dest-${slug}`,
      label: destinations.find((item) => item.slug === slug)?.name ?? slug,
      next: drop("dest", slug),
    })
  if (query.from && query.to) {
    const range = `${formatDay(locale, query.from, "dayMonth")} – ${formatDay(locale, query.to, "dayMonth")}`
    chips.push({
      key: "dates",
      label: query.flex ? t("chipFlex", { range, days: formatNumber(locale, query.flex) }) : range,
      next: clearFacet(query, "dates"),
    })
  }
  if (query.minDays !== null || query.maxDays !== null) {
    const low = query.minDays ?? data.days.min
    const high = query.maxDays ?? data.days.max
    chips.push({
      key: "duration",
      label:
        low === high
          ? t("daysValue", { count: low })
          : t("chipDays", { min: formatNumber(locale, low), max: formatNumber(locale, high) }),
      next: clearFacet(query, "duration"),
    })
  }
  if (query.minPrice !== null || query.maxPrice !== null)
    chips.push({
      key: "price",
      label: `${money((query.minPrice ?? data.price.min) * 100, { compact: true })} – ${money((query.maxPrice ?? data.price.max) * 100, { compact: true })}`,
      next: clearFacet(query, "price"),
    })
  for (const id of query.style)
    chips.push({
      key: `style-${id}`,
      label: styles.find((item) => item.slug === id)?.name ?? id,
      next: drop("style", id),
    })
  for (const id of query.group)
    chips.push({ key: `group-${id}`, label: t(`groups.${id as "private"}`), next: drop("group", id) })
  for (const level of query.level)
    chips.push({ key: `level-${level}`, label: t(`levels.${level as 1}`), next: drop("level", level) })
  if (query.rating !== null)
    chips.push({
      key: "rating",
      label: t("ratingUp", { rating: formatRating(locale, query.rating) }),
      next: { ...query, rating: null },
    })
  for (const id of query.stay) chips.push({ key: `stay-${id}`, label: t(`stays.${id}`), next: drop("stay", id) })
  for (const id of query.inc) chips.push({ key: `inc-${id}`, label: t(`inclusions.${id}`), next: drop("inc", id) })
  for (const code of query.lang)
    chips.push({
      key: `lang-${code}`,
      label: new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code,
      next: drop("lang", code),
    })
  for (const id of ["deals", "signature", "instant", "free"] as const)
    if (query[id]) chips.push({ key: id, label: t(`switch.${id}`), next: { ...query, [id]: false } })
  if (query.area) chips.push({ key: "area", label: t("chipArea"), next: { ...query, area: null } })
  return chips
}

function ViewToggle({ view, onChange }: { view: ListingView; onChange: (view: ListingView) => void }) {
  const t = useTranslations("tours.view")
  const items = [
    { id: "grid", Icon: LayoutGrid },
    { id: "list", Icon: List },
    { id: "map", Icon: MapIcon },
  ] as const
  return (
    <div role="group" aria-label={t("label")} className="flex rounded-control bg-muted p-1" data-view-toggle="">
      {items.map(({ id, Icon }) => (
        <button
          key={id}
          type="button"
          aria-pressed={view === id}
          onClick={() => onChange(id)}
          className="flex min-h-9 items-center gap-1.5 rounded-[0.5625rem] px-2.5 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
        >
          <Icon aria-hidden="true" className="size-4" />
          <span className="max-sm:sr-only">{t(id)}</span>
        </button>
      ))}
    </div>
  )
}

/** No results, with what's really next: each filter you could drop and how many tours that gives, counted, and the tours people book anyway. */
function NoResults({
  data,
  query,
  onChange,
}: {
  data: ListingData
  query: ListingQuery
  onChange: (next: ListingQuery) => void
}) {
  const t = useTranslations("tours.empty")
  const f = useTranslations("tours.facet")
  const locale = useLocale() as Locale
  const options = relaxations(data.tours, query, data.day).slice(0, 3)
  const nearest = useMemo(() => {
    const open = [...data.tours].sort((a, b) => a.popular - b.popular).slice(0, 3)
    return open
  }, [data.tours])
  return (
    <div className="flex flex-col items-center gap-5 py-10 text-center" data-no-results="">
      <Illustration name="compass" className="size-28" />
      <div>
        <h2 className="type-h3">{t("title")}</h2>
        <p className="mx-auto mt-1 max-w-[46ch] type-body-sm text-muted-foreground">
          {options.length ? t("body") : t("bodyPlain")}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {options.map((option) => (
          <button
            key={option.facet}
            type="button"
            onClick={() => onChange(clearFacet(query, option.facet))}
            className="filter-chip gap-2 px-3"
            data-relax={option.facet}
          >
            <X aria-hidden="true" className="size-3.5 shrink-0" />
            {t("drop", { facet: f(option.facet), count: formatNumber(locale, option.count) })}
          </button>
        ))}
        <Button variant="outline" onClick={() => onChange(EMPTY_QUERY)} className="h-11">
          {t("clear")}
        </Button>
      </div>
      <div className="w-full pt-4">
        <h3 className="mb-3 text-start type-h5">{t("instead")}</h3>
        <ul className="grid grid-cols-1 gap-4 text-start sm:grid-cols-2 xl:grid-cols-3">
          {nearest.map((tour) => (
            <li key={tour.id}>
              <TourCard tour={tour} variant="grid" />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

/** The Demo Navigator's error switch, as a visitor would meet a server failing. */
function ListingFailed({ onRetry }: { onRetry: () => void }) {
  const t = useTranslations("tours.error")
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center" data-listing-error="">
      <Illustration name="tent" className="size-28" />
      <div>
        <h2 className="type-h3">{t("title")}</h2>
        <p className="mx-auto mt-1 max-w-[46ch] type-body-sm text-muted-foreground">{t("body")}</p>
      </div>
      <Button onClick={onRetry} className="h-11 gap-2">
        <RotateCcw aria-hidden="true" className="size-4" />
        {t("retry")}
      </Button>
    </div>
  )
}

function QuickViewButton({ tour }: { tour: ListingTour }) {
  const t = useTranslations("tours.quick")
  const locale = useLocale() as Locale
  return (
    <button
      type="button"
      data-quick-view={tour.slug}
      aria-label={t("open", { name: tour.title })}
      aria-haspopup="dialog"
      className="glass grid size-9 place-items-center rounded-full shadow-md transition-transform duration-150 hover:scale-105"
      onPointerEnter={() => preloadTourPanel("quick", locale)}
      onFocus={() => preloadTourPanel("quick", locale)}
      onClick={(event) => void openTourPanel("quick", locale, { tour }, event.currentTarget)}
    >
      <Eye aria-hidden="true" className="size-4" />
    </button>
  )
}

function SearchActions({ query, count }: { query: ListingQuery; count: number }) {
  const t = useTranslations("tours.saved")
  const locale = useLocale() as Locale
  const saved = useSavedSearchStore((state) => state.searches)
  const toggle = useSavedSearchStore((state) => state.toggle)
  const alerts = useSavedSearchStore((state) => state.alerts)
  // What's saved is the filters, not the view or the sort: the same search looks the same whichever way it's laid out.
  const key = JSON.stringify(query)
  const isSaved = saved.some((item) => item.key === key)
  const hasAlert = alerts.some((item) => item.key === key)
  const Saved = isSaved ? BookmarkCheck : Bookmark
  const Alert = hasAlert ? BellRing : Bell
  return (
    <div className="flex flex-wrap items-center gap-2" data-search-actions="">
      <button
        type="button"
        aria-pressed={isSaved}
        data-save-search=""
        onClick={() => toggle({ key, search: window.location.search, count })}
        className="filter-chip gap-1.5 px-3 aria-pressed:text-primary-text"
      >
        <Saved aria-hidden="true" className="size-4" />
        {isSaved ? t("saved") : t("save")}
      </button>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-pressed={hasAlert}
        data-price-alert=""
        onPointerEnter={() => preloadTourPanel("alert", locale)}
        onFocus={() => preloadTourPanel("alert", locale)}
        onClick={(event) =>
          void openTourPanel("alert", locale, { queryKey: key, search: window.location.search }, event.currentTarget)
        }
        className="filter-chip gap-1.5 px-3 aria-pressed:text-primary-text"
      >
        <Alert aria-hidden="true" className="size-4" />
        {hasAlert ? t("alertOn") : t("alert")}
      </button>
    </div>
  )
}

function Listing({
  data,
  heading,
}: {
  data: ListingData
  heading: { title: string; breadcrumbHome: string; breadcrumbTours: string }
}) {
  const t = useTranslations("tours")
  const locale = useLocale() as Locale
  const [url, setUrl] = useQueryStates(listingParsers, { history: "replace", scroll: false, throttleMs: 120 })
  const query = useMemo(() => queryFromUrl(url), [url])
  const sort = url.sort
  const view = url.view
  const [, startTransition] = useTransition()
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [sheetWanted, setSheetWanted] = useState(false)
  const [move, setMove] = useState(query.area !== null)
  const shown = useShownCount()
  const [failed, setFailed] = useState(false)
  const results = useRef<HTMLDivElement>(null)
  const highlight = useRef(null) as MapHighlight
  useRestoreScroll()

  useEffect(() => hydrateTourStores(), [])
  // Who's traveling, from the Trip Search Console, for the booking widget of whichever tour comes next.
  const { adults, ages, infants, rooms } = url
  useEffect(() => {
    if (adults === null && ages === null && infants === null && rooms === null) return
    rememberParty({
      adults: adults ?? undefined,
      children: ages ? ages.split(",").filter(Boolean).length : undefined,
      infants: infants ?? undefined,
      rooms: rooms ?? undefined,
    })
  }, [adults, ages, infants, rooms])
  // The switch reads the browser's storage, so it can only answer after hydration. Only someone who turned it on ever sees this change.
  useEffect(() => {
    const check = () => setFailed(networkOptions().errorRate > 0)
    check()
    window.addEventListener("karvan:network-changed", check)
    return () => window.removeEventListener("karvan:network-changed", check)
  }, [])

  const facets = useMemo(() => listingFacets(data, query), [data, query])
  const found = useMemo(() => searchListing(data.tours, query, sort, data.day), [data, query, sort])
  const mapTours = useMemo(
    () => (view === "map" ? data.tours.filter((tour) => matchesListing(tour, query, data.day, "area")) : []),
    [data, query, view],
  )
  const visible = found.slice(0, shown)
  const chips = useChips(query, data)
  const active = chips.length

  const update = useCallback(
    (next: ListingQuery) => {
      resetShown()
      void setUrl(urlFromQuery(next))
      // A new list starts at its top, if you've gone past it.
      const top = results.current?.getBoundingClientRect().top
      if (top !== undefined && top < 0 && !filtersOpen) window.scrollBy({ top: top - 96, behavior: "instant" })
    },
    [setUrl, filtersOpen],
  )

  // Infinite scroll, a page at a time, with the button below as what it falls back to.
  const sentinel = useRef<HTMLDivElement>(null)
  const more = found.length > shown
  useEffect(() => {
    const element = sentinel.current
    if (!element || !more) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) startTransition(() => setShown(Math.min(found.length, shown + PAGE_SIZE)))
      },
      { rootMargin: "500px 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [more, shown, found.length])

  const sortOptions = TOUR_SORTS.map((id: TourSort) => ({ id, label: t(`sort.${id}`) }))
  const openFilters = () => {
    setSheetWanted(true)
    setFiltersOpen(true)
  }
  const onHoverMap = useCallback((ids: readonly string[]) => {
    for (const card of document.querySelectorAll<HTMLElement>("[data-listing-item]"))
      card.toggleAttribute("data-map-hover", ids.includes(card.dataset.listingItem as string))
  }, [])
  // Beside the map, a card with its picture on the side leaves room for both.
  const list = view === "grid" ? "grid" : "list"

  const grid = (
    <ul data-listing-grid={list} className={cn("listing-grid", list === "list" && "listing-grid-list")}>
      {visible.map((tour, index) => (
        <li
          key={tour.id}
          data-listing-item={tour.id}
          onPointerEnter={() => highlight.current?.([tour.id])}
          onPointerLeave={() => highlight.current?.([])}
        >
          <TourCard tour={tour} variant={list} priority={index === 0} mediaActions={<QuickViewButton tour={tour} />} />
        </li>
      ))}
    </ul>
  )

  return (
    <div className="tours-page" data-tours-listing="" data-view={view}>
      <header className="container-marketing pt-6 sm:pt-8">
        <nav aria-label={t("breadcrumb")} className="text-[0.8125rem] text-muted-foreground">
          <ol className="flex items-center gap-1.5">
            <li>
              <a href={locale === "fa" ? "/fa" : "/"} className="underline-offset-2 hover:underline">
                {heading.breadcrumbHome}
              </a>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page">{heading.breadcrumbTours}</li>
          </ol>
        </nav>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h1 className="type-h1">{heading.title}</h1>
          <div className="flex items-center gap-3 pb-1">
            <p role="status" className="pb-1.5 type-body-sm text-muted-foreground" data-result-count={found.length}>
              {t("count", { count: found.length })}
            </p>
            <button
              type="button"
              aria-haspopup="dialog"
              data-change-search=""
              onPointerEnter={() => preloadPanel("searchSheet", locale)}
              onFocus={() => preloadPanel("searchSheet", locale)}
              onClick={() => void openPanel("searchSheet", locale)}
              className="filter-chip gap-1.5 px-3"
            >
              <Search aria-hidden="true" className="size-4" />
              {t("changeSearch")}
            </button>
          </div>
        </div>
      </header>

      <div className="listing-toolbar" data-listing-toolbar="">
        <div className="container-marketing flex flex-wrap items-center gap-2 py-2.5">
          <button
            type="button"
            onClick={openFilters}
            data-open-filters=""
            className={cn("filter-chip gap-2 px-3 font-medium", view !== "map" && "lg:hidden")}
            aria-haspopup="dialog"
          >
            <SlidersHorizontal aria-hidden="true" className="size-4" />
            {t("filters.title")}
            {active ? <span className="filter-badge">{formatNumber(locale, active)}</span> : null}
          </button>
          <div className="min-w-0 flex-1 max-lg:hidden">
            <SearchActions query={query} count={found.length} />
          </div>
          <div className="ms-auto flex items-center gap-2">
            <MiniSelect
              value={sort}
              options={sortOptions}
              onChange={(next) => void setUrl({ sort: next })}
              label={t("sort.label")}
              prefix={t("sort.prefix")}
              className="w-[7.75rem] sm:w-56"
            />
            <ViewToggle view={view} onChange={(next) => void setUrl({ view: next })} />
          </div>
        </div>
      </div>

      {active > 0 ? (
        <div className="container-marketing pb-3">
          <ul className="flex flex-wrap items-center gap-1.5" data-active-chips="" aria-label={t("filters.active")}>
            {chips.map((chip) => (
              <li key={chip.key}>
                <button
                  type="button"
                  onClick={() => update(chip.next)}
                  className="filter-tag"
                  aria-label={t("filters.remove", { label: chip.label })}
                >
                  <span className="truncate">{chip.label}</span>
                  <X aria-hidden="true" className="size-3.5 shrink-0" />
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={() => update(EMPTY_QUERY)}
                className="min-h-9 px-2 text-[0.8125rem] font-medium text-primary-text underline-offset-2 hover:underline"
                data-clear-all=""
              >
                {t("filters.clearAll")}
              </button>
            </li>
          </ul>
        </div>
      ) : null}

      {url.pets === "1" || url.access === "1" ? (
        <div className="container-marketing pb-3">
          <p className="rounded-base bg-muted px-3.5 py-2.5 type-body-sm" data-carried="">
            <span className="font-medium">
              {`${[url.pets === "1" ? t("carried.pets") : null, url.access === "1" ? t("carried.access") : null].filter(Boolean).join(" · ")}.`}
            </span>{" "}
            {t("carried.note")}
          </p>
        </div>
      ) : null}

      <div className={cn("container-marketing pb-16", view === "map" ? "listing-split" : "listing-columns")}>
        {view === "map" ? null : (
          <aside aria-label={t("filters.title")} className="listing-sidebar max-lg:hidden" data-lenis-prevent="">
            <FilterPanel data={data} query={query} facets={facets} onChange={update} />
          </aside>
        )}
        <div ref={results} className="min-w-0" data-listing-results="">
          <div className="pb-3 lg:hidden">
            <SearchActions query={query} count={found.length} />
          </div>
          {failed ? (
            <ListingFailed onRetry={() => setFailed(networkOptions().errorRate > 0)} />
          ) : found.length === 0 ? (
            <NoResults data={data} query={query} onChange={update} />
          ) : (
            <>
              {grid}
              <div ref={sentinel} aria-hidden="true" className="h-px" />
              <div className="flex flex-col items-center gap-3 pt-8" data-load-more="">
                <p className="text-[0.8125rem] text-muted-foreground" data-shown={visible.length}>
                  {t("shown", { shown: visible.length, total: found.length })}
                </p>
                <div aria-hidden="true" className="h-1 w-40 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full origin-[inherit] rounded-full bg-primary transition-[width] duration-300"
                    style={{ width: `${(visible.length / found.length) * 100}%` }}
                  />
                </div>
                {more ? (
                  <Button
                    variant="outline"
                    className="h-11 min-w-44"
                    onClick={() => setShown(Math.min(found.length, shown + PAGE_SIZE))}
                  >
                    {t("loadMore")}
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </div>
        {view === "map" && !failed ? (
          <div className="listing-map-column">
            <ListingMapArea
              tours={mapTours}
              move={move}
              onMove={(on) => {
                setMove(on)
                if (!on && query.area) update({ ...query, area: null })
              }}
              onArea={(area) => update({ ...query, area })}
              highlightRef={highlight}
              onHover={onHoverMap}
            />
          </div>
        ) : null}
      </div>

      <div className="container-marketing empty:hidden has-[[data-recent-rail]]:pb-16">
        <RecentlyViewedRail />
      </div>

      {sheetWanted ? (
        <FiltersSheet
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          data={data}
          query={query}
          facets={facets}
          onChange={update}
          count={found.length}
        />
      ) : null}
      <TourPanels />
    </div>
  )
}

/** /tours (§8.2). `data` is every tour, small, in one language; the browser filters it with `lib/site/tour-listing.ts` and never asks for the book. */
export function ToursListing({
  data,
  heading,
}: {
  data: ListingData
  heading: { title: string; breadcrumbHome: string; breadcrumbTours: string }
}) {
  return (
    <NuqsAdapter>
      <Listing data={data} heading={heading} />
    </NuqsAdapter>
  )
}

export type { Facet }

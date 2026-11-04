"use client"

import { Check, Plus, Search, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react"

import { Flag } from "@/components/media/flag"
import { Illustration } from "@/components/media/illustrations"
import { KarvanImage } from "@/components/media/karvan-image"
import { IntentLink } from "@/components/site/intent-link"
import { useTourIndex } from "@/components/site/tour-index"
import { useCurrency, useMoney } from "@/components/site/use-money"
import { Button, buttonVariants } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { CompareSkeleton } from "./compare-skeleton"
import { useToday } from "@/lib/clock-react"
import { normalizeName } from "@/lib/digits"
import { formatDay, formatDays, formatNumber, formatRating } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { COMPARE_ROWS, idOfTour, parseCompareIds, rowDiffers, slugOfTour, type CompareRowId, type CompareTour } from "@/lib/site/compare"
import { bookingHref } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"
import { COMPARE_LIMIT, useCompareStore } from "@/stores/shell"

const noSubscribe = () => () => undefined
const browserSearch = () => window.location.search
const noSearch = () => null

const cache = new Map<string, Promise<CompareTour | null>>()
function loadTour(locale: Locale, id: string) {
  const key = `${locale}/${id}`
  let promise = cache.get(key)
  if (!promise) {
    promise = fetch(`/api/tours/${locale}/${slugOfTour(id)}/compare`).then((response) => (response.ok ? (response.json() as Promise<CompareTour>) : null))
    promise.catch(() => cache.delete(key))
    cache.set(key, promise)
  }
  return promise
}

/** Asks for each tour once, on this page only: nothing here touches the book. */
function useTours(ids: readonly string[], locale: Locale) {
  const [tours, setTours] = useState<Record<string, CompareTour | null>>({})
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let live = true
    for (const id of ids) {
      if (id in tours) continue
      loadTour(locale, id)
        .then((tour) => {
          if (live) setTours((known) => ({ ...known, [id]: tour }))
        })
        .catch(() => {
          if (live) setFailed(true)
        })
    }
    return () => {
      live = false
    }
  }, [ids, locale, tours, attempt])
  const retry = useCallback(() => {
    setFailed(false)
    setAttempt((value) => value + 1)
  }, [])
  return { tours, failed, retry }
}

function Yes({ on, label }: { on: boolean; label: string }) {
  return on ? (
    <span className="flex items-center gap-1.5 text-success-text">
      <Check aria-hidden="true" className="size-4 shrink-0" />
      <span className="text-foreground">{label}</span>
    </span>
  ) : (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      <X aria-hidden="true" className="size-4 shrink-0" />
      {label}
    </span>
  )
}

/** A tour to add, from the static index: a little search, on intent. The table never needs the book for this. */
function AddTour({ taken, onAdd, onClose }: { taken: readonly string[]; onAdd: (id: string) => void; onClose: () => void }) {
  const t = useTranslations("compare.ui")
  const [query, setQuery] = useState("")
  const { data, isPending } = useTourIndex({ enabled: true })
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    input.current?.focus({ preventScroll: true })
    const outside = (event: PointerEvent) => {
      if (!box.current?.contains(event.target as Node)) onClose()
    }
    document.addEventListener("pointerdown", outside)
    return () => document.removeEventListener("pointerdown", outside)
  }, [onClose])
  const needle = normalizeName(query)
  const rows = (data?.tours ?? []).filter((tour) => !taken.includes(tour.id) && (!needle || normalizeName(`${tour.title} ${tour.place ?? ""}`).includes(needle))).slice(0, 8)
  return (
    <div
      ref={box}
      className="compare-add-panel"
      data-compare-add=""
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <input ref={input} type="search" value={query} onChange={(event) => setQuery(event.target.value)} aria-label={t("addSearch")} placeholder={t("addPlaceholder")} className="h-11 w-full rounded-control border border-input-strong/60 bg-card ps-8 pe-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50" />
      </div>
      <ul className="mt-1.5 max-h-64 overflow-y-auto" data-lenis-prevent="">
        {isPending ? (
          <li className="p-2">
            <Skeleton className="h-8 w-full" />
          </li>
        ) : rows.length === 0 ? (
          <li className="p-2 text-sm text-muted-foreground">{t("addNone")}</li>
        ) : (
          rows.map((tour) => (
            <li key={tour.id}>
              <button type="button" className="flex min-h-11 w-full items-center gap-2 rounded-control px-2 py-1.5 text-start text-sm hover:bg-muted focus-visible:bg-muted" data-add-tour={tour.id} onClick={() => onAdd(tour.id)}>
                <KarvanImage id={tour.photoId} alt="" sizes="48px" ratio="1 / 1" className="size-9 shrink-0 rounded-control" />
                <span className="line-clamp-2">{tour.title}</span>
              </button>
            </li>
          ))
        )}
      </ul>
    </div>
  )
}

/** The empty column's head: an offer of a slot, with a button that says what it does. */
function AddSlot({ taken, onAdd, primary }: { taken: readonly string[]; onAdd: (id: string) => void; primary?: boolean }) {
  const t = useTranslations("compare.ui")
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const close = useCallback(() => {
    setOpen(false)
    button.current?.focus({ preventScroll: true })
  }, [])
  return (
    <div className="compare-add relative">
      <button ref={button} type="button" className={primary ? cn(buttonVariants(), "h-11 gap-2") : "compare-add-button"} aria-expanded={open} onClick={() => setOpen((value) => !value)} data-open-add="">
        <Plus aria-hidden="true" className="size-4" />
        {t("add")}
      </button>
      {open ? <AddTour taken={taken} onAdd={(id) => (setOpen(false), onAdd(id))} onClose={close} /> : null}
    </div>
  )
}

/**
 * /compare (§8.8). A real table, with `th` on its column heads and row labels. On a phone the labels stay and the columns move inside the table's own scroller, so the page never scrolls sideways. A head can't stick to the page from inside a scroller: `overflow-x` makes the scroller the sticky's container, so a sticky `th` would never move.
 * So the sticky head is a second strip above it, `aria-hidden`, that follows the scroller with a transform: `translateX(-scrollLeft)` is right in both directions, since RTL's scrollLeft is negative. The real heads stay in the table for assistive tech (docs/LESSONS.md, P4c).
 */
export function ComparePage() {
  const t = useTranslations("compare.ui")
  const locale = useLocale() as Locale
  const money = useMoney()
  const currency = useCurrency()
  const stored = useCompareStore((state) => state.ids)
  const toggle = useCompareStore((state) => state.toggle)
  const remove = useCompareStore((state) => state.remove)
  const clear = useCompareStore((state) => state.clear)

  // A shared link is read once, after hydration: it wins over this visitor's list until they change something.
  const search = useSyncExternalStore(noSubscribe, browserSearch, noSearch)
  const shared = useMemo(() => (search === null ? [] : parseCompareIds(new URLSearchParams(search).get("tours")).map(idOfTour)), [search])
  const [sharedActive, setSharedActive] = useState(true)
  const usingShared = sharedActive && shared.length > 0
  const wanted = usingShared ? shared : stored
  const ids = useMemo(() => wanted.slice(0, COMPARE_LIMIT), [wanted])
  const leftOut = wanted.length - ids.length
  const { tours: known, failed, retry } = useTours(ids, locale)
  const today = useToday()
  // The tours' dates come from a file made once a day, so a page after midnight can hold one that has just left.
  const tours = ids.flatMap((id) => {
    const tour = known[id]
    return tour ? [{ ...tour, departures: tour.departures.filter((departure) => departure.start > today) }] : []
  })
  const loading = ids.some((id) => !(id in known)) && !failed
  // Once they've changed the table it stays up while one more tour comes. Until then it waits for them all: its columns are shared out among the tours it has, so showing one of three first made the head 576 px tall and then 362, 0.2989 of the screen (docs/LESSONS.md, P4c.26).
  const [touched, setTouched] = useState(false)
  const gone = ids.filter((id) => known[id] === null)
  const [differences, setDifferences] = useState(false)
  const [refused, setRefused] = useState(false)
  const [chosen, setChosen] = useState<Record<string, string>>({})
  const ready = search !== null

  // The URL follows what's on the table, for sharing, and never holds anything but tour names.
  const writeUrl = useCallback((list: readonly string[]) => {
    // Written by hand: URLSearchParams would turn each comma into %2C, and this is a link people share.
    window.history.replaceState(null, "", `${window.location.pathname}${list.length > 0 ? `?tours=${list.map(slugOfTour).join(",")}` : ""}`)
  }, [])

  // Removing a column: what's left slides over, from where it was, and nothing else on the page moves. Measured from the head cells before and after.
  const table = useRef<HTMLTableElement>(null)
  const before = useRef<Map<string, number> | null>(null)
  const measure = () => {
    const map = new Map<string, number>()
    for (const cell of table.current?.querySelectorAll<HTMLElement>("thead th[data-col]") ?? []) map.set(cell.dataset.col as string, cell.getBoundingClientRect().left)
    return map
  }
  useEffect(() => {
    const previous = before.current
    before.current = null
    if (!previous || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    for (const cell of table.current?.querySelectorAll<HTMLElement>("[data-col]") ?? []) {
      const from = previous.get(cell.dataset.col as string)
      if (from === undefined) continue
      const head = table.current?.querySelector<HTMLElement>(`thead th[data-col="${cell.dataset.col}"]`)
      const shift = from - (head?.getBoundingClientRect().left ?? from)
      if (shift !== 0) cell.animate([{ transform: `translateX(${shift}px)` }, { transform: "none" }], { duration: 280, easing: "cubic-bezier(0.22, 1, 0.36, 1)" })
    }
  })

  const drop = (id: string) => {
    setTouched(true)
    before.current = measure()
    const next = ids.filter((item) => item !== id)
    if (usingShared) {
      setSharedActive(false)
      clear()
      for (const item of next) toggle(item)
    } else remove(id)
    writeUrl(next)
    setRefused(false)
    requestAnimationFrame(() => {
      const target = table.current?.querySelector<HTMLElement>("[data-remove-tour], [data-open-add]")
      target?.focus({ preventScroll: true })
    })
  }
  const add = (id: string) => {
    if (ids.length >= COMPARE_LIMIT) {
      setRefused(true)
      return
    }
    setTouched(true)
    const next = [...ids, id]
    if (usingShared) {
      setSharedActive(false)
      clear()
      for (const item of next) toggle(item)
    } else toggle(id)
    writeUrl(next)
  }

  // ---- The strip: sticks to the page, follows the scroller, and shows only once the real heads have gone by.
  const scroller = useRef<HTMLDivElement>(null)
  const strip = useRef<HTMLDivElement>(null)
  const head = useRef<HTMLTableSectionElement>(null)
  useEffect(() => {
    const element = scroller.current
    const inner = strip.current
    const heads = head.current
    if (!element || !inner || !heads) return
    const follow = () => {
      inner.style.transform = `translateX(${-element.scrollLeft}px)`
    }
    follow()
    element.addEventListener("scroll", follow, { passive: true })
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1)
        inner.closest("[data-compare-strip]")?.toggleAttribute("data-on", !entry?.isIntersecting && (entry?.boundingClientRect.top ?? 0) < 80)
      },
      { rootMargin: "-80px 0px 0px 0px" },
    )
    observer.observe(heads)
    return () => {
      element.removeEventListener("scroll", follow)
      observer.disconnect()
    }
  })

  if (!ready || (loading && (!touched || tours.length === 0))) return <CompareSkeleton />

  if (ids.length === 0 || (tours.length === 0 && !failed)) {
    return (
      <div className="container-marketing flex flex-col items-center gap-4 py-16 text-center" data-compare-empty="">
        <Illustration name="compass" className="size-28" />
        <div>
          <h2 className="type-h2">{t("emptyTitle")}</h2>
          <p className="type-body mx-auto mt-2 max-w-[52ch] text-muted-foreground">{t("emptyBody")}</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2">
          <AddSlot taken={ids} onAdd={add} primary />
          <Button variant="outline" className="h-11" render={<IntentLink href="/tours" />} nativeButton={false}>
            {t("browse")}
          </Button>
        </div>
      </div>
    )
  }

  if (failed && tours.length === 0) {
    return (
      <div role="alert" className="container-marketing flex flex-col items-center gap-4 py-16 text-center" data-page-error="">
        <Illustration name="tent" className="size-28" />
        <h2 className="type-h2">{t("failedTitle")}</h2>
        <Button className="h-11" onClick={retry}>
          {t("retry")}
        </Button>
      </div>
    )
  }

  const free = COMPARE_LIMIT - tours.length
  const differingRows = COMPARE_ROWS.filter((row) => rowDiffers(row, tours))
  const differs = (id: CompareRowId) => differences && differingRows.some((row) => row.id === id)
  const canDiffer = tours.length >= 2

  const rows: { id: CompareRowId; group: string; cell: (tour: CompareTour) => ReactNode }[] = [
    {
      id: "price",
      group: "basics",
      cell: (tour) => (
        <span className="flex flex-col">
          <span className="text-base font-semibold">{money(tour.from, { compact: currency === "IRT" })}</span>
          {tour.was ? <s className="text-xs text-muted-foreground">{money(tour.was, { compact: currency === "IRT" })}</s> : null}
        </span>
      ),
    },
    { id: "duration", group: "basics", cell: (tour) => formatDays(locale, tour.days) },
    { id: "rating", group: "basics", cell: (tour) => (tour.reviews > 0 ? t("ratingValue", { rating: formatRating(locale, tour.rating), count: tour.reviews }) : t("noReviews")) },
    { id: "group", group: "basics", cell: (tour) => t("groupValue", { min: formatNumber(locale, tour.minGroup), max: formatNumber(locale, tour.maxGroup) }) },
    { id: "type", group: "basics", cell: (tour) => t(`groupTypes.${tour.groupType}`) },
    { id: "age", group: "basics", cell: (tour) => (tour.ageMin > 0 ? t("ageValue", { age: tour.ageMin }) : t("ageAny")) },
    { id: "level", group: "basics", cell: (tour) => t(`levels.${tour.level as 1}`) },
    { id: "stay", group: "basics", cell: (tour) => t(`stays.${tour.stay}`) },
    { id: "languages", group: "basics", cell: (tour) => tour.languages.map((code) => new Intl.DisplayNames(locale, { type: "language" }).of(code) ?? code).join(locale === "fa" ? "، " : ", ") },
    { id: "flights", group: "included", cell: (tour) => <Yes on={tour.flights} label={t(tour.flights ? "included" : "notIncluded")} /> },
    { id: "guide", group: "included", cell: (tour) => <Yes on={tour.guide} label={t(tour.guide ? "included" : "notIncluded")} /> },
    { id: "meals", group: "included", cell: (tour) => <Yes on={tour.meals > 0} label={tour.meals > 0 ? t("mealsValue", { count: tour.meals }) : t("notIncluded")} /> },
    { id: "instant", group: "included", cell: (tour) => <Yes on={tour.instant} label={t(tour.instant ? "yes" : "no")} /> },
    { id: "cancellation", group: "included", cell: (tour) => <Yes on={tour.freeCancellation} label={t(tour.freeCancellation ? "yes" : "no")} /> },
    {
      id: "highlights",
      group: "trip",
      cell: (tour) => (
        <ul className="flex flex-col gap-1.5 text-[0.8125rem] leading-snug">
          {tour.highlights.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      ),
    },
    {
      id: "departures",
      group: "trip",
      cell: (tour) =>
        tour.departures.length > 0 ? (
          <div role="group" aria-label={t("pickDate", { title: tour.title })} className="flex flex-col gap-1">
            {tour.departures.map((departure) => (
              <button key={departure.id} type="button" aria-pressed={chosen[tour.id] === departure.id} data-pick-departure={departure.id} onClick={() => setChosen((all) => ({ ...all, [tour.id]: all[tour.id] === departure.id ? "" : departure.id }))} className="compare-date">
                <span data-pick-date="">{formatDay(locale, departure.start)}</span>
                <span className="shrink-0 text-xs opacity-80" data-pick-price="">
                  {money(departure.sale ?? departure.price, { compact: currency === "IRT" })}
                </span>
              </button>
            ))}
          </div>
        ) : (
          <span className="text-muted-foreground">{t("noDates")}</span>
        ),
    },
  ]

  const bookLink = (tour: CompareTour) => {
    const departure = tour.departures.find((item) => item.id === chosen[tour.id])
    return departure ? bookingHref({ slug: tour.slug, departureId: departure.id, adults: 2, children: 0, infants: 0, rooms: 1, extraIds: [], coupon: null }) : `/tours/${tour.slug}`
  }

  const heading = (tour: CompareTour, compact?: boolean) => (
    <div className={cn("compare-head", compact && "compare-head-compact")}>
      {compact ? null : <KarvanImage id={tour.photoId} alt={tour.alt} sizes="(min-width: 1024px) 26vw, 45vw" ratio="4 / 3" className="rounded-control" />}
      <p className="mt-2 flex min-w-0 items-center gap-1.5 text-xs font-normal text-muted-foreground">
        <Flag code={tour.countryCode} className="shrink-0" />
        <span className="truncate">{tour.place}</span>
      </p>
      <IntentLink href={`/tours/${tour.slug}`} tabIndex={compact ? -1 : undefined} className="line-clamp-2 text-sm font-medium underline-offset-4 hover:underline">
        {tour.title}
      </IntentLink>
    </div>
  )

  return (
    <div className="compare-page" data-compare="" data-count={tours.length}>
      <div className="container-marketing">
        <div className="compare-toolbar">
          <label className={cn("flex min-h-11 items-center gap-2.5 text-sm font-medium", !canDiffer && "text-muted-foreground")}>
            <Switch checked={differences && canDiffer} disabled={!canDiffer} onCheckedChange={setDifferences} aria-label={t("differences")} data-differences="" />
            {t("differences")}
          </label>
          <p role="status" aria-live="polite" className="text-sm text-muted-foreground" data-differ-count={differingRows.length}>
            {!canDiffer ? t("needTwo") : differences ? t("differCount", { count: differingRows.length, total: COMPARE_ROWS.length }) : t("columns", { count: tours.length })}
          </p>
          <button type="button" className="filter-chip ms-auto" onClick={() => (setSharedActive(false), clear(), writeUrl([]))} data-compare-clear="">
            {t("clear")}
          </button>
        </div>
        {leftOut > 0 || refused ? (
          <p role="status" className="compare-note" data-compare-refused="">
            {t("limit", { limit: formatNumber(locale, COMPARE_LIMIT) })}
          </p>
        ) : null}
        {gone.length > 0 ? (
          <p role="status" className="compare-note" data-compare-gone="">
            {t("gone", { count: gone.length })}
          </p>
        ) : null}
        {usingShared && stored.length > 0 && stored.join() !== ids.join() ? (
          <p className="compare-note" data-compare-shared="">
            {t("sharedNote")}{" "}
            <button type="button" className="font-medium text-primary-text underline underline-offset-4" onClick={() => (setSharedActive(false), writeUrl(stored.slice(0, COMPARE_LIMIT)))}>
              {t("useMine", { count: stored.length })}
            </button>
          </p>
        ) : null}
      </div>

      <div className="compare-strip" aria-hidden="true" data-compare-strip="">
        <div className="container-marketing">
          <div className="compare-strip-window">
            <div ref={strip} className="compare-strip-row" data-count={tours.length + free}>
              <div className="compare-strip-label" />
              {tours.map((tour) => (
                <div key={tour.id} className="compare-strip-cell">
                  {heading(tour, true)}
                  <p className="text-xs font-semibold">{money(tour.from, { compact: currency === "IRT" })}</p>
                </div>
              ))}
              {Array.from({ length: free }, (_, slot) => (
                <div key={slot} className="compare-strip-cell" />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="container-marketing">
        <div ref={scroller} className="compare-scroller" role="region" aria-label={t("tableLabel")} tabIndex={0} data-compare-scroller="" data-lenis-prevent-horizontal="">
          <table ref={table} className="compare-table" data-count={tours.length + free}>
            <caption className="sr-only">{t("caption", { count: tours.length })}</caption>
            <thead ref={head}>
              <tr>
                <td className="compare-corner">
                  <span className="text-xs text-muted-foreground">{t("cornerHint")}</span>
                </td>
                {tours.map((tour) => (
                  <th key={tour.id} scope="col" data-col={tour.id} className="compare-col-head">
                    {heading(tour)}
                    <button type="button" aria-label={t("remove", { title: tour.title })} onClick={() => drop(tour.id)} className="compare-remove glass" data-remove-tour={tour.id}>
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </th>
                ))}
                {Array.from({ length: free }, (_, slot) => (
                  <td key={slot} className="compare-col-head">
                    <AddSlot taken={ids} onAdd={add} />
                  </td>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, index) => {
                const startsGroup = index === 0 || rows[index - 1]?.group !== row.group
                return (
                  <tr key={row.id} data-row={row.id} data-differs={differs(row.id) ? "" : undefined} data-group-start={startsGroup ? "" : undefined}>
                    <th scope="row" className="compare-label">
                      <span aria-hidden="true" className="compare-differs-dot" />
                      {t(`rows.${row.id}`)}
                      {differs(row.id) ? <span className="sr-only">{t("differsSr")}</span> : null}
                    </th>
                    {tours.map((tour) => (
                      <td key={tour.id} data-col={tour.id} className="compare-cell">
                        {row.cell(tour)}
                      </td>
                    ))}
                    {Array.from({ length: free }, (_, slot) => (
                      <td key={slot} className="compare-cell" />
                    ))}
                  </tr>
                )
              })}
              <tr data-row="book">
                <th scope="row" className="compare-label">
                  <span className="sr-only">{t("rows.book")}</span>
                </th>
                {tours.map((tour) => {
                  const picked = Boolean(tour.departures.find((item) => item.id === chosen[tour.id]))
                  return (
                    <td key={tour.id} data-col={tour.id} className="compare-cell">
                      <IntentLink href={bookLink(tour) as never} prefetch={false} className={cn(buttonVariants(), "h-11 w-full")} data-book={tour.slug} data-book-picked={picked ? "" : undefined} aria-label={t(picked ? "bookLabel" : "viewLabel", { title: tour.title })}>
                        {t(picked ? "book" : "view")}
                      </IntentLink>
                    </td>
                  )
                })}
                {Array.from({ length: free }, (_, slot) => (
                  <td key={slot} className="compare-cell" />
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

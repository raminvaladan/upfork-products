"use client"

import { BedDouble, Coffee, Download, LoaderCircle, MapPin, Moon, Plus, Check, Soup, Utensils } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"

import { KarvanImage } from "@/components/media/karvan-image"
import type { MapStatus } from "@/components/maps/karvan-map"
import { useMoney } from "@/components/site/use-money"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TourDay, TourExtra } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"

import { useBookingDraft } from "./booking-store"
import { RouteStill } from "./route-still"

const RouteLive = dynamic(() => import("./route-live"), { ssr: false })

const MEAL_ICON = { breakfast: Coffee, lunch: Soup, dinner: Utensils } as const

/** Comes near the section on a wide screen: the map starts loading. On a phone it waits to be asked: 452 KB and a tile server is a lot to spend unasked on a phone's data, in Iran above all. */
function useMapWanted(box: React.RefObject<HTMLElement | null>) {
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    const element = box.current
    if (!element || !matchMedia("(min-width: 64rem)").matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setWanted(true)
          observer.disconnect()
        }
      },
      { rootMargin: "600px 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [box])
  return [wanted, setWanted] as const
}

function RouteMap({
  days,
  activeDay,
  onSelect,
  label,
}: {
  days: readonly TourDay[]
  activeDay: number
  onSelect: (day: number) => void
  label: string
}) {
  const t = useTranslations("tour.itinerary")
  const box = useRef<HTMLDivElement>(null)
  const [wanted, setWanted] = useMapWanted(box)
  const [status, setStatus] = useState<MapStatus>("loading")
  const [attempt, setAttempt] = useState(0)
  const [inView, setInView] = useState(false)
  const stops = useMemo(() => days.flatMap((day) => day.stops), [days])
  const marks = useMemo(() => days.map((day) => ({ day: day.day, stop: day.stops[0] })), [days])
  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true)
          observer.disconnect()
        }
      },
      { threshold: 0.35 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={box} className="route-map" data-route-map="" data-status={wanted ? status : "still"}>
      <RouteStill stops={stops} days={marks} activeDay={activeDay} inView={inView} label={label} onSelect={onSelect} />
      {wanted ? (
        <div className={cn("map-live", status === "ready" && "map-live-ready")}>
          <RouteLive
            key={attempt}
            stops={stops}
            days={marks}
            activeDay={activeDay}
            onSelect={onSelect}
            onStatus={setStatus}
          />
        </div>
      ) : null}
      {!wanted ? (
        <button
          type="button"
          className="map-tool absolute! start-3 bottom-3 z-2 font-medium lg:hidden"
          data-open-live-map=""
          onClick={() => setWanted(true)}
        >
          <MapPin aria-hidden="true" className="size-4 text-primary-text" />
          {t("openMap")}
        </button>
      ) : status === "failed" ? (
        <p
          className="map-tool absolute! start-3 bottom-3 z-2 max-w-[calc(100%-1.5rem)] text-xs"
          role="status"
          data-map-failed=""
        >
          <span>{t("mapFailed")}</span>
          <button
            type="button"
            className="min-h-9 shrink-0 rounded-control px-1.5 font-medium text-primary-text"
            onClick={() => {
              setStatus("loading")
              setAttempt((value) => value + 1)
            }}
          >
            {t("mapRetry")}
          </button>
        </p>
      ) : null}
    </div>
  )
}

function OptionalExtra({ extra }: { extra: TourExtra }) {
  const t = useTranslations("tour.itinerary")
  const money = useMoney()
  const on = useBookingDraft((state) => state.extraIds.includes(extra.id))
  const toggle = useBookingDraft((state) => state.toggleExtra)
  const Icon = on ? Check : Plus
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => toggle(extra.id)}
      className="filter-chip min-w-0 justify-start gap-1.5 px-2.5 text-start"
      data-day-extra={extra.id}
    >
      <Icon aria-hidden="true" className={cn("size-3.5 shrink-0", on && "text-primary-text")} />
      <span className="truncate">
        {t("addExtra", { name: extra.name, price: money(extra.price, { compact: true }) })}
      </span>
    </button>
  )
}

function DayCard({
  day,
  extras,
  active,
  total,
  onActivate,
}: {
  day: TourDay
  extras: readonly TourExtra[]
  active: boolean
  total: number
  onActivate: () => void
}) {
  const t = useTranslations("tour.itinerary")
  const locale = useLocale() as Locale
  const dayExtras = extras.filter((extra) => day.extraIds.includes(extra.id))
  return (
    <li
      data-day={day.day}
      className="tour-day"
      data-active={active ? "" : undefined}
      aria-current={active ? "step" : undefined}
    >
      <button
        type="button"
        onClick={onActivate}
        className="tour-day-mark"
        aria-label={t("showOnMap", { day: formatNumber(locale, day.day) })}
      >
        {formatNumber(locale, day.day)}
      </button>
      <article className="tour-day-body">
        <div className="tour-day-photo">
          <KarvanImage
            id={day.photoId}
            alt=""
            sizes="(min-width: 640px) 8rem, 92vw"
            ratio="fill"
            className="absolute inset-0"
          />
        </div>
        <div className="min-w-0">
          <p className="text-muted-foreground overline">
            {t("dayOf", { day: formatNumber(locale, day.day), total: formatNumber(locale, total) })}
          </p>
          <h3 className="mt-0.5 type-h4">{day.title}</h3>
          <p className="mt-2 type-body-sm text-muted-foreground">{day.body}</p>
          <ul className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
            {day.stops.length > 0 ? (
              <li className="flex min-w-0 items-center gap-1.5">
                <MapPin aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="line-clamp-1">{day.stops.map((stop) => stop.name).join(" · ")}</span>
              </li>
            ) : null}
            {day.meals.length > 0 ? (
              <li className="flex items-center gap-1.5" data-meals={day.meals.join()}>
                <span className="flex gap-1">
                  {day.meals.map((meal) => {
                    const Icon = MEAL_ICON[meal]
                    return <Icon key={meal} aria-hidden="true" className="size-3.5 text-muted-foreground" />
                  })}
                </span>
                {day.meals.map((meal) => t(`meals.${meal}`)).join(locale === "fa" ? "، " : ", ")}
              </li>
            ) : null}
            <li className="flex min-w-0 items-center gap-1.5">
              {day.stay ? (
                <BedDouble aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              ) : (
                <Moon aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              )}
              <span className="truncate">{day.stay ?? t("noStay")}</span>
            </li>
          </ul>
          {dayExtras.length > 0 ? (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {dayExtras.map((extra) => (
                <OptionalExtra key={extra.id} extra={extra} />
              ))}
            </div>
          ) : null}
        </div>
      </article>
    </li>
  )
}

function CompactDays({
  days,
  active,
  onActivate,
}: {
  days: readonly TourDay[]
  active: number
  onActivate: (day: number) => void
}) {
  const locale = useLocale() as Locale
  const t = useTranslations("tour.itinerary")
  return (
    <ol className="tour-compact" data-compact-days="">
      {days.map((day) => (
        <li key={day.day}>
          <button
            type="button"
            onClick={() => onActivate(day.day)}
            className="tour-compact-row"
            data-active={active === day.day ? "" : undefined}
            data-day={day.day}
          >
            <span className="tour-compact-number">{formatNumber(locale, day.day)}</span>
            <span className="min-w-0 flex-1 truncate text-start text-sm">{day.title}</span>
            <span className="hidden min-w-0 shrink truncate text-xs text-muted-foreground sm:block">
              {day.stay ?? t("noStay")}
            </span>
          </button>
        </li>
      ))}
    </ol>
  )
}

export type ItineraryPdfFacts = {
  slug: string
  title: string
  summary: string
  coverPhotoId: string
  facts: { label: string; value: string }[]
  inclusions: readonly string[]
  exclusions: readonly string[]
  freeCancellation: boolean
}

/** `@react-pdf/renderer` and its fonts load here and nowhere else: on this click. */
function PdfButton({ make }: { make: () => Promise<void> }) {
  const t = useTranslations("tour.itinerary")
  const [state, setState] = useState<"idle" | "making" | "failed">("idle")
  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        data-pdf=""
        data-pdf-state={state}
        disabled={state === "making"}
        onClick={async () => {
          setState("making")
          try {
            await make()
            setState("idle")
          } catch {
            setState("failed")
          }
        }}
        className="filter-chip gap-2 px-3 font-medium"
      >
        {state === "making" ? (
          <LoaderCircle aria-hidden="true" className="size-4 motion-safe:animate-spin" />
        ) : (
          <Download aria-hidden="true" className="size-4" />
        )}
        {state === "making" ? t("pdfMaking") : t("pdf")}
      </button>
      {state === "failed" ? (
        <p role="alert" className="text-xs text-destructive-text">
          {t("pdfFailed")}
        </p>
      ) : null}
    </div>
  )
}

/** The itinerary as the page's main event: a day-by-day column with the route beside it, each following the other. Timeline or a one-screen summary. The map's column sticks, the timeline scrolls. */
export function Itinerary({
  days,
  extras,
  routeLabel,
  pdf,
}: {
  days: readonly TourDay[]
  extras: readonly TourExtra[]
  routeLabel: string
  pdf: ItineraryPdfFacts
}) {
  const t = useTranslations("tour.itinerary")
  const locale = useLocale() as Locale
  const [mode, setMode] = useState<"timeline" | "compact">("timeline")
  const [active, setActive] = useState(days[0]?.day ?? 1)
  const list = useRef<HTMLOListElement>(null)
  const selecting = useRef(0)

  // Whichever day crosses the middle of the screen is the one on the map. A click wins for a moment, or the glide past other days would drag the map back through them.
  useEffect(() => {
    const element = list.current
    if (!element || mode !== "timeline") return
    const observer = new IntersectionObserver(
      (entries) => {
        if (performance.now() < selecting.current) return
        for (const entry of entries)
          if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.day))
      },
      { rootMargin: "-45% 0px -45% 0px" },
    )
    for (const item of element.querySelectorAll("[data-day]")) observer.observe(item)
    return () => observer.disconnect()
  }, [mode])

  const select = (day: number) => {
    setActive(day)
    selecting.current = performance.now() + 1200
    if (mode === "timeline")
      list.current
        ?.querySelector(`[data-day="${day}"]`)
        ?.scrollIntoView({
          block: "center",
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        })
  }

  return (
    <div data-itinerary="">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label={t("modeLabel")} className="flex rounded-control bg-muted p-1">
          {(["timeline", "compact"] as const).map((item) => (
            <button
              key={item}
              type="button"
              aria-pressed={mode === item}
              onClick={() => setMode(item)}
              className="min-h-9 rounded-[0.5625rem] px-3 text-[0.8125rem] font-medium text-muted-foreground transition-colors duration-150 hover:text-foreground aria-pressed:bg-card aria-pressed:text-foreground aria-pressed:shadow-xs"
              data-itinerary-mode={item}
            >
              {t(item)}
            </button>
          ))}
        </div>
        <PdfButton
          make={async () => {
            const { downloadItinerary } = await import("@/lib/pdf/itinerary")
            await downloadItinerary({
              ...pdf,
              locale,
              days,
              strings: {
                brandLine: t("doc.brandLine"),
                subtitle: t("doc.subtitle"),
                route: t("doc.route"),
                dayByDay: t("doc.dayByDay"),
                dayLabel: (day) => t("doc.day", { day: formatNumber(locale, day) }),
                overnight: t("doc.overnight"),
                noStay: t("noStay"),
                meals: t("doc.mealsLabel"),
                noMeals: t("doc.noMeals"),
                mealNames: { breakfast: t("meals.breakfast"), lunch: t("meals.lunch"), dinner: t("meals.dinner") },
                included: t("doc.included"),
                excluded: t("doc.excluded"),
                terms: t("doc.terms"),
                deposit: t("doc.deposit", { pct: "{pct}" }),
                balance: t("doc.balance", { days: "{days}" }),
                refundFrom: (from, pct) =>
                  t("doc.refundFrom", { days: formatNumber(locale, from), pct: formatNumber(locale, pct) }),
                refundNone: (under) => t("doc.refundNone", { days: formatNumber(locale, under) }),
                contact: t("doc.contact"),
                footer: t("doc.footer"),
              },
            })
          }}
        />
      </div>
      <div className="tour-itinerary-grid">
        <div className="tour-itinerary-map">
          <RouteMap days={days} activeDay={active} onSelect={select} label={routeLabel} />
        </div>
        <div className="min-w-0">
          {mode === "timeline" ? (
            <ol ref={list} className="tour-days">
              {days.map((day) => (
                <DayCard
                  key={day.day}
                  day={day}
                  extras={extras}
                  total={days.length}
                  active={active === day.day}
                  onActivate={() => select(day.day)}
                />
              ))}
            </ol>
          ) : (
            <CompactDays days={days} active={active} onActivate={select} />
          )}
        </div>
      </div>
    </div>
  )
}

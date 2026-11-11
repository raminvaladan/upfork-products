"use client"

import { MapPin } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"

import type { MapStatus } from "@/components/maps/karvan-map"
import { useMapWanted } from "@/components/maps/use-map-wanted"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import type { TourDay } from "@/lib/site/tour-page"
import { cn } from "@/lib/utils"

import { RouteStill } from "./route-still"

const RouteLive = dynamic(() => import("./route-live"), { ssr: false })

/**
 * The itinerary's route (P4b): the still drawn from the days' stops, and MapLibre over it once it comes near (on a phone, when asked). Its own
 * module since P7c, so the tour builder's route preview is this one, not a copy.
 */
export function RouteMap({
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
  const m = useTranslations("tours.map")
  const locale = useLocale() as Locale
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
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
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
            labels={{ zoomIn: m("zoomIn"), zoomOut: m("zoomOut"), marker: (day, place) => t("markerLabel", { day: formatNumber(locale, day), place }) }}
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

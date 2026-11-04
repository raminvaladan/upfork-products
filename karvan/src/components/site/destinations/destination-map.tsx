"use client"

import { MapPin } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useMemo, useRef, useState } from "react"

import type { MapStatus } from "@/components/maps/karvan-map"
import { useMapWanted } from "@/components/maps/use-map-wanted"
import { RouteStill } from "@/components/site/tours/detail/route-still"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const RouteLive = dynamic(() => import("@/components/site/tours/detail/route-live"), { ssr: false })

/**
 * The region map, on P4b's rule: the still is drawn from the book's coordinates and is the map until a live one has really painted tiles, and it stays if tiles or WebGL fail. A place with one spot still gets a sensible frame, because the bounds and
 * the projection both pad to a minimum span. On a phone the live map waits to be asked.
 */
export function DestinationMap({ stops, name, dots, ahead }: { stops: readonly { name: string; lat: number; lng: number }[]; name: string; dots?: boolean; ahead?: string }) {
  const t = useTranslations("destinations.ui.map")
  const locale = useLocale() as Locale
  const box = useRef<HTMLDivElement>(null)
  const [wanted, setWanted] = useMapWanted(box, ahead)
  const [status, setStatus] = useState<MapStatus>("loading")
  const [attempt, setAttempt] = useState(0)
  const [active, setActive] = useState(0)
  const points = useMemo(() => stops.map((stop) => ({ name: stop.name, lat: stop.lat, lng: stop.lng })), [stops])
  const marks = useMemo(() => points.map((stop, index) => ({ day: index + 1, stop })), [points])
  const still = useMemo(() => (dots ? points.map((stop) => ({ day: null, stop })) : marks), [dots, points, marks])
  const label = t("label", { name, count: stops.length })
  return (
    <div className="dest-map-column">
      <div ref={box} className="route-map dest-map" data-route-map="" data-status={wanted ? status : "still"}>
        <RouteStill stops={points} days={still} activeDay={active} drawn label={label} onSelect={setActive} line={false} />
        {wanted ? (
          <div className={cn("map-live", status === "ready" && "map-live-ready")}>
            <RouteLive
              key={attempt}
              stops={points}
              days={marks}
              activeDay={active}
              onSelect={setActive}
              onStatus={setStatus}
              line={false}
              dots={dots}
              labels={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut"), marker: (day, place) => t("marker", { number: formatNumber(locale, day), place }) }}
            />
          </div>
        ) : null}
        {!wanted ? (
          <button type="button" className="map-tool absolute! start-3 bottom-3 z-2 font-medium lg:hidden" data-open-live-map="" onClick={() => setWanted(true)}>
            <MapPin aria-hidden="true" className="size-4 text-primary-text" />
            {t("open")}
          </button>
        ) : status === "failed" ? (
          <p className="map-tool absolute! start-3 bottom-3 z-2 max-w-[calc(100%-1.5rem)] text-xs" role="status" data-map-failed="">
            <span>{t("failed")}</span>
            <button
              type="button"
              className="min-h-9 shrink-0 rounded-control px-1.5 font-medium text-primary-text"
              onClick={() => {
                setStatus("loading")
                setAttempt((value) => value + 1)
              }}
            >
              {t("retry")}
            </button>
          </p>
        ) : null}
      </div>
    </div>
  )
}

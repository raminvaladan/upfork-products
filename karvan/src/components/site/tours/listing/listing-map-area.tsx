"use client"

import { Compass, MapPinOff, X } from "lucide-react"
import { useLocale, useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useEffect, useMemo, useRef, useState } from "react"

import { TourCard } from "@/components/site/cards/tour-card"
import { useMoney } from "@/components/site/use-money"
import type { MapStatus } from "@/components/maps/karvan-map"
import { clusterByDistance } from "@/lib/site/map-geometry"
import type { ListingTour } from "@/lib/site/tour-listing"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

const LiveMap = dynamic(() => import("./listing-live-map"), { ssr: false })

export type MapHighlight = { current: ((ids: readonly string[]) => void) | null }

/** The world as dots, the same 2:1 picture the home page's globe falls back to, with price pills at their real coordinates. `dir="ltr"` on the parent: a map keeps east on the right. */
function MapStill({
  tours,
  onPick,
  onHover,
}: {
  tours: readonly ListingTour[]
  onPick: (tours: ListingTour[]) => void
  onHover?: (ids: readonly string[]) => void
}) {
  const t = useTranslations("tours.map")
  const locale = useLocale() as Locale
  const money = useMoney()
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(720)
  useEffect(() => {
    const element = box.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 720))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  // Pills are about 84 px wide: closer than that on this width, they share one.
  const clusters = useMemo(
    () =>
      clusterByDistance(
        tours,
        (tour) => ({ x: (((tour.lng + 180) / 360) * width) | 0, y: (((90 - tour.lat) / 180) * (width / 2)) | 0 }),
        // About a pill's width: tomans in words run twice as long as dollars.
        Math.max(72, money(100_000, { compact: true }).length * 6.5 + 30),
      ),
    [tours, width, money],
  )
  return (
    <div ref={box} className="map-still" data-map-still="">
      <div className="map-still-world">
        <span className="map-still-land" />
        {clusters.map((cluster) => {
          const first = cluster.items[0] as ListingTour
          const from = Math.min(...cluster.items.map((tour) => tour.from))
          return (
            <button
              key={first.id}
              type="button"
              className="map-pill"
              data-map-pill=""
              data-ids={cluster.items.map((tour) => tour.id).join(" ")}
              data-cluster={cluster.items.length > 1 ? "" : undefined}
              style={{
                position: "absolute",
                left: `${(cluster.x / width) * 100}%`,
                top: `${(cluster.y / (width / 2)) * 100}%`,
                transform: "translate(-50%, -50%)",
              }}
              aria-label={
                cluster.items.length > 1
                  ? t("clusterLabel", { count: cluster.items.length, price: money(from, { compact: true }) })
                  : t("pillLabel", { title: first.title, price: money(from, { compact: true }) })
              }
              onClick={() => onPick(cluster.items)}
              onPointerEnter={() => onHover?.(cluster.items.map((tour) => tour.id))}
              onPointerLeave={() => onHover?.([])}
            >
              {cluster.items.length > 1 ? (
                <span className="map-pill-count">{formatNumber(locale, cluster.items.length)}</span>
              ) : null}{" "}
              {money(from, { compact: true })}
            </button>
          )
        })}
      </div>
    </div>
  )
}

/**
 * The map side of the split view. The still is always there: it's what a first paint shows, what stays when tiles or WebGL fail, and the live map fades in over it only once it has drawn.
 * MapLibre's 452 KB loads here and nowhere else on /tours, so a visitor who never opens Map never pays for it.
 */
export function ListingMapArea({
  tours,
  move,
  onMove,
  onArea,
  highlightRef,
  onHover,
}: {
  tours: readonly ListingTour[]
  move: boolean
  onMove: (on: boolean) => void
  onArea: (area: [number, number, number, number] | null) => void
  highlightRef: MapHighlight
  onHover: (ids: readonly string[]) => void
}) {
  const t = useTranslations("tours.map")
  const [status, setStatus] = useState<MapStatus>("loading")
  const [picked, setPicked] = useState<ListingTour[] | null>(null)
  const [attempt, setAttempt] = useState(0)
  const pickedLive = picked?.filter((tour) => tours.some((item) => item.id === tour.id)) ?? null
  const live = useRef(null) as MapHighlight
  useEffect(() => {
    highlightRef.current = (ids) => {
      for (const pill of document.querySelectorAll<HTMLElement>("[data-map-still] [data-map-pill]"))
        pill.toggleAttribute(
          "data-active",
          (pill.dataset.ids ?? "").split(" ").some((id) => ids.includes(id)),
        )
      live.current?.(ids)
    }
    return () => {
      highlightRef.current = null
    }
  }, [highlightRef])
  return (
    <div className="map-area" data-map-area="" data-status={status} dir="ltr">
      <MapStill tours={tours} onPick={setPicked} onHover={onHover} />
      <div className={cn("map-live", status === "ready" && "map-live-ready")}>
        <LiveMap
          key={attempt}
          tours={tours}
          onStatus={setStatus}
          move={move}
          onArea={onArea}
          onPick={setPicked}
          highlightRef={live}
          onHover={onHover}
        />
      </div>
      <div className="map-tools" dir="auto">
        {status === "ready" ? (
          <label className="map-tool" data-move-toggle="">
            <input
              type="checkbox"
              className="filter-check"
              checked={move}
              onChange={(event) => onMove(event.target.checked)}
            />
            {t("moveSearch")}
          </label>
        ) : null}
        {status === "failed" ? (
          <p className="map-tool" role="status" data-map-failed="">
            <MapPinOff aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
            <span>{t("failed")}</span>
            <button
              type="button"
              className="min-h-9 shrink-0 rounded-control px-2 font-medium text-primary-text underline-offset-2 hover:underline"
              onClick={() => {
                setStatus("loading")
                setAttempt((value) => value + 1)
              }}
            >
              {t("retry")}
            </button>
          </p>
        ) : status === "loading" ? (
          <p className="map-tool text-muted-foreground" role="status">
            <Compass
              aria-hidden="true"
              className="size-4 shrink-0 motion-safe:animate-spin motion-safe:[animation-duration:3s]"
            />
            {t("loading")}
          </p>
        ) : null}
      </div>
      {pickedLive && pickedLive.length > 0 ? (
        <div className="map-picked" dir="auto" data-map-picked="" data-lenis-prevent="">
          <div className="flex items-center justify-between gap-2 ps-2 pb-1">
            <p className="text-xs font-medium text-muted-foreground">
              {t("pickedCount", { count: pickedLive.length })}
            </p>
            <button
              type="button"
              aria-label={t("closePicked")}
              onClick={() => setPicked(null)}
              className="grid size-9 place-items-center rounded-full transition-colors duration-150 hover:bg-muted"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <ul className="flex flex-col gap-1">
            {pickedLive.map((tour) => (
              <li key={tour.id}>
                <TourCard tour={tour} variant="compact" />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

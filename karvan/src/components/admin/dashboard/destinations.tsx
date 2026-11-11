"use client"

import { ArrowDownRight, ArrowUpRight, Map as MapIcon, RotateCcw } from "lucide-react"
import { useTranslations } from "next-intl"
import dynamic from "next/dynamic"
import { useRef, useState } from "react"

import { BarList } from "@/components/charts/kit/plain"
import type { LiveMap, MapStatus } from "@/components/maps/karvan-map"
import { useMapWanted } from "@/components/maps/use-map-wanted"
import { tokenColor } from "@/components/maps/token-color"
import { projectWorld, useWorldMap } from "@/components/maps/world"
import { Flag } from "@/components/media/flag"
import { IntentLink } from "@/components/site/intent-link"
import { hrefFor, routeById } from "@/config/routes"
import type { DashboardPartData } from "@/lib/api/operations"
import { cn } from "@/lib/utils"

import { useConsoleFormat } from "./format"
import { boundsOf } from "./geo"

const KarvanMap = dynamic(() => import("@/components/maps/karvan-map"), { ssr: false })

type Row = DashboardPartData["destinations"][number]

/** A bubble's radius in px: area in proportion to revenue, so twice the money looks twice as big. */
const radiusOf = (cents: number, max: number, largest = 22) => (max <= 0 ? 4 : Math.max(4, Math.sqrt(cents / max) * largest))

/** The still: Natural Earth's outlines with a bubble per place, drawn before any tile is asked for, and left on if the live map fails (P4b.8). */
function Still({ rows, max, near }: { rows: readonly Row[]; max: number; near: boolean }) {
  const world = useWorldMap(near)
  const data = world.data
  return (
    <div className="dest-still" dir="ltr" data-dest-still={data ? "ready" : "waiting"}>
      {data ? (
        <svg viewBox={`0 0 ${data.w} ${data.h}`} className="absolute inset-0 size-full" aria-hidden="true" data-chart-svg="">
          <path d={data.land} className="dest-still-land" />
          {rows.map((row) => {
            const [x, y] = projectWorld(data, row.destination.coords.lat, row.destination.coords.lng)
            return <circle key={row.destination.id} cx={x} cy={y} r={radiusOf(row.revenueCents, max) * (data.w / 960)} className="dest-bubble" />
          })}
        </svg>
      ) : null}
    </div>
  )
}

export function DestinationsMap({ rows }: { rows: readonly Row[] }) {
  const t = useTranslations("admin.dashboard.destinations")
  const f = useConsoleFormat()
  const box = useRef<HTMLDivElement>(null)
  // On a wide screen the map loads when it reaches the screen (P4d.9: not a margin ahead, which on a short page is on load); a phone asks.
  const [wanted, setWanted] = useMapWanted(box, "0px")
  const [status, setStatus] = useState<MapStatus>("loading")
  const [attempt, setAttempt] = useState(0)
  const [near, setNear] = useState(false)
  const max = Math.max(0, ...rows.map((row) => row.revenueCents))
  const total = rows.reduce((sum, row) => sum + row.revenueCents, 0)
  const points = rows.map((row) => row.destination.coords)

  // The outlines start when the card nears the screen; they're a static file, not code.
  const onBox = (node: HTMLDivElement | null) => {
    box.current = node
    if (!node || near) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNear(true)
        observer.disconnect()
      }
    }, { rootMargin: "400px 0px" })
    observer.observe(node)
  }

  const onStyle = (map: LiveMap) => {
    const source = map.getSource("destinations") as { setData?: (data: unknown) => void } | undefined
    const data = {
      type: "FeatureCollection",
      features: rows.map((row) => ({ type: "Feature", properties: { r: radiusOf(row.revenueCents, max, 26), name: row.destination.name[f.locale] }, geometry: { type: "Point", coordinates: [row.destination.coords.lng, row.destination.coords.lat] } })),
    }
    if (source?.setData) return source.setData(data)
    map.addSource("destinations", { type: "geojson", data: data as never })
    map.addLayer({
      id: "destinations-bubbles",
      type: "circle",
      source: "destinations",
      paint: { "circle-radius": ["get", "r"], "circle-color": tokenColor("--primary", 0.42), "circle-stroke-color": tokenColor("--primary", 0.95), "circle-stroke-width": 1.5 },
    })
  }

  return (
    <div className="dest-grid">
      <div ref={onBox} className="dest-map topo" data-dest-map={wanted ? status : "still"}>
        <Still rows={rows} max={max} near={near} />
        {wanted ? (
          <div className={cn("map-live absolute inset-0", status === "ready" && "is-ready")}>
            <KarvanMap key={attempt} locale={f.locale} bounds={boundsOf(points)} padding={24} scrollZoom={false} labels={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut") }} onStatus={setStatus} onStyle={onStyle} className="size-full" />
          </div>
        ) : null}
        <div className="dest-map-foot">
          {!wanted ? (
            <button type="button" className="dest-map-button" onClick={() => setWanted(true)} data-dest-live="">
              <MapIcon aria-hidden="true" className="size-3.5" />
              {t("liveMap")}
            </button>
          ) : status === "failed" ? (
            <p className="dest-map-failed" role="status" data-dest-failed="">
              {t("mapFailed")}
              <button
                type="button"
                className="dest-map-button"
                onClick={() => {
                  setStatus("loading")
                  setAttempt(attempt + 1)
                }}
              >
                <RotateCcw aria-hidden="true" className="size-3.5" />
                {t("retry")}
              </button>
            </p>
          ) : null}
        </div>
      </div>
      <div className="min-w-0">
        <BarList
          className="dest-list"
          items={rows.map((row, index) => ({
            key: row.destination.id,
            share: total === 0 ? 0 : row.revenueCents / total,
            label: (
              <IntentLink href={hrefFor(routeById("admin.destinations.detail"), { params: { id: row.destination.id } }) as never} className="dest-name" data-destination={row.destination.id}>
                <span className="kit-num w-5 text-xs text-muted-foreground">{f.number(index + 1)}</span>
                <Flag code={row.destination.countryCode} />
                <span className="truncate">{row.destination.name[f.locale]}</span>
              </IntentLink>
            ),
            meta:
              row.growth === null ? (
                <span className="text-xs text-muted-foreground">{t("new")}</span>
              ) : (
                <span className={cn("dest-growth kit-num", row.growth >= 0 ? "is-up" : "is-down")}>
                  {row.growth >= 0 ? <ArrowUpRight aria-hidden="true" className="size-3" /> : <ArrowDownRight aria-hidden="true" className="size-3" />}
                  <bdi>{f.delta(row.growth)}</bdi>
                </span>
              ),
            value: f.money(row.revenueCents),
          }))}
        />
        <p className="sr-only">{t("summary", { list: rows.slice(0, 3).map((row) => `${row.destination.name[f.locale]} ${f.money(row.revenueCents)}`).join(", ") })}</p>
      </div>
    </div>
  )
}

/**
 * The destinations page's map (P7c): the same still and live map as the dashboard's card, a bubble per place sized by `weight` (its upcoming
 * dates), and no list beside it: the page's table is the list.
 */
export function PlacesMap({ places, label }: { places: readonly { destination: Row["destination"]; weight: number }[]; label: string }) {
  const t = useTranslations("admin.dashboard.destinations")
  const f = useConsoleFormat()
  const box = useRef<HTMLDivElement>(null)
  const [wanted, setWanted] = useMapWanted(box, "0px")
  const [status, setStatus] = useState<MapStatus>("loading")
  const [attempt, setAttempt] = useState(0)
  const [near, setNear] = useState(false)
  const rows = places.map((place) => ({ destination: place.destination, revenueCents: place.weight, growth: null }) as unknown as Row)
  const max = Math.max(0, ...places.map((place) => place.weight))
  const onBox = (node: HTMLDivElement | null) => {
    box.current = node
    if (!node || near) return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setNear(true)
        observer.disconnect()
      }
    }, { rootMargin: "400px 0px" })
    observer.observe(node)
  }
  const onStyle = (map: LiveMap) => {
    const source = map.getSource("places") as { setData?: (data: unknown) => void } | undefined
    const data = { type: "FeatureCollection", features: places.map((place) => ({ type: "Feature", properties: { r: radiusOf(place.weight, max, 20), name: place.destination.name[f.locale] }, geometry: { type: "Point", coordinates: [place.destination.coords.lng, place.destination.coords.lat] } })) }
    if (source?.setData) return source.setData(data)
    map.addSource("places", { type: "geojson", data: data as never })
    map.addLayer({ id: "places-bubbles", type: "circle", source: "places", paint: { "circle-radius": ["get", "r"], "circle-color": tokenColor("--primary", 0.42), "circle-stroke-color": tokenColor("--primary", 0.95), "circle-stroke-width": 1.5 } })
  }
  return (
    // A group, not an image: it holds the live map's button (axe's nested-interactive).
    <div ref={onBox} className="dest-map topo cat-places-map" role="group" aria-label={label} data-dest-map={wanted ? status : "still"}>
      <Still rows={rows} max={max} near={near} />
      {wanted ? (
        <div className={cn("map-live absolute inset-0", status === "ready" && "is-ready")}>
          <KarvanMap key={attempt} locale={f.locale} bounds={boundsOf(places.map((place) => place.destination.coords))} padding={24} scrollZoom={false} labels={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut") }} onStatus={setStatus} onStyle={onStyle} className="size-full" />
        </div>
      ) : null}
      <div className="dest-map-foot">
        {!wanted ? (
          <button type="button" className="dest-map-button" onClick={() => setWanted(true)} data-dest-live="">
            <MapIcon aria-hidden="true" className="size-3.5" />
            {t("liveMap")}
          </button>
        ) : status === "failed" ? (
          <p className="dest-map-failed" role="status" data-dest-failed="">
            {t("mapFailed")}
            <button
              type="button"
              className="dest-map-button"
              onClick={() => {
                setStatus("loading")
                setAttempt(attempt + 1)
              }}
            >
              <RotateCcw aria-hidden="true" className="size-3.5" />
              {t("retry")}
            </button>
          </p>
        ) : null}
      </div>
    </div>
  )
}

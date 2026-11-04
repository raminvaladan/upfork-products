"use client"

import { useLocale } from "next-intl"
import { useEffect, useMemo, useRef } from "react"

import KarvanMap, { tokenColor, type LiveMap, type MapBounds, type MapStatus } from "@/components/maps/karvan-map"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { dedupeRoute } from "@/lib/site/map-geometry"
import type { DayStop } from "@/lib/site/tour-page"

const DRAW_MS = 1800

/** The line appears along its own length with a gradient that ends where the drawing has got to. Reduced motion, or a theme change, gets it drawn. */
const gradient = (progress: number, color: string) => {
  const clear = color.replace(/[\d.]+\)$/, "0)")
  const end = Math.min(0.999, Math.max(0.001, progress))
  return ["interpolate", ["linear"], ["line-progress"], 0, color, end, color, Math.min(1, end + 0.001), clear] as never
}

type Marker = { element: HTMLButtonElement; day: number }

/** The itinerary's live map: the route as a line with its days on it. It joins the page like everything else here, on approach, and the still stays under it until it has drawn. */
export default function RouteLive({
  stops,
  days,
  activeDay,
  onSelect,
  onStatus,
  labels,
  line = true,
  dots,
}: {
  stops: readonly DayStop[]
  days: readonly { day: number; stop: DayStop | undefined }[]
  activeDay: number
  onSelect: (day: number) => void
  onStatus: (status: MapStatus) => void
  labels: { zoomIn: string; zoomOut: string; marker: (day: number, place: string) => string }
  /** False for a set of places with no order to them: the destination page's map. */
  line?: boolean
  /** Plain dots in place of numbers, for a set of places with no order at all. */
  dots?: boolean
}) {
  const locale = useLocale() as Locale
  const route = useMemo(() => dedupeRoute(stops), [stops])
  const bounds = useMemo<MapBounds>(() => {
    const lngs = route.map((stop) => stop.lng)
    const lats = route.map((stop) => stop.lat)
    const pad = 0.25
    return [
      [Math.min(...lngs) - pad, Math.min(...lats) - pad],
      [Math.max(...lngs) + pad, Math.max(...lats) + pad],
    ]
  }, [route])
  const map = useRef<LiveMap | null>(null)
  const markers = useRef<Marker[]>([])
  const select = useRef(onSelect)
  useEffect(() => {
    select.current = onSelect
  })
  const drawnOnce = useRef(false)

  useEffect(() => {
    for (const marker of markers.current) marker.element.toggleAttribute("data-active", marker.day === activeDay)
    const live = map.current
    const stop = days.find((item) => item.day === activeDay)?.stop
    if (live && stop)
      live.easeTo({
        center: [stop.lng, stop.lat],
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 900,
      })
  }, [activeDay, days])

  const addRoute = (instance: LiveMap) => {
    if (route.length < 2 || !line) return
    const color = tokenColor("--primary", 1)
    if (!instance.getSource("route"))
      instance.addSource("route", {
        type: "geojson",
        lineMetrics: true,
        data: {
          type: "Feature",
          properties: {},
          geometry: { type: "LineString", coordinates: route.map((stop) => [stop.lng, stop.lat]) },
        },
      })
    if (instance.getLayer("route-line")) return
    instance.addLayer({
      id: "route-casing",
      type: "line",
      source: "route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": tokenColor("--card", 0.9), "line-width": 7 },
    })
    instance.addLayer({
      id: "route-line",
      type: "line",
      source: "route",
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-width": 3.5, "line-gradient": gradient(1, color) },
    })
    if (drawnOnce.current || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    drawnOnce.current = true
    const start = performance.now()
    const step = (now: number) => {
      if (!instance.getLayer("route-line")) return
      const progress = Math.min(1, (now - start) / DRAW_MS)
      // Eased: quick out of the first stop, settling into the last.
      instance.setPaintProperty("route-line", "line-gradient", gradient(1 - (1 - progress) ** 3, color))
      if (progress < 1) requestAnimationFrame(step)
    }
    requestAnimationFrame(step)
  }

  return (
    <KarvanMap
      locale={locale}
      bounds={bounds}
      padding={56}
      scrollZoom={false}
      labels={labels}
      onStatus={onStatus}
      onStyle={addRoute}
      onReady={(instance, api) => {
        map.current = instance
        addRoute(instance)
        const seen = new Set<string>()
        const created = days.flatMap(({ day, stop }) => {
          if (!stop) return []
          const key = `${stop.lat.toFixed(3)}:${stop.lng.toFixed(3)}`
          if (seen.has(key)) return []
          seen.add(key)
          const element = document.createElement("button")
          element.type = "button"
          element.className = "route-marker"
          element.dataset.routeMarker = String(day)
          if (dots) element.dataset.dot = ""
          else element.textContent = formatNumber(locale, day)
          element.setAttribute("aria-label", labels.marker(day, stop.name))
          element.toggleAttribute("data-active", day === activeDay)
          element.addEventListener("click", () => select.current(day))
          const marker = new api.Marker({ element, anchor: "center" }).setLngLat([stop.lng, stop.lat]).addTo(instance)
          return [{ element, day, marker }]
        })
        markers.current = created
        return () => {
          map.current = null
          for (const item of created) item.marker.remove()
        }
      }}
    />
  )
}

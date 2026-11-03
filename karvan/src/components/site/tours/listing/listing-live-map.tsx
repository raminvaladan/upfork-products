"use client"

import { useLocale, useTranslations } from "next-intl"
import { useEffect, useMemo, useRef, useState } from "react"

import KarvanMap, { type LiveMap, type MapBounds, type MapStatus } from "@/components/maps/karvan-map"
import { useMoney } from "@/components/site/use-money"
import { formatNumber } from "@/lib/format"
import type { Locale } from "@/lib/i18n/locales"
import { clusterByDistance } from "@/lib/site/map-geometry"
import type { ListingTour } from "@/lib/site/tour-listing"

import type { MapHighlight } from "./listing-map-area"

const WORLD: MapBounds = [
  [-150, -50],
  [160, 65],
]

const boundsOf = (tours: readonly ListingTour[]): MapBounds => {
  if (tours.length === 0) return WORLD
  const lngs = tours.map((tour) => tour.lng)
  const lats = tours.map((tour) => tour.lat)
  // A single city must not zoom in to its streets.
  const margin = 1.5
  return [
    [Math.max(-179, Math.min(...lngs) - margin), Math.max(-80, Math.min(...lats) - margin)],
    [Math.min(179, Math.max(...lngs) + margin), Math.min(80, Math.max(...lats) + margin)],
  ]
}

/** Closer than a pill's width on this zoom, they share one. Same place at any zoom: the list opens instead of flying. */
const CLUSTER_PX = 74
const SAME_PLACE_DEG = 0.02

type Api = typeof import("maplibre-gl")
type Live = { key: string; marker: InstanceType<Api["Marker"]>; ids: string[]; element: HTMLButtonElement }

/** Price pills as DOM markers, clustered on every stop of the camera. A pill is a real button with a name, so it takes focus; the animation is on a child, never on the marker itself (UpFork L-W26C). */
export default function ListingLiveMap({
  tours,
  onStatus,
  move,
  onArea,
  onPick,
  highlightRef,
  onHover,
}: {
  tours: readonly ListingTour[]
  onStatus: (status: MapStatus) => void
  move: boolean
  onArea: (area: [number, number, number, number] | null) => void
  onPick: (tours: ListingTour[]) => void
  highlightRef: MapHighlight
  onHover: (ids: readonly string[]) => void
}) {
  const locale = useLocale() as Locale
  const t = useTranslations("tours.map")
  const money = useMoney()
  const state = useRef<{ map: LiveMap; api: Api; markers: Map<string, Live> } | null>(null)
  const props = useRef({ tours, move, onArea, onPick, onHover, money, t, locale })
  useEffect(() => {
    props.current = { tours, move, onArea, onPick, onHover, money, t, locale }
  })
  const ids = useMemo(() => tours.map((tour) => tour.id).join(), [tours])
  const [initial] = useState(() => boundsOf(tours))

  const draw = () => {
    const live = state.current
    if (!live) return
    const { tours: list, money: format, t: words, locale: language, onPick: pick, onHover: hover } = props.current
    const clusters = clusterByDistance(
      list,
      (tour) => live.map.project([tour.lng, tour.lat]),
      Math.max(CLUSTER_PX, format(100_000, { compact: true }).length * 6.5 + 30),
    )
    const next = new Map<string, Live>()
    for (const cluster of clusters) {
      const first = cluster.items[0] as ListingTour
      const key = cluster.items.map((tour) => tour.id).join()
      const lngs = cluster.items.map((tour) => tour.lng)
      const lats = cluster.items.map((tour) => tour.lat)
      const lng = lngs.reduce((sum, value) => sum + value, 0) / lngs.length
      const lat = lats.reduce((sum, value) => sum + value, 0) / lats.length
      let entry = live.markers.get(key)
      const from = Math.min(...cluster.items.map((tour) => tour.from))
      if (entry) {
        entry.marker.setLngLat([lng, lat])
        live.markers.delete(key)
      } else {
        const element = document.createElement("button")
        element.type = "button"
        element.className = "map-pill"
        element.dataset.mapPill = ""
        element.dataset.ids = cluster.items.map((tour) => tour.id).join(" ")
        if (cluster.items.length > 1) element.dataset.cluster = ""
        element.addEventListener("click", () => {
          const spread = Math.max(Math.max(...lngs) - Math.min(...lngs), Math.max(...lats) - Math.min(...lats))
          if (cluster.items.length === 1 || spread < SAME_PLACE_DEG || live.map.getZoom() >= live.map.getMaxZoom() - 1)
            pick(cluster.items)
          else
            live.map.fitBounds(boundsOf(cluster.items), {
              padding: 80,
              maxZoom: 9,
              duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 600,
            })
        })
        element.addEventListener("pointerenter", () => hover(cluster.items.map((tour) => tour.id)))
        element.addEventListener("pointerleave", () => hover([]))
        entry = {
          key,
          ids: cluster.items.map((tour) => tour.id),
          element,
          marker: new live.api.Marker({ element, anchor: "center" }).setLngLat([lng, lat]).addTo(live.map),
        }
      }
      const count =
        cluster.items.length > 1
          ? `<span class="map-pill-count">${formatNumber(language, cluster.items.length)}</span>`
          : ""
      entry.element.innerHTML = `${count} <span>${format(from, { compact: true })}</span>`
      entry.element.setAttribute(
        "aria-label",
        cluster.items.length > 1
          ? words("clusterLabel", { count: cluster.items.length, price: format(from, { compact: true }) })
          : words("pillLabel", { title: first.title, price: format(from, { compact: true }) }),
      )
      next.set(key, entry)
    }
    for (const stale of live.markers.values()) stale.marker.remove()
    live.markers = next
  }

  useEffect(() => {
    highlightRef.current = (wanted) => {
      for (const entry of state.current?.markers.values() ?? [])
        entry.element.toggleAttribute(
          "data-active",
          entry.ids.some((id) => wanted.includes(id)),
        )
    }
    return () => {
      highlightRef.current = null
    }
  }, [highlightRef])

  // The filters changed: frame what's left, unless the map is what's choosing.
  useEffect(() => {
    const live = state.current
    if (!live) return
    draw()
    if (!props.current.move)
      live.map.fitBounds(boundsOf(props.current.tours), {
        padding: 64,
        maxZoom: 7,
        duration: matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500,
      })
  }, [ids])
  useEffect(() => {
    draw()
  }, [money])

  return (
    <KarvanMap
      locale={locale}
      bounds={initial}
      padding={64}
      labels={{ zoomIn: t("zoomIn"), zoomOut: t("zoomOut") }}
      onStatus={onStatus}
      onReady={(map, api) => {
        state.current = { map, api, markers: new Map() }
        draw()
        const onEnd = (event: { originalEvent?: unknown }) => {
          draw()
          if (!props.current.move || !event.originalEvent) return
          const bounds = map.getBounds()
          const round = (value: number) => Math.round(value * 100) / 100
          props.current.onArea([
            round(bounds.getWest()),
            round(bounds.getSouth()),
            round(bounds.getEast()),
            round(bounds.getNorth()),
          ])
        }
        map.on("moveend", onEnd)
        return () => {
          state.current = null
          map.off("moveend", onEnd)
        }
      }}
    />
  )
}

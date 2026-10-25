"use client"

import "maplibre-gl/dist/maplibre-gl.css"
import * as maplibregl from "maplibre-gl"
import type { GeoJSONSource, Map as MLMap } from "maplibre-gl"
import { useEffect, useRef, useState } from "react"
import type { LngLat } from "@/lib/data/network"
import { buildStyle } from "./style"
import { MapLoading } from "./fleet-map"
import { bbox } from "@/lib/geo/geo"
import { useIsDark, useUi } from "@/lib/ui-store"
import { glyphSvg, warehouseSvg } from "./glyphs"
import type { VehicleType } from "@/lib/domain/types"
import { cn } from "@/lib/utils"

maplibregl.setWorkerUrl(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/maplibre/maplibre-gl-worker.mjs`)

export interface MapLine {
  id: string
  coords: LngLat[]
  color: string
  dashed?: boolean
  width?: number
}

export interface MapPoint {
  id: string
  lngLat: LngLat
  kind: "warehouse" | "stop" | "done" | "next" | "failed" | "home" | "pin"
  label?: string
}

export interface MapVehicle {
  id: string
  type: VehicleType
  lngLat: LngLat
  heading: number
  color: string
}

/**
 * A static map for detail pages: lines (route geometry), points (stops, warehouses) and an optional live vehicle.
 * Non-interactive by default so it never traps the page scroll.
 */
export function RouteMap({ lines, points, vehicle, className, interactive = false, padding = 48, label = "Route map" }: { lines: MapLine[]; points: MapPoint[]; vehicle?: MapVehicle | null; className?: string; interactive?: boolean; padding?: number; label?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const markers = useRef<maplibregl.Marker[]>([])
  const vMarker = useRef<maplibregl.Marker | null>(null)
  const [ready, setReady] = useState(false)
  const dark = useIsDark()
  const pref = useUi((s) => s.map)
  const theme = pref === "auto" ? (dark ? "dark" : "light") : pref
  const key = JSON.stringify([lines.map((l) => [l.id, l.coords.length, l.color, l.dashed]), points.map((p) => [p.id, p.kind, p.lngLat])])
  // What the camera was framed for: reframe when lines arrive later (road geometry loads after the first paint) or
  // the set of lines and points changes — not when a moving line merely gets shorter.
  const frameKey = JSON.stringify([lines.map((l) => [l.id, l.coords.length > 1]), points.map((p) => p.id)])
  const framed = useRef(frameKey)

  useEffect(() => {
    if (!box.current) return
    const all = [...lines.flatMap((l) => l.coords), ...points.map((p) => p.lngLat)]
    const [sw, ne] = all.length ? bbox(all) : [[-74.3, 40.5] as LngLat, [-73.6, 41] as LngLat]
    // A single place (the customer's address alone) has no area to fit: centre on it instead.
    const point = Math.abs(ne[0] - sw[0]) < 1e-4 && Math.abs(ne[1] - sw[1]) < 1e-4
    const m = new maplibregl.Map({
      container: box.current,
      style: buildStyle(theme),
      ...(point ? { center: sw, zoom: 14 } : { bounds: [sw, ne] as [LngLat, LngLat], fitBoundsOptions: { padding, maxZoom: 15 } }),
      interactive,
      attributionControl: { compact: true },
      fadeDuration: 150,
    })
    map.current = m
    framed.current = frameKey
    const ro = new ResizeObserver(() => m.resize())
    ro.observe(box.current)
    m.once("style.load", () => {
      m.addSource("lines", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
      m.addLayer({ id: "lines-case", type: "line", source: "lines", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": ["+", ["get", "width"], 3], "line-opacity": dark ? 0.15 : 0.9 } })
      m.addLayer({ id: "lines-solid", type: "line", source: "lines", filter: ["!", ["get", "dashed"]], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["get", "width"] } })
      m.addLayer({ id: "lines-dash", type: "line", source: "lines", filter: ["get", "dashed"], layout: { "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["get", "width"], "line-dasharray": [2, 1.6] } })
      setReady(true)
    })
    return () => {
      ro.disconnect()
      markers.current.forEach((x) => x.remove())
      vMarker.current?.remove()
      m.remove()
      map.current = null
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])

  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    ;(m.getSource("lines") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: lines.filter((l) => l.coords.length > 1).map((l) => ({ type: "Feature", properties: { color: l.color, dashed: !!l.dashed, width: l.width ?? 3.5 }, geometry: { type: "LineString", coordinates: l.coords } })),
    })
    markers.current.forEach((x) => x.remove())
    markers.current = points.map((p) => {
      const el = document.createElement("div")
      if (p.kind === "warehouse") {
        el.className = "wl-warehouse"
        el.innerHTML = `${warehouseSvg}<span>${p.label ?? ""}</span>`
      } else {
        el.className = cn("wl-pin", `wl-pin-${p.kind}`)
        el.textContent = p.label ?? ""
      }
      return new maplibregl.Marker({ element: el }).setLngLat(p.lngLat).addTo(m)
    })
    if (framed.current !== frameKey) {
      framed.current = frameKey
      const all = [...lines.flatMap((l) => l.coords), ...points.map((p) => p.lngLat)]
      const [sw, ne] = all.length ? bbox(all) : [null, null]
      if (sw && ne && (Math.abs(ne[0] - sw[0]) >= 1e-4 || Math.abs(ne[1] - sw[1]) >= 1e-4)) m.fitBounds([sw, ne], { padding, maxZoom: 15, duration: 0 })
      else if (sw) m.jumpTo({ center: sw, zoom: 14 })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, key])

  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    if (!vehicle) {
      vMarker.current?.remove()
      vMarker.current = null
      return
    }
    if (!vMarker.current) {
      const el = document.createElement("div")
      el.className = "wl-vehicle"
      el.dataset.moving = "1"
      el.innerHTML = `<span class="wl-wedge"></span><span class="wl-body">${glyphSvg(vehicle.type)}</span><span class="wl-tag">${vehicle.id}</span>`
      vMarker.current = new maplibregl.Marker({ element: el }).setLngLat(vehicle.lngLat).addTo(m)
    }
    vMarker.current.setLngLat(vehicle.lngLat)
    const el = vMarker.current.getElement()
    el.style.setProperty("--heading", `${vehicle.heading}deg`)
    el.style.setProperty("--c", vehicle.color)
  }, [ready, vehicle])

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div ref={box} style={{ position: "absolute", inset: 0 }} role="img" aria-label={label} />
      {!ready && <MapLoading />}
    </div>
  )
}

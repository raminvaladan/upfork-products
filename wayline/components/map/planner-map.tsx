"use client"

import "maplibre-gl/dist/maplibre-gl.css"
import * as maplibregl from "maplibre-gl"
import type { GeoJSONSource, Map as MLMap } from "maplibre-gl"
import { useEffect, useRef, useState } from "react"
import type { LngLat } from "@/lib/data/network"
import { buildStyle } from "./style"
import { MapLoading } from "./fleet-map"
import { bbox, estimatedPath } from "@/lib/geo/geo"
import { useIsDark, useUi } from "@/lib/ui-store"
import { warehouseSvg } from "./glyphs"
import { cn } from "@/lib/utils"

maplibregl.setWorkerUrl(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/maplibre/maplibre-gl-worker.mjs`)

export interface Candidate {
  id: string
  lngLat: LngLat
  color: string
  kg: number
  selected: boolean
  label: string
}

/**
 * The planner's map: unassigned orders as pins (colour = service level, size = weight), the sequence as
 * numbered stops joined by the planned path, and Shift-drag lasso to add pins in bulk.
 */
export function PlannerMap({ depot, depotLabel, candidates, sequence, firstLeg, onToggle, onLasso, className }: { depot: LngLat; depotLabel: string; candidates: Candidate[]; sequence: Array<{ id: string; lngLat: LngLat; late: boolean }>; firstLeg?: LngLat[] | null; onToggle: (id: string) => void; onLasso: (ids: string[]) => void; className?: string }) {
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const [ready, setReady] = useState(false)
  const [lasso, setLasso] = useState<{ x0: number; y0: number; x1: number; y1: number } | null>(null)
  const markers = useRef<maplibregl.Marker[]>([])
  const dark = useIsDark()
  const pref = useUi((s) => s.map)
  const theme = pref === "auto" ? (dark ? "dark" : "light") : pref
  const handlers = useRef({ onToggle, onLasso })
  useEffect(() => {
    handlers.current = { onToggle, onLasso }
  })

  useEffect(() => {
    if (!box.current) return
    const pts = [depot, ...candidates.map((c) => c.lngLat)]
    const [sw, ne] = bbox(pts)
    const m = new maplibregl.Map({ container: box.current, style: buildStyle(theme), bounds: [sw, ne], fitBoundsOptions: { padding: 60, maxZoom: 13.5 }, boxZoom: false, attributionControl: { compact: true } })
    map.current = m
    const ro = new ResizeObserver(() => m.resize())
    ro.observe(box.current)
    m.once("style.load", () => {
      m.addSource("path", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
      m.addSource("cands", { type: "geojson", data: { type: "FeatureCollection", features: [] } })
      m.addLayer({ id: "path-case", type: "line", source: "path", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 7, "line-opacity": dark ? 0.12 : 0.85 } })
      m.addLayer({ id: "path", type: "line", source: "path", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#0093eb", "line-width": 3.5, "line-dasharray": [2, 1.4] } })
      m.addLayer({ id: "cands", type: "circle", source: "cands", paint: { "circle-color": ["get", "color"], "circle-radius": ["get", "r"], "circle-opacity": ["case", ["get", "selected"], 0.25, 0.9], "circle-stroke-color": "#ffffff", "circle-stroke-width": 1.5 } })
      m.on("click", "cands", (e) => {
        const id = e.features?.[0]?.properties?.id
        if (id) handlers.current.onToggle(String(id))
      })
      m.on("mouseenter", "cands", () => (m.getCanvas().style.cursor = "pointer"))
      m.on("mouseleave", "cands", () => (m.getCanvas().style.cursor = ""))
      setReady(true)
    })
    // Shift-drag lasso.
    const canvas = m.getCanvasContainer()
    let start: { x: number; y: number } | null = null
    const down = (e: MouseEvent) => {
      if (!e.shiftKey || e.button !== 0) return
      const r = canvas.getBoundingClientRect()
      start = { x: e.clientX - r.left, y: e.clientY - r.top }
      m.dragPan.disable()
      e.preventDefault()
    }
    const move = (e: MouseEvent) => {
      if (!start) return
      const r = canvas.getBoundingClientRect()
      setLasso({ x0: start.x, y0: start.y, x1: e.clientX - r.left, y1: e.clientY - r.top })
    }
    const up = (e: MouseEvent) => {
      if (!start) return
      const r = canvas.getBoundingClientRect()
      const end = { x: e.clientX - r.left, y: e.clientY - r.top }
      const feats = m.queryRenderedFeatures([[Math.min(start.x, end.x), Math.min(start.y, end.y)], [Math.max(start.x, end.x), Math.max(start.y, end.y)]], { layers: ["cands"] })
      const ids = [...new Set(feats.map((f) => String(f.properties?.id)))]
      if (ids.length) handlers.current.onLasso(ids)
      start = null
      setLasso(null)
      m.dragPan.enable()
    }
    canvas.addEventListener("mousedown", down)
    window.addEventListener("mousemove", move)
    window.addEventListener("mouseup", up)
    return () => {
      canvas.removeEventListener("mousedown", down)
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mouseup", up)
      ro.disconnect()
      markers.current.forEach((x) => x.remove())
      m.remove()
      map.current = null
      setReady(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme])

  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    ;(m.getSource("cands") as GeoJSONSource).setData({
      type: "FeatureCollection",
      features: candidates.map((c) => ({ type: "Feature", properties: { id: c.id, color: c.color, r: Math.max(6, Math.min(13, 5 + Math.sqrt(c.kg) / 2.2)), selected: c.selected }, geometry: { type: "Point", coordinates: c.lngLat } })),
    })
    const coords: LngLat[] = []
    let prev = depot
    sequence.forEach((s, i) => {
      const seg = i === 0 && firstLeg?.length ? firstLeg : estimatedPath(prev, s.lngLat)
      coords.push(...seg)
      prev = s.lngLat
    })
    ;(m.getSource("path") as GeoJSONSource).setData({ type: "FeatureCollection", features: coords.length > 1 ? [{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: coords } }] : [] })
    markers.current.forEach((x) => x.remove())
    const wh = document.createElement("div")
    wh.className = "wl-warehouse"
    wh.innerHTML = `${warehouseSvg}<span>${depotLabel}</span>`
    markers.current = [
      new maplibregl.Marker({ element: wh }).setLngLat(depot).addTo(m),
      ...sequence.map((s, i) => {
        const el = document.createElement("button")
        el.type = "button"
        el.className = cn("wl-pin", s.late ? "wl-pin-pin" : "wl-pin-next")
        el.textContent = String(i + 1)
        el.setAttribute("aria-label", `Stop ${i + 1}${s.late ? ", late" : ""}. Click to remove.`)
        el.addEventListener("click", () => handlers.current.onToggle(s.id))
        return new maplibregl.Marker({ element: el }).setLngLat(s.lngLat).addTo(m)
      }),
    ]
  }, [ready, candidates, sequence, depot, depotLabel, firstLeg])

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div ref={box} style={{ position: "absolute", inset: 0 }} role="application" aria-label="Planner map. Click a pin to add or remove an order; hold Shift and drag to select several." />
      {lasso && <div className="pointer-events-none absolute border-2 border-dashed border-signal-ink bg-signal/15" style={{ left: Math.min(lasso.x0, lasso.x1), top: Math.min(lasso.y0, lasso.y1), width: Math.abs(lasso.x1 - lasso.x0), height: Math.abs(lasso.y1 - lasso.y0) }} />}
      {!ready && <MapLoading />}
    </div>
  )
}

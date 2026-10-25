"use client"

import "maplibre-gl/dist/maplibre-gl.css"
import * as maplibregl from "maplibre-gl"
import type { GeoJSONSource, Map as MLMap, MapMouseEvent, ErrorEvent as MLErrorEvent } from "maplibre-gl"
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react"
import type { DB } from "@/lib/data/db-types"
import type { LngLat } from "@/lib/data/network"
import { WAREHOUSE_SITES, SITE_BY_ID } from "@/lib/data/network"
import { buildStyle, type BaseTheme } from "./style"
import { loadGeometry, splitRoute, routeLegs } from "@/lib/map/paths"
import { vehiclePositions } from "@/lib/map/position"
import { routeLive, vehicleLive, ix_ } from "@/lib/data/selectors/ops"
import { VEHICLE_STATUS, type Family } from "@/lib/domain/status"
import { simTime } from "@/lib/data/store"
import { bbox } from "@/lib/geo/geo"
import { glyphSvg, warehouseSvg } from "./glyphs"
import { DAY } from "@/lib/data/time"
import { cn } from "@/lib/utils"
import { tokenRgba } from "@/lib/color"
import { useUi } from "@/lib/ui-store"

export interface MapLayers {
  routes: boolean
  stops: boolean
  geofences: boolean
  congestion: boolean
  heat: boolean
}

export interface FleetMapHandle {
  fitFleet: () => void
  focus: (lngLat: LngLat, zoom?: number) => void
  zoomIn: () => void
  zoomOut: () => void
  togglePitch: () => boolean
}

interface Props {
  db: DB
  theme: BaseTheme
  selected: string | null
  hovered?: string | null
  visible?: Set<string> | null
  onSelect: (id: string | null) => void
  follow?: boolean
  /** Fixed time for Replay; null = live. */
  replayAt?: number | null
  layers: MapLayers
  padding?: { top: number; right: number; bottom: number; left: number }
  reducedMotion?: boolean
  className?: string
  /** Show only these vehicles' routes (detail mini-maps). */
  only?: string[]
  interactive?: boolean
  onReady?: () => void
}

/** MapLibre paints with plain colours (no CSS variables or oklch): the status line colours as sRGB hex. */
const HEX: Record<Family, string> = {
  info: "#0093eb",
  warning: "#f09c17",
  critical: "#ea3d38",
  success: "#43b966",
  planned: "#876fe4",
  neutral: "#86909b",
}
const FAMILY_HEX = (f: Family) => HEX[f]

function circle(center: LngLat, meters: number, steps = 48): LngLat[] {
  const out: LngLat[] = []
  const latR = meters / 111_320
  const lngR = meters / (111_320 * Math.cos((center[1] * Math.PI) / 180))
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2
    out.push([center[0] + Math.cos(a) * lngR, center[1] + Math.sin(a) * latR])
  }
  return out
}

const EMPTY: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: [] }

// The worker is copied into public/ by scripts/copy-map-worker.mjs, so it loads from this origin.
maplibregl.setWorkerUrl(`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/maplibre/maplibre-gl-worker.mjs`)

export const FleetMap = forwardRef<FleetMapHandle, Props>(function FleetMap(props, ref) {
  // hovered, onSelect and follow are read through props_ inside the animation loop.
  const { db, theme, selected, visible, replayAt, layers, padding, reducedMotion, className, only, interactive = true, onReady } = props
  const box = useRef<HTMLDivElement>(null)
  const map = useRef<MLMap | null>(null)
  const markers = useRef(new Map<string, { m: maplibregl.Marker; el: HTMLButtonElement; status: string }>())
  const clusterMarkers = useRef(new Map<string, maplibregl.Marker>())
  const nextPulse = useRef<maplibregl.Marker | null>(null)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const readyRef = useRef(false)
  const props_ = useRef(props)
  props_.current = props
  const pitched = useRef(false)

  // ── Init ───────────────────────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    if (!box.current) return
    let cancelled = false
    const vehicleMarkers = markers.current
    const clusters = clusterMarkers.current
    const sites = only?.length ? db.routes.filter((r) => only.includes(r.vehicle)).flatMap((r) => r.stops.map((s) => SITE_BY_ID.get(s.site)!.lngLat)) : []
    const all = [...WAREHOUSE_SITES.map((w) => w.lngLat), ...sites]
    const [sw, ne] = bbox(all.length > 2 ? all : WAREHOUSE_SITES.map((w) => w.lngLat))
    const m = new maplibregl.Map({
      container: box.current,
      style: buildStyle(theme),
      bounds: [sw, ne],
      fitBoundsOptions: { padding: { top: 60, bottom: 60, left: 60, right: 60, ...(padding ?? {}) } },
      attributionControl: { compact: true },
      dragRotate: true,
      pitchWithRotate: true,
      maxPitch: 60,
      minZoom: 7,
      maxZoom: 18.5,
      interactive,
      fadeDuration: 180,
    })
    m.keyboard.enable()
    map.current = m
    const ro = new ResizeObserver(() => m.resize())
    ro.observe(box.current)
    // Slow tiles are fine (vehicles still draw over the plain background); only a style that never loads is fatal.
    const timeout = setTimeout(() => {
      if (!readyRef.current && !cancelled) setFailed(true)
    }, 20_000)
    // Listen for the style from the start: isStyleLoaded() stays false while tiles are still arriving, so checking it
    // after the geometry loads could miss a style.load that already fired.
    const styleLoaded = new Promise<void>((resolve) => m.once("style.load", () => resolve()))
    Promise.all([loadGeometry(), styleLoaded]).then(() => {
      if (cancelled) return
      // Frame the whole fleet (vehicles can be well outside the warehouses' box), clear of the panels.
      if (!only?.length) {
        const pts = [...WAREHOUSE_SITES.map((w) => w.lngLat), ...[...vehiclePositions(db, simTime()).values()].map((p) => p.lngLat)]
        m.fitBounds(bbox(pts), { padding: { top: 70, bottom: 70, left: 70, right: 70, ...(props_.current.padding ?? {}) }, duration: 0, maxZoom: 13 })
      }
      addOverlays(m)
      readyRef.current = true
      setReady(true)
      setFailed(false)
      clearTimeout(timeout)
      onReady?.()
    })
    m.on("click", (e: MapMouseEvent) => {
      const f = m.queryRenderedFeatures(e.point, { layers: ["wl-routes-ahead", "wl-routes-done"] })[0]
      if (f?.properties?.vehicle) props_.current.onSelect(String(f.properties.vehicle))
      else if (!(e.originalEvent.target as HTMLElement).closest(".wl-vehicle")) props_.current.onSelect(null)
    })
    m.on("error", (e: MLErrorEvent) => {
      // Tile hiccups are retried by MapLibre; only a style failure is fatal.
      if (!cancelled && !readyRef.current && String(e.error?.message ?? "").includes("style")) setFailed(true)
    })
    return () => {
      cancelled = true
      readyRef.current = false
      ro.disconnect()
      clearTimeout(timeout)
      vehicleMarkers.forEach(({ m: mk }) => mk.remove())
      vehicleMarkers.clear()
      clusters.forEach((c) => c.remove())
      clusters.clear()
      m.remove()
      map.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Theme change: swap the basemap, keep our overlays.
  const lastTheme = useRef(theme)
  useEffect(() => {
    const m = map.current
    if (!m || !ready || lastTheme.current === theme) return
    lastTheme.current = theme
    m.setStyle(buildStyle(theme))
    m.once("style.load", () => {
      addOverlays(m)
      refreshRoutes()
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme, ready])

  // Preset change: the accent-coloured layers follow the new signal colour.
  const preset = useUi((s) => s.preset)
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    // The new [data-preset] applies on the next frame.
    const id = requestAnimationFrame(() => {
      if (m.getLayer("wl-heat")) m.setPaintProperty("wl-heat", "heatmap-color", heatRamp())
      if (m.getLayer("wl-geofence-fill")) m.setPaintProperty("wl-geofence-fill", "fill-color", tokenRgba("--signal"))
    })
    return () => cancelAnimationFrame(id)
  }, [preset, ready])

  function addOverlays(m: MLMap) {
    const add = (id: string) => {
      if (!m.getSource(id)) m.addSource(id, { type: "geojson", data: EMPTY })
    }
    ;["wl-geofence", "wl-congestion", "wl-routes", "wl-stops", "wl-heat", "wl-sel"].forEach(add)
    const layer = (spec: maplibregl.LayerSpecification) => {
      if (!m.getLayer(spec.id)) m.addLayer(spec)
    }
    layer({ id: "wl-heat", type: "heatmap", source: "wl-heat", maxzoom: 15, paint: { "heatmap-radius": ["interpolate", ["linear"], ["zoom"], 8, 10, 14, 26], "heatmap-intensity": 0.6, "heatmap-opacity": 0.55, "heatmap-color": heatRamp() } })
    layer({ id: "wl-geofence-fill", type: "fill", source: "wl-geofence", paint: { "fill-color": tokenRgba("--signal"), "fill-opacity": 0.08 } })
    layer({ id: "wl-geofence-line", type: "line", source: "wl-geofence", paint: { "line-color": "#6e9d2a", "line-width": 1.2, "line-dasharray": [3, 2], "line-opacity": 0.8 } })
    layer({ id: "wl-congestion", type: "line", source: "wl-congestion", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["interpolate", ["linear"], ["zoom"], 9, 6, 15, 16], "line-opacity": 0.35, "line-blur": 2 } })
    layer({ id: "wl-sel-glow", type: "line", source: "wl-sel", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["interpolate", ["linear"], ["zoom"], 9, 9, 15, 18], "line-opacity": 0.18, "line-blur": 3 } })
    layer({ id: "wl-routes-done", type: "line", source: "wl-routes", filter: ["==", ["get", "part"], "done"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["case", ["get", "selected"], 4.5, 2.4], "line-opacity": ["case", ["get", "dim"], 0.22, 0.9] } })
    layer({ id: "wl-routes-ahead", type: "line", source: "wl-routes", filter: ["==", ["get", "part"], "ahead"], layout: { "line-cap": "butt", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": ["case", ["get", "selected"], 4, 2.2], "line-opacity": ["case", ["get", "dim"], 0.18, 0.75], "line-dasharray": [2, 1.6] } })
    layer({ id: "wl-stops", type: "circle", source: "wl-stops", paint: { "circle-radius": ["case", ["get", "selected"], 9, 4], "circle-color": ["get", "fill"], "circle-stroke-color": ["get", "stroke"], "circle-stroke-width": ["case", ["get", "selected"], 2, 1.5], "circle-opacity": ["case", ["get", "dim"], 0.3, 1], "circle-stroke-opacity": ["case", ["get", "dim"], 0.3, 1] } })
    layer({ id: "wl-stops-num", type: "symbol", source: "wl-stops", filter: ["get", "selected"], layout: { "text-field": ["get", "n"], "text-font": ["Noto Sans Bold"], "text-size": 10, "text-allow-overlap": true }, paint: { "text-color": ["get", "text"] } })
    const geof: GeoJSON.FeatureCollection = { type: "FeatureCollection", features: db.warehouses.map((w) => ({ type: "Feature", properties: { code: w.code }, geometry: { type: "Polygon", coordinates: [circle(w.lngLat, 300)] } })) }
    ;(m.getSource("wl-geofence") as GeoJSONSource).setData(geof)
    // Warehouses.
    for (const w of db.warehouses) {
      if ((m as MLMap & { _wlWh?: Set<string> })._wlWh?.has(w.code)) continue
      const el = document.createElement("div")
      el.className = "wl-warehouse"
      el.innerHTML = `${warehouseSvg}<span>${w.short}</span>`
      el.setAttribute("aria-label", `${w.name} warehouse`)
      new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(w.lngLat).addTo(m)
      ;(m as MLMap & { _wlWh?: Set<string> })._wlWh = new Set([...((m as MLMap & { _wlWh?: Set<string> })._wlWh ?? []), w.code])
    }
    applyLayerVisibility(m)
  }

  function applyLayerVisibility(m: MLMap) {
    const l = props_.current.layers
    const vis = (id: string, on: boolean) => m.getLayer(id) && m.setLayoutProperty(id, "visibility", on ? "visible" : "none")
    vis("wl-routes-done", l.routes)
    vis("wl-routes-ahead", l.routes)
    vis("wl-sel-glow", l.routes)
    vis("wl-stops", l.stops)
    vis("wl-stops-num", l.stops)
    vis("wl-geofence-fill", l.geofences)
    vis("wl-geofence-line", l.geofences)
    vis("wl-congestion", l.congestion)
    vis("wl-heat", l.heat)
  }

  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    applyLayerVisibility(m)
    if (layers.heat) {
      const from = (replayAt ?? simTime()) - 28 * DAY
      const pts: GeoJSON.Feature[] = []
      for (const r of db.routes) {
        if (r.date < from) continue
        for (const s of r.stops) if (s.outcome === "delivered") pts.push({ type: "Feature", properties: {}, geometry: { type: "Point", coordinates: SITE_BY_ID.get(s.site)!.lngLat } })
      }
      ;(m.getSource("wl-heat") as GeoJSONSource | undefined)?.setData({ type: "FeatureCollection", features: pts })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers, ready])

  // ── Routes, stops, congestion (1 Hz) ───────────────────────────────────────────────────────────────────
  const refreshRoutes = useCallback(() => {
    const m = map.current
    if (!m || !m.getSource("wl-routes")) return
    const { selected: sel, visible: vis, replayAt: rp, only: onlyIds } = props_.current
    const t = rp ?? simTime()
    const pos = vehiclePositions(db, t)
    const ix = ix_(db, t)
    const routeFeatures: GeoJSON.Feature[] = []
    const stopFeatures: GeoJSON.Feature[] = []
    const congestion: GeoJSON.Feature[] = []
    const selFeatures: GeoJSON.Feature[] = []
    for (const r of ix.todayRoutes) {
      if (onlyIds && !onlyIds.includes(r.vehicle)) continue
      if (vis && !vis.has(r.vehicle)) continue
      const p = pos.get(r.vehicle)
      const legs = routeLegs(db, r)
      const v = ix.vehicle.get(r.vehicle)!
      const live = vehicleLive(db, v, t)
      const rl = routeLive(db, r, t)
      const family: Family = rl.status === "completed" ? "success" : !rl.departed ? "planned" : live.status === "delayed" ? "warning" : "info"
      const color = FAMILY_HEX(family)
      const isSel = sel === r.vehicle
      const dim = !!sel && !isSel
      const split = rl.status === "completed" ? { done: legs.flatMap((l) => l.pts), ahead: [] } : !rl.departed ? { done: [], ahead: legs.flatMap((l) => l.pts) } : splitRoute(legs, p?.leg ?? 0, p?.at ?? null)
      if (split.done.length > 1) routeFeatures.push({ type: "Feature", properties: { vehicle: r.vehicle, part: "done", color, selected: isSel, dim }, geometry: { type: "LineString", coordinates: split.done } })
      if (split.ahead.length > 1) routeFeatures.push({ type: "Feature", properties: { vehicle: r.vehicle, part: "ahead", color, selected: isSel, dim }, geometry: { type: "LineString", coordinates: split.ahead } })
      if (isSel) selFeatures.push({ type: "Feature", properties: { color }, geometry: { type: "LineString", coordinates: [...split.done, ...split.ahead] } })
      rl.stops.forEach((s, i) => {
        const lng = legs[i]?.pts.at(-1) ?? SITE_BY_ID.get(s.site)!.lngLat
        const fill = s.state === "done" ? FAMILY_HEX("success") : s.state === "failed" ? FAMILY_HEX("critical") : s.atRisk ? FAMILY_HEX("warning") : isSel ? "#ffffff" : color
        stopFeatures.push({
          type: "Feature",
          properties: { n: String(i + 1), selected: isSel, dim, fill, stroke: s.state === "next" && isSel ? tokenRgba("--signal") : s.atRisk ? FAMILY_HEX("warning") : isSel ? color : "#ffffff", text: s.state === "done" || s.state === "failed" || s.atRisk ? "#ffffff" : "#1c2419" },
          geometry: { type: "Point", coordinates: lng },
        })
      })
      // Congestion: the stretch of road the vehicle is crawling on.
      const crawl = r.delays.find((d) => t > d.at && t < d.at + d.spreadMin * 60_000)
      if (crawl && p?.at && p.legs) {
        const leg = p.legs[p.leg]
        const from = Math.max(0, p.at.i - 18)
        const to = Math.min(leg.pts.length, p.at.i + 30)
        congestion.push({ type: "Feature", properties: { color: FAMILY_HEX(crawl.minutes >= 20 ? "critical" : "warning") }, geometry: { type: "LineString", coordinates: leg.pts.slice(from, to) } })
      }
    }
    ;(m.getSource("wl-routes") as GeoJSONSource).setData({ type: "FeatureCollection", features: routeFeatures })
    ;(m.getSource("wl-stops") as GeoJSONSource).setData({ type: "FeatureCollection", features: stopFeatures })
    ;(m.getSource("wl-congestion") as GeoJSONSource).setData({ type: "FeatureCollection", features: congestion })
    ;(m.getSource("wl-sel") as GeoJSONSource).setData({ type: "FeatureCollection", features: selFeatures })
    // Pulse on the selected vehicle's next stop.
    nextPulse.current?.remove()
    nextPulse.current = null
    if (sel) {
      const r = ix.todayRouteByVehicle.get(sel)
      if (r) {
        const rl = routeLive(db, r, t)
        if (rl.next) {
          const legs = routeLegs(db, r)
          const el = document.createElement("div")
          el.className = "wl-next-pulse"
          el.innerHTML = "<span></span>"
          nextPulse.current = new maplibregl.Marker({ element: el }).setLngLat(legs[rl.next.index]?.pts.at(-1) ?? SITE_BY_ID.get(rl.next.site)!.lngLat).addTo(m)
        }
      }
    }
  }, [db])

  useEffect(() => {
    if (!ready) return
    refreshRoutes()
    const id = setInterval(refreshRoutes, 1000)
    return () => clearInterval(id)
  }, [ready, refreshRoutes, selected, visible, replayAt])

  // ── Vehicle markers (60 fps) ───────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    let raf = 0
    let lastCluster = 0
    let lastFollow = 0
    let lastData = -Infinity
    let cachedStatus = new Map<string, { status: string; family: Family; delay: number; label: string }>()
    const tick = () => {
      const p = props_.current
      const reduce = p.reducedMotion
      let t = p.replayAt ?? simTime()
      if (reduce && p.replayAt == null) t = Math.floor(t / 5000) * 5000
      const pos = vehiclePositions(db, t)
      const now = performance.now()
      if (now - lastData > 1000) {
        lastData = now
        cachedStatus = new Map()
        for (const v of db.vehicles) {
          const l = vehicleLive(db, v, t)
          const def = VEHICLE_STATUS[l.status]
          cachedStatus.set(v.id, { status: l.status, family: def.family, delay: l.route?.delayMin ?? 0, label: `${v.id}, ${def.label}${l.route && l.route.delayMin >= 5 ? `, ${l.route.delayMin} minutes late` : ""}` })
        }
      }
      for (const v of db.vehicles) {
        if (p.only && !p.only.includes(v.id)) continue
        const vp = pos.get(v.id)!
        let rec = markers.current.get(v.id)
        const st = cachedStatus.get(v.id)!
        if (!rec) {
          const el = document.createElement("button")
          el.type = "button"
          el.className = "wl-vehicle"
          el.innerHTML = `<span class="wl-wedge"></span><span class="wl-body">${glyphSvg(v.type)}</span><span class="wl-tag">${v.id}</span><span class="wl-delay"></span>`
          el.addEventListener("click", (e) => {
            e.stopPropagation()
            props_.current.onSelect(v.id)
          })
          const mk = new maplibregl.Marker({ element: el, anchor: "center" }).setLngLat(vp.lngLat).addTo(m)
          rec = { m: mk, el, status: "" }
          markers.current.set(v.id, rec)
        }
        rec.m.setLngLat(vp.lngLat)
        const el = rec.el
        if (rec.status !== st.status + st.delay) {
          rec.status = st.status + st.delay
          el.dataset.family = st.family
          el.setAttribute("aria-label", st.label)
          const delayEl = el.querySelector(".wl-delay") as HTMLElement
          delayEl.textContent = st.delay >= 5 ? `+${st.delay}` : ""
          delayEl.style.display = st.delay >= 5 ? "" : "none"
        }
        el.style.setProperty("--heading", `${vp.heading}deg`)
        el.dataset.moving = vp.moving ? "1" : "0"
        el.dataset.selected = p.selected === v.id ? "1" : "0"
        el.dataset.dim = p.selected && p.selected !== v.id ? "1" : "0"
        el.dataset.hover = p.hovered === v.id ? "1" : "0"
        el.style.display = p.visible && !p.visible.has(v.id) ? "none" : ""
      }
      // Clusters below zoom 10.5: group nearby markers in screen space (twice a second).
      if (now - lastCluster > 500) {
        lastCluster = now
        if (box.current) box.current.dataset.zoom = m.getZoom() < 11.2 ? "far" : "near"
        const z = m.getZoom()
        const ids = [...markers.current.keys()].filter((id) => !(p.visible && !p.visible.has(id)) && !(p.only && !p.only.includes(id)))
        for (const id of ids) markers.current.get(id)!.el.dataset.clustered = "0"
        // Clusters are keyed by their members, so a stable group keeps its marker (no re-animation) and only moves.
        const keep = new Set<string>()
        if (z < 10.3 && !p.only) {
          const pts = ids.map((id) => ({ id, px: m.project(pos.get(id)!.lngLat), lngLat: pos.get(id)!.lngLat }))
          const used = new Set<string>()
          for (const a of pts) {
            if (used.has(a.id)) continue
            const group = pts.filter((b) => !used.has(b.id) && Math.hypot(a.px.x - b.px.x, a.px.y - b.px.y) < 44)
            if (group.length < 3 || group.some((g) => g.id === p.selected)) continue
            group.forEach((g) => {
              used.add(g.id)
              markers.current.get(g.id)!.el.dataset.clustered = "1"
            })
            const mix = new Map<Family, number>()
            for (const g of group) {
              const f = cachedStatus.get(g.id)!.family
              mix.set(f, (mix.get(f) ?? 0) + 1)
            }
            let acc = 0
            const stops = [...mix].map(([f, n]) => {
              const s = `${FAMILY_HEX(f)} ${(acc / group.length) * 360}deg ${((acc + n) / group.length) * 360}deg`
              acc += n
              return s
            })
            const key = group.map((g) => g.id).sort().join(",")
            keep.add(key)
            const center: LngLat = [group.reduce((s, g) => s + g.lngLat[0], 0) / group.length, group.reduce((s, g) => s + g.lngLat[1], 0) / group.length]
            let mk = clusterMarkers.current.get(key)
            if (!mk) {
              const el = document.createElement("button")
              el.type = "button"
              el.className = "wl-cluster"
              el.innerHTML = `<span>${group.length}</span>`
              el.setAttribute("aria-label", `${group.length} vehicles. Zoom in to see them.`)
              const marker = new maplibregl.Marker({ element: el }).setLngLat(center).addTo(m)
              el.addEventListener("click", () => m.easeTo({ center: marker.getLngLat(), zoom: m.getZoom() + 1.6, duration: 500 }))
              clusterMarkers.current.set(key, marker)
              mk = marker
            } else mk.setLngLat(center)
            mk.getElement().style.setProperty("--ring", `conic-gradient(${stops.join(",")})`)
          }
        }
        for (const [key, mk] of clusterMarkers.current)
          if (!keep.has(key)) {
            mk.remove()
            clusterMarkers.current.delete(key)
          }
      }
      // Follow mode: ease the camera after the selected vehicle.
      if (p.follow && p.selected && now - lastFollow > (reduce ? 5000 : 900)) {
        lastFollow = now
        const vp = pos.get(p.selected)
        if (vp) m.easeTo({ center: vp.lngLat, duration: reduce ? 0 : 900, easing: (x) => x, padding: p.padding })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [db, ready])

  // Fly to a new selection.
  const lastSel = useRef<string | null>(null)
  useEffect(() => {
    const m = map.current
    if (!m || !ready) return
    if (!selected || lastSel.current === selected) {
      lastSel.current = selected
      return
    }
    lastSel.current = selected
    const vp = vehiclePositions(db, replayAt ?? simTime()).get(selected)
    if (!vp) return
    const opts = { center: vp.lngLat, zoom: Math.max(m.getZoom(), 12.4), padding, duration: reducedMotion ? 0 : 1100, essential: true }
    if (reducedMotion) m.jumpTo(opts)
    else m.flyTo(opts)
  }, [selected, ready, db, replayAt, padding, reducedMotion])

  const fitFleet = useCallback(() => {
    const m = map.current
    if (!m) return
    const pos = vehiclePositions(db, props_.current.replayAt ?? simTime())
    const pts = [...pos.values()].filter((p) => !props_.current.visible || props_.current.visible.has(p.id)).map((p) => p.lngLat)
    if (!pts.length) return
    const [sw, ne] = bbox(pts)
    m.fitBounds([sw, ne], { padding: { top: 70, bottom: 70, left: 70, right: 70, ...(props_.current.padding ?? {}) }, duration: props_.current.reducedMotion ? 0 : 800, maxZoom: 14 })
  }, [db])

  useImperativeHandle(ref, () => ({
    fitFleet,
    focus: (lngLat, zoom) => map.current?.flyTo({ center: lngLat, zoom: zoom ?? 13, duration: props_.current.reducedMotion ? 0 : 900, padding: props_.current.padding }),
    zoomIn: () => map.current?.zoomIn({ duration: 250 }),
    zoomOut: () => map.current?.zoomOut({ duration: 250 }),
    togglePitch: () => {
      pitched.current = !pitched.current
      map.current?.easeTo({ pitch: pitched.current ? 50 : 0, bearing: pitched.current ? -18 : 0, duration: 700 })
      return pitched.current
    },
  }))

  // Keyboard: F fits the fleet, Esc clears the selection (when the map has focus or nothing else does).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || e.metaKey || e.ctrlKey) return
      if (document.querySelector("[role=dialog][data-state=open]")) return
      if (e.key === "f" || e.key === "F") fitFleet()
      else if (e.key === "Escape" && props_.current.selected) props_.current.onSelect(null)
    }
    if (!interactive) return
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [fitFleet, interactive])

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* Inline position: MapLibre's own CSS sets .maplibregl-map { position: relative } outside Tailwind's layers. */}
      <div ref={box} style={{ position: "absolute", inset: 0 }} aria-label="Fleet map. Use the vehicle list for a keyboard alternative." role="region" />
      {!ready && !failed && <MapLoading />}
      {failed && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface-sunken dot-grid">
          <div className="rounded-[var(--radius)] border bg-surface p-4 text-center text-[13px] shadow-float">
            <p className="font-semibold">The map couldn&apos;t load</p>
            <p className="text-muted-foreground">Map tiles are unreachable. The list still updates live.</p>
          </div>
        </div>
      )}
    </div>
  )
})

export function MapLoading() {
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-surface-sunken dot-grid" aria-busy="true">
      <svg aria-hidden className="absolute inset-0 h-full w-full text-foreground opacity-[0.06]" preserveAspectRatio="none" viewBox="0 0 400 300">
        {Array.from({ length: 9 }, (_, i) => (
          <path key={i} d={`M-20 ${30 + i * 32} C 100 ${10 + i * 34}, 220 ${70 + i * 26}, 420 ${20 + i * 33}`} fill="none" stroke="currentColor" strokeWidth="1.2" />
        ))}
      </svg>
      <span className="relative flex items-center gap-2 rounded-full border bg-surface px-3 py-1.5 text-[12.5px] text-muted-foreground shadow-card">
        <span className="size-2 rounded-full bg-signal motion-safe:animate-pulse" /> Loading map
      </span>
    </div>
  )
}

/** Delivery density: the theme's signal colour, warming to amber where stops cluster. */
function heatRamp(): maplibregl.ExpressionSpecification {
  return ["interpolate", ["linear"], ["heatmap-density"], 0, "rgba(0,0,0,0)", 0.25, tokenRgba("--signal", 0.25), 0.6, tokenRgba("--signal", 0.6), 1, "rgba(240,156,23,0.85)"]
}

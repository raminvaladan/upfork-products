"use client"

import * as maplibregl from "maplibre-gl"
import "maplibre-gl/dist/maplibre-gl.css"
import { useEffect, useRef } from "react"

import type { Locale } from "@/lib/i18n/locales"

/**
 * The one live map (§3): no API key, OpenFreeMap's vector tiles, its light and dark styles following the page. This file is the 452 KB: nothing imports it except through a dynamic
 * `import()` on intent. Everything around it assumes it can fail. It stays invisible until it has really drawn tiles, and `onStatus("failed")` means the still underneath simply stays
 * on: no WebGL, a style or tile server that answers errors, or nothing at all for `GIVE_UP_MS`. Tile servers fail, above all from Iran.
 */
maplibregl.setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")
// Removing a map rejects whatever its workers still had out, in a promise nothing here can catch. We asked for that: this one message isn't a failure (docs/LESSONS.md, P4d.13).
window.addEventListener("unhandledrejection", (event) => {
  if (String(event.reason?.message ?? event.reason).includes("workers were terminated")) event.preventDefault()
})

const STYLES = {
  light: "https://tiles.openfreemap.org/styles/positron",
  dark: "https://tiles.openfreemap.org/styles/dark",
}
/** A slow first answer isn't a failure: the still is there the whole time. After this it's over. */
const GIVE_UP_MS = 20_000
const TOO_MANY_ERRORS = 4

export type MapStatus = "loading" | "ready" | "failed"
export type MapBounds = [[number, number], [number, number]]
export type LiveMap = maplibregl.Map

const isDark = () => document.documentElement.classList.contains("dark")

let rtlPluginAsked = false
/** Persian labels need shaping the map can't do itself. Asked for lazily, so an English map never downloads it. */
function askForRtlPlugin() {
  if (rtlPluginAsked) return
  rtlPluginAsked = true
  void maplibregl.setRTLTextPlugin("/maplibre/mapbox-gl-rtl-text.js", true).catch(() => undefined)
}

/** Names in the page's language, never in whatever script a place uses locally: without shaping, that's the Persian problem on an English map too. */
function localizeLabels(map: LiveMap, locale: Locale) {
  const field = [
    "coalesce",
    ["get", locale === "fa" ? "name:fa" : "name:en"],
    ["get", "name:latin"],
  ] as maplibregl.ExpressionSpecification
  for (const layer of map.getStyle().layers) {
    if (layer.type === "symbol" && layer.layout?.["text-field"]) map.setLayoutProperty(layer.id, "text-field", field)
  }
}

/** A design token as a colour the map understands: it can't read `var()` (UpFork L-W0AP), and the CSS build leaves `lab()` a map parser doesn't take (L-AJE7). */
export function tokenColor(name: string, alpha = 1) {
  const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true })
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (!probe || !value) return "rgb(120,120,120)"
  probe.fillStyle = value
  probe.fillRect(0, 0, 1, 1)
  const [r, g, b] = probe.getImageData(0, 0, 1, 1).data
  return `rgba(${r},${g},${b},${alpha})`
}

export const hasWebGl = () => {
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"))
  } catch {
    return false
  }
}

export type KarvanMapProps = {
  locale: Locale
  bounds: MapBounds
  padding?: number
  scrollZoom?: boolean
  labels: { zoomIn: string; zoomOut: string }
  onStatus: (status: MapStatus) => void
  /** Runs after each style load, a theme switch included: everything drawn on the map goes here. */
  onStyle?: (map: LiveMap, api: typeof maplibregl) => void
  /** Runs once, for markers and listeners. Return a cleanup. */
  onReady?: (map: LiveMap, api: typeof maplibregl) => void | (() => void)
  className?: string
}

export default function KarvanMap({
  locale,
  bounds,
  padding = 48,
  scrollZoom = true,
  labels,
  onStatus,
  onStyle,
  onReady,
  className,
}: KarvanMapProps) {
  const box = useRef<HTMLDivElement>(null)
  // Stable across renders: the map is built once and reads the latest of these when it needs them.
  const latest = useRef({ onStatus, onStyle, onReady, locale })
  useEffect(() => {
    latest.current = { onStatus, onStyle, onReady, locale }
  })

  useEffect(() => {
    const container = box.current
    if (!container) return
    if (!hasWebGl()) {
      latest.current.onStatus("failed")
      return
    }
    if (latest.current.locale === "fa") askForRtlPlugin()
    let map: LiveMap
    let settled = false
    let tiles = 0
    let errors = 0
    let cleanup: void | (() => void)
    const giveUp = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      map?.remove()
      latest.current.onStatus("failed")
    }
    const timer = window.setTimeout(giveUp, GIVE_UP_MS)
    try {
      map = new maplibregl.Map({
        container,
        style: isDark() ? STYLES.dark : STYLES.light,
        bounds,
        fitBoundsOptions: { padding },
        attributionControl: { compact: true },
        canvasContextAttributes: { antialias: true },
        scrollZoom,
        dragRotate: false,
        pitchWithRotate: false,
        touchPitch: false,
        locale: { "NavigationControl.ZoomIn": labels.zoomIn, "NavigationControl.ZoomOut": labels.zoomOut },
      })
    } catch {
      giveUp()
      return
    }
    map.touchZoomRotate.disableRotation()
    map.addControl(
      new maplibregl.NavigationControl({ showCompass: false }),
      document.documentElement.dir === "rtl" ? "top-left" : "top-right",
    )

    map.on("style.load", () => {
      localizeLabels(map, latest.current.locale)
      latest.current.onStyle?.(map, maplibregl)
    })
    map.on("sourcedata", (event) => {
      if (event.tile && event.sourceDataType !== "metadata") tiles += 1
    })
    map.on("error", () => {
      errors += 1
      if (!settled && tiles === 0 && errors >= TOO_MANY_ERRORS) giveUp()
    })
    // The style itself failing never reaches a tile, so one error with no style is enough.
    map.once("error", (event) => {
      if (!settled && !map.isStyleLoaded() && !("sourceId" in event)) giveUp()
    })
    map.on("idle", () => {
      if (settled) return
      if (tiles === 0) {
        if (errors > 0) giveUp()
        return
      }
      settled = true
      window.clearTimeout(timer)
      cleanup = latest.current.onReady?.(map, maplibregl)
      latest.current.onStatus("ready")
    })

    const watcher = new MutationObserver(() => {
      const next = isDark() ? STYLES.dark : STYLES.light
      if (container.dataset.style !== next) {
        container.dataset.style = next
        map.setStyle(next, { diff: false })
      }
    })
    container.dataset.style = isDark() ? STYLES.dark : STYLES.light
    watcher.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
    const resizer = new ResizeObserver(() => map.resize())
    resizer.observe(container)

    return () => {
      window.clearTimeout(timer)
      watcher.disconnect()
      resizer.disconnect()
      if (cleanup) cleanup()
      if (!settled || tiles > 0) map.remove()
      settled = true
    }
    // Built once: a new `bounds` is the caller's to fly to.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div ref={box} className={className} style={{ position: "absolute", inset: 0 }} data-live-map="" dir="ltr" />
}

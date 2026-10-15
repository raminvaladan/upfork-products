"use client"

/*
 * The MapLibre map and React markers, adapted from mapcn (https://mapcn.dev, MIT © Anmol Saini):
 * a theme-aware basemap, a context with the map instance, and markers whose content is React.
 */
import * as maplibregl from "maplibre-gl"
import { createContext, useContext, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"
import { cn } from "@/lib/utils"

export type Theme = "light" | "dark"

const CDNS = ["https://unpkg.com", "https://cdn.jsdelivr.net/npm"]
let worker: Promise<void> | null = null

/**
 * MapLibre 6 does its tile work in a separate worker file that app bundlers don't ship. Unless you've set one (for
 * example `maplibregl.setWorkerUrl("/maplibre-gl-worker.mjs")` after copying it from node_modules/maplibre-gl/dist
 * to public/), the same version's file is fetched from a CDN once and handed over as a classic script (a data: URL
 * MapLibre turns into a blob worker), which also starts inside sandboxed frames, where module workers from blobs
 * don't. Under a Content-Security-Policy that needs `worker-src blob:` and `data:` in `connect-src`.
 */
export function prepareWorker() {
  worker ??= (async () => {
    const version = maplibregl.getVersion()
    if (maplibregl.getWorkerUrl() || Number(version.split(".")[0]) < 6) return
    for (const cdn of CDNS) {
      try {
        const res = await fetch(`${cdn}/maplibre-gl@${version}/dist/maplibre-gl-worker.mjs`)
        if (!res.ok) continue
        // The file's only module syntax is its last line, `export { … }`; without it, it runs as a classic script.
        const code = (await res.text()).replace(/export\s*\{[^}]*\};?\s*(\/\/# sourceMappingURL=\S*\s*)?$/, "")
        // MapLibre starts a worker as a classic script when its address ends in ".cjs".
        maplibregl.setWorkerUrl(
          `data:text/javascript;charset=utf-8,${encodeURIComponent(`${code}
//`)}.cjs`,
        )
        return
      } catch {
        // The next CDN.
      }
    }
    // Let MapLibre try the address itself (it imports cross-origin workers through a blob).
    maplibregl.setWorkerUrl(`${CDNS[0]}/maplibre-gl@${version}/dist/maplibre-gl-worker.mjs`)
  })()
  return worker
}

function documentTheme(): Theme {
  if (typeof document === "undefined") return "light"
  const root = document.documentElement
  if (root.classList.contains("dark") || root.dataset.theme === "dark") return "dark"
  if (root.classList.contains("light") || root.dataset.theme === "light") return "light"
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
}

/** Follows the page's theme: a `dark`/`light` class or `data-theme` on <html>, else the system setting. */
export function useDocumentTheme(): Theme {
  const [theme, setTheme] = useState<Theme>(documentTheme)
  useEffect(() => {
    const update = () => setTheme(documentTheme())
    const observer = new MutationObserver(update)
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] })
    const media = window.matchMedia("(prefers-color-scheme: dark)")
    media.addEventListener("change", update)
    update()
    return () => {
      observer.disconnect()
      media.removeEventListener("change", update)
    }
  }, [])
  return theme
}

type MapContextValue = { map: maplibregl.Map }
const MapContext = createContext<MapContextValue | null>(null)

export function useMap() {
  const ctx = useContext(MapContext)
  if (!ctx) throw new Error("useMap must be used inside <MapView>")
  return ctx.map
}

type MapViewProps = {
  /** A style URL or object; changing it swaps the basemap and keeps markers. */
  mapStyle: string | maplibregl.StyleSpecification
  className?: string
  children?: ReactNode
  options?: Omit<maplibregl.MapOptions, "container" | "style">
  onReady?: (map: maplibregl.Map) => void
  /** WebGL is unavailable or the map could not start. */
  onFail?: (error: unknown) => void
}

export function MapView({ mapStyle, className, children, options, onReady, onFail }: MapViewProps) {
  const ref = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const styleRef = useRef(mapStyle)
  const ready = useEffectEvent((m: maplibregl.Map) => onReady?.(m))
  const fail = useEffectEvent((e: unknown) => onFail?.(e))

  useEffect(() => {
    const container = ref.current
    if (!container) return
    let instance: maplibregl.Map | null = null
    let cancelled = false
    prepareWorker().then(() => {
      if (cancelled) return
      try {
        instance = new maplibregl.Map({
          container,
          style: styleRef.current,
          attributionControl: false,
          fadeDuration: 180,
          ...options,
        })
      } catch (error) {
        fail(error)
        return
      }
      instance.getCanvas().setAttribute("aria-label", "Map. Use the arrow keys to pan and plus or minus to zoom.")
      setMap(instance)
      ready(instance)
    })
    return () => {
      cancelled = true
      instance?.remove()
      setMap(null)
    }
    // The map is created once; later option changes go through its own API.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!map || styleRef.current === mapStyle) return
    styleRef.current = mapStyle
    // A full reload, so `style.load` fires and custom layers can be added back.
    map.setStyle(mapStyle, { diff: false })
  }, [map, mapStyle])

  return (
    <div ref={ref} className={cn("rl-map relative h-full w-full", className)}>
      {map && <MapContext.Provider value={{ map }}>{children}</MapContext.Provider>}
    </div>
  )
}

type MapMarkerProps = {
  lngLat: [number, number]
  children: ReactNode
  /** Stacking among markers: hovered and selected ones go on top. */
  zIndex?: number
  anchor?: maplibregl.PositionAnchor
}

/** A marker whose content is React (portalled into MapLibre's positioned element). */
export function MapMarker({ lngLat, children, zIndex = 1, anchor = "center" }: MapMarkerProps) {
  const map = useMap()
  const [marker] = useState(() => new maplibregl.Marker({ element: document.createElement("div"), anchor }))
  const [lng, lat] = lngLat

  useEffect(() => {
    marker.setLngLat([lng, lat]).addTo(map)
    // The content is the focusable, named control; MapLibre's generic "Map marker" button wrapper is not.
    const el = marker.getElement()
    el.removeAttribute("aria-label")
    el.removeAttribute("role")
    el.removeAttribute("tabindex")
    return () => {
      marker.remove()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, marker])

  useEffect(() => {
    marker.setLngLat([lng, lat])
  }, [marker, lng, lat])

  useEffect(() => {
    marker.getElement().style.zIndex = String(zIndex)
  }, [marker, zIndex])

  return createPortal(children, marker.getElement())
}

/** Reads a CSS colour variable as rgb(), which MapLibre can parse whatever colour space the theme uses. */
export function cssColor(name: string, el: Element = document.documentElement) {
  const value = getComputedStyle(el).getPropertyValue(name).trim()
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 1
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx || !value) return value || "#888"
  ctx.fillStyle = value
  ctx.fillRect(0, 0, 1, 1)
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data
  return `rgba(${r}, ${g}, ${b}, ${(a / 255).toFixed(3)})`
}

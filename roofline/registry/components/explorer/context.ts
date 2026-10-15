"use client"

import { createContext, useContext } from "react"
import type { Bounds, LngLat, Property } from "./types"
import type { ExplorerState } from "./store"

export const INSET = 16
export const RAIL_W = 64
export const DETAIL_W = 460
export const FILTERS_W = 372
export const PEEK_H = 152

/** What the rest of the explorer can ask of the map. Calls are no-ops until the map is ready. */
export type MapApi = {
  fitResults: (list?: Property[], opts?: { instant?: boolean }) => void
  flyToProperty: (id: string, opts?: { zoom?: number }) => void
  flyToCity: (city: string, neighbourhood?: string | null) => void
  flyTo: (center: LngLat, zoom: number) => void
  panTo: (center: LngLat) => void
  zoomIn: () => void
  zoomOut: () => void
  resetNorth: () => void
  locate: () => void
  visibleBounds: () => Bounds | null
}

export const ResultsContext = createContext<Property[]>([])
/** The listings that pass the current filters, in the current sort order. */
export const useResults = () => useContext(ResultsContext)

export const MapApiContext = createContext<MapApi | null>(null)
/** How the map registers (and later withdraws) its implementation of the API. */
export const MapApiRegisterContext = createContext<((api: MapApi | null) => void) | null>(null)
export function useMapApi() {
  const api = useContext(MapApiContext)
  if (!api) throw new Error("useMapApi must be used inside <PropertyExplorer>")
  return api
}

/** A stable API whose methods forward to whatever the map registered last, and the function it registers with. */
export function createMapApi() {
  let target: MapApi | null = null
  const api = new Proxy({} as MapApi, {
    get:
      (_, key: string) =>
      (...args: unknown[]) => {
        const fn = target?.[key as keyof MapApi] as ((...a: unknown[]) => unknown) | undefined
        return fn?.(...args) ?? null
      },
  })
  const register = (next: MapApi | null) => {
    target = next
  }
  return { api, register }
}

export type Padding = { top: number; right: number; bottom: number; left: number }

/** Padding for fitting results: the visible area plus a margin that shrinks when the visible area is narrow. */
export function fitPadding(pad: Padding, width: number, height: number): Padding {
  const room = Math.min(width - pad.left - pad.right, height - pad.top - pad.bottom)
  const m = Math.max(12, Math.min(48, room / 12))
  // The map controls are a narrow column at the top right: results may sit beside them.
  const right = pad.right > 100 ? pad.right : INSET
  return { top: pad.top + m, right: right + m, bottom: pad.bottom + m, left: pad.left + m }
}

/** The part of the map the floating panels leave visible, as MapLibre camera padding. */
export function panelsPadding(
  s: Pick<ExplorerState, "layout" | "panelCollapsed" | "panelWidth" | "detailId" | "filtersOpen" | "selectedId">,
): Padding {
  if (s.layout === "mobile") return { top: 72, right: 64, bottom: s.selectedId ? 196 : PEEK_H + INSET, left: INSET }
  if (s.layout === "tablet" && s.detailId) return { top: 72, right: DETAIL_W + INSET * 2, bottom: 64, left: INSET }
  const panel = s.layout === "tablet" ? 320 : s.panelWidth
  const left = INSET + (s.panelCollapsed ? RAIL_W : panel) + INSET + (s.layout === "wide" && s.filtersOpen ? FILTERS_W + INSET : 0)
  const right = s.detailId ? INSET + DETAIL_W + INSET : INSET + 48 + INSET
  return { top: 72, right, bottom: 64, left }
}

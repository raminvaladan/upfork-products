"use client"

import { createContext, useContext } from "react"
import { createStore, useStore, type StoreApi } from "zustand"
import type { AreaUnit, Filters, Layout, ListViewMode, LngLat, MapStyleId, Property, PropertyType } from "./types"
import { defaultFilters, PRICE_MAX } from "./lib/filter"

export type DetailTab = "overview" | "location" | "reviews" | "similar"
export type SavedSearch = { id: string; label: string; filters: Filters; createdAt: string }
export type Camera = { center: LngLat; zoom: number }

export const PANEL_MIN = 340
export const PANEL_MAX = 460
export const PANEL_DEFAULT = 384

export type ExplorerState = {
  properties: Property[]
  byId: Map<string, Property>
  cities: string[]
  brand: string
  storagePrefix: string
  /** Prefix for photo URLs, for photos served from a CDN. */
  assetBase: string

  // Kept in `${prefix}-public-filters`
  filters: Filters
  listViewMode: ListViewMode
  mapStyle: MapStyleId
  panelWidth: number
  panelCollapsed: boolean
  unit: AreaUnit
  searchAsMove: boolean
  recentSearches: string[]
  savedSearches: SavedSearch[]
  // Kept in `${prefix}-favourites`
  favourites: string[]

  hydrated: boolean
  layout: Layout
  selectedId: string | null
  hoveredId: string | null
  hoverSource: "list" | "map" | null
  detailId: string | null
  detailExpanded: boolean
  detailTab: DetailTab
  /** The photo showing in the detail gallery (← / → move it). */
  detailPhoto: number
  visitOpen: boolean
  filtersOpen: boolean
  visited: string[]
  compareIds: string[]
  compareOpen: boolean
  shortcutsOpen: boolean
  lightbox: { id: string; index: number } | null
  allPhotosId: string | null
  userLocation: LngLat | null
  camera: Camera | null
  mapMoved: boolean
  mapFailed: boolean
  sheetSnap: number | string | null
  focusSearch: number

  setFilters: (patch: Partial<Filters> | ((f: Filters) => Partial<Filters>)) => void
  resetFilters: () => void
  set: (patch: Partial<ExplorerState>) => void
  toggleFavourite: (id: string) => boolean
  hover: (id: string | null, source: "list" | "map") => void
  select: (id: string | null) => void
  openDetail: (id: string, tab?: DetailTab) => void
  closeDetail: () => void
  toggleCompare: (id: string) => "added" | "removed" | "full"
  addRecentSearch: (q: string) => void
}

const persistedKeys = [
  "listViewMode",
  "mapStyle",
  "panelWidth",
  "panelCollapsed",
  "unit",
  "searchAsMove",
  "recentSearches",
  "savedSearches",
] as const
const FILTERS_VERSION = 2

export type StoreOptions = { brand: string; storagePrefix: string; assetBase: string }

export function createExplorerStore(properties: Property[], { brand, storagePrefix, assetBase }: StoreOptions) {
  return createStore<ExplorerState>()((set, get) => ({
    properties,
    byId: new Map(properties.map((p) => [p.id, p])),
    cities: [...new Set(properties.map((p) => p.city))],
    brand,
    storagePrefix,
    assetBase,

    filters: defaultFilters,
    listViewMode: "card",
    mapStyle: "default",
    panelWidth: PANEL_DEFAULT,
    panelCollapsed: false,
    unit: "sqft",
    searchAsMove: false,
    recentSearches: [],
    savedSearches: [],
    favourites: [],

    hydrated: false,
    layout: "desktop",
    selectedId: null,
    hoveredId: null,
    hoverSource: null,
    detailId: null,
    detailExpanded: false,
    detailTab: "overview",
    detailPhoto: 0,
    visitOpen: false,
    filtersOpen: false,
    visited: [],
    compareIds: [],
    compareOpen: false,
    shortcutsOpen: false,
    lightbox: null,
    allPhotosId: null,
    userLocation: null,
    camera: null,
    mapMoved: false,
    mapFailed: false,
    sheetSnap: null,
    focusSearch: 0,

    setFilters: (patch) =>
      set((s) => {
        const next = { ...s.filters, ...(typeof patch === "function" ? patch(s.filters) : patch) }
        // The "Available now" switch and the status choice are one setting seen two ways.
        if (typeof patch !== "function" && "availableNow" in patch && !("status" in patch))
          next.status = next.availableNow ? "available" : s.filters.status === "available" ? "any" : s.filters.status
        next.availableNow = next.status === "available"
        return { filters: next }
      }),
    resetFilters: () =>
      set((s) => ({
        filters: { ...defaultFilters, sortBy: s.filters.sortBy, showFavourites: false },
      })),
    set: (patch) => set(patch),
    toggleFavourite: (id) => {
      const saved = get().favourites.includes(id)
      set((s) => ({
        favourites: saved ? s.favourites.filter((x) => x !== id) : [...s.favourites, id],
        compareIds: saved ? s.compareIds.filter((x) => x !== id) : s.compareIds,
      }))
      return !saved
    },
    hover: (id, source) => {
      if (get().hoveredId === id) return
      set({ hoveredId: id, hoverSource: id ? source : null })
    },
    select: (id) =>
      set((s) => ({
        selectedId: id,
        visited: id && !s.visited.includes(id) ? [...s.visited, id] : s.visited,
      })),
    openDetail: (id, tab = "overview") =>
      set((s) => ({
        detailId: id,
        selectedId: id,
        detailTab: tab,
        detailPhoto: 0,
        visitOpen: false,
        filtersOpen: s.layout === "wide" ? s.filtersOpen : false,
        visited: s.visited.includes(id) ? s.visited : [...s.visited, id],
      })),
    closeDetail: () => set({ detailId: null, detailExpanded: false, visitOpen: false }),
    toggleCompare: (id) => {
      const ids = get().compareIds
      if (ids.includes(id)) {
        set({ compareIds: ids.filter((x) => x !== id) })
        return "removed"
      }
      if (ids.length >= 3) return "full"
      set({ compareIds: [...ids, id] })
      return "added"
    },
    addRecentSearch: (q) => {
      const query = q.trim()
      if (query.length < 2) return
      set((s) => ({ recentSearches: [query, ...s.recentSearches.filter((x) => x.toLowerCase() !== query.toLowerCase())].slice(0, 5) }))
    },
  }))
}

export type ExplorerStore = StoreApi<ExplorerState>
export const ExplorerContext = createContext<ExplorerStore | null>(null)

export function useExplorer<T>(selector: (s: ExplorerState) => T): T {
  const store = useContext(ExplorerContext)
  if (!store) throw new Error("useExplorer must be used inside <PropertyExplorer>")
  return useStore(store, selector)
}

export function useExplorerStore() {
  const store = useContext(ExplorerContext)
  if (!store) throw new Error("useExplorerStore must be used inside <PropertyExplorer>")
  return store
}

/* ───────────── localStorage ───────────── */

function read(key: string): { state?: Record<string, unknown>; version?: number } | null {
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === "object" && "state" in parsed ? parsed : { state: parsed, version: 0 }
  } catch {
    return null
  }
}

const isType = (t: unknown): t is PropertyType => t === "apartment" || t === "villa" || t === "studio" || t === "commercial"

/** Version 1 kept only the original filter fields; version 2 adds status, places, agent and area. */
export function migrateFilters(saved: Partial<Filters> | undefined, version: number): Filters {
  const f = { ...defaultFilters, ...(saved ?? {}) }
  if (version < 2) {
    f.status = saved?.availableNow ? "available" : "any"
    f.city = f.neighbourhood = f.agentId = null
    f.area = null
  }
  f.selectedTypes = (f.selectedTypes ?? []).filter(isType)
  const [min, max] = Array.isArray(f.rentRange) ? f.rentRange : [0, PRICE_MAX]
  f.rentRange = [Math.max(0, Number(min) || 0), Math.min(PRICE_MAX, Number(max) || PRICE_MAX)]
  f.availableNow = f.status === "available"
  return f
}

export function loadPersisted(prefix: string): Partial<ExplorerState> {
  const out: Partial<ExplorerState> = {}
  const prefs = read(`${prefix}-public-filters`)
  if (prefs?.state) {
    const s = prefs.state as Partial<ExplorerState>
    for (const k of persistedKeys) if (s[k] !== undefined) (out as Record<string, unknown>)[k] = s[k]
    out.filters = migrateFilters(s.filters, prefs.version ?? 0)
  }
  const favs = read(`${prefix}-favourites`)
  const list = (favs?.state as { favourites?: unknown })?.favourites ?? favs?.state
  if (Array.isArray(list)) out.favourites = list.filter((x): x is string => typeof x === "string")
  return out
}

export function savePersisted(s: ExplorerState) {
  try {
    const state: Record<string, unknown> = { filters: { ...s.filters, area: null } }
    for (const k of persistedKeys) state[k] = s[k]
    window.localStorage.setItem(`${s.storagePrefix}-public-filters`, JSON.stringify({ state, version: FILTERS_VERSION }))
    window.localStorage.setItem(`${s.storagePrefix}-favourites`, JSON.stringify({ state: { favourites: s.favourites }, version: 1 }))
  } catch {
    // Private mode or a full quota: the explorer keeps working without persistence.
  }
}

"use client"

import "./explorer.css"
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react"
import { MotionConfig } from "motion/react"
import { cn } from "@/lib/utils"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import type { Filters, Layout, ListingSeed } from "./types"
import { buildProperties } from "./data/enrich"
import { createMapApi, MapApiContext, MapApiRegisterContext, ResultsContext, type MapApi } from "./context"
import { useFilterContext } from "./hooks"
import { applyFilters } from "./lib/filter"
import { countLabel } from "./lib/format"
import { readUrl, writeUrl } from "./lib/url"
import {
  createExplorerStore,
  ExplorerContext,
  loadPersisted,
  savePersisted,
  useExplorer,
  useExplorerStore,
  type ExplorerState,
  type ExplorerStore,
} from "./store"
import { ExplorerMap } from "./map/explorer-map"
import { ListingsPanel } from "./panel/listings-panel"
import { FiltersPanel } from "./filters/filters-panel"
import { PropertyDetailPanel } from "./detail/detail-panel"
import { AllPhotos, Lightbox } from "./detail/lightbox"
import type { VisitRequest } from "./detail/request-visit"
import { CompareDialog } from "./compare-dialog"
import { ShortcutsDialog } from "./shortcuts-dialog"
import { MobileSheet } from "./mobile-sheet"

export type PropertyExplorerProps = {
  /** Your listings; the demo's 60 when left out. */
  listings?: ListingSeed[]
  /** Filters to open with, over any saved ones ({ city: "Dubai" } for a /rent/dubai page). The address bar still wins. */
  initialFilters?: Partial<Filters>
  /** A property to open on load (the address bar's ?p= wins). */
  initialPropertyId?: string
  /** The wordmark in the panel header and on agent cards. */
  brand?: string
  /** localStorage keys are `${storagePrefix}-favourites` and `${storagePrefix}-public-filters`. */
  storagePrefix?: string
  /** Prefix for the photos under /images (a CDN, say). */
  assetBase?: string
  /** Stadia Maps key for the Outdoors style outside localhost. */
  stadiaApiKey?: string
  /** Mirror filters, the open property and the camera in the address bar. */
  syncUrl?: boolean
  dashboardHref?: string
  buyHref?: string
  /** Called with a valid visit request; the success card shows when it resolves. */
  onRequestVisit?: (request: VisitRequest) => Promise<void> | void
  /** Mounts a sonner <Toaster />; pass false if your app already has one. */
  toaster?: boolean
  className?: string
}

const persistedKeys: (keyof ExplorerState)[] = [
  "filters",
  "listViewMode",
  "mapStyle",
  "panelWidth",
  "panelCollapsed",
  "unit",
  "searchAsMove",
  "recentSearches",
  "savedSearches",
  "favourites",
]
const urlKeys: (keyof ExplorerState)[] = ["filters", "listViewMode", "mapStyle", "detailId", "camera"]

function layoutFor(width: number): Layout {
  return width < 768 ? "mobile" : width < 1024 ? "tablet" : width < 1280 ? "desktop" : "wide"
}

/** A map-first property explorer: clustered map, listings panel, filters, details, favourites and compare. */
export function PropertyExplorer({
  listings,
  brand = "Roofline",
  storagePrefix = "roofline",
  assetBase = "",
  stadiaApiKey,
  syncUrl = true,
  dashboardHref = "/agent/dashboard",
  buyHref = "/pricing",
  onRequestVisit,
  toaster = true,
  className,
  initialFilters,
  initialPropertyId,
}: PropertyExplorerProps) {
  const [store] = useState<ExplorerStore>(() => createExplorerStore(buildProperties(listings), { brand, storagePrefix, assetBase }))
  const [{ api, register }] = useState(createMapApi)
  return (
    <ExplorerContext.Provider value={store}>
      <MapApiRegisterContext.Provider value={register}>
        <MapApiContext.Provider value={api}>
          <MotionConfig reducedMotion="user">
            <TooltipProvider delayDuration={350}>
              <Shell
                syncUrl={syncUrl}
                stadiaApiKey={stadiaApiKey}
                dashboardHref={dashboardHref}
                buyHref={buyHref}
                onRequestVisit={onRequestVisit}
                toaster={toaster}
                className={className}
                api={api}
                initialFilters={initialFilters}
                initialPropertyId={initialPropertyId}
              />
            </TooltipProvider>
          </MotionConfig>
        </MapApiContext.Provider>
      </MapApiRegisterContext.Provider>
    </ExplorerContext.Provider>
  )
}

type ShellProps = Required<Pick<PropertyExplorerProps, "syncUrl" | "dashboardHref" | "buyHref" | "toaster">> &
  Pick<PropertyExplorerProps, "stadiaApiKey" | "onRequestVisit" | "className" | "initialFilters" | "initialPropertyId"> & { api: MapApi }

function Shell({
  syncUrl,
  stadiaApiKey,
  dashboardHref,
  buyHref,
  onRequestVisit,
  toaster,
  className,
  api,
  initialFilters,
  initialPropertyId,
}: ShellProps) {
  const store = useExplorerStore()
  const root = useRef<HTMLDivElement>(null)
  const hydrated = useExplorer((s) => s.hydrated)
  const layout = useExplorer((s) => s.layout)
  const properties = useExplorer((s) => s.properties)
  const filters = useExplorer((s) => s.filters)
  const ctx = useFilterContext()
  const results = useMemo(() => applyFilters(properties, filters, ctx), [properties, filters, ctx])

  // Saved state first, then the page's own starting point, then the address bar (a shared link wins).
  const [start] = useState(() => ({ filters: initialFilters, propertyId: initialPropertyId }))
  useEffect(() => {
    const s = store.getState()
    const patch: Partial<ExplorerState> = { ...loadPersisted(s.storagePrefix), hydrated: true }
    if (start.filters) {
      const filters = { ...(patch.filters ?? s.filters), ...start.filters }
      filters.availableNow = filters.status === "available"
      patch.filters = filters
    }
    if (start.propertyId && s.byId.has(start.propertyId))
      Object.assign(patch, { detailId: start.propertyId, selectedId: start.propertyId, visited: [start.propertyId] })
    // The layout is known before the map mounts, so its first frame accounts for the right panels.
    if (root.current) patch.layout = layoutFor(root.current.clientWidth)
    if (syncUrl) {
      const url = readUrl()
      const filters = { ...(patch.filters ?? s.filters), ...url.filters }
      if (url.filters.status) filters.availableNow = url.filters.status === "available"
      patch.filters = filters
      if (url.view) patch.listViewMode = url.view
      if (url.style) patch.mapStyle = url.style
      if (url.camera) patch.camera = url.camera
      if (url.propertyId && s.byId.has(url.propertyId))
        Object.assign(patch, { detailId: url.propertyId, selectedId: url.propertyId, visited: [url.propertyId] })
    }
    store.setState(patch)
  }, [store, syncUrl, start])

  // Persist and mirror into the URL, debounced.
  useEffect(() => {
    let saveTimer = 0
    let urlTimer = 0
    return store.subscribe((s, prev) => {
      if (!s.hydrated) return
      if (persistedKeys.some((k) => s[k] !== prev[k])) {
        window.clearTimeout(saveTimer)
        saveTimer = window.setTimeout(() => savePersisted(store.getState()), 250)
      }
      if (syncUrl && urlKeys.some((k) => s[k] !== prev[k])) {
        window.clearTimeout(urlTimer)
        urlTimer = window.setTimeout(() => writeUrl(store.getState()), 400)
      }
    })
  }, [store, syncUrl])

  // The layout follows the explorer's own width, so it works inside any page.
  useEffect(() => {
    const el = root.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const next = layoutFor(entry.contentRect.width)
      if (store.getState().layout !== next) store.getState().set({ layout: next })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [store])

  // Result counts for screen readers.
  const [announce, setAnnounce] = useState("")
  useEffect(() => {
    if (!hydrated) return
    const t = window.setTimeout(() => setAnnounce(`${countLabel(results.length)} found`), 600)
    return () => window.clearTimeout(t)
  }, [results.length, hydrated])

  useShortcuts(root, api, results)

  const mobile = layout === "mobile"
  return (
    <ResultsContext.Provider value={results}>
      <div
        ref={root}
        className={cn("relative isolate h-full min-h-[480px] w-full overflow-hidden bg-muted text-foreground", className)}
        data-layout={layout}
      >
        {hydrated && <ExplorerMap stadiaApiKey={stadiaApiKey} />}
        {mobile ? (
          <MobileSheet container={root} dashboardHref={dashboardHref} buyHref={buyHref} />
        ) : (
          <ListingsPanel dashboardHref={dashboardHref} buyHref={buyHref} />
        )}
        <FiltersPanel />
        <PropertyDetailPanel onRequestVisit={onRequestVisit} />
        <CompareDialog />
        <ShortcutsDialog />
        <AllPhotos />
        <Lightbox />
        <p className="sr-only" aria-live="polite" aria-atomic>
          {announce}
        </p>
        {toaster && <Toaster position={mobile ? "top-center" : "bottom-center"} richColors={false} closeButton />}
      </div>
    </ResultsContext.Provider>
  )
}

/** Keyboard shortcuts (the `?` sheet lists them). Typing in a field or an open menu or dialog turns them off. */
function useShortcuts(root: React.RefObject<HTMLDivElement | null>, api: MapApi, results: ReturnType<typeof applyFilters>) {
  const store = useExplorerStore()
  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
    const target = e.target as HTMLElement
    const typing = target.closest?.("input, textarea, select, [contenteditable='true']")
    const s = store.getState()
    // An open dialog, popover or menu keeps its own keys; tooltips don't count.
    const overlay = document.querySelector(
      "[role='dialog'][data-state='open']:not([data-vaul-drawer]), [role='menu'], [cmdk-list]:not([hidden])",
    )
    if (e.key === "Escape") {
      if (typing || overlay) return
      if (s.detailId) s.closeDetail()
      else if (s.filtersOpen) s.set({ filtersOpen: false })
      return
    }
    if (typing || overlay) return
    const inMap = target.closest?.(".rl-map")
    const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
    const step = (d: number) => {
      const list = results.some((r) => r.id === s.detailId) ? results : s.properties
      const i = list.findIndex((r) => r.id === s.detailId)
      const next = list[(i + d + list.length) % list.length]
      if (!next) return
      s.openDetail(next.id)
      if (s.layout !== "mobile") api.flyToProperty(next.id)
    }
    const handled = () => e.preventDefault()
    switch (key) {
      case "/":
        handled()
        s.set({ panelCollapsed: false, focusSearch: Date.now(), sheetSnap: s.layout === "mobile" ? 1 : s.sheetSnap })
        return
      case "f":
        handled()
        return s.set({ filtersOpen: !s.filtersOpen })
      case "v":
        return s.set({ listViewMode: s.listViewMode === "card" ? "list" : "card" })
      case "h":
        return s.setFilters({ showFavourites: !s.filters.showFavourites })
      case "?":
        return s.set({ shortcutsOpen: true })
      case "[":
        return s.set({ panelCollapsed: !s.panelCollapsed })
      case "l":
        return api.locate()
      case "0":
        return api.fitResults()
      case "+":
      case "=":
        if (!inMap) api.zoomIn()
        return
      case "-":
      case "_":
        if (!inMap) api.zoomOut()
        return
      case "j":
        if (s.detailId) step(1)
        return
      case "k":
        if (s.detailId) step(-1)
        return
      case "ArrowLeft":
      case "ArrowRight": {
        if (!s.detailId || inMap) return
        const p = s.byId.get(s.detailId)
        if (!p) return
        handled()
        const n = p.photos.length
        return s.set({ detailPhoto: (s.detailPhoto + (key === "ArrowRight" ? 1 : -1) + n) % n })
      }
      case "ArrowDown":
      case "ArrowUp": {
        if (inMap || target.closest?.("[data-rl-list]")) return
        const card = root.current?.querySelector<HTMLElement>("[data-rl-list] article[tabindex='0']")
        if (card) {
          handled()
          card.focus()
        }
        return
      }
    }
  })
  useEffect(() => {
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])
}

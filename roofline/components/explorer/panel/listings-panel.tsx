"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react"
import { AnimatePresence, motion } from "motion/react"
import { useVirtualizer } from "@tanstack/react-virtual"
import { useTheme } from "next-themes"
import { toast } from "sonner"
import {
  ArrowUp,
  ArrowUpDown,
  Building,
  Check,
  ChevronsLeft,
  ChevronsRight,
  GitCompareArrows,
  Heart,
  LayoutGrid,
  List,
  Monitor,
  Moon,
  Search,
  SearchX,
  SlidersHorizontal,
  Sun,
  X,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import type { Property, SortKey } from "../types"
import { useMapApi, useResults, INSET, RAIL_W } from "../context"
import { useAgentName } from "../hooks"
import { activeChips, activeFilterCount, contextTitle, quickChips, sortLabel } from "../lib/filter"
import { distanceSort, sortOptions, surface } from "../lib/meta"
import { PANEL_DEFAULT, PANEL_MAX, PANEL_MIN, useExplorer, useExplorerStore } from "../store"
import { Hint } from "../parts"
import { CardSkeleton, PropertyCard, PropertyRow } from "./property-card"
import { SearchCombobox } from "./search-combobox"

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn("flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm", className)}
      aria-hidden
    >
      <svg
        viewBox="0 0 24 24"
        className="size-[18px]"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 14.5 8 9.5l3 3 5-6 5 5" />
        <path d="M4 19h16" />
      </svg>
    </span>
  )
}

export function AnimatedCount({ value, className }: { value: number; className?: string }) {
  return (
    <span className={cn("relative inline-flex overflow-hidden font-mono tabular-nums", className)}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: "-70%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "70%", opacity: 0 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}

/** next-themes when the app has its provider; otherwise the `dark` class on <html>, kept in localStorage. */
function useThemeChoice() {
  const next = useTheme()
  const [own, setOwn] = useState("system")
  if (next.themes.length > 0) return { theme: next.theme ?? "system", setTheme: next.setTheme }
  const setTheme = (value: string) => {
    setOwn(value)
    const dark = value === "dark" || (value === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches)
    document.documentElement.classList.toggle("dark", dark)
    document.documentElement.style.colorScheme = dark ? "dark" : "light"
    try {
      window.localStorage.setItem("theme", value)
    } catch {}
  }
  return { theme: own, setTheme }
}

export function ThemeMenu() {
  const { theme, setTheme } = useThemeChoice()
  const options = [
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
    { value: "system", label: "System", icon: Monitor },
  ]
  return (
    <DropdownMenu>
      <Hint label="Theme">
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="rl-hit relative size-8 rounded-full" aria-label="Theme">
            <Moon />
          </Button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end" className="w-40 rounded-xl">
        {options.map(({ value, label, icon: Icon }) => (
          <DropdownMenuItem key={value} onSelect={() => setTheme(value)} className="rounded-lg">
            <Icon />
            {label}
            {theme === value && <Check className="ml-auto" aria-label="(current)" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function PanelHeader({ onCollapse }: { onCollapse?: () => void }) {
  const brand = useExplorer((s) => s.brand)
  return (
    <header className="flex h-14 shrink-0 items-center gap-2.5 px-4">
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight">{brand}</span>
      <div className="ml-auto flex items-center gap-0.5">
        <ThemeMenu />
        {onCollapse && (
          <Hint label="Collapse panel" keys={["["]}>
            <Button variant="ghost" size="icon" className="size-8 rounded-full" aria-label="Collapse panel" onClick={onCollapse}>
              <ChevronsLeft />
            </Button>
          </Hint>
        )}
      </div>
    </header>
  )
}

function SortMenu() {
  const sortBy = useExplorer((s) => s.filters.sortBy)
  const located = useExplorer((s) => Boolean(s.userLocation))
  const setFilters = useExplorer((s) => s.setFilters)
  const options = located ? [...sortOptions, distanceSort] : sortOptions
  return (
    <DropdownMenu>
      <Hint label={`Sort: ${sortLabel(sortBy)}`}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={cn("size-8 rounded-full", sortBy !== "recommended" && "bg-muted")}
            aria-label={`Sort by: ${sortLabel(sortBy)}`}
          >
            <ArrowUpDown />
          </Button>
        </DropdownMenuTrigger>
      </Hint>
      <DropdownMenuContent align="end" className="w-52 rounded-xl">
        <DropdownMenuLabel>Sort by</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={sortBy} onValueChange={(v) => setFilters({ sortBy: v as SortKey })}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value} className="rounded-lg">
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ViewToggle() {
  const mode = useExplorer((s) => s.listViewMode)
  const set = useExplorer((s) => s.set)
  return (
    <ToggleGroup
      type="single"
      value={mode}
      onValueChange={(v) => v && set({ listViewMode: v as "card" | "list" })}
      className="rounded-full bg-muted p-0.5"
      aria-label="View"
    >
      <Hint label="Card view" keys={["V"]}>
        <ToggleGroupItem
          value="card"
          aria-label="Card view"
          className="size-7 rounded-full data-[state=on]:bg-card data-[state=on]:shadow-sm"
        >
          <LayoutGrid className="size-3.5" />
        </ToggleGroupItem>
      </Hint>
      <Hint label="List view" keys={["V"]}>
        <ToggleGroupItem
          value="list"
          aria-label="List view"
          className="size-7 rounded-full data-[state=on]:bg-card data-[state=on]:shadow-sm"
        >
          <List className="size-3.5" />
        </ToggleGroupItem>
      </Hint>
    </ToggleGroup>
  )
}

function CountBadge({ n }: { n: number }) {
  if (!n) return null
  return (
    <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 font-mono text-[10px] font-semibold text-primary-foreground tabular-nums ring-2 ring-card">
      {n}
    </span>
  )
}

export function FavouritesToggle() {
  const on = useExplorer((s) => s.filters.showFavourites)
  const count = useExplorer((s) => s.favourites.length)
  const setFilters = useExplorer((s) => s.setFilters)
  return (
    <Hint label={on ? "Show all properties" : "Show favourites"} keys={["H"]}>
      <Button
        variant="ghost"
        size="icon"
        aria-pressed={on}
        aria-label={`Show favourites (${count} saved)`}
        onClick={() => setFilters({ showFavourites: !on })}
        className={cn("rl-hit relative size-8 rounded-full", on && "bg-red-500/10")}
      >
        <Heart className={cn(on && "fill-red-500 text-red-500")} />
        <CountBadge n={count} />
      </Button>
    </Hint>
  )
}

export function FiltersButton() {
  const count = useExplorer((s) => activeFilterCount(s.filters))
  const open = useExplorer((s) => s.filtersOpen)
  const set = useExplorer((s) => s.set)
  return (
    <Hint label="Open filters" keys={["F"]}>
      <Button
        variant={open ? "secondary" : "ghost"}
        size="icon"
        aria-label={`Open filters${count ? ` (${count} active)` : ""}`}
        aria-expanded={open}
        onClick={() => set({ filtersOpen: !open })}
        className="rl-hit relative size-8 rounded-full"
      >
        <SlidersHorizontal />
        <CountBadge n={count} />
      </Button>
    </Hint>
  )
}

export function useContextTitle() {
  const filters = useExplorer((s) => s.filters)
  const cities = useExplorer((s) => s.cities)
  const agentName = useAgentName()
  return contextTitle(filters, cities, agentName)
}

export function ResultsToolbar({ compact }: { compact?: boolean }) {
  const results = useResults()
  const title = useContextTitle()
  return (
    <div className="flex shrink-0 items-end justify-between gap-2 px-4 pb-3">
      <div className="min-w-0">
        <h2 className="truncate text-base leading-tight font-semibold" title={title}>
          {title}
        </h2>
        <p className="mt-0.5 text-sm text-muted-foreground">
          <AnimatedCount value={results.length} className="text-foreground" /> {results.length === 1 ? "property" : "properties"}
        </p>
      </div>
      <div className="flex items-center gap-1">
        {!compact && <SortMenu />}
        <ViewToggle />
        <FavouritesToggle />
        <FiltersButton />
      </div>
    </div>
  )
}

/** A horizontal row that fades at whichever edge still has more to scroll to. */
function FadeRow({ children, className, label }: { children: React.ReactNode; className?: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const update = useCallback(() => {
    const el = ref.current
    if (!el) return
    el.style.setProperty("--rl-fade-start", el.scrollLeft > 2 ? "24px" : "0px")
    el.style.setProperty("--rl-fade-end", el.scrollLeft + el.clientWidth < el.scrollWidth - 2 ? "24px" : "0px")
  }, [])
  useEffect(() => {
    update()
    const ro = new ResizeObserver(update)
    if (ref.current) ro.observe(ref.current)
    return () => ro.disconnect()
  }, [update])
  return (
    <div ref={ref} onScroll={update} role="group" aria-label={label} className={cn("rl-fade-x flex gap-1.5 overflow-x-auto", className)}>
      {children}
    </div>
  )
}

export function QuickFilterChips() {
  const filters = useExplorer((s) => s.filters)
  const setFilters = useExplorer((s) => s.setFilters)
  return (
    <FadeRow label="Quick filters" className="px-4 pb-2.5">
      {quickChips.map((c) => {
        const on = c.active(filters)
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => setFilters(c.toggle(filters))}
            className={cn(
              "rl-hit relative h-8 shrink-0 rounded-full border px-3 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              on ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card/60 hover:bg-muted",
            )}
          >
            {c.label}
          </button>
        )
      })}
    </FadeRow>
  )
}

export function ActiveFilters() {
  const filters = useExplorer((s) => s.filters)
  const store = useExplorerStore()
  const agentName = useAgentName()
  const chips = activeChips(filters, agentName)
  if (!chips.length) return null
  return (
    <div className="flex shrink-0 items-center gap-2 px-4 pb-2.5">
      <FadeRow label="Active filters" className="min-w-0 flex-1">
        {chips.map((c) => (
          <span key={c.id} className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full bg-muted pr-1 pl-2.5 text-xs font-medium">
            {c.label}
            <button
              type="button"
              aria-label={`Remove ${c.label}`}
              onClick={() => store.getState().setFilters(c.clear(store.getState().filters))}
              className="rl-hit relative flex size-5 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-background hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-3" />
            </button>
          </span>
        ))}
      </FadeRow>
      <button
        type="button"
        onClick={() => {
          store.getState().resetFilters()
          store.getState().setFilters({ searchQuery: "" })
        }}
        className="shrink-0 rounded text-xs font-medium text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        Clear all
      </button>
    </div>
  )
}

export function EmptyResults() {
  const store = useExplorerStore()
  const api = useMapApi()
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <span className="relative mb-4 flex size-16 items-center justify-center rounded-3xl bg-muted">
        <Building className="size-7 text-muted-foreground" aria-hidden />
        <SearchX
          className="absolute -right-1.5 -bottom-1.5 size-7 rounded-full border-4 border-card bg-muted p-1 text-muted-foreground"
          aria-hidden
        />
      </span>
      <p className="font-semibold">No properties match your filters</p>
      <p className="mt-1 max-w-64 text-sm text-muted-foreground">Remove a filter, zoom out or search a wider area to see more.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          className="rounded-full"
          onClick={() => {
            store.getState().resetFilters()
            store.getState().setFilters({ searchQuery: "", city: null, neighbourhood: null, agentId: null, area: null })
          }}
        >
          Clear filters
        </Button>
        <Button size="sm" variant="outline" className="rounded-full" onClick={() => api.zoomOut()}>
          Zoom out
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          onClick={() => {
            store.getState().setFilters({ area: null, city: null, neighbourhood: null, searchQuery: "" })
            store.getState().set({ searchAsMove: false, mapMoved: false })
          }}
        >
          Search a wider area
        </Button>
      </div>
    </div>
  )
}

function CompareBar() {
  const ids = useExplorer((s) => s.compareIds)
  const set = useExplorer((s) => s.set)
  if (!ids.length) return null
  return (
    <motion.div
      initial={{ y: 16, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      className="absolute inset-x-3 bottom-3 z-10 flex items-center gap-2 rounded-2xl border border-border/60 bg-popover p-2 pl-3 text-sm shadow-xl"
    >
      <GitCompareArrows className="size-4 text-muted-foreground" />
      <span className="flex-1">
        <span className="font-mono tabular-nums">{ids.length}</span> of 3 selected
      </span>
      <Button size="sm" variant="ghost" className="rounded-full" onClick={() => set({ compareIds: [] })}>
        Clear
      </Button>
      <Button size="sm" className="rounded-full" disabled={ids.length < 2} onClick={() => set({ compareOpen: true })}>
        Compare {ids.length}
      </Button>
    </motion.div>
  )
}

/** The results, virtualized: cards or rows, keyboard navigation, map hover sync, skeletons and the empty state. */
export function ResultsList({ onScrollDir, className }: { onScrollDir?: (down: boolean) => void; className?: string }) {
  const results = useResults()
  const store = useExplorerStore()
  const api = useMapApi()
  const hydrated = useExplorer((s) => s.hydrated)
  const mode = useExplorer((s) => s.listViewMode)
  const sortBy = useExplorer((s) => s.filters.sortBy)
  const favouritesMode = useExplorer((s) => s.filters.showFavourites)
  const scrollRef = useRef<HTMLDivElement>(null)
  const [focusIndex, setFocusIndex] = useState(0)
  const [showTop, setShowTop] = useState(false)
  const lastTop = useRef(0)
  const resultKey = useMemo(() => results.map((r) => r.id).join(), [results])
  const staggerUntil = useRef(0)

  const virtualizer = useVirtualizer({
    count: results.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => (mode === "card" ? 356 : 136),
    getItemKey: (i) => results[i]?.id ?? i,
    overscan: 3,
    gap: 12,
    paddingStart: 2,
    paddingEnd: favouritesMode ? 84 : 16,
  })

  useEffect(() => {
    staggerUntil.current = performance.now() + 450
    setFocusIndex(0)
    scrollRef.current?.scrollTo({ top: 0 })
  }, [resultKey, mode])

  // Hovering a marker (or opening one) brings its card into view.
  const hoveredId = useExplorer((s) => (s.hoverSource === "map" ? s.hoveredId : null))
  const selectedId = useExplorer((s) => s.selectedId)
  useEffect(() => {
    const id = hoveredId ?? selectedId
    if (!id) return
    const i = results.findIndex((r) => r.id === id)
    if (i < 0) return
    const el = scrollRef.current
    const item = virtualizer.measurementsCache[i]
    if (el && item && item.start >= el.scrollTop && item.end <= el.scrollTop + el.clientHeight) return
    virtualizer.scrollToIndex(i, { align: "center" })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoveredId, selectedId])

  const focusItem = (i: number) => {
    setFocusIndex(i)
    virtualizer.scrollToIndex(i, { align: "auto" })
    const tryFocus = (n: number) =>
      requestAnimationFrame(() => {
        const el = scrollRef.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)
        if (el) el.focus({ preventScroll: true })
        else if (n < 4) tryFocus(n + 1)
      })
    tryFocus(0)
  }

  const onSelect = useCallback(
    (p: Property) => {
      const s = store.getState()
      if (s.layout === "mobile") return s.openDetail(p.id)
      s.select(p.id)
      api.flyToProperty(p.id)
    },
    [store, api],
  )
  const onOpen = useCallback(
    (p: Property) => {
      store.getState().openDetail(p.id)
      if (store.getState().layout !== "mobile") api.flyToProperty(p.id)
    },
    [store, api],
  )
  const onHover = useCallback((id: string | null) => store.getState().hover(id, "list"), [store])
  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLElement>, p: Property, i: number) => {
      if (e.target !== e.currentTarget) return
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        e.stopPropagation()
        focusItem(Math.max(0, Math.min(results.length - 1, i + (e.key === "ArrowDown" ? 1 : -1))))
      } else if (e.key === "Enter") {
        e.preventDefault()
        e.stopPropagation()
        onOpen(p)
      } else if (e.key.toLowerCase() === "f" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault()
        e.stopPropagation()
        const saved = store.getState().toggleFavourite(p.id)
        toast(saved ? "Saved to favourites" : "Removed from favourites", {
          description: p.name,
          action: { label: "Undo", onClick: () => store.getState().toggleFavourite(p.id) },
        })
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [results, onOpen, store],
  )

  const Item = mode === "card" ? PropertyCard : PropertyRow
  const items = virtualizer.getVirtualItems()

  return (
    <div className={cn("relative flex min-h-0 flex-1 flex-col", className)}>
      <div className="flex h-8 shrink-0 items-center justify-between border-t border-border/60 px-4 text-xs text-muted-foreground">
        <span>
          <span className="font-mono text-foreground tabular-nums">{results.length}</span> {results.length === 1 ? "result" : "results"} ·
          Sorted by {sortLabel(sortBy)}
        </span>
        {favouritesMode && results.length > 1 && <span>Pick 2–3 to compare</span>}
      </div>
      <div
        ref={scrollRef}
        data-rl-list
        className="rl-scroll min-h-0 flex-1 overflow-y-auto px-3 pt-1"
        onScroll={(e) => {
          const top = e.currentTarget.scrollTop
          if (Math.abs(top - lastTop.current) > 8) {
            onScrollDir?.(top > lastTop.current && top > 40)
            lastTop.current = top
          }
          setShowTop(top > 900)
        }}
      >
        {!hydrated ? (
          <div className="grid gap-3 pt-0.5 pb-4" role="status" aria-label="Loading properties">
            {Array.from({ length: 4 }, (_, i) => (
              <CardSkeleton key={i} list={mode === "list"} />
            ))}
          </div>
        ) : results.length === 0 ? (
          <EmptyResults />
        ) : (
          <div role="list" aria-label="Properties" className="relative w-full" style={{ height: virtualizer.getTotalSize() }}>
            {items.map((v) => {
              const p = results[v.index]
              if (!p) return null
              const stagger = performance.now() < staggerUntil.current
              return (
                <motion.div
                  key={v.key}
                  role="listitem"
                  data-index={v.index}
                  ref={virtualizer.measureElement}
                  initial={stagger ? { opacity: 0, y: 10 } : false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.32, delay: stagger ? Math.min(v.index, 6) * 0.045 : 0, ease: "easeOut" }}
                  className="absolute left-0 w-full"
                  style={{ top: v.start }}
                >
                  <Item
                    property={p}
                    index={v.index}
                    focused={v.index === focusIndex}
                    onSelect={onSelect}
                    onOpen={onOpen}
                    onKeyDown={onKeyDown}
                    onHover={onHover}
                    eager={v.index < 2}
                  />
                </motion.div>
              )
            })}
          </div>
        )}
      </div>
      <AnimatePresence>
        {showTop && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-4 left-1/2 z-10 -translate-x-1/2"
          >
            <Button
              size="sm"
              variant="outline"
              className="rounded-full bg-card shadow-lg"
              onClick={() => scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" })}
            >
              <ArrowUp />
              Back to top
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
      {favouritesMode && <CompareBar />}
    </div>
  )
}

function PanelFooter({ dashboardHref, buyHref }: { dashboardHref: string; buyHref: string }) {
  return (
    <footer className="flex h-11 shrink-0 items-center gap-2 border-t border-border/60 pr-2 pl-4">
      <a
        href="https://mapcn.dev"
        target="_blank"
        rel="noreferrer"
        className="min-w-0 truncate rounded text-xs text-muted-foreground underline-offset-4 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
      >
        Map powered by <span className="font-medium text-foreground">mapcn</span>
      </a>
      <div className="ml-auto flex shrink-0 gap-1.5">
        <Button asChild variant="outline" size="sm" className="h-7 rounded-full px-3 text-xs">
          <a href={dashboardHref}>Agent Dashboard</a>
        </Button>
        <Button asChild size="sm" className="h-7 rounded-full px-3 text-xs">
          <a href={buyHref}>Buy Now</a>
        </Button>
      </div>
    </footer>
  )
}

function CollapsedRail() {
  const results = useResults()
  const store = useExplorerStore()
  const expand = () => store.getState().set({ panelCollapsed: false })
  return (
    <motion.aside
      initial={{ opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      className={cn(surface, "absolute top-4 bottom-4 left-4 z-30 flex flex-col items-center gap-2 py-3")}
      style={{ width: RAIL_W }}
      aria-label="Listings (collapsed)"
    >
      <LogoMark />
      <Hint label="Expand panel" keys={["["]} side="right">
        <Button variant="ghost" size="icon" className="size-9 rounded-full" aria-label="Expand panel" onClick={expand}>
          <ChevronsRight />
        </Button>
      </Hint>
      <div className="my-1 text-center">
        <AnimatedCount value={results.length} className="text-lg font-semibold" />
        <p className="text-[10px] text-muted-foreground">{results.length === 1 ? "result" : "results"}</p>
      </div>
      <Hint label="Search" keys={["/"]} side="right">
        <Button
          variant="ghost"
          size="icon"
          className="size-9 rounded-full"
          aria-label="Search"
          onClick={() => {
            expand()
            requestAnimationFrame(() => store.getState().set({ focusSearch: Date.now() }))
          }}
        >
          <Search />
        </Button>
      </Hint>
      <FiltersButton />
      <FavouritesToggle />
    </motion.aside>
  )
}

function ResizeHandle() {
  const store = useExplorerStore()
  const width = useExplorer((s) => s.panelWidth)
  const start = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.preventDefault()
    const el = e.currentTarget
    el.setPointerCapture(e.pointerId)
    const x0 = e.clientX
    const w0 = store.getState().panelWidth
    document.body.style.cursor = "col-resize"
    const move = (ev: PointerEvent) =>
      store.getState().set({ panelWidth: Math.round(Math.min(PANEL_MAX, Math.max(PANEL_MIN, w0 + ev.clientX - x0))) })
    const up = () => {
      document.body.style.cursor = ""
      el.removeEventListener("pointermove", move)
      el.removeEventListener("pointerup", up)
    }
    el.addEventListener("pointermove", move)
    el.addEventListener("pointerup", up)
  }
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the listings panel"
      aria-valuemin={PANEL_MIN}
      aria-valuemax={PANEL_MAX}
      aria-valuenow={width}
      tabIndex={0}
      onPointerDown={start}
      onDoubleClick={() => store.getState().set({ panelWidth: PANEL_DEFAULT })}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
        e.preventDefault()
        store.getState().set({ panelWidth: Math.min(PANEL_MAX, Math.max(PANEL_MIN, width + (e.key === "ArrowRight" ? 20 : -20))) })
      }}
      className="group absolute top-8 -right-2 bottom-8 z-10 flex w-4 cursor-col-resize justify-center outline-none"
    >
      <span className="h-full w-0.5 rounded-full transition-colors group-hover:bg-primary/50 group-focus-visible:bg-ring group-active:bg-primary" />
    </div>
  )
}

export function ListingsPanel({ dashboardHref, buyHref }: { dashboardHref: string; buyHref: string }) {
  const collapsed = useExplorer((s) => s.panelCollapsed)
  const width = useExplorer((s) => (s.layout === "tablet" ? 320 : s.panelWidth))
  const resizable = useExplorer((s) => s.layout !== "tablet")
  const set = useExplorer((s) => s.set)
  const [compact, setCompact] = useState(false)
  if (collapsed) return <CollapsedRail />
  return (
    <motion.aside
      initial={{ opacity: 0, x: -24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ type: "spring", stiffness: 320, damping: 32 }}
      className={cn(surface, "absolute top-4 bottom-4 z-30 flex flex-col")}
      style={{ left: INSET, width }}
      aria-label="Listings"
    >
      <PanelHeader onCollapse={() => set({ panelCollapsed: true })} />
      <ResultsToolbar />
      <div className="shrink-0 px-4 pb-2.5">
        <SearchCombobox />
      </div>
      <motion.div
        initial={false}
        animate={{ height: compact ? 0 : "auto", opacity: compact ? 0 : 1 }}
        transition={{ duration: 0.2 }}
        className="shrink-0 overflow-hidden"
      >
        <QuickFilterChips />
        <ActiveFilters />
      </motion.div>
      <ResultsList onScrollDir={setCompact} />
      <PanelFooter dashboardHref={dashboardHref} buyHref={buyHref} />
      {resizable && <ResizeHandle />}
    </motion.aside>
  )
}

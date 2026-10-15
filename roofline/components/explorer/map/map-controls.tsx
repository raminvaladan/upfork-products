"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  Box,
  Check,
  Compass,
  Info,
  Layers,
  LoaderCircle,
  LocateFixed,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  Search,
  X,
} from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Switch } from "@/components/ui/switch"
import type { MapStyleId } from "../types"
import { panelsPadding, PEEK_H, type MapApi } from "../context"
import { useFacet } from "../hooks"
import { propertyTypes, surface, typeMeta } from "../lib/meta"
import { toggleIn } from "../lib/filter"
import { useExplorer, useExplorerStore } from "../store"
import { Hint } from "../parts"
import type { Basemap } from "./basemaps"
import { useMap } from "./map"

type OverlaysProps = {
  api: MapApi
  basemaps: Record<MapStyleId, Basemap>
  theme: "light" | "dark"
  loading: boolean
  supports3d: boolean
  buildings: boolean
  onToggle3d: () => void
  compact: boolean
}

function usePadding() {
  return useExplorer(useShallow((s) => panelsPadding(s)))
}

function useMapWidth() {
  const map = useMap()
  const [width, setWidth] = useState(() => map.getContainer().clientWidth)
  useEffect(() => {
    const onResize = () => setWidth(map.getContainer().clientWidth)
    map.on("resize", onResize)
    return () => {
      map.off("resize", onResize)
    }
  }, [map])
  return width
}

export function MapOverlays(props: OverlaysProps) {
  const pad = usePadding()
  const style = useExplorer((s) => s.mapStyle)
  const room = useMapWidth() - pad.left - pad.right
  return (
    <>
      <TileLoader loading={props.loading} left={pad.left} right={pad.right} />
      <MapControls {...props} />
      <SearchThisArea api={props.api} left={pad.left} right={pad.right} compact={props.compact || room < 420} />
      {!props.compact && <MapLegend left={pad.left} compact={room < 760} />}
      <Attribution basemap={props.basemaps[style]} compact={props.compact} right={pad.right} />
    </>
  )
}

function TileLoader({ loading, left, right }: { loading: boolean; left: number; right: number }) {
  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.4 } }}
          className="pointer-events-none absolute top-0 z-10 h-0.5 overflow-hidden rounded-full"
          style={{ left, right }}
          role="status"
          aria-label="Loading map tiles"
        >
          <div className="rl-shimmer h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-primary to-transparent dark:via-chart-2" />
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function ControlButton({
  label,
  keys,
  onClick,
  children,
  pressed,
  disabled,
}: {
  label: string
  keys?: string[]
  onClick?: () => void
  children: React.ReactNode
  pressed?: boolean
  disabled?: boolean
}) {
  return (
    <Hint label={label} keys={keys} side="left">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={label}
        aria-pressed={pressed}
        disabled={disabled}
        onClick={onClick}
        className={cn(
          "size-10 rounded-none first:rounded-t-2xl last:rounded-b-2xl hover:bg-muted",
          pressed && "bg-primary/10 text-primary dark:bg-chart-2/15 dark:text-chart-1",
        )}
      >
        {children}
      </Button>
    </Hint>
  )
}

function Group({ children }: { children: React.ReactNode }) {
  return (
    <div className={cn(surface, "flex flex-col overflow-hidden rounded-2xl p-0 [&>*+*]:border-t [&>*+*]:border-border/60")}>{children}</div>
  )
}

function MapControls({ api, basemaps, theme, loading, supports3d, buildings, onToggle3d, compact }: OverlaysProps) {
  const map = useMap()
  const [bearing, setBearing] = useState(() => map.getBearing())
  const [pitch, setPitch] = useState(() => map.getPitch())
  const detailOpen = useExplorer((s) => Boolean(s.detailId) && (s.layout === "desktop" || s.layout === "wide"))
  const hidden = useExplorer((s) => s.layout === "mobile" && s.sheetSnap === 1)
  const pad = usePadding()
  useEffect(() => {
    const onRotate = () => {
      setBearing(map.getBearing())
      setPitch(map.getPitch())
    }
    map.on("rotate", onRotate)
    map.on("pitch", onRotate)
    return () => {
      map.off("rotate", onRotate)
      map.off("pitch", onRotate)
    }
  }, [map])
  const tilted = Math.abs(bearing) > 0.5 || pitch > 0.5
  return (
    <div
      className={cn(
        "absolute top-4 z-20 flex flex-col gap-2 transition-[right,opacity] duration-300 ease-out motion-reduce:transition-none",
        hidden && "pointer-events-none opacity-0",
      )}
      aria-hidden={hidden || undefined}
      style={{ right: detailOpen ? pad.right : 16 }}
    >
      <Group>
        <StyleSwitcher basemaps={basemaps} theme={theme} loading={loading} />
      </Group>
      <Group>
        {!compact && (
          <>
            <ControlButton label="Zoom in" keys={["+"]} onClick={api.zoomIn}>
              <Plus />
            </ControlButton>
            <ControlButton label="Zoom out" keys={["−"]} onClick={api.zoomOut}>
              <Minus />
            </ControlButton>
          </>
        )}
        {(!compact || tilted) && (
          <ControlButton label="Reset bearing to north" onClick={api.resetNorth}>
            <Compass className="transition-transform duration-200" style={{ transform: `rotate(${-bearing - 45}deg)` }} />
          </ControlButton>
        )}
        <ControlButton label="Find my location" keys={["L"]} onClick={api.locate}>
          <LocateFixed />
        </ControlButton>
        <ControlButton label="Fit all results" keys={["0"]} onClick={() => api.fitResults()}>
          <Maximize2 />
        </ControlButton>
        {supports3d && !compact && (
          <ControlButton label={buildings ? "Hide 3D buildings" : "Show 3D buildings"} onClick={onToggle3d} pressed={buildings}>
            <Box />
          </ControlButton>
        )}
      </Group>
    </div>
  )
}

function StyleSwitcher({ basemaps, theme, loading }: { basemaps: Record<MapStyleId, Basemap>; theme: "light" | "dark"; loading: boolean }) {
  const current = useExplorer((s) => s.mapStyle)
  const assetBase = useExplorer((s) => s.assetBase)
  const store = useExplorerStore()
  const [open, setOpen] = useState(false)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Hint label="Map style" side="left">
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={`Map style: ${basemaps[current].label}`}
            className="relative size-10 rounded-2xl hover:bg-muted"
          >
            {loading ? <LoaderCircle className="animate-spin text-muted-foreground" /> : <Layers />}
          </Button>
        </PopoverTrigger>
      </Hint>
      <PopoverContent side="left" align="start" sideOffset={10} className={cn(surface, "w-72 rounded-2xl p-2")}>
        <p className="px-2 pt-1 pb-2 text-sm font-semibold">Map style</p>
        <div role="radiogroup" aria-label="Map style" className="grid gap-1">
          {Object.values(basemaps).map((b) => {
            const active = b.id === current
            return (
              <button
                key={b.id}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => {
                  store.getState().set({ mapStyle: b.id })
                  setOpen(false)
                }}
                className={cn(
                  "group flex items-center gap-3 rounded-xl p-1.5 text-left transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                  active && "bg-muted",
                )}
              >
                <span
                  className={cn(
                    "relative h-12 w-[4.5rem] shrink-0 overflow-hidden rounded-lg border bg-muted",
                    active ? "border-primary ring-2 ring-primary/30 dark:border-chart-2" : "border-border",
                  )}
                >
                  <img
                    src={`${assetBase}${b.thumb[theme]}`}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                    onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                  />
                  <MapIcon className="absolute inset-0 m-auto size-4 text-muted-foreground/60 [img+&]:hidden" aria-hidden />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{b.label}</span>
                  <span className="block truncate text-xs text-muted-foreground">{b.description}</span>
                </span>
                {active && <Check className="mr-1 size-4 text-primary dark:text-chart-2" aria-hidden />}
              </button>
            )
          })}
        </div>
      </PopoverContent>
    </Popover>
  )
}

function SearchThisArea({ api, left, right, compact }: { api: MapApi; left: number; right: number; compact: boolean }) {
  const store = useExplorerStore()
  const moved = useExplorer((s) => s.mapMoved)
  const asMove = useExplorer((s) => s.searchAsMove)
  const areaActive = useExplorer((s) => Boolean(s.filters.area))
  const showButton = moved && !asMove
  if (compact && !showButton) return null
  return (
    <div className="pointer-events-none absolute top-4 z-10 flex justify-center px-2" style={{ left, right }}>
      <div className={cn(surface, "pointer-events-auto flex h-11 items-center gap-1 rounded-full p-1 text-sm")}>
        <AnimatePresence initial={false}>
          {showButton && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: "auto", opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <Button
                type="button"
                size="sm"
                className="h-9 rounded-full px-3.5"
                onClick={() => {
                  const bounds = api.visibleBounds()
                  store.getState().setFilters({ area: bounds, city: null, neighbourhood: null })
                  store.getState().set({ mapMoved: false })
                }}
              >
                <Search />
                Search this area
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-full px-3 whitespace-nowrap text-muted-foreground hover:text-foreground">
          <Switch
            checked={asMove}
            onCheckedChange={(on) => {
              store.getState().set({ searchAsMove: on, mapMoved: false })
              if (on) store.getState().setFilters({ area: api.visibleBounds(), city: null, neighbourhood: null })
            }}
          />
          {compact ? "As I move" : "Search as I move the map"}
        </label>
        {areaActive && !asMove && (
          <Hint label="Show results everywhere again">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-9 rounded-full"
              aria-label="Clear the map area"
              onClick={() => store.getState().setFilters({ area: null })}
            >
              <X />
            </Button>
          </Hint>
        )}
      </div>
    </div>
  )
}

function MapLegend({ left, compact }: { left: number; compact: boolean }) {
  const store = useExplorerStore()
  const selected = useExplorer((s) => s.filters.selectedTypes)
  const facet = useFacet("type")
  return (
    <div
      className={cn(
        surface,
        "absolute bottom-4 z-10 flex items-center gap-0.5 rounded-2xl p-1 text-xs transition-[left] duration-300 motion-reduce:transition-none",
      )}
      style={{ left }}
      aria-label="Map legend"
    >
      {propertyTypes.map((t) => {
        const meta = typeMeta[t]
        const active = selected.includes(t)
        const count = facet.filter((p) => p.type === t).length
        return (
          <Hint key={t} label={active ? `Show every type` : `Show only ${meta.plural.toLowerCase()} (click again to add more)`} side="top">
            <button
              type="button"
              aria-pressed={active}
              onClick={() => store.getState().setFilters((f) => ({ selectedTypes: toggleIn(f.selectedTypes, t) }))}
              className={cn(
                "flex h-8 items-center gap-1.5 rounded-xl px-2.5 font-medium transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring",
                active && "bg-muted",
                selected.length > 0 && !active && "text-muted-foreground",
              )}
            >
              <span className={cn("size-2.5 rounded-full", meta.bg, selected.length > 0 && !active && "opacity-40")} />
              <span className={cn(compact && "sr-only")}>{meta.label}</span>
              <span className="font-mono text-muted-foreground tabular-nums">{count}</span>
            </button>
          </Hint>
        )
      })}
      <span className="mx-1 h-5 w-px bg-border" aria-hidden />
      <span className="flex h-8 items-center gap-1.5 px-2 text-muted-foreground" title="Available now">
        <span className="size-2.5 rounded-full border-2 border-white bg-emerald-400 shadow-sm" aria-hidden />
        <span className={cn(compact && "sr-only")}>Available now</span>
      </span>
    </div>
  )
}

function Attribution({ basemap, compact, right }: { basemap: Basemap; compact: boolean; right: number }) {
  const map = useMap()
  const [userOpen, setOpen] = useState(true)
  const [forced, setForced] = useState(false)
  const detailOpen = useExplorer((s) => Boolean(s.detailId) && (s.layout === "desktop" || s.layout === "wide"))
  // Compact whenever space is short; the info button still opens it.
  // On phones the card row (after a marker tap) sits above the sheet: the credits go above it.
  const cards = useExplorer((s) => s.layout === "mobile" && Boolean(s.selectedId))
  const tight = detailOpen || compact
  const open = tight ? forced : userOpen
  useEffect(() => {
    const close = (e: { originalEvent?: unknown }) => e.originalEvent && setOpen(false)
    map.once("dragstart", close)
    return () => {
      map.off("dragstart", close)
    }
  }, [map])
  return (
    <div
      className="absolute z-10 flex max-w-[calc(100%-2rem)] items-center justify-end transition-[right] duration-300 motion-reduce:transition-none"
      style={{ right: detailOpen ? right : 16, bottom: compact ? PEEK_H + (cards ? 136 : 8) : 16 }}
    >
      <div
        className={cn(
          "flex items-center rounded-full border border-border/60 bg-card/90 text-[11px] text-muted-foreground shadow-sm backdrop-blur-xl",
          open ? "gap-1 py-0.5 pr-3 pl-0.5" : "",
        )}
      >
        <button
          type="button"
          onClick={() => (tight ? setForced((o) => !o) : setOpen((o) => !o))}
          aria-expanded={open}
          aria-label={open ? "Hide map credits" : "Show map credits"}
          className="flex size-6 items-center justify-center rounded-full outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Info className="size-3.5" />
        </button>
        {open && (
          <p className="truncate">
            {basemap.credits.map((c, i) => (
              <span key={c.href}>
                {i > 0 && " "}
                <a href={c.href} target="_blank" rel="noreferrer" className="underline-offset-2 hover:text-foreground hover:underline">
                  {c.label}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
    </div>
  )
}

export function MapFailure({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="absolute inset-0 grid place-items-center bg-muted p-6">
      <div className={cn(surface, "max-w-sm p-6 text-center")} role="alert">
        <span className="mx-auto mb-3 flex size-11 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
          <MapIcon className="size-5" />
        </span>
        <p className="font-semibold">The map couldn&apos;t load</p>
        <p className="mt-1 text-sm text-muted-foreground">The listings still work. Check your connection, then try the map again.</p>
        <Button type="button" className="mt-4 rounded-full" onClick={onRetry}>
          Retry
        </Button>
      </div>
    </div>
  )
}

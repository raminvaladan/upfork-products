"use client"

import dynamic from "next/dynamic"
import Link from "next/link"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQueryState } from "nuqs"
import { Drawer } from "vaul"
import {
  Box,
  Columns2,
  Crosshair,
  Eye,
  Layers,
  Maximize,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  RotateCcwClock,
  Siren,
  X,
  Expand,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Slider } from "@/components/ui/slider"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useDb, useNow, simTime } from "@/lib/data/store"
import { useCrumbs } from "@/components/system/page"
import { fleetKpis, vehicleLive } from "@/lib/data/selectors/ops"
import { eventsBetween } from "@/lib/data/selectors/events"
import { useOpenExceptions } from "@/lib/data/hooks"
import { useFormat } from "@/lib/format"
import { useIsDark, useUi } from "@/lib/ui-store"
import { FleetList, type FleetRow } from "./fleet-list"
import { Inspector } from "./inspector"
import type { FleetMapHandle, MapLayers } from "@/components/map/fleet-map"
import { MapLoading } from "@/components/map/fleet-map"
import { vehiclePositions } from "@/lib/map/position"
import { FAMILY_CLASS } from "@/components/system/status-badge"
import { SEVERITY, VEHICLE_STATUS, type VehicleStatus } from "@/lib/domain/status"
import { EXCEPTION_TYPE_LABEL } from "@/lib/data/selectors/exceptions"
import { acknowledgeException, snoozeException } from "@/lib/api"
import { entityHref } from "@/lib/domain/ids"
import { cn } from "@/lib/utils"
import { HOUR, MINUTE } from "@/lib/data/time"
import { useMediaQuery } from "@/lib/use-media"

const FleetMap = dynamic(() => import("@/components/map/fleet-map").then((m) => m.FleetMap), { ssr: false, loading: () => <MapLoading /> })

type Layout = "command" | "split"

export function LiveMapView() {
  useCrumbs([{ label: "Command" }, { label: "Live map" }])
  const db = useDb()
  const now = useNow(1000)
  const f = useFormat()
  const dark = useIsDark()
  const mapPref = useUi((s) => s.map)
  const reduceMotion = useUi((s) => s.reduceMotion)
  const dir = useUi((s) => s.dir)
  const [selected, setSelected] = useQueryState("v", { history: "replace", shallow: true })
  const [hovered, setHovered] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<VehicleStatus | null>(null)
  const [layout, setLayout] = useState<Layout>("command")
  const [panelOpen, setPanelOpen] = useState(true)
  const [tab, setTab] = useState<"fleet" | "alerts">("fleet")
  const [follow, setFollow] = useState(false)
  const [layers, setLayers] = useState<MapLayers>({ routes: true, stops: true, geofences: true, congestion: true, heat: false })
  const [replay, setReplay] = useState<number | null>(null)
  const [replayPlaying, setReplayPlaying] = useState(false)
  const [replaySpeed, setReplaySpeed] = useState(60)
  const mapRef = useRef<FleetMapHandle>(null)
  const isMobile = useMediaQuery("(max-width: 767px)")
  const t = replay ?? now
  const theme = mapPref === "auto" ? (dark ? "dark" : "light") : mapPref

  const rows: FleetRow[] = useMemo(() => db.vehicles.map((v) => ({ v, live: vehicleLive(db, v, t) })), [db, t])
  const kpis = useMemo(() => fleetKpis(db, t), [db, t])
  const exceptions = useOpenExceptions()
  const visible = useMemo(() => (statusFilter ? new Set(rows.filter((r) => r.live.status === statusFilter).map((r) => r.v.id)) : null), [rows, statusFilter])

  const select = useCallback(
    (id: string | null) => {
      setSelected(id)
      if (!id) setFollow(false)
    },
    [setSelected],
  )

  // Replay clock.
  useEffect(() => {
    if (replay === null || !replayPlaying) return
    const id = setInterval(() => {
      setReplay((r) => {
        if (r === null) return r
        const next = r + replaySpeed * 250
        if (next >= simTime()) {
          setReplayPlaying(false)
          return null
        }
        return next
      })
    }, 250)
    return () => clearInterval(id)
  }, [replay, replayPlaying, replaySpeed])

  const panelW = 360
  const inspectorW = 380
  const padding = useMemo(
    () =>
      isMobile
        ? { top: 70, right: 20, bottom: 220, left: 20 }
        : {
            top: 90,
            bottom: 90,
            left: layout === "command" && panelOpen ? panelW + 40 : 40,
            right: selected ? inspectorW + 40 : 40,
          },
    [isMobile, layout, panelOpen, selected],
  )
  const pos = useMemo(() => (selected ? vehiclePositions(db, t).get(selected) : undefined), [db, t, selected])

  const kpiChips = (
    <div className="-mx-1 flex gap-2 overflow-x-auto px-1 [scrollbar-width:none] [&>*]:shrink-0">
      {(
        [
          ["Active", kpis.active, null, "neutral"],
          ["On route", kpis.onRoute, "on_route", "info"],
          ["Delayed", kpis.delayed, "delayed", "warning"],
          ["Alerts", exceptions.length, "alerts", "critical"],
        ] as const
      ).map(([label, value, key, fam]) => {
        const active = key === "alerts" ? tab === "alerts" && panelOpen : key ? statusFilter === key : false
        return (
          <button
            key={label}
            type="button"
            aria-pressed={active}
            onClick={() => {
              if (key === "alerts") {
                setTab("alerts")
                setPanelOpen(true)
              } else if (key) {
                setStatusFilter(statusFilter === key ? null : (key as VehicleStatus))
                setTab("fleet")
                setPanelOpen(true)
              } else setStatusFilter(null)
            }}
            className={cn(
              "glass flex min-w-[96px] shrink-0 flex-col rounded-[12px] border px-3 py-2 text-start shadow-float transition-colors hover:border-border-strong",
              active && "border-signal-ink ring-1 ring-signal-ink",
            )}
          >
            <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
              <span className={cn("size-1.5 rounded-full", FAMILY_CLASS[fam].dot)} />
              {label}
            </span>
            <span className={cn("num text-[20px] leading-6 font-semibold", fam === "warning" && value > 0 && "text-warning-fg", fam === "critical" && value > 0 && "text-critical-fg")}>{value}</span>
          </button>
        )
      })}
    </div>
  )

  const panelBody = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 px-3 pt-3 pb-2">
        <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
          <TabsList>
            <TabsTrigger value="fleet">
              Fleet <span className="num ms-1 text-muted-foreground">{rows.length}</span>
            </TabsTrigger>
            <TabsTrigger value="alerts">
              Alerts <span className="num ms-1 text-critical-fg">{exceptions.length}</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>
        {!isMobile && layout === "command" && (
          <Button variant="ghost" size="icon-sm" onClick={() => setPanelOpen(false)} aria-label="Collapse panel">
            <PanelLeftClose className="rtl:-scale-x-100" />
          </Button>
        )}
      </div>
      {tab === "fleet" ? (
        <FleetList rows={rows} now={t} selected={selected} onSelect={(id) => select(id)} onHover={setHovered} statusFilter={statusFilter} setStatusFilter={setStatusFilter} />
      ) : (
        <AlertsRail onFocus={(x) => (x.lngLat ? mapRef.current?.focus(x.lngLat, 13) : undefined)} />
      )}
    </div>
  )

  const inspector = selected ? <Inspector db={db} id={selected} now={t} pos={pos} follow={follow} setFollow={setFollow} onClose={() => select(null)} replay={replay !== null} /> : null

  return (
    <div className="relative flex h-full min-h-0">
      {layout === "split" && !isMobile && <aside className="flex w-[380px] shrink-0 flex-col border-e bg-surface">{panelBody}</aside>}
      <div className="relative min-w-0 flex-1">
        <FleetMap
          ref={mapRef}
          className="absolute inset-0"
          db={db}
          theme={theme}
          selected={selected}
          hovered={hovered}
          visible={visible}
          onSelect={select}
          follow={follow}
          replayAt={replay}
          layers={layers}
          padding={padding}
          reducedMotion={reduceMotion}
        />

        {/* KPI chips */}
        {/* Chips stop short of the map controls and the inspector, scrolling sideways when there isn't room. */}
        {!isMobile && <div className={cn("pointer-events-auto absolute top-4 z-10", layout === "command" && panelOpen ? "start-[392px]" : "start-4", selected ? "end-[412px]" : "end-16")}>{kpiChips}</div>}
        {isMobile && <div className="absolute inset-x-3 top-3 z-10">{kpiChips}</div>}

        {/* Floating fleet panel (Command layout) */}
        {!isMobile && layout === "command" && panelOpen && (
          <aside className="glass absolute start-4 top-4 bottom-4 z-10 flex w-[360px] flex-col overflow-hidden rounded-[16px] border shadow-float fade-up">{panelBody}</aside>
        )}
        {!isMobile && layout === "command" && !panelOpen && (
          <Button variant="outline" size="sm" className="glass absolute start-4 top-[88px] z-10 shadow-float" onClick={() => setPanelOpen(true)}>
            <PanelLeftOpen className="rtl:-scale-x-100" /> Fleet
          </Button>
        )}

        {/* Inspector */}
        {!isMobile && selected && (
          <aside key={selected} className="glass absolute end-4 top-4 bottom-4 z-10 flex w-[380px] flex-col overflow-hidden rounded-[16px] border shadow-float fade-up" aria-label={`${selected} details`}>
            {inspector}
          </aside>
        )}

        {/* Map controls */}
        <MapControls
          className={cn("absolute z-10", isMobile ? "end-3 top-24" : cn("top-1/2 -translate-y-1/2", selected ? "end-[412px]" : "end-4"))}
          layers={layers}
          setLayers={setLayers}
          layout={layout}
          setLayout={setLayout}
          mapRef={mapRef}
          isMobile={isMobile}
        />

        {/* Legend + ticker + replay */}
        {!isMobile && (
          <div className={cn("pointer-events-none absolute bottom-4 z-10 flex flex-col gap-2", layout === "command" && panelOpen ? "start-[392px]" : "start-4", selected ? "end-[412px]" : "end-4")}>
            <div className="flex items-end justify-between gap-3">
              {selected ? <span /> : <Legend />}
              <ReplayBar replay={replay} setReplay={setReplay} playing={replayPlaying} setPlaying={setReplayPlaying} speed={replaySpeed} setSpeed={setReplaySpeed} now={now} />
            </div>
            <Ticker now={now} replay={replay} onFocus={(id) => select(id)} />
          </div>
        )}
        {replay !== null && (
          <div className="absolute start-1/2 top-4 z-20 -translate-x-1/2 rounded-full bg-planned-line px-3 py-1 text-[12px] font-semibold text-white shadow-float">
            Replay · <span className="num">{f.time(replay)}</span>
          </div>
        )}
      </div>

      {/* Phone: fleet as a bottom sheet with snap points; inspector as a full sheet */}
      {isMobile && (
        <>
          <Drawer.Root open modal={false} snapPoints={[0.22, 0.5, 0.92]} activeSnapPoint={undefined} dismissible={false}>
            <Drawer.Portal>
              <Drawer.Content className="fixed inset-x-0 bottom-0 z-30 flex h-[94dvh] flex-col rounded-t-[18px] border bg-surface shadow-float outline-none" dir={dir}>
                <Drawer.Title className="sr-only">Fleet</Drawer.Title>
                <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-border-strong" />
                {panelBody}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
          <Drawer.Root open={!!selected} onOpenChange={(o) => !o && select(null)}>
            <Drawer.Portal>
              <Drawer.Overlay className="fixed inset-0 z-40 bg-black/30" />
              <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col rounded-t-[18px] border bg-surface outline-none" dir={dir}>
                <Drawer.Title className="sr-only">{selected} details</Drawer.Title>
                <div className="mx-auto mt-2 h-1.5 w-10 shrink-0 rounded-full bg-border-strong" />
                {inspector}
              </Drawer.Content>
            </Drawer.Portal>
          </Drawer.Root>
        </>
      )}
    </div>
  )
}

function MapControls({ className, layers, setLayers, layout, setLayout, mapRef, isMobile }: { className?: string; layers: MapLayers; setLayers: (l: MapLayers) => void; layout: Layout; setLayout: (l: Layout) => void; mapRef: React.RefObject<FleetMapHandle | null>; isMobile: boolean }) {
  const [pitched, setPitched] = useState(false)
  const btn = "glass size-9 rounded-[10px] border shadow-float"
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <div className="flex flex-col overflow-hidden rounded-[12px] border shadow-float">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="glass size-9 rounded-none" onClick={() => mapRef.current?.zoomIn()} aria-label="Zoom in">
              <Plus />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Zoom in (+)</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className="glass size-9 rounded-none border-t" onClick={() => mapRef.current?.zoomOut()} aria-label="Zoom out">
              <Minus />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Zoom out (−)</TooltipContent>
        </Tooltip>
      </div>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className={btn} onClick={() => mapRef.current?.fitFleet()} aria-label="Fit the fleet">
            <Crosshair />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left">Fit the fleet (F)</TooltipContent>
      </Tooltip>
      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger asChild>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className={btn} aria-label="Map layers">
                <Layers />
              </Button>
            </DropdownMenuTrigger>
          </TooltipTrigger>
          <TooltipContent side="left">Layers</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="micro text-faint-foreground">Layers</DropdownMenuLabel>
          {(
            [
              ["routes", "Routes"],
              ["stops", "Stops"],
              ["geofences", "Warehouse geofences"],
              ["congestion", "Congestion"],
              ["heat", "Delivery density (28 days)"],
            ] as Array<[keyof MapLayers, string]>
          ).map(([k, label]) => (
            <DropdownMenuCheckboxItem key={k} checked={layers[k]} onSelect={(e) => e.preventDefault()} onCheckedChange={(c) => setLayers({ ...layers, [k]: c === true })}>
              {label}
            </DropdownMenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="ghost" size="icon" className={cn(btn, pitched && "border-signal-ink")} onClick={() => setPitched(mapRef.current?.togglePitch() ?? false)} aria-pressed={pitched} aria-label="Toggle 3D tilt">
            <Box />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left">{pitched ? "Flat 2D" : "Tilt 3D"}</TooltipContent>
      </Tooltip>
      {!isMobile && (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon" className={btn} onClick={() => setLayout(layout === "command" ? "split" : "command")} aria-label={layout === "command" ? "Split layout" : "Command layout"}>
              {layout === "command" ? <Columns2 /> : <Expand />}
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">{layout === "command" ? "Split layout" : "Command layout (full-bleed)"}</TooltipContent>
        </Tooltip>
      )}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className={btn}
            onClick={() => {
              const el = document.getElementById("main")
              if (document.fullscreenElement) document.exitFullscreen()
              else el?.requestFullscreen?.()
            }}
            aria-label="Fullscreen"
          >
            <Maximize />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="left">Fullscreen</TooltipContent>
      </Tooltip>
    </div>
  )
}

function Legend() {
  const items: Array<[VehicleStatus, string]> = [
    ["on_route", "On route"],
    ["delayed", "Delayed"],
    ["loading", "Loading"],
    ["idle", "Idle / completed"],
    ["blocked", "Blocked / out"],
  ]
  return (
    <div className="glass pointer-events-auto hidden rounded-[12px] border px-3 py-2 shadow-float xl:block">
      <ul className="flex items-center gap-3 whitespace-nowrap text-[11.5px] text-muted-foreground">
        {items.map(([s, label]) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className={cn("size-2.5 rounded-full ring-2 ring-surface", FAMILY_CLASS[VEHICLE_STATUS[s].family].dot)} />
            {label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <svg width="22" height="6" aria-hidden>
            <line x1="0" y1="3" x2="22" y2="3" stroke="var(--info-line)" strokeWidth="2.5" />
          </svg>
          Driven
        </li>
        <li className="flex items-center gap-1.5">
          <svg width="22" height="6" aria-hidden>
            <line x1="0" y1="3" x2="22" y2="3" stroke="var(--info-line)" strokeWidth="2.5" strokeDasharray="4 3" />
          </svg>
          Ahead
        </li>
      </ul>
    </div>
  )
}

function ReplayBar({ replay, setReplay, playing, setPlaying, speed, setSpeed, now }: { replay: number | null; setReplay: (t: number | null) => void; playing: boolean; setPlaying: (p: boolean) => void; speed: number; setSpeed: (s: number) => void; now: number }) {
  const f = useFormat()
  const from = now - 4 * HOUR
  if (replay === null)
    return (
      <Button
        variant="outline"
        size="sm"
        className="glass pointer-events-auto shadow-float"
        onClick={() => {
          setReplay(from)
          setPlaying(true)
        }}
      >
        <RotateCcwClock /> Replay last 4 h
      </Button>
    )
  return (
    <div className="glass pointer-events-auto flex w-[min(520px,100%)] items-center gap-3 rounded-[12px] border px-3 py-2 shadow-float">
      <Button variant="ghost" size="icon-sm" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause replay" : "Play replay"}>
        {playing ? <Pause /> : <Play />}
      </Button>
      <span className="num w-16 text-[12px]">{f.time(replay)}</span>
      <Slider
        value={[replay]}
        min={from}
        max={now}
        step={MINUTE}
        onValueChange={([v]) => {
          setPlaying(false)
          setReplay(v)
        }}
        aria-label="Replay time"
        className="flex-1"
      />
      <Select value={String(speed)} onValueChange={(v) => setSpeed(Number(v))}>
        <SelectTrigger size="sm" aria-label="Replay speed" className="num h-7 w-[76px] text-[12px]">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {[30, 60, 240].map((s) => (
            <SelectItem key={s} value={String(s)} className="num">
              {s}×
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="ghost" size="icon-sm" onClick={() => setReplay(null)} aria-label="Exit replay">
        <X />
      </Button>
    </div>
  )
}

function Ticker({ now, replay, onFocus }: { now: number; replay: number | null; onFocus: (vehicle: string) => void }) {
  const db = useDb()
  const f = useFormat()
  const t = replay ?? now
  const events = useMemo(() => eventsBetween(db, t - 45 * MINUTE, t).slice(0, 8), [db, t])
  if (!events.length) return null
  return (
    <div className="glass pointer-events-auto flex h-10 items-center gap-3 overflow-hidden rounded-[12px] border px-3 shadow-float" aria-label="Latest events">
      <span className="micro flex shrink-0 items-center gap-1.5 text-faint-foreground">
        <span className="size-1.5 rounded-full bg-signal motion-safe:animate-pulse" /> Live
      </span>
      <ul className="flex min-w-0 items-center gap-5 overflow-hidden">
        {events.map((e) => (
          <li key={e.id} className="fade-up flex shrink-0 items-center gap-2 text-[12.5px]">
            <span className={cn("size-2 rounded-full", FAMILY_CLASS[e.family].dot)} />
            <button type="button" className="font-medium hover:underline" onClick={() => e.vehicle && onFocus(e.vehicle)}>
              {e.title}
            </button>
            <span className="num text-faint-foreground">{f.time(e.at)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function AlertsRail({ onFocus }: { onFocus: (x: { lngLat: [number, number] | null }) => void }) {
  const list = useOpenExceptions()
  const now = useNow(15_000)
  const f = useFormat()
  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-3 pb-3">
      {list.length === 0 && <p className="py-10 text-center text-[13px] text-muted-foreground">No open alerts.</p>}
      {list.map((x) => {
        const fam = SEVERITY[x.severity].family
        return (
          <article key={x.id} className={cn("rounded-[12px] border bg-surface p-3", x.severity === "critical" && "border-critical-line/35")}>
            <div className="flex items-center justify-between gap-2">
              <span className={cn("micro flex items-center gap-1.5", FAMILY_CLASS[fam].text)}>
                <Siren className="size-3" /> {EXCEPTION_TYPE_LABEL[x.type]}
              </span>
              <span className="num text-[11.5px] text-faint-foreground">{f.relative(x.at, now)}</span>
            </div>
            <button type="button" onClick={() => onFocus(x)} className="mt-1 block text-start text-[13px] leading-snug font-semibold hover:underline">
              {x.title}
            </button>
            <p className="mt-0.5 line-clamp-2 text-[12px] text-muted-foreground">{x.detail}</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {x.state === "open" ? (
                <Button size="xs" variant="outline" onClick={() => acknowledgeException(x.id)}>
                  Acknowledge
                </Button>
              ) : (
                <span className="flex h-6 items-center gap-1 text-[12px] text-info-fg">
                  <Eye className="size-3.5" /> Acknowledged
                </span>
              )}
              <Button size="xs" variant="ghost" onClick={() => snoozeException(x.id, 1)}>
                Snooze 1 h
              </Button>
              <Button size="xs" variant="ghost" asChild>
                <Link href={x.entity ? entityHref(x.entity.type, x.entity.id) : "/exceptions"}>Open</Link>
              </Button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

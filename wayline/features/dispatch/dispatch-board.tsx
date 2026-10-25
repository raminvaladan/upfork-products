"use client"

import Link from "next/link"
import { useMemo, useRef, useState } from "react"
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core"
import { ArrowRightLeft, Check, Coffee, GripVertical, Monitor, ZoomIn, ZoomOut } from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FAMILY_CLASS, StatusBadge } from "@/components/system/status-badge"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { EntityLink } from "@/components/system/entity"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, orderWeight, routeLive, vehicleLive, type RouteLive } from "@/lib/data/selectors/ops"
import { VEHICLE_STATUS, ROUTE_STATUS, type Family } from "@/lib/domain/status"
import { WAREHOUSE_SITES, SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { atLocal, dayStart, MINUTE, HOUR } from "@/lib/data/time"
import { breakStopIndex, BREAK_MIN } from "@/lib/data/sim/timeline"
import { schedule } from "@/lib/optimize/optimize"
import { nextId, saveRoute, write, activity, now as apiNow } from "@/lib/api"
import { useSettings, useCan } from "@/lib/settings"
import { useMediaQuery } from "@/lib/use-media"
import { cn } from "@/lib/utils"
import type { Order, Route, Vehicle } from "@/lib/domain/types"

const START_H = 6
const END_H = 22

type Zoom = "day" | "half"

export function DispatchBoard() {
  useCrumbs([{ label: "Command" }, { label: "Dispatch board" }])
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const canWrite = useCan("Routes", "write")
  const isMobile = useMediaQuery("(max-width: 767px)")
  const [zoom, setZoom] = useState<Zoom>("day")
  const [drag, setDrag] = useState<{ kind: "route"; id: string } | { kind: "order"; id: string } | null>(null)
  const [confirm, setConfirm] = useState<{ route: Route; to: Vehicle } | null>(null)
  const ix = ix_(db, now)
  const today = dayStart(now, db.tz)
  const t0 = atLocal(today, START_H * 60, db.tz)
  const t1 = atLocal(today, END_H * 60, db.tz)
  const pxPerHour = zoom === "day" ? 72 : 150
  const width = (END_H - START_H) * pxPerHour
  const x = (t: number) => Math.max(0, Math.min(width, ((t - t0) / (t1 - t0)) * width))
  const scroller = useRef<HTMLDivElement>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))

  const rows = useMemo(() => {
    return WAREHOUSE_SITES.map((w) => ({
      wh: w,
      vehicles: db.vehicles
        .filter((v) => v.home === w.code)
        .map((v) => ({ v, live: vehicleLive(db, v, now), routes: (ix.routesByVehicle.get(v.id) ?? []).filter((r) => r.date === today && r.status !== "cancelled").map((r) => routeLive(db, r, now)) })),
    }))
  }, [db, now, ix, today])
  const unassigned = useMemo(() => {
    const onRoute = new Set<string>()
    for (const r of db.routes) if (r.date >= today) for (const s of r.stops) onRoute.add(s.order)
    return db.orders.filter((o) => (o.status === "ready" || o.status === "confirmed") && !onRoute.has(o.id) && o.windowTo > now && o.windowFrom < today + 36 * HOUR).sort((a, b) => a.windowFrom - b.windowFrom)
  }, [db, today, now])

  const canMove = (r: Route, to: Vehicle): string | null => {
    const rl = routeLive(db, r, now)
    if (rl.departed) return `${r.id} has already left — re-sequence or reassign stops from the Live map instead.`
    const l = vehicleLive(db, to, now)
    if (l.status === "blocked") return `${to.id} is blocked: ${l.reason}.`
    if (l.status === "out_of_service" || l.status === "maintenance") return `${to.id} is ${VEHICLE_STATUS[l.status].label.toLowerCase()}.`
    const load = r.stops.reduce((a, s) => a + orderWeight(ix.order.get(s.order)!), 0)
    if (load > to.capacityKg) return `${to.id} carries ${f.weight(to.capacityKg)}; this route needs ${f.weight(load)}.`
    if ((to.type === "bike") !== (ix.vehicle.get(r.vehicle)!.type === "bike")) return "Bike routes and van/truck routes aren't interchangeable."
    const clash = (ix.routesByVehicle.get(to.id) ?? []).find((o) => o.id !== r.id && o.date === today && o.status !== "cancelled" && o.departAt < r.endAt && o.endAt > r.departAt)
    if (clash) return `${to.id} is already on ${clash.id} from ${f.time(clash.departAt)} to ${f.time(clash.endAt)}.`
    return null
  }

  const moveRoute = (r: Route, to: Vehicle) =>
    write([{ t: "route.update", at: apiNow(), id: r.id, patch: { vehicle: to.id } }, activity("routes", "reassigned", { type: "route", id: r.id }, `Moved ${r.id} from ${r.vehicle} to ${to.id}`, [{ field: "Vehicle", from: r.vehicle, to: to.id }])], { success: `${r.id} moved to ${to.id}`, undo: true })

  const addOrder = async (o: Order, v: Vehicle) => {
    const l = vehicleLive(db, v, now)
    if (l.status === "blocked" || l.status === "out_of_service" || l.status === "maintenance") return toast.error(`Can't add to ${v.id}`, { description: l.reason })
    const open = (ix.routesByVehicle.get(v.id) ?? []).find((r) => r.date === today && (r.status === "planned" || r.status === "ready" || r.status === "draft"))
    const depot = WAREHOUSE_BY_CODE.get(v.home)!.lngLat
    if (open) {
      const orders = [...open.stops.map((s) => ix.order.get(s.order)!), o]
      const sc = schedule({ depot, departAt: open.departAt, capacityKg: v.capacityKg, returnToBase: true, stops: orders.map((x) => ({ id: x.id, lngLat: SITE_BY_ID.get(x.site)!.lngLat, windowFrom: x.windowFrom, windowTo: x.windowTo, serviceMin: 15, kg: orderWeight(x) })) }, orders.map((x) => x.id))
      await saveRoute({ ...open, stops: orders.map((x, i) => ({ shipment: open.stops[i]?.shipment ?? "", order: x.id, site: x.site, windowFrom: x.windowFrom, windowTo: x.windowTo, serviceMin: 15, plannedAt: Math.round(sc.arrivals[i]), outcome: null, doneAt: null })), endAt: Math.round(sc.endAt), distanceM: Math.round(sc.meters) }, false, false)
      return
    }
    const busyUntil = Math.max(now + 30 * MINUTE, ...(ix.routesByVehicle.get(v.id) ?? []).filter((r) => r.date === today).map((r) => r.endAt + 15 * MINUTE))
    const departAt = Math.ceil(busyUntil / (15 * MINUTE)) * 15 * MINUTE
    const sc = schedule({ depot, departAt, capacityKg: v.capacityKg, returnToBase: true, stops: [{ id: o.id, lngLat: SITE_BY_ID.get(o.site)!.lngLat, windowFrom: o.windowFrom, windowTo: o.windowTo, serviceMin: 15, kg: orderWeight(o) }] }, [o.id])
    const y = new Date(today).getFullYear()
    const id = nextId(`${useSettings.getState().numbering.route}-${y}-`, db.routes.map((r) => r.id), 9001)
    const driver = db.drivers.find((d) => d.home === v.home && !(ix.routesByDriver.get(d.id) ?? []).some((r) => r.date === today && r.endAt > departAt))
    await saveRoute({ id, date: today, warehouse: v.home, vehicle: v.id, driver: driver?.id ?? db.drivers[0].id, status: "planned", stops: [{ shipment: "", order: o.id, site: o.site, windowFrom: o.windowFrom, windowTo: o.windowTo, serviceMin: 15, plannedAt: Math.round(sc.arrivals[0]), outcome: null, doneAt: null }], departAt, endAt: Math.round(sc.endAt), returnToBase: true, geometry: null, distanceM: Math.round(sc.meters), createdBy: useSettings.getState().userId, createdAt: now, breakAfterMin: null, delays: [], notes: "Created from the dispatch board" }, true, false)
  }

  const onStart = (e: DragStartEvent) => {
    const [kind, id] = String(e.active.id).split(":")
    setDrag({ kind: kind as "route" | "order", id })
  }
  const onEnd = (e: DragEndEvent) => {
    const d = drag
    setDrag(null)
    if (!d || !e.over) return
    const to = ix.vehicle.get(String(e.over.id))
    if (!to) return
    if (d.kind === "route") {
      const r = ix.route.get(d.id)!
      if (r.vehicle === to.id) return
      const err = canMove(r, to)
      if (err) return toast.error("Can't move the route there", { description: err })
      setConfirm({ route: r, to })
    } else {
      const o = ix.order.get(d.id)!
      addOrder(o, to)
    }
  }

  if (isMobile)
    return (
      <Page>
        <PageHeader title="Dispatch board" description="Every vehicle's day on one timeline." />
        <div className="flex items-start gap-3 rounded-[var(--radius)] border bg-surface p-4 text-[13px]">
          <Monitor className="mt-0.5 size-5 text-muted-foreground" />
          <p>The board is best on a larger screen. Here&apos;s today&apos;s list instead.</p>
        </div>
        <ul className="divide-y rounded-[var(--radius)] border bg-surface">
          {rows.flatMap((g) => g.vehicles.flatMap(({ v, routes }) => routes.map((rl) => ({ v, rl })))).map(({ v, rl }) => (
            <li key={rl.route.id} className="flex items-center gap-3 px-4 py-3">
              <VehicleGlyph type={v.type} />
              <div className="min-w-0 flex-1">
                <EntityLink type="route" id={rl.route.id} />
                <p className="num text-[12px] text-muted-foreground">
                  {v.id} · {f.time(rl.route.departAt)}–{f.time(rl.endEta)}
                </p>
              </div>
              <StatusBadge vocab="route" status={rl.status} />
            </li>
          ))}
        </ul>
      </Page>
    )

  const ticks = Array.from({ length: END_H - START_H + 1 }, (_, i) => START_H + i)
  const nowX = x(now)

  return (
    <Page className="min-h-0">
      <PageHeader
        title="Dispatch board"
        description="Drag a route to another vehicle, or drag an order onto a vehicle to plan it. Bars run from departure to return."
        actions={
          <div className="flex items-center gap-1 rounded-[10px] border bg-surface p-0.5" role="radiogroup" aria-label="Zoom">
            <Button variant={zoom === "day" ? "secondary" : "ghost"} size="sm" onClick={() => setZoom("day")} aria-pressed={zoom === "day"}>
              <ZoomOut /> Day
            </Button>
            <Button
              variant={zoom === "half" ? "secondary" : "ghost"}
              size="sm"
              onClick={() => {
                setZoom("half")
                setTimeout(() => scroller.current?.scrollTo({ left: Math.max(0, ((now - t0) / (t1 - t0)) * (END_H - START_H) * 150 - 300), behavior: "smooth" }), 50)
              }}
              aria-pressed={zoom === "half"}
            >
              <ZoomIn /> Half day
            </Button>
          </div>
        }
      />
      <DndContext sensors={sensors} onDragStart={onStart} onDragEnd={onEnd} onDragCancel={() => setDrag(null)}>
        <div className="grid min-h-0 gap-4 xl:grid-cols-[260px_minmax(0,1fr)]">
          <aside className="flex max-h-[calc(100dvh-220px)] flex-col rounded-[var(--radius)] border bg-surface shadow-card" aria-label="Unassigned orders">
            <header className="flex items-center justify-between border-b px-3 py-2.5">
              <h2 className="text-[13.5px] font-semibold">Unassigned</h2>
              <span className="num text-[12px] text-muted-foreground">{unassigned.length}</span>
            </header>
            <ul className="min-h-0 flex-1 space-y-1.5 overflow-y-auto p-2">
              {unassigned.length === 0 && <li className="p-4 text-center text-[12.5px] text-muted-foreground">Every ready order is planned.</li>}
              {unassigned.slice(0, 60).map((o) => (
                <OrderChip key={o.id} o={o} disabled={!canWrite} />
              ))}
            </ul>
          </aside>
          <section className="min-w-0 rounded-[var(--radius)] border bg-surface shadow-card" aria-label="Timeline">
            <div ref={scroller} className="max-h-[calc(100dvh-220px)] overflow-auto">
              <div style={{ width: width + 200 }} className="relative">
                {/* Hour header */}
                <div className="sticky top-0 z-[3] flex border-b bg-surface-sunken">
                  <div className="sticky start-0 z-[4] w-[200px] shrink-0 border-e bg-surface-sunken px-3 py-2 text-[12px] font-medium text-muted-foreground">Vehicle</div>
                  <div className="relative h-9" style={{ width }}>
                    {ticks.map((h, i) => (
                      <span
                        key={h}
                        className={cn("num absolute top-2.5 text-[11px] text-muted-foreground", i === 0 ? "ps-1.5" : i === ticks.length - 1 ? "-translate-x-full pe-1.5 rtl:translate-x-full" : "-translate-x-1/2 rtl:translate-x-1/2")}
                        style={{ insetInlineStart: x(atLocal(today, h * 60, db.tz)) }}
                      >
                        {f.time(atLocal(today, h * 60, db.tz)).replace(":00", "")}
                      </span>
                    ))}
                  </div>
                </div>
                {rows.map((g) => (
                  <div key={g.wh.code}>
                    <div className="sticky start-0 z-[2] flex items-center gap-2 border-b bg-surface px-3 py-1.5" style={{ width: 200 }}>
                      <span className="micro text-faint-foreground">{g.wh.name}</span>
                    </div>
                    {g.vehicles.map(({ v, live, routes }) => (
                      <VehicleRow key={v.id} v={v} status={live.status} routes={routes} width={width} x={x} nowX={nowX} draggingRoute={drag?.kind === "route" ? ix.route.get(drag.id) ?? null : null} canMove={canMove} onMove={(r, to) => setConfirm({ route: r, to })} canWrite={canWrite} vehicles={db.vehicles} />
                    ))}
                  </div>
                ))}
                {/* Now line */}
                <div aria-hidden className="pointer-events-none absolute top-0 bottom-0 z-[1] w-0.5 bg-signal-ink" style={{ insetInlineStart: 200 + nowX }}>
                  <span className="num absolute -top-0 -translate-x-1/2 rounded-b bg-signal-ink px-1 text-[10px] font-semibold text-background">now</span>
                </div>
              </div>
            </div>
            <footer className="flex flex-wrap items-center gap-4 border-t px-4 py-2 text-[11.5px] text-muted-foreground">
              {(["info", "planned", "success", "warning"] as Family[]).map((fam) => (
                <span key={fam} className="flex items-center gap-1.5">
                  <span className={cn("h-2.5 w-5 rounded-sm", FAMILY_CLASS[fam].dot)} /> {fam === "info" ? "Dispatched" : fam === "planned" ? "Planned / ready" : fam === "success" ? "Completed" : "Running late"}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-5 rounded-sm" style={{ background: "repeating-linear-gradient(135deg, var(--critical-line) 0 3px, transparent 3px 6px)" }} /> Window at risk
              </span>
              <span className="flex items-center gap-1.5">
                <Coffee className="size-3" /> Break
              </span>
            </footer>
          </section>
        </div>
        <DragOverlay>{drag?.kind === "order" ? <OrderChip o={ix.order.get(drag.id)!} overlay /> : drag?.kind === "route" ? <div className="num rounded-md bg-foreground px-2 py-1 text-[12px] font-semibold text-background shadow-float">{drag.id}</div> : null}</DragOverlay>
      </DndContext>

      <Dialog open={!!confirm} onOpenChange={(o) => !o && setConfirm(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Move {confirm?.route.id}?</DialogTitle>
            <DialogDescription>Checks passed: the vehicle is available, compliant and big enough.</DialogDescription>
          </DialogHeader>
          {confirm && (
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-[12px] border p-3 text-[13px]">
              <div>
                <p className="micro text-faint-foreground">From</p>
                <p className="num font-semibold">{confirm.route.vehicle}</p>
                <p className="text-[12px] text-muted-foreground">{ix.vehicle.get(confirm.route.vehicle)?.model}</p>
              </div>
              <ArrowRightLeft className="size-4 text-muted-foreground" />
              <div>
                <p className="micro text-faint-foreground">To</p>
                <p className="num font-semibold">{confirm.to.id}</p>
                <p className="text-[12px] text-muted-foreground">{confirm.to.model}</p>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(null)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                moveRoute(confirm!.route, confirm!.to)
                setConfirm(null)
              }}
            >
              <Check /> Move route
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Page>
  )
}

function OrderChip({ o, disabled, overlay }: { o: Order; disabled?: boolean; overlay?: boolean }) {
  const f = useFormat()
  const db = useDb()
  const now = useNow(60_000)
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: `order:${o.id}`, disabled })
  return (
    <li ref={overlay ? undefined : setNodeRef} {...(overlay ? {} : listeners)} {...(overlay ? {} : attributes)} className={cn("list-none touch-none rounded-[10px] border bg-surface px-2.5 py-2 text-[12px] outline-none focus-visible:ring-2 focus-visible:ring-signal-ink", isDragging && "opacity-30", overlay && "w-56 rotate-2 shadow-float")} aria-roledescription="Draggable order">
      <div className="flex items-center gap-1.5">
        <GripVertical className="size-3.5 text-faint-foreground" />
        <span className="num font-semibold">{o.id}</span>
        <span className="num ms-auto text-muted-foreground">{f.weight(orderWeight(o))}</span>
      </div>
      <p className="mt-0.5 truncate ps-5 text-muted-foreground">{db.clients.find((c) => c.id === o.client)?.name}</p>
      <p className="num ps-5 text-faint-foreground">
        {f.day(o.windowFrom, now)} {f.window(o.windowFrom, o.windowTo)}
      </p>
    </li>
  )
}

function VehicleRow({ v, status, routes, width, x, nowX, draggingRoute, canMove, onMove, canWrite, vehicles }: { v: Vehicle; status: keyof typeof VEHICLE_STATUS; routes: RouteLive[]; width: number; x: (t: number) => number; nowX: number; draggingRoute: Route | null; canMove: (r: Route, to: Vehicle) => string | null; onMove: (r: Route, to: Vehicle) => void; canWrite: boolean; vehicles: Vehicle[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: v.id })
  const def = VEHICLE_STATUS[status]
  const invalid = draggingRoute && draggingRoute.vehicle !== v.id ? canMove(draggingRoute, v) : null
  const unavailable = status === "blocked" || status === "out_of_service" || status === "maintenance"
  return (
    <div ref={setNodeRef} className={cn("flex border-b last:border-b-0", isOver && !invalid && "bg-[color-mix(in_oklch,var(--signal)_10%,transparent)]", isOver && invalid && "bg-critical-bg")}>
      <div className="sticky start-0 z-[2] flex w-[200px] shrink-0 items-center gap-2 border-e bg-surface px-3 py-2">
        <VehicleGlyph type={v.type} className="text-muted-foreground" />
        <EntityLink type="vehicle" id={v.id} className="text-[12.5px]" />
        <span className={cn("ms-auto size-2 rounded-full", FAMILY_CLASS[def.family].dot)} title={def.label} />
      </div>
      <div className="relative h-12" style={{ width, backgroundImage: "linear-gradient(to right, var(--border) 1px, transparent 1px)", backgroundSize: `${width / 16}px 100%` }}>
        {unavailable && (
          <div className="absolute inset-y-1.5 start-1 end-1 flex items-center rounded-md px-2 text-[11.5px] font-medium" style={{ background: "repeating-linear-gradient(135deg, color-mix(in oklab, var(--critical-line) 14%, transparent) 0 6px, transparent 6px 12px)" }}>
            <span className={FAMILY_CLASS[def.family].text}>{def.label}</span>
          </div>
        )}
        {routes.map((rl) => (
          <RouteBar key={rl.route.id} rl={rl} x={x} canWrite={canWrite} vehicles={vehicles} canMove={canMove} onMove={onMove} />
        ))}
        {nowX > 0 && <span className="pointer-events-none absolute inset-y-0 start-0 bg-foreground/[0.025]" style={{ width: nowX }} />}
      </div>
    </div>
  )
}

function RouteBar({ rl, x, canWrite, vehicles, canMove, onMove }: { rl: RouteLive; x: (t: number) => number; canWrite: boolean; vehicles: Vehicle[]; canMove: (r: Route, to: Vehicle) => string | null; onMove: (r: Route, to: Vehicle) => void }) {
  const f = useFormat()
  const r = rl.route
  const movable = canWrite && !rl.departed
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: `route:${r.id}`, disabled: !movable })
  const family: Family = rl.status === "completed" ? "success" : !rl.departed ? "planned" : rl.delayMin >= 15 || rl.atRisk ? "warning" : "info"
  const start = x(r.departAt)
  const end = x(Math.max(rl.endEta, r.endAt))
  const breakIdx = breakStopIndex(r)
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <button
              ref={setNodeRef}
              type="button"
              {...listeners}
              {...attributes}
              aria-label={`${r.id}, ${ROUTE_STATUS[rl.status].label}, ${f.time(r.departAt)} to ${f.time(rl.endEta)}. ${movable ? "Press Enter to move." : ""}`}
              className={cn("absolute top-1.5 h-9 touch-none overflow-hidden rounded-[8px] text-start outline-none focus-visible:ring-2 focus-visible:ring-signal-ink", isDragging && "opacity-40", movable ? "cursor-grab" : "cursor-pointer")}
              style={{ insetInlineStart: start, width: Math.max(18, end - start), background: `color-mix(in oklab, ${FAMILY_CLASS[family].line} 22%, var(--surface))`, boxShadow: `inset 0 0 0 1.5px ${FAMILY_CLASS[family].line}` }}
            >
              <span className="num relative z-[1] block truncate px-2 pt-0.5 text-[11px] font-semibold">{r.id.replace(/^RT-\d{4}-/, "RT ")}</span>
              {rl.stops.map((s, i) => (
                <span key={i} className={cn("absolute bottom-1 h-2.5 w-[3px] -translate-x-1/2 rounded-full", s.state === "done" ? "bg-success-line" : s.state === "failed" ? "bg-critical-line" : s.atRisk ? "bg-critical-line" : "bg-foreground/45")} style={{ insetInlineStart: x(s.arriveAt) - start }} />
              ))}
              {rl.stops
                .filter((s) => s.atRisk)
                .map((s, i) => (
                  <span key={`r${i}`} className="absolute inset-y-0" style={{ insetInlineStart: x(s.windowTo) - start, width: Math.max(4, x(s.arriveAt) - x(s.windowTo)), background: "repeating-linear-gradient(135deg, color-mix(in oklab, var(--critical-line) 55%, transparent) 0 3px, transparent 3px 6px)" }} />
                ))}
              {breakIdx >= 0 && (
                <span className="absolute inset-y-1 rounded-sm bg-foreground/10" style={{ insetInlineStart: x(r.stops[breakIdx].plannedAt + r.stops[breakIdx].serviceMin * MINUTE) - start, width: x(r.departAt + BREAK_MIN * MINUTE) - x(r.departAt) }} />
              )}
            </button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>
          <span className="num">{r.id}</span> · {ROUTE_STATUS[rl.status].label} · {rl.done}/{rl.total} stops · {f.time(r.departAt)}–{f.time(rl.endEta)}
          {rl.delayMin >= 5 ? ` · +${rl.delayMin} min` : ""}
        </TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuItem asChild>
          <Link href={`/routes/${r.id}`}>Open {r.id}</Link>
        </DropdownMenuItem>
        {movable && (
          <>
            <DropdownMenuLabel className="micro text-faint-foreground">Move to…</DropdownMenuLabel>
            {vehicles
              .filter((v) => v.id !== r.vehicle && v.home === r.warehouse)
              .map((v) => {
                const err = canMove(r, v)
                return (
                  <DropdownMenuItem key={v.id} disabled={!!err} onSelect={() => onMove(r, v)}>
                    <VehicleGlyph type={v.type} /> <span className="num">{v.id}</span>
                    {err && <span className="ms-auto truncate text-[11px] text-faint-foreground">unavailable</span>}
                  </DropdownMenuItem>
                )
              })}
          </>
        )}
        {!movable && <DropdownMenuLabel className="text-[12px] font-normal text-muted-foreground">Departed routes can&apos;t move. Reassign stops from the Live map.</DropdownMenuLabel>}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}



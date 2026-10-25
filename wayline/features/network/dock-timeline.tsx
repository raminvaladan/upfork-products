"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { ArrowDownToLine, ArrowUpFromLine, CalendarClock, ChartGantt, DoorOpen, List, MoveHorizontal } from "lucide-react"
import { toast } from "sonner"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { Button } from "@/components/ui/button"
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { useUi } from "@/lib/ui-store"
import { useMediaQuery } from "@/lib/use-media"
import { cn } from "@/lib/utils"
import { DOCK_STATUS, type DockStatus, type Family } from "@/lib/domain/status"
import type { DockAppointment, Warehouse } from "@/lib/domain/types"
import { dockBoard, dockConflicts, dockWindow, type DockLive } from "@/lib/data/selectors/network"
import { checkInDock, rescheduleDock } from "@/lib/api-network"
import { ix_ } from "@/lib/data/selectors/ops"
import { HOUR, MINUTE } from "@/lib/data/time"

const HOUR_W = 144
const ROW_H = 44
const LABEL_W = 128
const SNAP = 15 * MINUTE
const STATES: DockStatus[] = ["scheduled", "arriving", "at_door", "working", "completed", "late", "no_show"]

const BORDER: Record<Family, string> = {
  info: "border-info-line/50",
  warning: "border-warning-line/60",
  critical: "border-critical-line/60 border-dashed",
  success: "border-success-line/45",
  planned: "border-planned-line/50",
  neutral: "border-border-strong",
}

/** Inbound doors are the first half (the seed's convention), outbound the rest. */
export const doorKind = (w: Warehouse, dock: number) => (dock <= Math.ceil(w.docks / 2) ? "inbound" : "outbound")

const refType = (a: DockAppointment) => (a.ref.type === "po" ? "po" : a.ref.type === "route" ? "route" : "transfer")

/** What fits on a bar: the vehicle for route loads, the short number for POs and transfers. */
function barLabel(vehicleOf: (route: string) => string | undefined, a: DockAppointment) {
  if (a.ref.type === "route") return vehicleOf(a.ref.id) ?? a.ref.id
  return a.ref.id.replace(/^(PO|TRF)-\d{4}-/, "$1 ")
}

export function DockTimeline({ warehouse, compact = false }: { warehouse: Warehouse; compact?: boolean }) {
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const dir = useUi((s) => s.dir)
  const isMobile = useMediaQuery("(max-width: 767px)")
  const canWrite = useCan("Warehouses", "write")
  const list = useMemo(() => dockBoard(db, now, warehouse.code), [db, now, warehouse.code])
  const win = useMemo(() => dockWindow(db, now, list), [db, now, list])
  const [modePref, setMode] = useState<"timeline" | "list" | null>(null)
  const mode = modePref ?? (isMobile ? "list" : "timeline")
  const [openId, setOpenId] = useState<string | null>(null)
  const [moving, setMoving] = useState<DockLive | null>(null)
  const [drag, setDrag] = useState<{ id: string; at: number; dock: number; conflicts: DockLive[] } | null>(null)
  const dragRef = useRef<{ id: string; x: number; y: number; at: number; dock: number; moved: boolean; canMove: boolean } | null>(null)
  const scroller = useRef<HTMLDivElement>(null)
  const vehicleOf = (id: string) => ix_(db, now).route.get(id)?.vehicle

  const hours = Math.round((win.to - win.from) / HOUR)
  const width = LABEL_W + hours * HOUR_W
  const x = (t: number) => ((t - win.from) / HOUR) * HOUR_W
  const earliest = Math.max(win.from, Math.ceil(now / SNAP) * SNAP)
  const doors = Array.from({ length: warehouse.docks }, (_, i) => i + 1)
  const late = list.filter((d) => d.state === "late" || d.state === "no_show")

  // Open with "now" in view (an hour of context before it).
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const v = Math.max(0, ((now - win.from) / HOUR) * HOUR_W - HOUR_W)
    el.scrollTo({ left: dir === "rtl" ? -v : v })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [warehouse.code, mode, dir])

  const startDrag = (e: React.PointerEvent, d: DockLive) => {
    if (e.button !== 0) return
    const canMove = d.movable && canWrite
    if (canMove) e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { id: d.appt.id, x: e.clientX, y: e.clientY, at: d.start, dock: d.appt.dock, moved: false, canMove }
  }
  const moveDrag = (e: React.PointerEvent, d: DockLive) => {
    const r = dragRef.current
    if (!r || r.id !== d.appt.id || !r.canMove) return
    const dx = (e.clientX - r.x) * (dir === "rtl" ? -1 : 1)
    const dy = e.clientY - r.y
    if (!r.moved && Math.hypot(dx, dy) < 5) return
    r.moved = true
    const span = d.appt.minutes * MINUTE
    let at = r.at + Math.round(((dx / HOUR_W) * HOUR) / SNAP) * SNAP
    at = Math.min(Math.max(at, earliest), win.to - span)
    const dock = Math.min(warehouse.docks, Math.max(1, r.dock + Math.round(dy / ROW_H)))
    if (drag && drag.at === at && drag.dock === dock) return
    setDrag({ id: d.appt.id, at, dock, conflicts: dockConflicts(db, d.appt, dock, at, now) })
  }
  const endDrag = (d: DockLive) => {
    const r = dragRef.current
    dragRef.current = null
    if (!r || r.id !== d.appt.id) return
    if (!r.moved) {
      setOpenId(d.appt.id)
      return
    }
    const g = drag
    setDrag(null)
    if (!g || (g.at === d.start && g.dock === d.appt.dock)) return
    if (g.conflicts.length) {
      const c = g.conflicts[0]
      toast.error(`Door ${g.dock} is taken at ${f.time(g.at)}`, { description: `${c.appt.ref.id} holds it ${f.window(c.start, c.end)}. Pick another door or time.` })
      return
    }
    rescheduleDock(d.appt, { at: g.at, dock: g.dock })
  }

  const header = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <ul className="flex flex-wrap gap-1.5" aria-label="Appointment states">
        {STATES.map((s) => (
          <li key={s}>
            <StatusBadge vocab="dock" status={s} live={false} />
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2">
        {late.length > 0 && (
          <span className="num text-[12.5px] text-warning-fg">
            {late.length} truck{late.length === 1 ? "" : "s"} to chase
          </span>
        )}
        <div className="flex rounded-[10px] border bg-surface p-0.5" role="radiogroup" aria-label="Dock view">
          {(
            [
              ["timeline", ChartGantt, "Timeline"],
              ["list", List, "List"],
            ] as const
          ).map(([m, Icon, label]) => (
            <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cn("flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[12.5px] font-medium text-muted-foreground max-md:h-10", mode === m && "bg-accent text-foreground")}>
              <Icon className="size-4" /> {label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )

  if (!list.length)
    return (
      <div className="space-y-3">
        {header}
        <EmptyState icon={CalendarClock} title="No dock appointments today" description="Inbound purchase orders, outbound routes and transfers book a door here. Dispatch a route or confirm a PO to fill the schedule." />
      </div>
    )

  return (
    <div className="space-y-3">
      {header}
      {mode === "list" ? (
        <DockAgenda list={list} onMove={setMoving} canWrite={canWrite} />
      ) : (
        <div ref={scroller} className="relative overflow-x-auto rounded-[12px] border" role="region" aria-label={`Dock timeline for ${warehouse.name}. Drag a booking to move it, or open it and choose Move to.`} tabIndex={-1}>
          <div className="relative" style={{ width }}>
            {/* Hours */}
            <div className="sticky top-0 z-[3] flex h-10 border-b bg-surface-sunken">
              <div className="sticky start-0 z-[2] flex shrink-0 items-center border-e bg-surface-sunken px-3 text-[11.5px] font-medium text-muted-foreground" style={{ width: LABEL_W }}>
                Door
              </div>
              <div className="relative flex">
                {Array.from({ length: hours }, (_, i) => (
                  <div key={i} className="num flex shrink-0 items-start border-s px-1.5 pt-1 text-[11px] text-muted-foreground first:border-s-0" style={{ width: HOUR_W }}>
                    {f.time(win.from + i * HOUR)}
                  </div>
                ))}
                {now >= win.from && now <= win.to && (
                  <span className="num absolute bottom-1 z-[1] rounded-full bg-critical-line px-1.5 py-0.5 text-[10.5px] leading-none font-semibold whitespace-nowrap text-white rtl:translate-x-1/2 ltr:-translate-x-1/2" style={{ insetInlineStart: x(now) }}>
                    {f.time(now)}
                  </span>
                )}
              </div>
            </div>
            {/* Rows */}
            <div className="relative">
              {doors.map((d) => {
                const kind = doorKind(warehouse, d)
                const first = d === 1 || doorKind(warehouse, d - 1) !== kind
                return (
                  <div key={d} className={cn("flex border-b last:border-b-0", first && d > 1 && "border-t-2 border-t-border-strong")} style={{ height: ROW_H }}>
                    <div className="sticky start-0 z-[2] flex shrink-0 items-center gap-2 border-e bg-surface px-3 whitespace-nowrap" style={{ width: LABEL_W }} title={kind === "inbound" ? "Inbound door" : "Outbound door"}>
                      {kind === "inbound" ? <ArrowDownToLine className="size-3.5 text-info-fg" aria-hidden /> : <ArrowUpFromLine className="size-3.5 text-planned-fg" aria-hidden />}
                      <span className="text-[12.5px] font-medium">Door {d}</span>
                      {first && <span className="micro ms-auto text-faint-foreground">{kind === "inbound" ? "In" : "Out"}</span>}
                    </div>
                    <div className="flex-1" />
                  </div>
                )
              })}
              {/* Hour grid */}
              <div aria-hidden className="pointer-events-none absolute inset-y-0" style={{ insetInlineStart: LABEL_W, width: hours * HOUR_W }}>
                {Array.from({ length: hours }, (_, i) => (
                  <span key={i} className="absolute inset-y-0 w-px bg-border/70" style={{ insetInlineStart: i * HOUR_W }} />
                ))}
                {now >= win.from && now <= win.to && (
                  <span className="absolute inset-y-0 z-[2] w-0.5 bg-critical-line/80" style={{ insetInlineStart: x(now) }} />
                )}
              </div>
              {/* Bookings */}
              <div className="absolute inset-y-0" style={{ insetInlineStart: LABEL_W, width: hours * HOUR_W }}>
                {list.map((d) => {
                  const def = DOCK_STATUS[d.state]
                  const ghost = drag?.id === d.appt.id ? drag : null
                  const fam = def.family
                  const left = x(d.start)
                  const w = Math.max(30, (d.appt.minutes / 60) * HOUR_W - 3)
                  const progress = d.state === "working" && d.doneAt && d.arrivedAt ? Math.min(1, (now - Math.max(d.arrivedAt, d.start)) / (d.doneAt - Math.max(d.arrivedAt, d.start))) : 0
                  const Icon = def.icon
                  return (
                    <div key={d.appt.id}>
                      <Popover open={openId === d.appt.id} onOpenChange={(o) => setOpenId(o ? d.appt.id : null)}>
                        <PopoverAnchor asChild>
                          <button
                            type="button"
                            onPointerDown={(e) => startDrag(e, d)}
                            onPointerMove={(e) => moveDrag(e, d)}
                            onPointerUp={() => endDrag(d)}
                            onPointerCancel={() => ((dragRef.current = null), setDrag(null))}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault()
                                setOpenId(d.appt.id)
                              }
                            }}
                            title={`${d.appt.ref.id} · ${d.appt.carrier} · ${f.window(d.start, d.end)} · ${def.label}`}
                            aria-label={`${d.appt.ref.id}, ${d.appt.kind}, door ${d.appt.dock}, ${f.window(d.start, d.end)}, ${def.label}${d.lateBy ? `, ${d.lateBy} min late` : ""}`}
                            className={cn(
                              "group absolute flex items-center gap-1 overflow-hidden rounded-[8px] border ps-1.5 pe-1.5 text-start text-[12px] transition-[box-shadow,opacity] duration-150 hover:shadow-float focus-visible:z-[3]",
                              BORDER[fam],
                              d.movable && canWrite && "cursor-grab touch-none active:cursor-grabbing",
                              ghost && "opacity-35",
                              d.state === "completed" && "opacity-75",
                            )}
                            style={{ insetInlineStart: left + 1, width: w, top: (d.appt.dock - 1) * ROW_H + 5, height: ROW_H - 10, backgroundColor: `color-mix(in oklch, ${FAMILY_CLASS[fam].line} ${d.state === "completed" ? 8 : 14}%, var(--surface))` }}
                          >
                            {progress > 0 && <span aria-hidden className="absolute inset-y-0 start-0 bg-info-line/15" style={{ width: `${progress * 100}%` }} />}
                            <Icon className={cn("relative size-3.5 shrink-0", FAMILY_CLASS[fam].text)} aria-hidden />
                            <span className="num relative truncate font-medium">{barLabel(vehicleOf, d.appt)}</span>
                            {w > 150 && <span className="relative truncate text-muted-foreground">{d.appt.carrier}</span>}
                            {d.lateBy > 0 && w > 110 && <span className="num relative ms-auto shrink-0 text-[11px] font-semibold text-warning-fg">+{d.lateBy}</span>}
                          </button>
                        </PopoverAnchor>
                        <PopoverContent align="start" className="w-72 p-3.5">
                          <BookingDetails d={d} canWrite={canWrite} onMove={() => (setOpenId(null), setMoving(d))} onClose={() => setOpenId(null)} />
                        </PopoverContent>
                      </Popover>
                      {ghost && (
                        <div
                          aria-hidden
                          className={cn("pointer-events-none absolute z-[4] flex items-center gap-1.5 rounded-[8px] border-2 bg-surface-raised px-2 text-[12px] shadow-float", ghost.conflicts.length ? "border-critical-line" : "border-signal-ink")}
                          style={{ insetInlineStart: x(ghost.at) + 1, width: w, top: (ghost.dock - 1) * ROW_H + 5, height: ROW_H - 10 }}
                        >
                          <MoveHorizontal className="size-3.5 shrink-0" />
                          <span className="num truncate font-medium">{f.time(ghost.at)}</span>
                          <span className="truncate text-muted-foreground">{ghost.conflicts.length ? `clashes with ${ghost.conflicts[0].appt.ref.id}` : `door ${ghost.dock}`}</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      )}
      {!compact && mode === "timeline" && (
        <p className="text-[12px] text-muted-foreground">
          Drag a booking that hasn&apos;t arrived to another door or time (15-minute steps). Or open it and choose <span className="font-medium text-foreground">Move to…</span> to do it with the keyboard.
        </p>
      )}
      <MoveDialog d={moving} warehouse={warehouse} onClose={() => setMoving(null)} />
    </div>
  )
}

function BookingDetails({ d, canWrite, onMove, onClose }: { d: DockLive; canWrite: boolean; onMove: () => void; onClose: () => void }) {
  const f = useFormat()
  const t = refType(d.appt)
  return (
    <div>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="micro text-faint-foreground">{d.appt.kind === "inbound" ? "Inbound" : "Outbound"} · Door {d.appt.dock}</p>
          <EntityLink type={t} id={d.appt.ref.id} className="text-[14px]" />
        </div>
        <StatusBadge vocab="dock" status={d.state} />
      </div>
      <dl className="mt-2 space-y-1 text-[12.5px]">
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Slot</dt>
          <dd className="num">{f.window(d.start, d.end)}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-muted-foreground">Carrier</dt>
          <dd className="truncate">{d.appt.carrier}</dd>
        </div>
        {d.arrivedAt && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Arrived</dt>
            <dd className="num">
              {f.time(d.arrivedAt)}
              {d.lateBy > 0 && <span className="text-warning-fg"> · {d.lateBy} min late</span>}
            </dd>
          </div>
        )}
        {d.doneAt && d.state !== "completed" && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Done by</dt>
            <dd className="num">{f.time(d.doneAt)}</dd>
          </div>
        )}
        {!d.arrivedAt && (d.state === "late" || d.state === "no_show") && (
          <div className="flex justify-between gap-3">
            <dt className="text-muted-foreground">Overdue</dt>
            <dd className="num text-warning-fg">{f.duration(d.lateBy)}</dd>
          </div>
        )}
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        {d.movable && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button size="sm" onClick={onMove} disabled={!canWrite}>
                  <MoveHorizontal /> Move to…
                </Button>
              </span>
            </TooltipTrigger>
            {!canWrite && <TooltipContent>Your role can&apos;t change dock bookings</TooltipContent>}
          </Tooltip>
        )}
        {(d.state === "arriving" || d.state === "late") && (
          <Button
            size="sm"
            variant="outline"
            disabled={!canWrite}
            onClick={() => {
              checkInDock(d.appt)
              onClose()
            }}
          >
            <DoorOpen /> Check in
          </Button>
        )}
      </div>
      {d.state === "no_show" && <p className="mt-2 text-[12px] text-muted-foreground">No truck {f.duration(d.lateBy)} after the slot started. Move it to free the door, or rebook with {d.appt.carrier}.</p>}
    </div>
  )
}

/** Agenda view (phones, or by choice): every booking in time order with the same actions. */
function DockAgenda({ list, onMove, canWrite }: { list: DockLive[]; onMove: (d: DockLive) => void; canWrite: boolean }) {
  const f = useFormat()
  const sorted = [...list].sort((a, b) => a.start - b.start)
  return (
    <ul className="divide-y rounded-[12px] border">
      {sorted.map((d) => (
        <li key={d.appt.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2.5">
          <span className="num w-[92px] shrink-0 text-[12.5px] text-muted-foreground">{f.window(d.start, d.end)}</span>
          <span className="flex min-w-0 flex-1 items-center gap-2">
            {d.appt.kind === "inbound" ? <ArrowDownToLine className="size-3.5 shrink-0 text-info-fg" aria-label="Inbound" /> : <ArrowUpFromLine className="size-3.5 shrink-0 text-planned-fg" aria-label="Outbound" />}
            <EntityLink type={refType(d.appt)} id={d.appt.ref.id} />
            <span className="truncate text-[12.5px] text-muted-foreground">
              Door {d.appt.dock} · {d.appt.carrier}
            </span>
          </span>
          <StatusBadge vocab="dock" status={d.state} label={d.lateBy && d.state !== "completed" ? `${DOCK_STATUS[d.state].label} · ${d.lateBy} min` : undefined} />
          {d.movable && (
            <Button size="sm" variant="outline" className="max-md:h-10" disabled={!canWrite} onClick={() => onMove(d)} aria-label={`Move ${d.appt.ref.id}`}>
              <MoveHorizontal /> Move
            </Button>
          )}
          {(d.state === "arriving" || d.state === "late") && (
            <Button size="sm" variant="ghost" className="max-md:h-10" disabled={!canWrite} onClick={() => checkInDock(d.appt)}>
              <DoorOpen /> Check in
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}

/** Keyboard alternative to dragging: pick a door and a 15-minute slot, with live conflict checking. */
function MoveDialog({ d, warehouse, onClose }: { d: DockLive | null; warehouse: Warehouse; onClose: () => void }) {
  return (
    <Dialog open={!!d} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-[460px]">{d && <MoveForm key={d.appt.id} d={d} warehouse={warehouse} onClose={onClose} />}</DialogContent>
    </Dialog>
  )
}

function MoveForm({ d, warehouse, onClose }: { d: DockLive; warehouse: Warehouse; onClose: () => void }) {
  const db = useDb()
  const now = useNow(15_000)
  const f = useFormat()
  const list = useMemo(() => dockBoard(db, now, warehouse.code), [db, now, warehouse.code])
  const win = dockWindow(db, now, list)
  const span = d.appt.minutes * MINUTE
  const earliest = Math.max(win.from, Math.ceil(now / SNAP) * SNAP)
  const slots: number[] = []
  for (let t = earliest; t + span <= win.to; t += SNAP) slots.push(t)
  const [dock, setDock] = useState(d.appt.dock)
  const [at, setAt] = useState(slots.includes(d.start) ? d.start : (slots[0] ?? d.start))
  const conflicts = dockConflicts(db, d.appt, dock, at, now)
  const unchanged = dock === d.appt.dock && at === d.start
  const suggestion = useMemo(() => {
    if (!conflicts.length) return null
    for (const t of slots) if (t >= at && !dockConflicts(db, d.appt, dock, t, now).length) return { dock, at: t }
    for (let k = 1; k <= warehouse.docks; k++) if (k !== dock && !dockConflicts(db, d.appt, k, at, now).length) return { dock: k, at }
    return null
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conflicts.length, dock, at])
  const inbound = Array.from({ length: warehouse.docks }, (_, i) => i + 1).filter((k) => doorKind(warehouse, k) === "inbound")
  const outbound = Array.from({ length: warehouse.docks }, (_, i) => i + 1).filter((k) => doorKind(warehouse, k) === "outbound")
  return (
    <>
      <DialogHeader>
        <DialogTitle>Move {d.appt.ref.id}</DialogTitle>
        <DialogDescription>
          {d.appt.kind === "inbound" ? "Inbound" : "Outbound"} · {d.appt.carrier} · now door {d.appt.dock}, {f.window(d.start, d.end)}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="move-door">Door</Label>
          <Select value={String(dock)} onValueChange={(v) => setDock(Number(v))}>
            <SelectTrigger id="move-door" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                <SelectLabel>Inbound doors</SelectLabel>
                {inbound.map((k) => (
                  <SelectItem key={k} value={String(k)}>
                    Door {k}
                  </SelectItem>
                ))}
              </SelectGroup>
              <SelectGroup>
                <SelectLabel>Outbound doors</SelectLabel>
                {outbound.map((k) => (
                  <SelectItem key={k} value={String(k)}>
                    Door {k}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="move-time">Slot</Label>
          <Select value={String(at)} onValueChange={(v) => setAt(Number(v))}>
            <SelectTrigger id="move-time" className="num w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="max-h-72">
              {slots.map((t) => (
                <SelectItem key={t} value={String(t)} className="num">
                  {f.window(t, t + span)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      {conflicts.length > 0 ? (
        <InlineAlert
          tone="critical"
          title={`Door ${dock} is taken`}
          action={
            suggestion ? (
              <Button size="sm" variant="outline" onClick={() => (setDock(suggestion.dock), setAt(suggestion.at))}>
                Use door {suggestion.dock}, {f.time(suggestion.at)}
              </Button>
            ) : undefined
          }
        >
          {conflicts.map((c) => `${c.appt.ref.id} ${f.window(c.start, c.end)}`).join(" · ")}
        </InlineAlert>
      ) : (
        !unchanged && (
          <InlineAlert tone="info" title="Door is free">
            {d.appt.kind === "inbound" ? `${d.appt.carrier} is told the new slot (demo).` : "The driver app shows the new door."}
            {doorKind(warehouse, dock) !== d.appt.kind && ` Door ${dock} is normally an ${doorKind(warehouse, dock)} door.`}
          </InlineAlert>
        )
      )}
      <DialogFooter>
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button
          disabled={unchanged || conflicts.length > 0}
          onClick={() => {
            rescheduleDock(d.appt, { at, dock })
            onClose()
          }}
        >
          <MoveHorizontal /> Move booking
        </Button>
      </DialogFooter>
    </>
  )
}

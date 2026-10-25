"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { DndContext, DragOverlay, KeyboardSensor, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent, type DragStartEvent } from "@dnd-kit/core"
import { Package } from "lucide-react"
import { toast } from "sonner"
import { ORDER_FLOW, ORDER_STATUS, orderTransitionError, type OrderStatus } from "@/lib/domain/status"
import { FAMILY_CLASS } from "@/components/system/status-badge"
import { UserAvatar } from "@/components/shell/user-menu"
import { useFormat } from "@/lib/format"
import { useDb, useNow } from "@/lib/data/store"
import { transitionOrder } from "@/lib/api"
import { cn } from "@/lib/utils"
import { dayStart } from "@/lib/data/time"
import { Switch } from "@/components/ui/switch"
import type { OrderRow } from "./orders-view"
import { SERVICE_LABEL, SlaChip } from "./orders-view"
import type { ServiceLevel } from "@/lib/domain/types"

const COLUMNS: OrderStatus[] = [...ORDER_FLOW, "on_hold"]

export function OrdersKanban({ rows }: { rows: OrderRow[] }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [dragging, setDragging] = useState<OrderRow | null>(null)
  const [lanes, setLanes] = useState(false)
  const [over, setOver] = useState<OrderStatus | null>(null)
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor))
  const today = dayStart(now, db.tz)
  const byCol = useMemo(() => {
    const m = new Map<OrderStatus, OrderRow[]>()
    for (const c of COLUMNS) m.set(c, [])
    for (const r of rows) {
      if (!m.has(r.status)) continue
      if (r.status === "completed" && r.o.windowTo < today) continue
      m.get(r.status)!.push(r)
    }
    for (const list of m.values()) list.sort((a, b) => a.o.windowTo - b.o.windowTo)
    return m
  }, [rows, today])

  const onStart = (e: DragStartEvent) => setDragging(rows.find((r) => r.o.id === e.active.id) ?? null)
  const onEnd = (e: DragEndEvent) => {
    setOver(null)
    const r = rows.find((x) => x.o.id === e.active.id)
    setDragging(null)
    const to = e.over?.id as OrderStatus | undefined
    if (!r || !to || to === r.status) return
    const err = orderTransitionError(r.status, to)
    if (err) {
      toast.error(`Can't move ${r.o.id} to ${ORDER_STATUS[to].label}`, { description: err })
      return
    }
    transitionOrder(r.o, to)
  }
  const services: ServiceLevel[] = ["same_day", "scheduled", "next_day", "standard"]

  return (
    <div>
      <div className="mb-3 flex items-center justify-end gap-2 text-[13px] text-muted-foreground">
        <label className="flex items-center gap-2">
          Swimlanes by service level <Switch checked={lanes} onCheckedChange={setLanes} />
        </label>
      </div>
      <DndContext
        sensors={sensors}
        onDragStart={onStart}
        onDragOver={(e) => setOver((e.over?.id as OrderStatus) ?? null)}
        onDragEnd={onEnd}
        onDragCancel={() => (setDragging(null), setOver(null))}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Picked up ${active.id}.`,
            onDragOver: ({ active, over }) => (over ? `${active.id} is over ${ORDER_STATUS[over.id as OrderStatus].label}.` : `${active.id} is not over a column.`),
            onDragEnd: ({ active, over }) => (over ? `${active.id} dropped on ${ORDER_STATUS[over.id as OrderStatus].label}.` : `${active.id} dropped.`),
            onDragCancel: ({ active }) => `Moving ${active.id} was cancelled.`,
          },
        }}
      >
        <div className="-mx-4 overflow-x-auto px-4 pb-3 sm:-mx-6 sm:px-6">
          <div className="grid min-w-[1180px] grid-cols-6 gap-3">
            {COLUMNS.map((col) => {
              const list = byCol.get(col)!
              const value = list.reduce((a, r) => a + r.total, 0)
              const valid = dragging ? !orderTransitionError(dragging.status, col) || dragging.status === col : true
              return (
                <Column key={col} status={col} count={list.length} value={f.moneyCompact(value)} highlight={!!dragging && valid && dragging.status !== col} invalid={!!dragging && !valid && over === col}>
                  {lanes
                    ? services.map((s) => {
                        const lane = list.filter((r) => r.o.service === s)
                        if (!lane.length) return null
                        return (
                          <div key={s} className="space-y-2">
                            <p className="micro px-1 pt-1 text-faint-foreground">
                              {SERVICE_LABEL[s]} · {lane.length}
                            </p>
                            {lane.slice(0, 40).map((r) => (
                              <Card key={r.o.id} row={r} now={now} />
                            ))}
                          </div>
                        )
                      })
                    : list.slice(0, 60).map((r) => <Card key={r.o.id} row={r} now={now} />)}
                  {list.length > 60 && (
                    <Link href={`/orders?view=all&f=status:${col}`} className="block rounded-[10px] border border-dashed px-3 py-2 text-center text-[12.5px] text-muted-foreground hover:text-foreground">
                      {list.length - 60} more in the table
                    </Link>
                  )}
                </Column>
              )
            })}
          </div>
        </div>
        <DragOverlay dropAnimation={{ duration: 240, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" }}>{dragging ? <CardBody row={dragging} now={now} lifted /> : null}</DragOverlay>
      </DndContext>
    </div>
  )
}

function Column({ status, count, value, highlight, invalid, children }: { status: OrderStatus; count: number; value: string; highlight: boolean; invalid: boolean; children: React.ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: status })
  const def = ORDER_STATUS[status]
  return (
    <section
      ref={setNodeRef}
      aria-label={`${def.label}, ${count} orders`}
      className={cn(
        "flex min-h-[420px] flex-col rounded-[var(--radius)] border bg-surface-sunken/70 transition-[background-color,border-color,box-shadow] duration-150",
        highlight && "border-dashed border-signal-ink/60",
        isOver && highlight && "bg-[color-mix(in_oklch,var(--signal)_10%,var(--surface-sunken))] ring-2 ring-signal-ink/40",
        invalid && "border-critical-line/50 bg-critical-bg",
      )}
    >
      <header className="sticky top-0 z-[1] flex items-center gap-2 rounded-t-[var(--radius)] px-3 pt-3 pb-2">
        <span className={cn("size-2 rounded-full", FAMILY_CLASS[def.family].dot)} />
        <h3 className="text-[13.5px] font-semibold">{def.label}</h3>
        <span className="num text-[12px] text-muted-foreground">{count}</span>
        <span className="num ms-auto text-[12px] text-faint-foreground">{value}</span>
      </header>
      <div className="flex flex-1 flex-col gap-2 px-2 pb-2">{children}</div>
    </section>
  )
}

function Card({ row, now }: { row: OrderRow; now: number }) {
  const { setNodeRef, listeners, attributes, isDragging } = useDraggable({ id: row.o.id })
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} aria-roledescription="Draggable order" className={cn("touch-none outline-none focus-visible:ring-2 focus-visible:ring-signal-ink rounded-[12px]", isDragging && "opacity-30")}>
      <CardBody row={row} now={now} />
    </div>
  )
}

function CardBody({ row, now, lifted }: { row: OrderRow; now: number; lifted?: boolean }) {
  const f = useFormat()
  const db = useDb()
  const client = db.clients.find((c) => c.id === row.o.client)
  return (
    <article className={cn("rounded-[12px] border bg-surface p-3 shadow-card", lifted && "rotate-2 shadow-float ring-1 ring-signal-ink/40")}>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/orders/${row.o.id}`} className="num text-[13px] font-semibold text-signal-ink hover:underline" onPointerDown={(e) => e.stopPropagation()}>
          {row.o.id}
        </Link>
        <SlaChip order={row.o} status={row.status} now={now} />
      </div>
      <div className="mt-2 flex items-center gap-2">
        {client && <UserAvatar name={client.name} hue={client.hue} size={20} className="rounded-[6px]" />}
        <span className="truncate text-[12.5px] font-medium">{row.client}</span>
      </div>
      <div className="mt-2 flex items-center justify-between text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1">
          <Package className="size-3.5" /> <span className="num">{row.packages}</span> · {row.area}
        </span>
        <span className="num font-medium text-foreground">{f.moneyCompact(row.total)}</span>
      </div>
    </article>
  )
}

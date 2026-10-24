"use client"

import * as React from "react"
import { DragOverlay, useDndMonitor, type DragStartEvent } from "@dnd-kit/core"
import { addDays, addMinutes, differenceInCalendarDays, isSameDay, isWeekend, startOfDay } from "date-fns"
import { ChevronDownIcon, ChevronUpIcon, PlusIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { useCommands } from "./commands"
import { COLORS } from "./data"
import { useDragBridge, type DragData } from "./dnd"
import { EventBar, EventBlock, EventLine } from "./event-item"
import { EventDetails } from "./event-popovers"
import { clock, dateLong, dateShort, hourLabel, timeRange, weekdayShort } from "./format"
import { useCategories, useOccurrences } from "./hooks"
import { isSpanning, laneBars, layoutDay, occursOn, viewRange } from "./logic"
import { useCalendar, useCalendarApi } from "./store"
import type { Occurrence } from "./types"
import { offsetLabel, fromWall } from "./tz"

const GUTTER = 64
const SLOT = 15

export function TimeGrid({ view }: { view: "week" | "day" }) {
  const { date, settings, size, now, scrollStamp, quickCreate } = useCalendar(
    useShallow((s) => ({ date: s.date, settings: s.settings, size: s.size, now: s.now, scrollStamp: s.scrollStamp, quickCreate: s.quickCreate }))
  )
  const phone = size === "sm"
  const range = React.useMemo(() => viewRange(view, date, settings, phone), [view, date, settings, phone])
  const days = range.days
  const occurrences = useOccurrences(range.start, range.end)
  const hourPx = settings.density === "compact" ? 40 : 56
  const pxPerMin = hourPx / 60
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const [colWidth, setColWidth] = React.useState(120)

  React.useLayoutEffect(() => {
    const el = bodyRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setColWidth((el.getBoundingClientRect().width - GUTTER) / days.length))
    ro.observe(el)
    return () => ro.disconnect()
  }, [days.length])

  // Open at the current time (today in view) or at 8 AM; again on Today and when the view changes.
  const todayIn = days.some((d) => isSameDay(d, now))
  React.useLayoutEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const minutes = todayIn ? now.getHours() * 60 + now.getMinutes() - 90 : 8 * 60 - 15
    el.scrollTop = Math.max(0, minutes * pxPerMin)
  }, [scrollStamp, view, hourPx]) // eslint-disable-line react-hooks/exhaustive-deps

  const spanning = occurrences.filter(isSpanning)
  const timed = occurrences.filter((o) => !isSpanning(o))
  const columns = React.useMemo(
    () =>
      days.map((d) => {
        const dayStart = startOfDay(d)
        const dayEnd = addDays(dayStart, 1)
        const items = timed
          .filter((o) => o.start < dayEnd && o.end > dayStart)
          .map((o) => ({ o, start: o.start < dayStart ? dayStart : o.start, end: o.end > dayEnd ? dayEnd : o.end }))
        return layoutDay(items, d, 30)
      }),
    [days, timed]
  )

  const { preview, allDay } = useGridDrag({ days, pxPerMin, colWidth })
  const ghostRef = React.useRef<HTMLDivElement>(null)
  const create = useSlotCreate({ days, pxPerMin, ghostRef })
  const showPanel = view === "day" && size === "xl"
  const cols = `${GUTTER}px repeat(${days.length}, minmax(0, 1fr))`
  const tzLabel = offsetLabel(fromWall(days[0] ?? date, settings.timeZone), settings.timeZone)
  const ghost = create.ghost ?? (quickCreate && !quickCreate.allDay ? { start: quickCreate.start, end: quickCreate.end } : null)

  return (
    <div className="flex min-h-0 flex-1">
      <div ref={scrollRef} className="relative min-h-0 flex-1 scroll-pt-36 overflow-y-auto overscroll-contain [scrollbar-gutter:stable]" data-time-scroll="">
        <div className="sticky top-0 z-20 border-b bg-background">
          <div className="grid" style={{ gridTemplateColumns: cols }}>
            <div className="flex items-end justify-end pr-2 pb-1.5 font-mono text-[10px] text-muted-foreground" title={settings.timeZone}>
              {tzLabel}
            </div>
            {days.map((d) => (
              <DayHeader key={d.toISOString()} day={d} today={isSameDay(d, now)} single={view === "day"} />
            ))}
          </div>
          <AllDayRow days={days} items={spanning} cols={cols} target={allDay} />
        </div>
        <div ref={bodyRef} className="relative grid" style={{ gridTemplateColumns: cols, height: 24 * hourPx }}>
          <div className="relative border-r" aria-hidden>
            {Array.from({ length: 23 }, (_, i) => {
              const nearNow = todayIn && Math.abs((i + 1) * 60 - (now.getHours() * 60 + now.getMinutes())) < 18
              return (
                <span
                  key={i}
                  className={cn("absolute right-2 -translate-y-1/2 font-mono text-[10px] text-muted-foreground tabular-nums", nearNow && "opacity-0")}
                  style={{ top: (i + 1) * hourPx }}
                >
                  {hourLabel(i + 1, settings.hour12)}
                </span>
              )
            })}
            {todayIn && (
              <span
                className="absolute right-1 z-10 -translate-y-1/2 rounded-full bg-primary px-1.5 py-px font-mono text-[10px] font-medium text-primary-foreground tabular-nums"
                style={{ top: (now.getHours() * 60 + now.getMinutes()) * pxPerMin }}
              >
                {clock(now, settings.hour12)}
              </span>
            )}
          </div>
          {days.map((d, c) => (
            <DayColumn
              key={d.toISOString()}
              day={d}
              index={c}
              placed={columns[c]}
              colWidth={colWidth}
              hourPx={hourPx}
              pxPerMin={pxPerMin}
              preview={preview}
              onPointerDown={(e) => create.start(c, e)}
            />
          ))}
          {/* Hour lines across every column. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0"
            style={{
              left: GUTTER,
              backgroundImage: `repeating-linear-gradient(to bottom, transparent 0 ${hourPx - 1}px, var(--border) ${hourPx - 1}px ${hourPx}px)`,
            }}
          />
          {todayIn && <NowLine days={days} now={now} pxPerMin={pxPerMin} />}
          {ghost && days.some((d) => isSameDay(d, ghost.start)) && (
            <Ghost
              ref={ghostRef}
              start={ghost.start}
              end={ghost.end}
              col={days.findIndex((d) => isSameDay(d, ghost.start))}
              cols={days.length}
              pxPerMin={pxPerMin}
              hour12={settings.hour12}
            />
          )}
          <SlotCursor days={days} pxPerMin={pxPerMin} scrollRef={scrollRef} />
        </div>
      </div>
      {showPanel && <DayPanel day={days[0]} occurrences={occurrences} />}
      <DragOverlay dropAnimation={null}>{allDay ? <AllDayChip o={allDay.o} /> : null}</DragOverlay>
    </div>
  )
}

function DayHeader({ day, today, single }: { day: Date; today: boolean; single: boolean }) {
  const commands = useCommands()
  return (
    <button
      type="button"
      onClick={() => commands.goTo(day, "day")}
      aria-label={`${weekdayShort(day)} ${day.getDate()}, ${dateLong(day)}${today ? ", today" : ""}${single ? "" : ", open in Day view"}`}
      aria-current={today ? "date" : undefined}
      disabled={single}
      className={cn(
        "flex min-w-0 items-center justify-center gap-1.5 border-l py-2 text-[12px] text-muted-foreground outline-none hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset disabled:pointer-events-none",
        single && "justify-start pl-3",
        isWeekend(day) && "bg-muted/20",
        today && "font-semibold text-foreground"
      )}
    >
      <span className="uppercase">{weekdayShort(day)}</span>{" "}
      <span
        className={cn(
          "inline-flex size-7 items-center justify-center rounded-full font-mono text-[15px] text-foreground tabular-nums",
          today && "bg-primary text-primary-foreground"
        )}
      >
        {day.getDate()}
      </span>
    </button>
  )
}

/** All-day and multi-day events as continuous bars; collapses to two rows with "+N more" when it holds more. */
function AllDayChip({ o }: { o: Occurrence }) {
  const categories = useCategories()
  const c = COLORS[categories.get(o.event.categoryId)?.color ?? "sky"]
  return (
    <div className={cn("flex h-[22px] w-40 cursor-grabbing items-center rounded-[5px] px-2 text-[12px] font-medium shadow-lg ring-1 ring-foreground/10", c.chip)}>
      <span className="truncate">{o.event.title}</span>
    </div>
  )
}

function AllDayRow({ days, items, cols, target }: { days: Date[]; items: Occurrence[]; cols: string; target: { start: Date; end: Date } | null }) {
  const commands = useCommands()
  const [expanded, setExpanded] = React.useState(false)
  const segs = React.useMemo(() => laneBars(items, days), [items, days])
  const lanes = segs.reduce((n, s) => Math.max(n, s.lane + 1), 0)
  const limit = expanded || lanes <= 3 ? lanes : 2
  const hiddenPerDay = days.map((_, c) => segs.filter((s) => s.lane >= limit && s.from <= c && s.to >= c).length)
  const hiddenTotal = new Set(segs.filter((s) => s.lane >= limit).map((s) => s.item.key)).size
  const rows = limit + (!expanded && hiddenPerDay.some(Boolean) ? 1 : 0)
  return (
    <div className="relative grid border-t" style={{ gridTemplateColumns: cols, minHeight: Math.max(32, rows * 24 + 8), "--event-height": "22px" } as React.CSSProperties}>
      <div className="flex flex-col items-end gap-1 py-1.5 pr-2 text-[10px] text-muted-foreground">
        <span>All day</span>
        {lanes > 3 && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-label={expanded ? "Show fewer all-day events" : `Show ${hiddenTotal} more all-day events`}
            className="inline-flex items-center gap-0.5 rounded px-1 font-medium text-foreground/80 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring"
          >
            {expanded ? <ChevronUpIcon className="size-3" /> : <ChevronDownIcon className="size-3" />}
            {expanded ? "Less" : `+${hiddenTotal}`}
          </button>
        )}
      </div>
      {days.map((d, c) => (
        <div
          key={d.toISOString()}
          className={cn("min-h-8 cursor-default border-l", isWeekend(d) && "bg-muted/20", target && d >= startOfDay(target.start) && d < target.end && "bg-accent")}
          style={{ gridColumn: c + 2, gridRow: 1 }}
          onClick={(e) => commands.openQuickCreate(startOfDay(d), addDays(startOfDay(d), 1), true, e.currentTarget)}
          aria-hidden
        />
      ))}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 grid py-1"
        style={{ gridTemplateColumns: cols, gridAutoRows: "22px", rowGap: 2 }}
      >
        {segs
          .filter((s) => s.lane < limit)
          .map((s) => (
            <div key={`${s.item.key}:${s.from}`} className="pointer-events-auto min-w-0 px-0.5" style={{ gridColumn: `${s.from + 2} / span ${s.to - s.from + 1}`, gridRow: s.lane + 1 }}>
              <EventBar o={s.item} dragId={`allday:${s.item.key}`} area="allday" continues={s.continues} continued={s.continued} />
            </div>
          ))}
        {!expanded &&
          hiddenPerDay.map((n, c) =>
            n ? (
              <button
                key={c}
                type="button"
                onClick={() => setExpanded(true)}
                className="pointer-events-auto mx-1 rounded px-1.5 text-left text-[11px] font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                style={{ gridColumn: c + 2, gridRow: limit + 1 }}
              >
                +{n} more
              </button>
            ) : null
          )}
      </div>
    </div>
  )
}

interface Preview {
  key: string
  start: Date
  end: Date
}

function DayColumn({
  day,
  index,
  placed,
  colWidth,
  hourPx,
  pxPerMin,
  preview,
  onPointerDown,
}: {
  day: Date
  index: number
  placed: ReturnType<typeof layoutDay<{ o: Occurrence; start: Date; end: Date }>>
  colWidth: number
  hourPx: number
  pxPerMin: number
  preview: Preview | null
  onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void
}) {
  const { workStart, workEnd } = useCalendar(useShallow((s) => ({ workStart: s.settings.workStart, workEnd: s.settings.workEnd })))
  const previewHere = preview && isSameDay(preview.start, day)
  return (
    <div
      data-day-column={index}
      className={cn("relative border-l", isWeekend(day) && "bg-muted/20")}
      onPointerDown={onPointerDown}
      aria-label={`${dateLong(day)} time slots`}
      role="group"
    >
      <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 bg-muted/30" style={{ height: workStart * hourPx }} />
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 bg-muted/30" style={{ top: workEnd * hourPx }} />
      {placed.map((p) => {
        const top = p.top * pxPerMin
        const height = Math.max(18, (p.bottom - p.top) * pxPerMin - 1)
        const isPreviewSource = preview?.key === p.item.o.key
        // Side by side while each keeps ~64px; narrower than that (three at once, phones) they cascade instead,
        // each a little to the right of and above the one before, so every title stays readable.
        const cascade = p.cols > 1 && colWidth / p.cols < 64
        const step = Math.min(14, colWidth / (p.cols + 2))
        const width = (p.span / p.cols) * 100
        const left = (p.col / p.cols) * 100
        const narrow = !cascade && (colWidth * p.span) / p.cols < 60
        return (
          <EventBlock
            key={`${p.item.o.key}:${index}`}
            o={p.item.o}
            dragId={`grid:${p.item.o.key}:${index}`}
            height={height}
            narrow={narrow}
            style={{
              top,
              height,
              left: cascade ? p.col * step + 1 : `calc(${left}% + 1px)`,
              width: cascade ? `calc(100% - ${p.col * step + 5}px)` : `calc(${width}% - ${p.col + p.span < p.cols ? 4 : 6}px)`,
              zIndex: cascade ? p.col + 1 : undefined,
              opacity: isPreviewSource ? 0.4 : undefined,
            }}
          />
        )
      })}
      {previewHere && <DragPreview preview={preview} pxPerMin={pxPerMin} />}
    </div>
  )
}

/** Where a dragged event would land, with its time. */
function DragPreview({ preview, pxPerMin }: { preview: Preview; pxPerMin: number }) {
  const api = useCalendarApi()
  const categories = useCategories()
  const hour12 = useCalendar((s) => s.settings.hour12)
  const o = api.getState().events.find((e) => preview.key.startsWith(e.id))
  const colors = COLORS[categories.get(o?.categoryId ?? "")?.color ?? "sky"]
  const day = startOfDay(preview.start)
  const top = (preview.start.getTime() - day.getTime()) / 60000
  const bottom = Math.min(24 * 60, (preview.end.getTime() - day.getTime()) / 60000)
  return (
    <div
      aria-hidden
      className={cn("pointer-events-none absolute inset-x-1 z-30 rounded-md px-2 py-1 text-[12px] font-semibold shadow-lg ring-2 ring-ring/60", colors.chip)}
      style={{ top: top * pxPerMin, height: Math.max(18, (bottom - top) * pxPerMin - 1) }}
    >
      <span className="block truncate">{o?.title}</span>
      <span className="absolute -top-7 left-0 rounded-md bg-foreground px-1.5 py-0.5 font-mono text-[11px] font-medium whitespace-nowrap text-background tabular-nums shadow-md">
        {dateShort(preview.start)} · {timeRange(preview.start, preview.end, hour12)}
      </span>
    </div>
  )
}

/** Drag to move (snapped to 15 minutes and whole columns) and drag the bottom edge to resize. */
function useGridDrag({ days, pxPerMin, colWidth }: { days: Date[]; pxPerMin: number; colWidth: number }) {
  const bridge = useDragBridge()
  const commands = useCommands()
  const hour12 = useCalendar((s) => s.settings.hour12)
  const [preview, setPreview] = React.useState<Preview | null>(null)
  const [allDay, setAllDay] = React.useState<{ o: Occurrence; start: Date; end: Date } | null>(null)
  useDndMonitor({
    onDragStart(e: DragStartEvent) {
      const data = e.active.data.current as DragData | undefined
      if (!data || (data.area !== "grid" && data.area !== "allday")) return
      const o = data.occurrence
      const compute = (dx: number, dy: number) => {
        const shiftCols = Math.round(dx / colWidth)
        const idx = days.findIndex((d) => isSameDay(d, o.start))
        const base = idx === -1 ? startOfDay(o.start) : days[idx]
        const target = idx === -1 ? addDays(base, shiftCols) : days[Math.max(0, Math.min(days.length - 1, idx + shiftCols))]
        const dayShift = differenceInCalendarDays(target, startOfDay(o.start))
        if (data.area === "allday") return { start: addDays(o.start, dayShift), end: addDays(o.end, dayShift) }
        const minutes = Math.round(dy / (SLOT * pxPerMin)) * SLOT
        if (data.kind === "resize") {
          const end = addMinutes(o.end, minutes)
          return { start: o.start, end: end.getTime() - o.start.getTime() < SLOT * 60000 ? addMinutes(o.start, SLOT) : end }
        }
        const start = addMinutes(addDays(o.start, dayShift), minutes)
        const length = o.end.getTime() - o.start.getTime()
        // Keep the event inside its day: no dragging past midnight by accident.
        const dayStart = startOfDay(addDays(o.start, dayShift))
        const latest = addMinutes(dayStart, 24 * 60 - Math.min(length / 60000, 24 * 60 - SLOT))
        const clamped = start < dayStart ? dayStart : start > latest ? latest : start
        return { start: clamped, end: new Date(clamped.getTime() + length) }
      }
      bridge.configure({
        step: { x: colWidth, y: SLOT * pxPerMin },
        onMove: (ev) => {
          const p = compute(ev.delta.x, ev.delta.y)
          if (data.area === "grid") setPreview({ key: o.key, ...p })
          else setAllDay({ o, ...p })
          bridge.setLabel(o.allDay ? dateShort(p.start) : `${dateShort(p.start)} · ${timeRange(p.start, p.end, hour12)}`)
        },
        onEnd: (ev) => {
          setPreview(null)
          setAllDay(null)
          const p = compute(ev.delta.x, ev.delta.y)
          commands.move(o, p.start, p.end)
        },
        onCancel: () => {
          setPreview(null)
          setAllDay(null)
        },
      })
    },
  })
  return { preview, allDay }
}

/** Click an empty slot (an hour from the half hour) or drag across slots (15-minute steps): quick create. */
function useSlotCreate({ days, pxPerMin, ghostRef }: { days: Date[]; pxPerMin: number; ghostRef: React.RefObject<HTMLDivElement | null> }) {
  const commands = useCommands()
  const [ghost, setGhost] = React.useState<{ start: Date; end: Date } | null>(null)
  const start = React.useCallback(
    (col: number, e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest("[data-occurrence-key]")) return
      const column = e.currentTarget
      const minuteAt = (y: number) => Math.max(0, Math.min(24 * 60, (y - column.getBoundingClientRect().top) / pxPerMin))
      const day = startOfDay(days[col])
      const origin = minuteAt(e.clientY)
      const touch = e.pointerType !== "mouse"
      let moved = false
      let range = { start: origin, end: origin }
      const toDates = (a: number, b: number) => ({ start: addMinutes(day, a), end: addMinutes(day, b) })
      const move = (ev: PointerEvent) => {
        if (touch) return
        const m = minuteAt(ev.clientY)
        if (!moved && Math.abs(m - origin) * pxPerMin < 6) return
        moved = true
        const a = Math.floor(Math.min(origin, m) / SLOT) * SLOT
        const b = Math.max(a + SLOT, Math.ceil(Math.max(origin, m) / SLOT) * SLOT)
        range = { start: a, end: b }
        setGhost(toDates(a, b))
      }
      const up = () => {
        window.removeEventListener("pointermove", move)
        window.removeEventListener("pointerup", up)
        if (!moved) {
          const a = Math.min(23 * 60, Math.floor(origin / 30) * 30)
          range = { start: a, end: a + 60 }
        }
        const dates = toDates(range.start, range.end)
        setGhost(null)
        const anchor = {
          getBoundingClientRect: () =>
            ghostRef.current?.getBoundingClientRect() ??
            new DOMRect(column.getBoundingClientRect().left, column.getBoundingClientRect().top + range.start * pxPerMin, column.getBoundingClientRect().width, (range.end - range.start) * pxPerMin),
        }
        commands.openQuickCreate(dates.start, dates.end, false, anchor)
      }
      window.addEventListener("pointermove", move)
      window.addEventListener("pointerup", up)
    },
    [days, pxPerMin, commands, ghostRef]
  )
  return { ghost, start }
}

const Ghost = React.forwardRef<HTMLDivElement, { start: Date; end: Date; col: number; cols: number; pxPerMin: number; hour12: boolean }>(function Ghost(
  { start, end, col, cols, pxPerMin, hour12 },
  ref
) {
  const day = startOfDay(start)
  const top = (start.getTime() - day.getTime()) / 60000
  const bottom = (end.getTime() - day.getTime()) / 60000
  return (
    <div
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute z-20 rounded-md border-2 border-dashed border-primary/50 bg-primary/10 px-2 py-1"
      style={{
        top: top * pxPerMin,
        height: Math.max(16, (bottom - top) * pxPerMin - 1),
        left: `calc(${GUTTER}px + (100% - ${GUTTER}px) * ${col / cols} + 2px)`,
        width: `calc((100% - ${GUTTER}px) / ${cols} - 6px)`,
      }}
    >
      <span className="font-mono text-[11px] font-medium text-foreground tabular-nums">{timeRange(start, end, hour12)}</span>
    </div>
  )
})

/** A line across the week at 40%, solid in today's column, with a dot where it starts. */
function NowLine({ days, now, pxPerMin }: { days: Date[]; now: Date; pxPerMin: number }) {
  const col = days.findIndex((d) => isSameDay(d, now))
  const top = (now.getHours() * 60 + now.getMinutes()) * pxPerMin
  return (
    <div aria-hidden className="pointer-events-none absolute inset-x-0 z-10" style={{ top }}>
      <div className="absolute right-0 h-px bg-primary/40" style={{ left: GUTTER }} />
      <div
        className="absolute h-0.5 -translate-y-px bg-primary"
        style={{ left: `calc(${GUTTER}px + (100% - ${GUTTER}px) * ${col / days.length})`, width: `calc((100% - ${GUTTER}px) / ${days.length})` }}
      >
        <span className="absolute -top-[5px] -left-[5px] size-3 rounded-full bg-primary ring-2 ring-background" />
      </div>
    </div>
  )
}

/** A keyboard cursor over the slots: arrows move it by 30 minutes or a day, Enter creates there. */
function SlotCursor({ days, pxPerMin, scrollRef }: { days: Date[]; pxPerMin: number; scrollRef: React.RefObject<HTMLDivElement | null> }) {
  const commands = useCommands()
  const hour12 = useCalendar((s) => s.settings.hour12)
  const [pos, setPos] = React.useState({ col: 0, minute: 9 * 60 })
  const [active, setActive] = React.useState(false)
  const ref = React.useRef<HTMLButtonElement>(null)
  const col = Math.min(pos.col, days.length - 1)
  const start = addMinutes(startOfDay(days[col]), pos.minute)
  const end = addMinutes(start, 30)
  const label = `${dateLong(days[col])}, ${timeRange(start, end, hour12)}`
  React.useEffect(() => {
    if (!active) return
    const el = ref.current
    const scroller = scrollRef.current
    if (!el || !scroller) return
    const top = pos.minute * pxPerMin
    if (top < scroller.scrollTop + 80 || top > scroller.scrollTop + scroller.clientHeight - 60) scroller.scrollTop = top - scroller.clientHeight / 2
  }, [pos, active, pxPerMin, scrollRef])
  return (
    <>
      <button
        ref={ref}
        type="button"
        aria-label={`Empty slot: ${label}. Arrow keys move, Enter creates an event.`}
        onFocus={() => setActive(true)}
        onBlur={() => setActive(false)}
        onKeyDown={(e) => {
          const step: Record<string, [number, number]> = { ArrowUp: [0, -30], ArrowDown: [0, 30], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }
          const s = step[e.key]
          if (s) {
            e.preventDefault()
            setPos((p) => ({ col: Math.max(0, Math.min(days.length - 1, p.col + s[0])), minute: Math.max(0, Math.min(23 * 60 + 30, p.minute + s[1])) }))
          } else if (e.key === "Enter") {
            e.preventDefault()
            commands.openQuickCreate(start, addMinutes(start, 60), false, e.currentTarget)
          }
        }}
        className={cn(
          "absolute z-20 rounded-md outline-none",
          active ? "bg-primary/10 ring-2 ring-ring" : "pointer-events-none opacity-0"
        )}
        style={{
          top: pos.minute * pxPerMin,
          height: 30 * pxPerMin,
          left: `calc(${GUTTER}px + (100% - ${GUTTER}px) * ${col / days.length} + 2px)`,
          width: `calc((100% - ${GUTTER}px) / ${days.length} - 6px)`,
        }}
      />
      <span className="sr-only" aria-live="polite">
        {active ? label : ""}
      </span>
    </>
  )
}

/** Day view, wide screens: the selected event's details, or the day's agenda when nothing is selected. */
function DayPanel({ day, occurrences }: { day: Date; occurrences: Occurrence[] }) {
  const selectedKey = useCalendar((s) => s.selectedKey)
  const set = useCalendar((s) => s.set)
  const commands = useCommands()
  const list = occurrences.filter((o) => occursOn(o, day))
  const selected = selectedKey ? list.find((o) => o.key === selectedKey) : undefined
  return (
    <aside aria-label="Day details" className="w-80 shrink-0 overflow-y-auto border-l">
      {selected ? (
        <EventDetails o={selected} onClose={() => set({ selectedKey: null })} />
      ) : (
        <div className="p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-[15px] font-semibold">{dateLong(day)}</h2>
            <span className="text-[12px] text-muted-foreground">
              {list.length} event{list.length === 1 ? "" : "s"}
            </span>
          </div>
          {list.length ? (
            <div className="-mx-1 space-y-0.5">
              {list.map((o) => (
                <EventLine key={o.key} o={o} day={day} onSelect={() => set({ selectedKey: o.key })} />
              ))}
            </div>
          ) : (
            <p className="py-6 text-center text-[13px] text-muted-foreground">Nothing planned.</p>
          )}
          <Button
            variant="outline"
            size="sm"
            className="mt-4 w-full"
            onClick={() => {
              const start = new Date(day)
              start.setHours(9, 0, 0, 0)
              commands.openCreate(start, addMinutes(start, 60), false)
            }}
          >
            <PlusIcon /> New event
          </Button>
        </div>
      )}
    </aside>
  )
}

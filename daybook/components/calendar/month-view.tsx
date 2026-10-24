"use client"

import * as React from "react"
import { DragOverlay, useDndMonitor, type DragMoveEvent, type DragStartEvent } from "@dnd-kit/core"
import { addDays, differenceInCalendarDays, isSameDay, isSameMonth, isWeekend, startOfDay } from "date-fns"
import { PlusIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { CategoryDot, Tip } from "./bits"
import { useCommands } from "./commands"
import { COLORS } from "./data"
import { useDragBridge, type DragData } from "./dnd"
import { EventBar, EventChip, EventLine } from "./event-item"
import { cellLabel, dateKey, dateShort, lastDay, parseDateKey, spansDays, weekdayNarrow, weekdayShort } from "./format"
import { useCategories, useOccurrences } from "./hooks"
import { isSpanning, laneBars, occursOn, viewRange, weekNumber, weeksOf, type Segment } from "./logic"
import { useCalendar } from "./store"
import type { Occurrence } from "./types"

const HEADER = 30
const PAD = 6

export function MonthView() {
  const { date, settings, size, now } = useCalendar(useShallow((s) => ({ date: s.date, settings: s.settings, size: s.size, now: s.now })))
  const phone = size === "sm"
  const range = React.useMemo(() => viewRange("month", date, settings, phone), [date, settings, phone])
  const weeks = React.useMemo(() => weeksOf(range), [range])
  const occurrences = useOccurrences(range.start, range.end)
  const gridRef = React.useRef<HTMLDivElement>(null)
  const [rowHeight, setRowHeight] = React.useState(0)
  const eventHeight = settings.density === "compact" ? 20 : 22
  const gap = 2
  React.useLayoutEffect(() => {
    const el = gridRef.current
    if (!el) return
    const ro = new ResizeObserver(() => setRowHeight(el.getBoundingClientRect().height / weeks.length))
    ro.observe(el)
    return () => ro.disconnect()
  }, [weeks.length])
  const capacity = Math.max(1, Math.floor((rowHeight - HEADER - PAD + gap) / (eventHeight + gap)))
  const drag = useMonthDrag(range.days, gridRef, weeks.length)
  const createDrag = useDragCreate()
  const cols = weeks[0]?.length ?? 7

  return (
    <div
      className="flex min-h-0 flex-1 flex-col"
      style={{ "--event-height": `${eventHeight}px`, "--event-gap": `${gap}px` } as React.CSSProperties}
    >
      <div
        className="grid shrink-0 border-b"
        style={{ gridTemplateColumns: `${settings.weekNumbers ? "2.25rem " : ""}repeat(${cols}, minmax(0, 1fr))` }}
        aria-hidden
      >
        {settings.weekNumbers && <div className="py-2 text-center text-[11px] text-muted-foreground">Wk</div>}
        {weeks[0]?.map((d) => (
          <div key={d.getDay()} className="py-2 text-center text-[12px] font-medium text-muted-foreground uppercase">
            {phone ? weekdayNarrow(d) : weekdayShort(d)}
          </div>
        ))}
      </div>
      <div ref={gridRef} role="grid" aria-label={`Month of ${dateShort(date)}`} className="grid min-h-0 flex-1" style={{ gridTemplateRows: `repeat(${weeks.length}, minmax(0, 1fr))` }}>
        {weeks.map((days, i) => (
          <MonthWeek
            key={dateKey(days[0])}
            days={days}
            index={i}
            month={date}
            now={now}
            occurrences={occurrences}
            capacity={capacity}
            phone={phone}
            weekNumbers={settings.weekNumbers ? weekNumber(days[0], settings.weekStartsOn) : null}
            dropTarget={drag.target}
            createRange={createDrag.range}
            onCellPointerDown={createDrag.start}
          />
        ))}
      </div>
      <DragOverlay dropAnimation={null}>{drag.active ? <DragChip o={drag.active} /> : null}</DragOverlay>
    </div>
  )
}

/** The floating chip under the pointer while an event is dragged between days. */
function DragChip({ o }: { o: Occurrence }) {
  const categories = useCategories()
  const c = COLORS[categories.get(o.event.categoryId)?.color ?? "sky"]
  return (
    <div className={cn("flex h-(--event-height,22px) w-40 cursor-grabbing items-center rounded-[5px] px-2 text-[12px] font-medium shadow-lg ring-1 ring-foreground/10", c.chip)}>
      <span className="truncate">{o.event.title}</span>
    </div>
  )
}

/** Drag between cells: the target days light up, the drop moves the event by whole days (times kept). */
function useMonthDrag(days: Date[], gridRef: React.RefObject<HTMLDivElement | null>, rows: number) {
  const bridge = useDragBridge()
  const commands = useCommands()
  const [active, setActive] = React.useState<Occurrence | null>(null)
  const [target, setTarget] = React.useState<{ from: Date; to: Date } | null>(null)
  const cols = Math.min(7, days.length)
  const targetOf = React.useCallback(
    (o: Occurrence, dx: number, dy: number) => {
      const rect = gridRef.current?.getBoundingClientRect()
      if (!rect) return null
      const shift = Math.round(dx / (rect.width / cols)) + cols * Math.round(dy / (rect.height / rows))
      const startDay = startOfDay(o.start)
      const idx = days.findIndex((d) => isSameDay(d, startDay))
      let to: Date
      if (idx !== -1 && cols < 7) to = days[Math.max(0, Math.min(days.length - 1, idx + shift))]
      else to = addDays(startDay, cols < 7 ? Math.round((shift / cols) * 7) : shift)
      return to
    },
    [days, cols, rows, gridRef]
  )
  useDndMonitor({
    onDragStart(e: DragStartEvent) {
      const data = e.active.data.current as DragData | undefined
      if (data?.area !== "month") return
      setActive(data.occurrence)
      const rect = gridRef.current?.getBoundingClientRect()
      const span = differenceInCalendarDays(lastDay(data.occurrence), data.occurrence.start)
      bridge.configure({
        step: { x: rect ? rect.width / cols : 80, y: rect ? rect.height / rows : 80 },
        onMove: (ev: DragMoveEvent) => {
          const to = targetOf(data.occurrence, ev.delta.x, ev.delta.y)
          if (!to) return
          setTarget({ from: to, to: addDays(to, span) })
          bridge.setLabel(dateShort(to))
        },
        onEnd: (ev) => {
        const o = data.occurrence
        const to = targetOf(o, ev.delta.x, ev.delta.y)
        setActive(null)
        setTarget(null)
        if (!to) return
        const days = differenceInCalendarDays(to, startOfDay(o.start))
        if (!days) return
        commands.move(o, addDays(o.start, days), addDays(o.end, days))
        },
        onCancel: () => {
          setActive(null)
          setTarget(null)
        },
      })
    },
  })
  return { active, target }
}

/** Press on an empty day and drag across others: a multi-day all-day event. A plain click opens Create (9–10 AM). */
function useDragCreate() {
  const commands = useCommands()
  const [range, setRange] = React.useState<{ from: Date; to: Date } | null>(null)
  const start = React.useCallback(
    (day: Date, e: React.PointerEvent<HTMLElement>) => {
      if (e.button !== 0 || e.pointerType !== "mouse") return
      const origin = day
      let current = day
      let moved = false
      const cellAt = (x: number, y: number) => {
        const el = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-month-cell]")
        return el?.dataset.date ? parseDateKey(el.dataset.date) : null
      }
      const move = (ev: PointerEvent) => {
        const d = cellAt(ev.clientX, ev.clientY)
        if (!d || isSameDay(d, current)) return
        current = d
        moved = true
        setRange(d < origin ? { from: d, to: origin } : { from: origin, to: d })
      }
      const up = (ev: PointerEvent) => {
        window.removeEventListener("pointermove", move)
        window.removeEventListener("pointerup", up)
        setRange(null)
        if (!moved || isSameDay(current, origin)) return
        const from = current < origin ? current : origin
        const to = current < origin ? origin : current
        const cell = document.querySelector(`[data-month-cell][data-date="${dateKey(to)}"]`)
        commands.openQuickCreate(from, addDays(to, 1), true, cell ?? { getBoundingClientRect: () => new DOMRect(ev.clientX, ev.clientY, 1, 1) })
        suppressClick = Date.now()
      }
      window.addEventListener("pointermove", move)
      window.addEventListener("pointerup", up)
    },
    [commands]
  )
  return { range, start }
}

let suppressClick = 0

function MonthWeek({
  days,
  index,
  month,
  now,
  occurrences,
  capacity,
  phone,
  weekNumbers,
  dropTarget,
  createRange,
  onCellPointerDown,
}: {
  days: Date[]
  index: number
  month: Date
  now: Date
  occurrences: Occurrence[]
  capacity: number
  phone: boolean
  weekNumbers: number | null
  dropTarget: { from: Date; to: Date } | null
  createRange: { from: Date; to: Date } | null
  onCellPointerDown: (day: Date, e: React.PointerEvent<HTMLElement>) => void
}) {
  const commands = useCommands()
  const set = useCalendar((s) => s.set)
  const selected = useCalendar((s) => s.date)
  const cols = days.length
  const weekStart = startOfDay(days[0])
  const weekEnd = addDays(startOfDay(days[cols - 1]), 1)

  const layout = React.useMemo(() => {
    const inWeek = occurrences.filter((o) => o.start < weekEnd && o.end > weekStart)
    const bars = laneBars(inWeek.filter((o) => isSpanning(o) || spansDays(o)), days)
    const occupied = days.map((_, c) => new Set(bars.filter((b) => b.from <= c && b.to >= c).map((b) => b.lane)))
    const singles = days.map((d, c) => {
      const list = inWeek.filter((o) => !isSpanning(o) && !spansDays(o) && isSameDay(o.start, d))
      let lane = 0
      return list.map((o) => {
        while (occupied[c].has(lane)) lane++
        return { o, lane: lane++ }
      })
    })
    const needed = days.map((_, c) => Math.max(0, ...[...occupied[c]].map((l) => l + 1), ...singles[c].map((s) => s.lane + 1)))
    const visible = needed.map((n) => (n > capacity ? capacity - 1 : capacity))
    const hidden = days.map((_, c) => [...bars.filter((b) => b.from <= c && b.to >= c && b.lane >= visible[c]).map((b) => b.item), ...singles[c].filter((s) => s.lane >= visible[c]).map((s) => s.o)])
    const all = days.map((d) => inWeek.filter((o) => occursOn(o, d)))
    // Bars split where a busy day hides their lane.
    const runs: (Segment<Occurrence> & { key: string; title: boolean })[] = []
    for (const b of bars) {
      let runFrom = -1
      for (let c = b.from; c <= b.to + 1; c++) {
        const shows = c <= b.to && b.lane < visible[c]
        if (shows && runFrom === -1) runFrom = c
        if (!shows && runFrom !== -1) {
          runs.push({
            ...b,
            from: runFrom,
            to: c - 1,
            continues: b.continues || runFrom > b.from,
            continued: b.continued || c - 1 < b.to,
            key: `${b.item.key}:${index}:${runFrom}`,
            title: true,
          })
          runFrom = -1
        }
      }
    }
    return { runs, singles, visible, hidden, all }
  }, [occurrences, days, capacity, index, weekStart, weekEnd])

  const focusCell = (d: Date) => {
    set({ date: d })
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-month-cell][data-date="${dateKey(d)}"]`)?.focus())
  }
  const onKey = (d: Date, e: React.KeyboardEvent) => {
    const moves: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (moves[e.key] !== undefined) {
      e.preventDefault()
      let next = addDays(d, moves[e.key])
      if (cols < 7) while (isWeekend(next)) next = addDays(next, moves[e.key] > 0 ? 1 : -1)
      focusCell(next)
    } else if (e.key === "Enter") {
      e.preventDefault()
      commands.goTo(d, "day")
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault()
      focusCell(e.key === "Home" ? days[0] : days[cols - 1])
    }
  }

  const inRange = (d: Date, r: { from: Date; to: Date } | null) => !!r && d >= startOfDay(r.from) && d <= startOfDay(r.to)

  return (
    <div role="row" className="relative grid min-h-0 border-b last:border-b-0" style={{ gridTemplateColumns: `${weekNumbers !== null ? "2.25rem " : ""}repeat(${cols}, minmax(0, 1fr))` }}>
      {weekNumbers !== null && (
        <div role="rowheader" className="flex justify-center border-r pt-2 font-mono text-[11px] text-muted-foreground tabular-nums" aria-label={`Week ${weekNumbers}`}>
          {weekNumbers}
        </div>
      )}
      {days.map((d, c) => {
        const today = isSameDay(d, now)
        const outside = !isSameMonth(d, month)
        const isSel = isSameDay(d, selected)
        const count = layout.all[c].length
        return (
          <div
            key={dateKey(d)}
            role="gridcell"
            data-month-cell=""
            data-date={dateKey(d)}
            tabIndex={isSel ? 0 : -1}
            aria-selected={isSel}
            onKeyDown={(e) => e.target === e.currentTarget && onKey(d, e)}
            onPointerDown={(e) => !phone && onCellPointerDown(d, e)}
            onClick={(e) => {
              if (Date.now() - suppressClick < 300 || e.detail > 1) return
              set({ date: d })
              if (phone) set({ daySheet: d })
              else {
                const start = new Date(d)
                start.setHours(9, 0, 0, 0)
                commands.openCreate(start, new Date(start.getTime() + 3600000), false)
              }
            }}
            className={cn(
              "relative min-w-0 cursor-default border-r outline-none last:border-r-0 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
              isWeekend(d) && "bg-muted/20",
              outside && "bg-muted/25",
              today && "bg-accent/40",
              (inRange(d, dropTarget) || inRange(d, createRange)) && "bg-accent",
              isSel && "after:pointer-events-none after:absolute after:inset-0.5 after:rounded-md after:ring-1 after:ring-primary"
            )}
          >
            <span className="sr-only">{cellLabel(d, count, today)}</span>
            <div className={cn("flex h-[30px] items-start justify-between px-1.5 pt-1.5", phone && "h-auto flex-col items-center gap-1 px-0")}>
              <button
                aria-hidden
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation()
                  commands.goTo(d, "day")
                }}
                title={`Open ${dateShort(d)} in Day view`}
                className={cn(
                  "inline-flex size-6 items-center justify-center rounded-full font-mono text-[13px] tabular-nums outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
                  outside && "text-muted-foreground",
                  today && "bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                )}
              >
                {d.getDate()}
              </button>
              {phone && count > 0 && <PhoneDots list={layout.all[c]} />}
            </div>
            {/* The day's events live inside its cell (so the grid reads right); bars reach across the next cells. */}
            {!phone &&
              layout.runs
                .filter((r) => r.from === c)
                .map((r) => {
                  const span = r.to - r.from + 1
                  return (
                    <div
                      key={r.key}
                      className="absolute z-[1] min-w-0 px-0.5"
                      style={{ top: lane(r.lane), left: 0, width: `calc(${span} * (100% + 1px) - 1px)` }}
                    >
                      <EventBar o={r.item} dragId={`move:${r.key}`} area="month" continues={r.continues} continued={r.continued} />
                    </div>
                  )
                })}
            {!phone &&
              layout.singles[c]
                .filter((s) => s.lane < layout.visible[c])
                .map((s) => (
                  <div key={`${s.o.key}:${c}`} className="absolute inset-x-0 z-[1] min-w-0 px-1" style={{ top: lane(s.lane) }}>
                    <EventChip o={s.o} dragId={`move:${s.o.key}:${index}`} />
                  </div>
                ))}
            {!phone && layout.hidden[c].length > 0 && (
              <div className="absolute inset-x-0 z-[1] min-w-0 px-1" style={{ top: lane(layout.visible[c]) }}>
                <MoreEvents day={d} list={layout.all[c]} hidden={layout.hidden[c].length} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}

const lane = (n: number) => `calc(${HEADER}px + ${n} * (var(--event-height) + var(--event-gap)))`

/** Phones: up to three category dots per day, then +N. */
function PhoneDots({ list }: { list: Occurrence[] }) {
  const categories = useCategories()
  return (
    <span className="mt-1 flex items-center gap-0.5" aria-hidden>
      {list.slice(0, 3).map((o) => (
        <CategoryDot key={o.key} category={categories.get(o.event.categoryId)} className="size-1.5" />
      ))}
      {list.length > 3 && <span className="font-mono text-[9px] text-muted-foreground">+{list.length - 3}</span>}
    </span>
  )
}

/** "+ N more": every event of the day with its full title, time and category, and Add event. */
function MoreEvents({ day, list, hidden }: { day: Date; list: Occurrence[]; hidden: number }) {
  const commands = useCommands()
  const [open, setOpen] = React.useState(false)
  const trigger = React.useRef<HTMLButtonElement>(null)
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <Tip label={`${list.length} events on ${dateShort(day)}`}>
        <PopoverTrigger
          render={
            <button
              ref={trigger}
              type="button"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="flex h-(--event-height) w-full items-center rounded-[5px] px-1.5 text-[12px] font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            />
          }
        >
          + {hidden} more
        </PopoverTrigger>
      </Tip>
      <PopoverContent align="start" aria-label={`Events on ${dateShort(day)}`} className="w-72 gap-1 p-1.5" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-baseline justify-between px-2 pt-1 pb-1.5">
          <span className="text-[13px] font-semibold">
            {weekdayShort(day)} {day.getDate()}
          </span>
          <span className="text-[11px] text-muted-foreground">
            {list.length} event{list.length === 1 ? "" : "s"}
          </span>
        </div>
        <div className="max-h-80 overflow-y-auto">
          {list.map((o) => (
            <EventLine
              key={o.key}
              o={o}
              day={day}
              onSelect={(el) => {
                setOpen(false)
                commands.openQuickView(o.key, document.querySelector(`[role="row"] [data-occurrence-key="${CSS.escape(o.key)}"]`) ?? trigger.current ?? el)
              }}
            />
          ))}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="mt-1 justify-start text-muted-foreground"
          onClick={() => {
            setOpen(false)
            const start = new Date(day)
            start.setHours(9, 0, 0, 0)
            commands.openCreate(start, new Date(start.getTime() + 3600000), false)
          }}
        >
          <PlusIcon /> Add event
        </Button>
      </PopoverContent>
    </Popover>
  )
}

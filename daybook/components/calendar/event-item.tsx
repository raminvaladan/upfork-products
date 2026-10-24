"use client"

import * as React from "react"
import { useDraggable } from "@dnd-kit/core"
import { MapPinIcon, RepeatIcon } from "lucide-react"
import { cn } from "@/lib/utils"
import { AvatarStack, OOO, OwnerMark, PAST, useEventLook } from "./bits"
import { useCommands } from "./commands"
import { justDragged, type DragData } from "./dnd"
import { dateLong, monthDay, spansDays, time, timeRange, timeShort, when } from "./format"
import { useHoverIntent } from "./event-popovers"
import { plainText } from "./logic"
import { usePeople } from "./hooks"
import { useCalendar } from "./store"
import type { Occurrence } from "./types"

/** "Thursday, October 15, 10:00 – 11:00 AM, Business, Conference Room A": everything about an event but its title. */
export function useEventDetails(o: Occurrence) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { category, ooo } = useEventLook(o)
  const people = usePeople()
  const owner = o.owner ? people.get(o.owner)?.name : null
  return [
    when(o, hour12).replace(" · ", ", "),
    ooo ? "Out of office" : category?.name,
    o.event.location,
    owner ? `${owner}'s calendar` : null,
    o.event.recurrence ? "Repeats" : null,
  ]
    .filter(Boolean)
    .join(", ")
}

/**
 * Everything an event element does: click opens the quick view, double-click or Enter the editor, Delete asks to
 * delete, hovering shows the preview card, Space or a drag moves it.
 */
export function useEventProps(o: Occurrence, drag: { id: string; area: DragData["area"]; disabled?: boolean }) {
  const commands = useCommands()
  const hover = useHoverIntent()
  const details = useEventDetails(o)
  const selected = useCalendar((s) => s.selectedKey === o.key)
  const draggable = useDraggable({ id: drag.id, data: { kind: "move", occurrence: o, area: drag.area } satisfies DragData, disabled: drag.disabled })
  const { listeners, attributes, setNodeRef, isDragging } = draggable
  const props = {
    ref: setNodeRef,
    ...attributes,
    role: "button",
    tabIndex: 0,
    "aria-roledescription": "event",
    "aria-pressed": undefined,
    "data-occurrence-key": o.key,
    "data-selected": selected || undefined,
    "data-dragging": isDragging || undefined,
    ...listeners,
    onClick: (e: React.MouseEvent<HTMLElement>) => {
      e.stopPropagation()
      if (e.detail > 1 || justDragged()) return
      commands.openQuickView(o.key, e.currentTarget)
    },
    onDoubleClick: (e: React.MouseEvent) => {
      e.stopPropagation()
      commands.openEdit(o.key)
    },
    onKeyDown: (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key === "Enter") {
        e.preventDefault()
        e.stopPropagation()
        commands.openEdit(o.key)
        return
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault()
        e.stopPropagation()
        commands.remove(o)
        return
      }
      listeners?.onKeyDown?.(e)
    },
    onPointerDown: (e: React.PointerEvent) => {
      e.stopPropagation()
      hover.cancel()
      listeners?.onPointerDown?.(e)
    },
    onPointerEnter: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "mouse") hover.enter(o.key, e.currentTarget)
    },
    onPointerLeave: () => hover.leave(),
    onFocus: undefined,
  }
  // The accessible name is what the event shows plus these details (read after it, hidden on screen).
  const sr = <span className="sr-only">, {details}</span>
  return { props, isDragging, sr }
}

const chipBase =
  "group/event relative flex w-full min-w-0 cursor-pointer items-center gap-1 overflow-hidden text-left text-[12px] leading-none font-medium outline-none select-none transition-[background-color,opacity,box-shadow] duration-150 ease-out focus-visible:ring-2 focus-visible:ring-ring data-dragging:cursor-grabbing data-dragging:opacity-40 data-selected:ring-2 data-selected:ring-ring/60 motion-reduce:transition-none"

/** A timed event in a month cell: accent bar, time in Geist Mono, title. Lighter than all-day chips. */
export function EventChip({ o, dragId, className }: { o: Occurrence; dragId: string; className?: string }) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { colors, ooo, past } = useEventLook(o)
  const { props, sr } = useEventProps(o, { id: dragId, area: "month" })
  return (
    <div
      {...props}
      className={cn(
        chipBase,
        "h-(--event-height) rounded-[5px] pr-1 pl-2.5 before:absolute before:inset-y-[5px] before:left-1 before:w-[3px] before:rounded-full",
        ooo ? OOO : past ? cn(colors.fill, colors.bar, PAST) : cn(colors.soft, colors.hover, colors.bar),
        className
      )}
    >
      <OwnerMark id={o.owner} className="-ml-0.5" />
      <time className="shrink-0 font-mono text-[11px] font-normal tabular-nums opacity-85">{timeShort(o.start, hour12)}</time>
      <span className="truncate">{o.event.title}</span>
      {sr}
    </div>
  )
}

/**
 * An all-day or multi-day event across cells: filled, rounded only at its true start and end, the title at the
 * start of each row (with ← when it began earlier).
 */
export function EventBar({
  o,
  dragId,
  area,
  continues,
  continued,
  showTitle = true,
  className,
  style,
}: {
  o: Occurrence
  dragId: string
  area: DragData["area"]
  continues: boolean
  continued: boolean
  showTitle?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { colors, ooo, past } = useEventLook(o)
  const { props, sr } = useEventProps(o, { id: dragId, area })
  return (
    <div
      {...props}
      style={style}
      className={cn(
        chipBase,
        "h-(--event-height) px-2",
        !continues && "rounded-l-[5px] before:absolute before:inset-y-[5px] before:left-1 before:w-[3px] before:rounded-full",
        !continued && "rounded-r-[5px]",
        !continues && "pl-2.5",
        ooo ? OOO : past ? cn(colors.fill, !continues && colors.bar, PAST) : cn(colors.chip, colors.hover, !continues && colors.bar),
        className
      )}
    >
      {showTitle && (
        <>
          {continues && <span aria-hidden className="shrink-0 opacity-70">←</span>}
          <OwnerMark id={o.owner} />
          {!o.allDay && !continues && <time className="shrink-0 font-mono text-[11px] font-normal tabular-nums opacity-85">{timeShort(o.start, hour12)}</time>}
          <span className="truncate">{o.event.title}</span>
          {continued && spansDays(o) && <span aria-hidden className="ml-auto shrink-0 pl-1 opacity-70">→</span>}
        </>
      )}
      {showTitle ? (
        sr
      ) : (
        <span className="sr-only">
          {o.event.title}
          {sr}
        </span>
      )}
    </div>
  )
}

/**
 * A timed event in the week or day grid. Narrow blocks show the title only; tall ones add the time, the place and
 * (from two hours) the people. The bottom edge resizes.
 */
export function EventBlock({
  o,
  dragId,
  height,
  narrow,
  style,
  preview,
}: {
  o: Occurrence
  dragId: string
  height: number
  narrow: boolean
  style: React.CSSProperties
  /** Drawn while a drag shows where it would land. */
  preview?: { start: Date; end: Date }
}) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { colors, ooo, past } = useEventLook(o)
  const { props, sr } = useEventProps(o, { id: dragId, area: "grid" })
  const { setNodeRef: setResizeRef, attributes: resizeAttributes, listeners: resizeListeners } = useDraggable({
    id: `resize:${dragId}`,
    data: { kind: "resize", occurrence: o, area: "grid" } satisfies DragData,
  })
  const start = preview?.start ?? o.start
  const end = preview?.end ?? o.end
  const minutes = (end.getTime() - start.getTime()) / 60000
  const oneLine = height < 38
  const people = [...new Set([o.event.organizerId, ...(o.event.attendees ?? []).map((a) => a.personId)].filter(Boolean) as string[])]
  return (
    <div
      {...props}
      style={style}
      className={cn(
        chipBase,
        "absolute isolate flex-col items-stretch justify-start gap-0.5 rounded-md bg-background py-1 pr-1.5 pl-2.5 shadow-[0_0_0_1px_var(--background)] before:absolute before:inset-y-1 before:left-1 before:z-10 before:w-[3px] before:rounded-full hover:z-10 focus-visible:z-10 data-dragging:shadow-lg",
        ooo || past ? "text-muted-foreground" : colors.text,
        !ooo && colors.bar,
        past && "before:opacity-60",
        oneLine && "flex-row items-center gap-1 py-0",
        narrow && "pr-1 pl-2 before:left-0.5"
      )}
    >
      <span aria-hidden className={cn("absolute inset-0 -z-10 rounded-md transition-colors duration-150", ooo ? OOO : cn(colors.fill, colors.fillHover), past && "opacity-45")} />
      <div className={cn("flex min-w-0 items-center gap-1", !oneLine && "items-start")}>
        <OwnerMark id={o.owner} className={cn(!oneLine && "mt-px")} />
        <span className={cn("min-w-0 font-semibold", oneLine ? "truncate" : narrow ? "text-[11px] leading-tight [overflow-wrap:anywhere]" : "line-clamp-2 leading-tight")}>
          {o.event.title}
        </span>
        {o.event.recurrence && !narrow && !oneLine && <RepeatIcon aria-hidden className="mt-0.5 ml-auto size-3 shrink-0 opacity-60" />}
      </div>
      {!narrow && (
        <time className={cn("shrink-0 truncate font-mono text-[11px] font-normal tabular-nums opacity-85", oneLine && "ml-0.5")}>
          {oneLine ? timeShort(start, hour12) : timeRange(start, end, hour12)}
        </time>
      )}
      {!narrow && height >= 64 && o.event.location && (
        <span className="flex min-w-0 items-center gap-1 text-[11px] font-normal opacity-85">
          <MapPinIcon aria-hidden className="size-3 shrink-0" />
          <span className="truncate">{o.event.location}</span>
        </span>
      )}
      {!narrow && minutes >= 120 && height >= 96 && people.length > 1 && <AvatarStack ids={people} max={4} size="xs" className={cn("mt-auto pb-0.5 pl-0.5", past && "opacity-60")} />}
      {sr}
      {!preview && (
        <div
          ref={setResizeRef}
          {...resizeAttributes}
          {...resizeListeners}
          role={undefined}
          tabIndex={undefined}
          aria-hidden
          onPointerDown={(e) => {
            e.stopPropagation()
            resizeListeners?.onPointerDown?.(e)
          }}
          onClick={(e) => e.stopPropagation()}
          className="absolute inset-x-1 bottom-0 h-2 cursor-ns-resize rounded-b-md opacity-0 group-hover/event:opacity-100 after:absolute after:bottom-0.5 after:left-1/2 after:h-0.5 after:w-5 after:-translate-x-1/2 after:rounded-full after:bg-current after:opacity-40"
        />
      )}
    </div>
  )
}

/** A compact row (agenda-like) for popover lists: category bar, time, title, place. */
export function EventLine({ o, day, onSelect }: { o: Occurrence; day?: Date; onSelect: (el: HTMLElement) => void }) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { colors, ooo, past, category } = useEventLook(o)
  const details = useEventDetails(o)
  const multi = spansDays(o)
  return (
    <button
      type="button"
      data-occurrence-key={o.key}
      onClick={(e) => onSelect(e.currentTarget)}
      className={cn(
        "group/line relative flex w-full items-center gap-2.5 rounded-md py-1.5 pr-2 pl-3.5 text-left outline-none before:absolute before:inset-y-1.5 before:left-1 before:w-[3px] before:rounded-full hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring",
        ooo ? "before:bg-muted-foreground/40" : colors.bar,
        past && "text-muted-foreground before:opacity-60"
      )}
    >
      <span className="w-14 shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
        {o.allDay || (multi && day && !sameDayStart(o, day)) ? "All day" : time(o.start, hour12)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <OwnerMark id={o.owner} />
          <span className="truncate text-[13px] font-medium">{o.event.title}</span>
        </span>
        <span className="block truncate text-[11px] text-muted-foreground">
          {[multi ? `${monthDay(o.start)} – ${monthDay(new Date(o.end.getTime() - 1))}` : null, ooo ? "Out of office" : category?.name, o.event.location]
            .filter(Boolean)
            .join(" · ")}
        </span>
      </span>
      <span className="sr-only">, {details}</span>
    </button>
  )
}

const sameDayStart = (o: Occurrence, day: Date) => o.start.toDateString() === day.toDateString()

/** The description as plain text (for clamps and labels). */
export const summary = (o: Occurrence) => plainText(o.event.description)
export { dateLong }

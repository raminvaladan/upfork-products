"use client"

import * as React from "react"
import { Popover as PopoverPrimitive } from "@base-ui/react/popover"
import { useShallow } from "zustand/react/shallow"
import { PreviewCard } from "@base-ui/react/preview-card"
import {
  BellIcon,
  CalendarIcon,
  CopyIcon,
  Link2Icon,
  MapPinIcon,
  PencilIcon,
  RepeatIcon,
  Trash2Icon,
  UsersIcon,
  VideoIcon,
  XIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { cn } from "@/lib/utils"
import { AvatarStack, CategoryDot, PersonRow, Tip, useEventLook } from "./bits"
import { useCommands } from "./commands"
import { justDragged } from "./dnd"
import { COLORS } from "./data"
import { dateShort, duration, monthDay, rangeTitle, spansDays, timeRange, when } from "./format"
import { usePeople } from "./hooks"
import { describe } from "./recurrence"
import { RichText } from "./rich-text"
import { useCalendar, useCalendarApi, type Anchor } from "./store"
import type { Occurrence } from "./types"
import { cityOf } from "./tz"

// ── Hover intent ──────────────────────────────────────────────────────────────────────────────────────────────────

interface HoverIntent {
  enter: (key: string, el: Element) => void
  leave: () => void
  /** A press on an event (a click, the start of a drag): no preview now or about to open. */
  cancel: () => void
}

const HoverContext = React.createContext<HoverIntent>({ enter: () => {}, leave: () => {}, cancel: () => {} })
export const useHoverIntent = () => React.useContext(HoverContext)

/** Opens the preview card after a short rest on an event, keeps it while the pointer is on the card. */
export function HoverProvider({ children }: { children: React.ReactNode }) {
  const store = useCalendarApi()
  const timers = React.useRef<{ open?: ReturnType<typeof setTimeout>; close?: ReturnType<typeof setTimeout> }>({})
  const value = React.useMemo<HoverIntent>(
    () => ({
      enter(key, el) {
        // The event that lands under the pointer after a drop doesn't count as a hover.
        if (justDragged()) return
        clearTimeout(timers.current.close)
        clearTimeout(timers.current.open)
        const s = store.getState()
        if (s.hover?.key === key) return
        timers.current.open = setTimeout(
          () => {
            const st = store.getState()
            if (st.dragging || st.quickView || st.quickCreate || !el.isConnected) return
            st.set({ hover: { key, anchor: el } })
          },
          s.hover ? 120 : 550
        )
      },
      leave() {
        clearTimeout(timers.current.open)
        clearTimeout(timers.current.close)
        timers.current.close = setTimeout(() => store.getState().set({ hover: null }), 160)
      },
      cancel() {
        clearTimeout(timers.current.open)
        clearTimeout(timers.current.close)
        if (store.getState().hover) store.getState().set({ hover: null })
      },
    }),
    [store]
  )
  React.useEffect(() => () => (clearTimeout(timers.current.open), clearTimeout(timers.current.close)), [])
  return (
    <HoverContext.Provider value={value}>
      {children}
      <EventHoverCard
        onEnter={() => clearTimeout(timers.current.close)}
        onLeave={value.leave}
      />
    </HoverContext.Provider>
  )
}

const popupClass =
  "z-50 origin-(--transform-origin) rounded-xl bg-popover text-popover-foreground shadow-lg ring-1 ring-foreground/10 outline-hidden duration-150 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 motion-reduce:animate-none"

function EventHoverCard({ onEnter, onLeave }: { onEnter: () => void; onLeave: () => void }) {
  const hover = useCalendar((s) => s.hover)
  const set = useCalendar((s) => s.set)
  const commands = useCommands()
  const live = hover ? commands.find(hover.key) : null
  // The card keeps what it showed while it fades out (it closes before its content would otherwise go blank).
  const [last, setLast] = React.useState<Occurrence | null>(null)
  if (live && live.key !== last?.key) setLast(live)
  const o = live ?? last
  return (
    <PreviewCard.Root open={!!(hover && live)} onOpenChange={(open) => !open && set({ hover: null })}>
      <PreviewCard.Portal>
        <PreviewCard.Positioner anchor={hover?.anchor} side="right" align="start" sideOffset={8} collisionPadding={12} className="isolate z-50">
          <PreviewCard.Popup onPointerEnter={onEnter} onPointerLeave={onLeave} className={cn(popupClass, "w-72 p-3.5")}>
            {o && <EventSummary o={o} />}
          </PreviewCard.Popup>
        </PreviewCard.Positioner>
      </PreviewCard.Portal>
    </PreviewCard.Root>
  )
}

/** The hover card's content: what, when, where, who, and the first lines of the description. */
function EventSummary({ o }: { o: Occurrence }) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { category, ooo } = useEventLook(o)
  const people = usePeople()
  const ids = (o.event.attendees ?? []).map((a) => a.personId)
  const organizer = people.get(o.event.organizerId ?? "")
  return (
    <div className="space-y-2.5">
      <div>
        <div className="mb-1 flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
          <CategoryDot category={ooo ? undefined : category} />
          {ooo ? "Out of office" : category?.name}
          {o.event.recurrence && (
            <>
              <span aria-hidden>·</span>
              <RepeatIcon aria-hidden className="size-3" /> Repeats
            </>
          )}
        </div>
        <div className="text-[15px] leading-snug font-semibold">{o.event.title}</div>
        <div className="mt-0.5 text-[12px] text-muted-foreground tabular-nums">{when(o, hour12)}</div>
      </div>
      {o.event.location && (
        <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
          <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
          <span className="truncate">{o.event.location}</span>
        </div>
      )}
      {(organizer || ids.length > 0) && (
        <div className="flex items-center gap-2">
          <AvatarStack ids={[...(organizer ? [organizer.id] : []), ...ids.filter((id) => id !== organizer?.id)]} max={5} />
          <span className="truncate text-[12px] text-muted-foreground">
            {organizer ? `${organizer.name.split(" ")[0]} organizes` : ""}
            {ids.length ? `${organizer ? " · " : ""}${ids.length} guest${ids.length === 1 ? "" : "s"}` : ""}
          </span>
        </div>
      )}
      {o.event.description && <RichText value={o.event.description} className="line-clamp-3 text-[12px] [&_ul]:hidden" />}
    </div>
  )
}

// ── Details (quick view and the Day view's side panel) ────────────────────────────────────────────────────────────

export function EventDetails({ o, onClose, className }: { o: Occurrence; onClose?: () => void; className?: string }) {
  const commands = useCommands()
  const { hour12, tz } = useCalendar(useShallow((s) => ({ hour12: s.settings.hour12, tz: s.settings.timeZone })))
  const me = useCalendar((s) => s.me)
  const { category, ooo } = useEventLook(o)
  const people = usePeople()
  const e = o.event
  const attendees = e.attendees ?? []
  const organizerId = e.organizerId ?? me
  const mine = attendees.find((a) => a.personId === me)
  const counts = {
    yes: attendees.filter((a) => a.rsvp === "accepted").length + (attendees.some((a) => a.personId === organizerId) ? 0 : 1),
    maybe: attendees.filter((a) => a.rsvp === "tentative").length,
    no: attendees.filter((a) => a.rsvp === "declined").length,
    waiting: attendees.filter((a) => a.rsvp === "pending").length,
  }
  const otherZone = !o.allDay && e.timeZone && e.timeZone !== tz
  const action = (label: string, Icon: typeof PencilIcon, onClick: () => void, destructive = false) => (
    <Tip label={label}>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        onClick={onClick}
        className={cn("text-muted-foreground hover:text-foreground", destructive && "hover:bg-destructive/10 hover:text-destructive")}
      >
        <Icon />
      </Button>
    </Tip>
  )
  return (
    <div className={cn("flex flex-col", className)}>
      <div className="flex items-center gap-0.5 px-2 pt-2">
        {action("Edit", PencilIcon, () => commands.openEdit(o.key))}
        {action("Duplicate", CopyIcon, () => commands.duplicate(o))}
        {action("Copy link", Link2Icon, () => commands.copyLink(o))}
        {action("Delete", Trash2Icon, () => commands.remove(o), true)}
        {onClose && (
          <Button type="button" variant="ghost" size="icon-sm" aria-label="Close" onClick={onClose} className="ml-auto text-muted-foreground">
            <XIcon />
          </Button>
        )}
      </div>
      <div className="space-y-4 px-4 pt-1 pb-4">
        <div className="flex gap-3">
          <span aria-hidden className={cn("mt-1.5 h-[calc(100%-6px)] w-1 shrink-0 rounded-full", ooo ? "bg-muted-foreground/40" : COLORS[category?.color ?? "sky"].dot)} />
          <div className="min-w-0">
            <h2 className="text-[17px] leading-snug font-semibold text-balance">{e.title}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-[12px] text-muted-foreground">
              <CategoryDot category={ooo ? undefined : category} />
              {ooo ? "Out of office" : category?.name}
              {o.owner && <span>· {people.get(o.owner)?.name}&apos;s calendar</span>}
            </p>
          </div>
        </div>
        <ul className="space-y-2.5 text-[13px]">
          <li className="flex gap-2.5">
            <CalendarIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0">
              <div className="tabular-nums">
                {spansDays(o) && o.allDay ? `${rangeTitle(o.start, new Date(o.end.getTime() - 1))}` : when(o, hour12).replace(" · ", " · ")}
              </div>
              {!o.allDay && !spansDays(o) && (
                <div className="text-[12px] text-muted-foreground">{duration(Math.round((o.end.getTime() - o.start.getTime()) / 60000))}</div>
              )}
              {otherZone && <div className="text-[12px] text-muted-foreground">Set in {cityOf(e.timeZone!)} time</div>}
              {e.recurrence && (
                <div className="mt-0.5 flex items-center gap-1 text-[12px] text-muted-foreground">
                  <RepeatIcon aria-hidden className="size-3" />
                  {describe(e.recurrence, e.allDay ? new Date(`${e.start}T00:00`) : o.start)}
                </div>
              )}
            </div>
          </li>
          {e.location && (
            <li className="flex gap-2.5">
              <MapPinIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span>{e.location}</span>
            </li>
          )}
          {e.videoUrl && (
            <li className="flex items-center gap-2.5">
              <VideoIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
              <Button nativeButton={false} size="sm" render={<a href={e.videoUrl} target="_blank" rel="noreferrer noopener" />}>
                Join video call
              </Button>
              <span className="truncate font-mono text-[11px] text-muted-foreground">{e.videoUrl.replace(/^https?:\/\//, "")}</span>
            </li>
          )}
          {e.reminders && e.reminders.length > 0 && (
            <li className="flex gap-2.5">
              <BellIcon aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="text-muted-foreground">{e.reminders.map((m) => `${duration(m)} before`).join(", ")}</span>
            </li>
          )}
        </ul>
        {(attendees.length > 0 || e.organizerId) && (
          <div>
            <div className="mb-2 flex items-center gap-2 text-[12px] text-muted-foreground">
              <UsersIcon aria-hidden className="size-4" />
              <span>
                {attendees.length + (attendees.some((a) => a.personId === organizerId) ? 0 : 1)} people
                {" · "}
                {[counts.yes && `${counts.yes} yes`, counts.maybe && `${counts.maybe} maybe`, counts.no && `${counts.no} no`, counts.waiting && `${counts.waiting} awaiting`]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            </div>
            <div className="space-y-2 pl-0.5">
              <PersonRow person={people.get(organizerId)} organizer />
              {attendees
                .filter((a) => a.personId !== organizerId)
                .map((a) => (
                  <PersonRow key={a.personId} person={people.get(a.personId)} attendee={a} />
                ))}
            </div>
          </div>
        )}
        {e.description && <RichText value={e.description} className="border-t pt-3" />}
        {mine && organizerId !== me && (
          <div className="flex items-center gap-2 border-t pt-3">
            <span className="text-[12px] font-medium">Going?</span>
            <div className="ml-auto flex gap-1">
              {(
                [
                  ["accepted", "Yes"],
                  ["tentative", "Maybe"],
                  ["declined", "No"],
                ] as const
              ).map(([value, label]) => (
                <Button
                  key={value}
                  type="button"
                  size="sm"
                  variant={mine.rsvp === value ? "default" : "outline"}
                  aria-pressed={mine.rsvp === value}
                  onClick={() => commands.rsvp(o, value)}
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Single click on an event: its details next to it, with Edit, Duplicate, Copy link and Delete. */
export function EventQuickView() {
  const quickView = useCalendar((s) => s.quickView)
  const events = useCalendar((s) => s.events)
  const phone = useCalendar((s) => s.size === "sm")
  const set = useCalendar((s) => s.set)
  const commands = useCommands()
  // Re-read on every change (an RSVP, an undo) so the card never shows stale details.
  const live = React.useMemo(() => (quickView ? commands.find(quickView.key) : null), [quickView, commands, events]) // eslint-disable-line react-hooks/exhaustive-deps
  // What it showed stays while it closes, so it never fades out empty.
  const [last, setLast] = React.useState<Occurrence | null>(null)
  if (live && live !== last) setLast(live)
  const o = live ?? last
  const anchor = quickView?.anchor
  const close = () => set({ quickView: null })
  if (phone)
    return (
      <Sheet open={!!(quickView && live)} onOpenChange={(open) => !open && close()}>
        <SheetContent side="bottom" showCloseButton={false} className="max-h-[85dvh] gap-0 overflow-y-auto rounded-t-2xl p-0 pb-[env(safe-area-inset-bottom)]">
          <SheetTitle className="sr-only">{o ? o.event.title : "Event"}</SheetTitle>
          <SheetDescription className="sr-only">Event details</SheetDescription>
          {o && <EventDetails o={o} onClose={close} />}
        </SheetContent>
      </Sheet>
    )
  return (
    <PopoverPrimitive.Root open={!!(quickView && live)} onOpenChange={(open) => !open && close()}>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner anchor={resolveAnchor(anchor)} side="right" align="start" sideOffset={8} collisionPadding={12} className="isolate z-50">
          <PopoverPrimitive.Popup
            aria-label={o ? `${o.event.title} details` : "Event details"}
            finalFocus={() => (anchor instanceof HTMLElement && anchor.isConnected ? anchor : true)}
            className={cn(popupClass, "max-h-[min(640px,calc(100dvh-24px))] w-[22rem] max-w-[calc(100vw-24px)] overflow-y-auto")}
          >
            {o && <EventDetails o={o} onClose={close} />}
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

/** An anchor that may have left the page (the view re-rendered): find the event again by its key, else keep the rectangle. */
function resolveAnchor(anchor: Anchor | undefined) {
  if (!anchor) return undefined
  if (anchor instanceof Element && !anchor.isConnected) {
    const key = anchor.getAttribute("data-occurrence-key")
    const again = key ? document.querySelector(`[data-occurrence-key="${CSS.escape(key)}"]`) : null
    return again ?? undefined
  }
  return anchor
}

// ── Quick create ──────────────────────────────────────────────────────────────────────────────────────────────────

/** Click or drag on empty time: a small form (title, time, calendar), or "More options" for the full editor. */
export function QuickCreatePopover() {
  const qc = useCalendar((s) => s.quickCreate)
  const { categories, hidden, hour12, set, phone } = useCalendar(
    useShallow((s) => ({ categories: s.categories, hidden: s.hidden, hour12: s.settings.hour12, set: s.set, phone: s.size === "sm" }))
  )
  const commands = useCommands()
  if (!qc) return null
  const range = qc.allDay
    ? spansDays(qc)
      ? `${monthDay(qc.start)} – ${monthDay(new Date(qc.end.getTime() - 1))} · All day`
      : `${dateShort(qc.start)} · All day`
    : `${dateShort(qc.start)} · ${timeRange(qc.start, qc.end, hour12)}`
  return (
    <QuickCreateBody
      key={`${qc.start.getTime()}-${qc.end.getTime()}`}
      anchor={qc.anchor}
      side={phone ? "bottom" : "right"}
      range={range}
      firstCategory={(categories.find((c) => !hidden.includes(c.id)) ?? categories[0])?.id ?? ""}
      categories={categories}
      onClose={() => set({ quickCreate: null })}
      onSave={(title, categoryId) => commands.quickSave(qc.start, qc.end, qc.allDay, title, categoryId)}
      onMore={(title, categoryId) => commands.openCreate(qc.start, qc.end, qc.allDay, { title, categoryId })}
    />
  )
}

function QuickCreateBody({
  anchor,
  side,
  range,
  firstCategory,
  categories,
  onClose,
  onSave,
  onMore,
}: {
  anchor: Anchor
  side: "bottom" | "right"
  range: string
  firstCategory: string
  categories: { id: string; name: string; color: keyof typeof COLORS }[]
  onClose: () => void
  onSave: (title: string, categoryId: string) => void
  onMore: (title: string, categoryId: string) => void
}) {
  const [title, setTitle] = React.useState("")
  const [categoryId, setCategoryId] = React.useState(firstCategory)
  return (
    <PopoverPrimitive.Root open onOpenChange={(open) => !open && onClose()}>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner anchor={anchor} side={side} align="start" sideOffset={8} collisionPadding={12} className="isolate z-50">
          <PopoverPrimitive.Popup aria-label="New event" className={cn(popupClass, "w-80 max-w-[calc(100vw-24px)] p-3")}>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (title.trim()) onSave(title, categoryId)
              }}
              className="space-y-3"
            >
              <Input
                autoFocus
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Add title"
                aria-label="Title"
                className="h-9 border-0 px-0 text-[15px] font-semibold shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
              <p className="text-[12px] text-muted-foreground tabular-nums">{range}</p>
              <div role="radiogroup" aria-label="Calendar" className="flex flex-wrap gap-1.5">
                {categories.map((c) => {
                  const on = c.id === categoryId
                  return (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setCategoryId(c.id)}
                      className={cn(
                        "inline-flex h-7 items-center gap-1.5 rounded-full border px-2.5 text-[12px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-9",
                        on ? cn(COLORS[c.color].chip, "border-transparent") : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      <span aria-hidden className={cn("size-2 rounded-full", COLORS[c.color].dot)} />
                      {c.name}
                    </button>
                  )
                })}
              </div>
              <div className="flex items-center justify-between gap-2 pt-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => onMore(title, categoryId)}>
                  More options
                </Button>
                <Button type="submit" size="sm" disabled={!title.trim()}>
                  Save
                </Button>
              </div>
            </form>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  )
}

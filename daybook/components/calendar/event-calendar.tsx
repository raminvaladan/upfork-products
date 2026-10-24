"use client"

import * as React from "react"
import { MotionConfig, motion } from "motion/react"
import { PlusIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { AgendaView } from "./agenda-view"
import { useCommands } from "./commands"
import { DEFAULT_CATEGORIES, buildDemoEvents, defaultSettings } from "./data"
import { ConfirmDialog, DaySheet, NavSheet, ScopeDialog, ShortcutsDialog } from "./dialogs"
import { CalendarDnd } from "./dnd"
import { EventDialog } from "./event-dialog"
import { EventQuickView, HoverProvider, QuickCreatePopover } from "./event-popovers"
import { dateKey, parseDateKey } from "./format"
import { usePreloadedPhotos, useSize } from "./hooks"
import { viewRange } from "./logic"
import { MonthView } from "./month-view"
import { DEMO_PEOPLE, ME } from "./people"
import { CalendarSidebar } from "./sidebar"
import { StoreContext, createCalendarStore, readPrefs, useCalendar, useCalendarApi, type Size } from "./store"
import { TimeGrid } from "./time-grid"
import { CalendarToolbar } from "./toolbar"
import type { CalendarCategory, CalendarEvent, Person, Settings, View } from "./types"
import { isValidTimeZone, toWall } from "./tz"
import { useCalendarShortcuts, useReminders } from "./use-shortcuts"

export interface EventCalendarProps {
  /** Your events. Without them, the demo calendar is used (moved to the current week). */
  events?: CalendarEvent[]
  /** Your calendars (categories). Defaults to Family, Business, Personal, Holiday and Etc. */
  categories?: CalendarCategory[]
  /** Everyone who can be invited, the signed-in user included. Defaults to the demo team. */
  people?: Person[]
  /** The signed-in user's person id (organizer of new events). */
  me?: string
  /** Start in this view (when the URL and the visitor's last choice don't say). */
  defaultView?: View
  /** Start on this date (YYYY-MM-DD or a Date). Defaults to today. */
  defaultDate?: Date | string
  /** Teammates whose calendars are overlaid at first. */
  defaultTeam?: string[]
  /** Settings to start from (the visitor's own choices, kept in localStorage, win). */
  defaultSettings?: Partial<Settings>
  /** Keep the view, the date and an open event in the URL (?view=week&date=2026-10-15&event=…). Default true. */
  syncUrl?: boolean
  /** Remember the view, filters, sidebar and settings in localStorage. Default true. */
  persist?: boolean
  /** Called after every change to the events (create, move, resize, edit, delete, undo), e.g. to save them. */
  onEventsChange?: (events: CalendarEvent[]) => void
  className?: string
}

const VIEWS: View[] = ["month", "week", "day", "agenda"]

// DEBUG-SNAPSHOT
if (typeof window !== "undefined") {
  const orig = console.error
  console.error = (...a: unknown[]) => {
    if (String(a[0]).includes("getSnapshot")) orig("SNAPSHOT STACK", new Error().stack)
    orig(...a)
  }
}

/**
 * A full calendar app: month, week, day and agenda views, drag to create, move and resize, repeating events,
 * attendees, teammates' calendars, search, settings and keyboard shortcuts. Lays itself out by its own width.
 * Needs one sonner <Toaster /> in your app for the Undo toasts.
 */
export function EventCalendar(props: EventCalendarProps) {
  const [store] = React.useState(() => createCalendarStore({}, props.onEventsChange))
  return (
    <StoreContext.Provider value={store}>
      <TooltipProvider delay={400}>
        <MotionConfig reducedMotion="user">
          <CalendarDnd>
            <HoverProvider>
              <Shell {...props} />
            </HoverProvider>
          </CalendarDnd>
        </MotionConfig>
      </TooltipProvider>
    </StoreContext.Provider>
  )
}

function Shell({ events, categories, people, me, defaultView, defaultDate, defaultTeam, defaultSettings: initialSettings, syncUrl = true, persist = true, className }: EventCalendarProps) {
  const api = useCalendarApi()
  const rootRef = React.useRef<HTMLDivElement>(null)
  const { ready, size, sidebarOpen, sidebarWidth, view } = useCalendar(
    useShallow((s) => ({ ready: s.ready, size: s.size, sidebarOpen: s.sidebarOpen, sidebarWidth: s.sidebarWidth, view: s.view }))
  )
  const [measured, setMeasured] = React.useState<Size | null>(null)
  const onSize = React.useCallback(
    (s: Size) => {
      setMeasured(s)
      api.getState().set({ size: s })
    },
    [api]
  )
  useSize(rootRef, onSize)
  const roster = people ?? DEMO_PEOPLE
  const photosReady = usePreloadedPhotos(React.useMemo(() => roster.map((p) => p.avatar ?? "").filter(Boolean), [roster]))

  // Built in the browser: dates follow the visitor's clock and time zone, the URL and saved choices apply.
  React.useEffect(() => {
    if (!measured || api.getState().ready) return
    const prefs = persist ? readPrefs() : {}
    const settings: Settings = { ...defaultSettings(), ...initialSettings, ...prefs.settings }
    if (!isValidTimeZone(settings.timeZone)) settings.timeZone = defaultSettings().timeZone
    const now = toWall(Date.now(), settings.timeZone)
    const url = syncUrl ? new URLSearchParams(window.location.search) : null
    const urlView = url?.get("view") as View | null
    const urlDate = url?.get("date")
    let view: View = urlView && VIEWS.includes(urlView) ? urlView : (prefs.view ?? defaultView ?? "month")
    if (!urlView && measured === "sm") view = prefs.view === "day" ? "day" : (defaultView === "day" ? "day" : "agenda")
    const start = urlDate && /^\d{4}-\d{2}-\d{2}$/.test(urlDate) ? parseDateKey(urlDate) : defaultDate ? (typeof defaultDate === "string" ? parseDateKey(defaultDate) : defaultDate) : now
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate())
    api.getState().set({
      events: events ?? buildDemoEvents(now, settings.timeZone),
      categories: categories ?? DEFAULT_CATEGORIES,
      people: roster,
      me: me ?? (people ? roster[0]?.id ?? "" : ME.id),
      settings,
      view,
      hidden: prefs.hidden ?? [],
      team: prefs.team ?? defaultTeam ?? (events ? [] : ["sarah-johnson"]),
      sidebarOpen: prefs.sidebarOpen ?? true,
      sidebarWidth: prefs.sidebarWidth ?? 320,
      date,
      now,
      ready: true,
    })
    const key = url?.get("event")
    if (key) {
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const el = document.querySelector(`[data-occurrence-key="${CSS.escape(key)}"]`)
          const s = api.getState()
          if (s.events.some((e) => key.startsWith(e.id)))
            s.set({ quickView: { key, anchor: el ?? centre(rootRef.current) }, selectedKey: key })
        })
      )
    }
  }, [measured]) // eslint-disable-line react-hooks/exhaustive-deps

  // Events handed in later (a fetch) replace the list.
  React.useEffect(() => {
    if (events && api.getState().ready) api.getState().set({ events })
  }, [events, api])

  // The clock: "now" in the calendar's time zone, every 30 seconds and when the zone changes.
  const tz = useCalendar((s) => s.settings.timeZone)
  React.useEffect(() => {
    const tick = () => api.getState().set({ now: toWall(Date.now(), api.getState().settings.timeZone) })
    tick()
    const t = setInterval(tick, 30_000)
    return () => clearInterval(t)
  }, [api, tz])

  useUrlSync(syncUrl)
  useCalendarShortcuts(rootRef)
  useReminders()

  const wide = size === "xl" || size === "lg"
  const phone = size === "sm"
  return (
    <div
      ref={rootRef}
      data-calendar=""
      className={cn("@container relative flex h-full min-h-0 w-full overflow-hidden bg-background text-foreground sm:rounded-xl sm:border", className)}
    >
      {wide && sidebarOpen && (
        <aside aria-label="Calendars" className="relative flex shrink-0 flex-col border-r" style={{ width: sidebarWidth }}>
          {ready ? <CalendarSidebar className="h-full" /> : <SidebarSkeleton />}
          <ResizeHandle />
        </aside>
      )}
      <section aria-label="Calendar" className="flex min-w-0 flex-1 flex-col">
        <CalendarToolbar />
        {ready && photosReady ? <ViewArea /> : <ViewSkeleton view={view} />}
      </section>
      {phone && ready && <Fab />}
      {ready && (
        <>
          <EventDialog />
          <QuickCreatePopover />
          <EventQuickView />
          <ConfirmDialog />
          <ScopeDialog />
          <ShortcutsDialog />
          {!wide && <NavSheet />}
          {phone && <DaySheet />}
        </>
      )}
    </div>
  )
}

const centre = (el: HTMLElement | null) => {
  const r = el?.getBoundingClientRect() ?? new DOMRect(0, 0, window.innerWidth, window.innerHeight)
  return { getBoundingClientRect: () => new DOMRect(r.left + r.width / 2, r.top + 96, 1, 1) }
}

/** The view, sliding on ‹ › and fading between views; swipes change the period on touch screens. */
function ViewArea() {
  const { view, date, navDir, settings, size } = useCalendar(useShallow((s) => ({ view: s.view, date: s.date, navDir: s.navDir, settings: s.settings, size: s.size })))
  const commands = useCommands()
  const range = viewRange(view, date, settings, size === "sm")
  const key = `${view}:${dateKey(view === "month" ? new Date(date.getFullYear(), date.getMonth(), 1) : view === "agenda" ? date : range.start)}`
  const touch = React.useRef<{ x: number; y: number } | null>(null)
  return (
    <motion.div
      key={key}
      initial={{ opacity: 0, x: navDir * 24 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex min-h-0 flex-1 flex-col"
      onTouchStart={(e) => (touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
      onTouchEnd={(e) => {
        const t = touch.current
        touch.current = null
        if (!t) return
        const dx = e.changedTouches[0].clientX - t.x
        const dy = e.changedTouches[0].clientY - t.y
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) commands.step(dx < 0 ? 1 : -1)
      }}
    >
      {view === "month" && <MonthView />}
      {(view === "week" || view === "day") && <TimeGrid view={view} />}
      {view === "agenda" && <AgendaView />}
    </motion.div>
  )
}

function ResizeHandle() {
  const api = useCalendarApi()
  const width = useCalendar((s) => s.sidebarWidth)
  return (
    <div
      role="separator"
      aria-orientation="vertical"
      aria-label="Resize the sidebar"
      aria-valuenow={width}
      aria-valuemin={272}
      aria-valuemax={440}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return
        e.preventDefault()
        const w = api.getState().sidebarWidth + (e.key === "ArrowRight" ? 16 : -16)
        api.getState().set({ sidebarWidth: Math.max(272, Math.min(440, w)) })
      }}
      onPointerDown={(e) => {
        const startX = e.clientX
        const startW = api.getState().sidebarWidth
        const move = (ev: PointerEvent) => api.getState().set({ sidebarWidth: Math.max(272, Math.min(440, startW + ev.clientX - startX)) })
        const up = () => {
          window.removeEventListener("pointermove", move)
          window.removeEventListener("pointerup", up)
          document.body.style.removeProperty("cursor")
        }
        document.body.style.cursor = "col-resize"
        window.addEventListener("pointermove", move)
        window.addEventListener("pointerup", up)
      }}
      className="absolute inset-y-0 -right-1 z-10 w-2 cursor-col-resize outline-none after:absolute after:inset-y-0 after:left-1/2 after:w-px after:-translate-x-1/2 after:transition-colors hover:after:bg-ring focus-visible:after:bg-ring"
    />
  )
}

/** Phones: a floating + for a new event. */
function Fab() {
  const api = useCalendarApi()
  const commands = useCommands()
  return (
    <Button
      size="icon-lg"
      aria-label="New event"
      className="absolute right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-30 size-14 rounded-full shadow-lg [&_svg]:size-6!"
      onClick={() => {
        const s = api.getState()
        const start = new Date(s.date)
        const now = s.now
        if (start.toDateString() === now.toDateString()) start.setHours(Math.min(23, now.getHours() + 1), 0, 0, 0)
        else start.setHours(9, 0, 0, 0)
        commands.openCreate(start, new Date(start.getTime() + 3600000), false)
      }}
    >
      <PlusIcon />
    </Button>
  )
}

/** View, date and an open event → the address bar (replaceState: no history spam). */
function useUrlSync(enabled: boolean) {
  const state = useCalendar(useShallow((s) => ({ view: s.view, date: s.date, event: s.quickView?.key ?? null, ready: s.ready })))
  React.useEffect(() => {
    if (!enabled || !state.ready) return
    const url = new URL(window.location.href)
    url.searchParams.set("view", state.view)
    url.searchParams.set("date", dateKey(state.date))
    if (state.event) url.searchParams.set("event", state.event)
    else url.searchParams.delete("event")
    if (url.href === window.location.href) return
    try {
      window.history.replaceState(window.history.state, "", url)
    } catch {
      // A sandboxed frame (a live preview) may refuse: the calendar works the same without the URL.
    }
  }, [enabled, state])
}

function SidebarSkeleton() {
  return (
    <div className="space-y-3 p-3" aria-hidden>
      <Skeleton className="h-8 w-full" />
      <Skeleton className="h-60 w-full" />
      {Array.from({ length: 6 }, (_, i) => (
        <Skeleton key={i} className="h-6 w-3/4" />
      ))}
    </div>
  )
}

function ViewSkeleton({ view }: { view: View }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-busy="true" aria-label="Loading the calendar">
      {view === "agenda" ? (
        <div className="space-y-4 p-4">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="flex gap-4">
              <Skeleton className="h-10 w-16" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      ) : view === "month" ? (
        <div className="grid flex-1 grid-cols-7 grid-rows-6 gap-px bg-border/60 p-px">
          {Array.from({ length: 42 }, (_, i) => (
            <div key={i} className="space-y-1.5 bg-background p-2">
              <Skeleton className="size-5 rounded-full" />
              {i % 3 === 0 && <Skeleton className="h-4 w-4/5" />}
              {i % 5 === 1 && <Skeleton className="h-4 w-3/5" />}
            </div>
          ))}
        </div>
      ) : (
        <div className="flex-1 space-y-6 p-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className={cn("h-10", i % 2 ? "ml-24 w-1/3" : "ml-16 w-1/2")} />
          ))}
        </div>
      )}
    </div>
  )
}

"use client"

import * as React from "react"
import { isBefore, isSameDay, startOfDay } from "date-fns"
import { toast } from "sonner"
import type { StoreApi } from "zustand"
import {
  createEvent,
  deleteOccurrence,
  draftFromOccurrence,
  draftFromRange,
  duplicateOccurrence,
  moveOccurrence,
  setRsvp,
  undoOf,
  updateEvent,
  type Draft,
} from "./actions"
import { dateKey, dateShort, lastDay, spansDays, time, timeRange } from "./format"
import { findOccurrence, step, wallSpan } from "./logic"
import { useCalendarApi, type Anchor, type CalendarStore, type ScopeRequest } from "./store"
import type { Attendee, CalendarEvent, EventKind, Occurrence, Scope, View } from "./types"

export function makeCommands(store: StoreApi<CalendarStore>) {
  const get = () => store.getState()
  const visibility = () => ({ me: get().me, hidden: get().hidden, team: get().team })

  /** Applies an edit and offers Undo in the toast. */
  function commit(next: CalendarEvent[], message: string, description?: string) {
    const before = get().events
    get().setEvents(next)
    const undo = undoOf(before, next)
    toast(message, {
      description,
      action: {
        label: "Undo",
        onClick: () => get().setEvents(undo(get().events)),
      },
    })
  }

  function askScope(req: Omit<ScopeRequest, "resolve">): Promise<Scope | null> {
    return new Promise((resolve) => get().set({ scopeAsk: { ...req, resolve } }))
  }

  const when = (start: Date, allDay: boolean) => (allDay ? `${dateShort(start)}` : `${dateShort(start)} · ${time(start, get().settings.hour12)}`)

  const commands = {
    find: (key: string) => findOccurrence(get().events, key, get().settings.timeZone, visibility()),

    goTo(date: Date, view?: View) {
      const s = get()
      const dir = isSameDay(date, s.date) ? 0 : isBefore(date, s.date) ? -1 : 1
      s.set({ date: startOfDay(date), navDir: view && view !== s.view ? 0 : dir, ...(view ? { view } : {}), daySheet: null })
    },
    today() {
      const s = get()
      commands.goTo(s.now)
      s.set((st) => ({ scrollStamp: st.scrollStamp + 1, selectedKey: null }))
    },
    step(dir: 1 | -1) {
      const s = get()
      s.set({ date: step(s.view, s.date, dir, s.settings, s.size === "sm"), navDir: dir, quickView: null, hover: null })
    },
    setView(view: View) {
      const s = get()
      if (view === s.view) return
      s.set({ view, navDir: 0, quickView: null, hover: null, scrollStamp: s.scrollStamp + 1 })
    },

    /** The full form for a new event (wall times in the calendar's zone). */
    openCreate(start: Date, end: Date, allDay: boolean, extra?: Partial<Draft> & { kind?: EventKind }) {
      const s = get()
      const firstOn = s.categories.find((c) => !s.hidden.includes(c.id)) ?? s.categories[0]
      const draft = { ...draftFromRange(start, end, allDay, { tz: s.settings.timeZone, me: s.me, categoryId: firstOn?.id ?? "", kind: extra?.kind }), ...extra }
      s.set({ editor: { mode: "create", draft }, quickCreate: null, quickView: null, hover: null, dirty: false })
    },
    openQuickCreate(start: Date, end: Date, allDay: boolean, anchor: Anchor) {
      get().set({ quickCreate: { start, end, allDay, anchor }, quickView: null, hover: null })
    },
    openEdit(key: string) {
      const s = get()
      const o = commands.find(key)
      if (!o) return
      s.set({ editor: { mode: "edit", key, draft: draftFromOccurrence(o, s.settings.timeZone, s.me) }, quickView: null, hover: null, dirty: false })
    },
    openQuickView(key: string, anchor: Anchor) {
      get().set({ quickView: { key, anchor }, selectedKey: key, hover: null, quickCreate: null })
    },
    closeEditor() {
      get().set({ editor: null, dirty: false })
    },

    /** Quick create's Save: title and calendar, the rest from the range. */
    quickSave(start: Date, end: Date, allDay: boolean, title: string, categoryId: string) {
      const s = get()
      const draft = { ...draftFromRange(start, end, allDay, { tz: s.settings.timeZone, me: s.me, categoryId }), title }
      const { events, event } = createEvent(s.events, draft)
      s.set({ quickCreate: null, selectedKey: event.id })
      commit(events, "Event created", `${event.title} · ${when(start, allDay)}`)
    },

    async save(draft: Draft) {
      const s = get()
      const ed = s.editor
      if (!ed) return
      if (ed.mode === "create") {
        const { events, event } = createEvent(s.events, draft)
        const span = wallSpan(event, s.settings.timeZone)
        s.set({ editor: null, dirty: false, date: startOfDay(span.start), selectedKey: event.id })
        commit(events, "Event created", `${event.title} · ${when(span.start, !!event.allDay)}`)
        return
      }
      const o = ed.key ? commands.find(ed.key) : null
      if (!o) return
      let scope: Scope = "all"
      if (o.event.recurrence && o.date) {
        const picked = await askScope({ title: "Save recurring event", action: "Save", allowAll: true })
        if (!picked) return
        scope = picked
      }
      s.set({ editor: null, dirty: false })
      commit(updateEvent(get().events, o, draft, scope, s.settings.timeZone), "Event updated", draft.title)
    },

    /** Drag to move (or resize, when only the end changes): asks for the scope on a repeating event. */
    async move(o: Occurrence, start: Date, end: Date) {
      const s = get()
      if (start.getTime() === o.start.getTime() && end.getTime() === o.end.getTime()) return
      let scope: Scope = "all"
      if (o.event.recurrence && o.date) {
        const resize = start.getTime() === o.start.getTime()
        const picked = await askScope({ title: resize ? "Change recurring event" : "Move recurring event", action: resize ? "Change" : "Move", allowAll: true })
        if (!picked) return
        scope = picked
      }
      const next = moveOccurrence(get().events, o, start, end, scope, s.settings.timeZone)
      const resized = start.getTime() === o.start.getTime()
      if (resized && !o.allDay) commit(next, `Event resized to ${timeRange(start, end, s.settings.hour12)}`, o.event.title)
      else commit(next, `Event moved to ${when(start, o.allDay)}`, o.event.title)
      if (!o.event.recurrence) s.set({ selectedKey: o.key })
    },

    async remove(o: Occurrence) {
      const s = get()
      let scope: Scope = "all"
      if (o.event.recurrence && o.date) {
        const picked = await askScope({ title: `Delete “${o.event.title}”`, action: "Delete", allowAll: true })
        if (!picked) return
        scope = picked
      } else {
        const ok = await new Promise<boolean>((resolve) =>
          s.set({
            confirm: {
              title: `Delete “${o.event.title}”?`,
              description: `${spansDays(o) ? `${dateShort(o.start)} – ${dateShort(lastDay(o))}` : when(o.start, o.allDay)}. You can undo this right after.`,
              action: "Delete",
              tone: "destructive",
              onConfirm: () => resolve(true),
              onCancel: () => resolve(false),
            },
          })
        )
        if (!ok) return
      }
      get().set({ editor: null, quickView: null, selectedKey: null, dirty: false })
      commit(deleteOccurrence(get().events, o, scope, s.settings.timeZone), "Event deleted", o.event.title)
    },

    duplicate(o: Occurrence) {
      const s = get()
      const { events, event } = duplicateOccurrence(s.events, o, s.settings.timeZone, s.me)
      s.set({ quickView: null, selectedKey: event.id })
      commit(events, "Event duplicated", event.title)
    },

    copyLink(o: Occurrence) {
      const url = new URL(window.location.href)
      url.searchParams.set("view", get().view)
      url.searchParams.set("date", dateKey(o.start))
      url.searchParams.set("event", o.key)
      const done = () => toast("Link copied", { description: url.pathname + url.search })
      navigator.clipboard?.writeText(url.href).then(done, () => toast("Couldn't copy the link", { description: url.href }))
    },

    rsvp(o: Occurrence, rsvp: Attendee["rsvp"]) {
      const s = get()
      const after = setRsvp(s.events, o.event.id, s.me, rsvp)
      const undo = undoOf(s.events, after)
      s.setEvents(after)
      const label = rsvp === "accepted" ? "Going" : rsvp === "tentative" ? "Maybe" : "Not going"
      toast(`RSVP: ${label}`, { description: o.event.title, action: { label: "Undo", onClick: () => get().setEvents(undo(get().events)) } })
    },
  }
  return commands
}

export type Commands = ReturnType<typeof makeCommands>

export function useCommands(): Commands {
  const store = useCalendarApi()
  return React.useMemo(() => makeCommands(store), [store])
}

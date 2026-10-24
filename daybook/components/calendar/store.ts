"use client"

import * as React from "react"
import { createStore, useStore, type StoreApi } from "zustand"
import { defaultSettings } from "./data"
import type { CalendarCategory, CalendarEvent, Person, Settings, View } from "./types"
import type { Draft } from "./actions"

export type Size = "xl" | "lg" | "md" | "sm"

/** Something a popover can sit next to: an element, or a rectangle (a drag ghost, the middle of the view). */
export type Anchor = Element | { getBoundingClientRect: () => DOMRect }

export interface ConfirmRequest {
  title: string
  description: string
  action: string
  tone?: "destructive" | "default"
  onConfirm: () => void
  onCancel?: () => void
}

export interface ScopeRequest {
  title: string
  action: string
  /** "All events" is offered only where it makes sense (not when moving one date of a series by drag). */
  allowAll: boolean
  resolve: (scope: "this" | "following" | "all" | null) => void
}

export interface EditorState {
  mode: "create" | "edit"
  /** The occurrence being edited (see findOccurrence). */
  key?: string
  draft: Draft
  /** Field to focus first. */
  focus?: "title" | "attendees"
}

export interface CalendarState {
  events: CalendarEvent[]
  categories: CalendarCategory[]
  people: Person[]
  /** The signed-in user's person id. */
  me: string

  settings: Settings
  view: View
  /** Categories switched off. */
  hidden: string[]
  /** Teammates whose calendars are overlaid. */
  team: string[]
  sidebarOpen: boolean
  sidebarWidth: number

  /** The selected day (wall date in the calendar's time zone). */
  date: Date
  /** Which way the last ‹ › went, for the slide. */
  navDir: -1 | 0 | 1
  /** Bumped by Today and on load: the time grid scrolls to now. */
  scrollStamp: number
  agendaDays: number
  agendaShowPast: boolean

  ready: boolean
  now: Date
  size: Size
  selectedKey: string | null
  quickView: { key: string; anchor: Anchor } | null
  hover: { key: string; anchor: Element } | null
  quickCreate: { start: Date; end: Date; allDay: boolean; anchor: Anchor } | null
  editor: EditorState | null
  /** The form has unsaved changes (closing asks first). */
  dirty: boolean
  confirm: ConfirmRequest | null
  scopeAsk: ScopeRequest | null
  searchOpen: boolean
  shortcutsOpen: boolean
  navOpen: boolean
  /** Phones: the day whose events the bottom sheet lists. */
  daySheet: Date | null
  /** A drag is under way (hover cards stay away). */
  dragging: boolean
}

export interface CalendarStore extends CalendarState {
  set: (patch: Partial<CalendarState> | ((s: CalendarStore) => Partial<CalendarState>)) => void
  /** Replaces the events and tells the host (onEventsChange). */
  setEvents: (events: CalendarEvent[]) => void
  setSettings: (patch: Partial<Settings>) => void
}

const PREFS_KEY = "daybook:prefs"
type Prefs = Pick<CalendarState, "settings" | "view" | "hidden" | "team" | "sidebarOpen" | "sidebarWidth">

export function readPrefs(): Partial<Prefs> {
  try {
    return JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<Prefs>
  } catch {
    return {}
  }
}

function savePrefs(s: Prefs) {
  try {
    const { settings, view, hidden, team, sidebarOpen, sidebarWidth } = s
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ settings, view, hidden, team, sidebarOpen, sidebarWidth }))
  } catch {}
}

export function createCalendarStore(init: Partial<CalendarState>, onEventsChange?: (events: CalendarEvent[]) => void) {
  const store = createStore<CalendarStore>()((set, get) => ({
    events: [],
    categories: [],
    people: [],
    me: "",
    settings: defaultSettings(),
    view: "month",
    hidden: [],
    team: [],
    sidebarOpen: true,
    sidebarWidth: 320,
    date: new Date(),
    navDir: 0,
    scrollStamp: 0,
    agendaDays: 30,
    agendaShowPast: false,
    ready: false,
    now: new Date(),
    size: "xl",
    selectedKey: null,
    quickView: null,
    hover: null,
    quickCreate: null,
    editor: null,
    dirty: false,
    confirm: null,
    scopeAsk: null,
    searchOpen: false,
    shortcutsOpen: false,
    navOpen: false,
    daySheet: null,
    dragging: false,
    ...init,
    set: (patch) => set(typeof patch === "function" ? patch(get()) : patch),
    setEvents: (events) => {
      set({ events })
      onEventsChange?.(events)
    },
    setSettings: (patch) => set({ settings: { ...get().settings, ...patch } }),
  }))
  let last = ""
  store.subscribe((s) => {
    if (!s.ready) return
    const key = JSON.stringify([s.settings, s.view, s.hidden, s.team, s.sidebarOpen, s.sidebarWidth])
    if (key !== last) {
      last = key
      savePrefs(s)
    }
  })
  return store
}

export const StoreContext = React.createContext<StoreApi<CalendarStore> | null>(null)

export function useCalendar<T>(selector: (s: CalendarStore) => T): T {
  const store = React.useContext(StoreContext)
  if (!store) throw new Error("useCalendar must be used inside <EventCalendar>")
  return useStore(store, selector)
}

/** The store itself, for handlers that read state at the moment they run. */
export function useCalendarApi() {
  const store = React.useContext(StoreContext)
  if (!store) throw new Error("useCalendarApi must be used inside <EventCalendar>")
  return store
}

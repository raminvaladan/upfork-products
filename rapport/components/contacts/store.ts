"use client"

import { create } from "zustand"
import { DEFAULT_LABELS, buildDemoContacts } from "./data"
import { EMPTY_FILTERS } from "./logic"
import type { Contact, ContactDraft, Density, Filters, Label, Sort, View } from "./types"

export type DetailTab = "overview" | "activity" | "notes"

export interface ConfirmRequest {
  title: string
  description: string
  action: string
  /** Destructive (red) or a plain choice (discard changes). */
  tone?: "destructive" | "default"
  onConfirm: () => void
}

export interface BookData {
  contacts: Contact[]
  labels: Label[]
}

interface UIState {
  /** The book is built (in the browser, so dates follow the visitor's clock) and the photos are decoded. */
  ready: boolean
  photosReady: boolean
  /** The moment the book was built: "now" for relative dates and "New" badges. */
  now: number
  filters: Filters
  sort: Sort
  view: View
  density: Density
  /** Hidden table columns. */
  hiddenColumns: string[]
  selectMode: boolean
  selection: string[]
  /** The last row clicked, for Shift+click ranges. */
  anchorId: string | null
  activeId: string | null
  editing: boolean
  detailTab: DetailTab
  /** The New Contact dialog. */
  composing: { open: boolean; defaults?: Partial<ContactDraft> }
  /** A form with unsaved changes asks before it closes. */
  dirty: boolean
  confirm: ConfirmRequest | null
  importOpen: boolean
  shortcutsOpen: boolean
  /** The sidebar's sheet (narrow layouts). */
  navOpen: boolean
  /** The detail's sheet (layouts without a third pane). */
  detailOpen: boolean
  /** Asks the search field to take focus. */
  focusSearch: number
}

export type ContactsStore = BookData &
  UIState & {
    init: (opts: { contacts?: Contact[]; labels?: Label[]; now: number }) => void
    apply: (fn: (data: BookData) => BookData) => void
    restore: (data: BookData) => void
    set: (patch: Partial<UIState> | ((s: ContactsStore) => Partial<UIState>)) => void
  }

const PREFS_KEY = "rapport:prefs"
type Prefs = Pick<UIState, "view" | "sort" | "density" | "hiddenColumns">

function readPrefs(): Partial<Prefs> {
  try {
    return JSON.parse(window.localStorage.getItem(PREFS_KEY) ?? "{}") as Partial<Prefs>
  } catch {
    return {}
  }
}

export function savePrefs(s: Prefs) {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify({ view: s.view, sort: s.sort, density: s.density, hiddenColumns: s.hiddenColumns }))
  } catch {}
}

let seq = 0
export function newId(prefix = "id") {
  seq += 1
  return `${prefix}-${Date.now().toString(36)}-${seq.toString(36)}`
}

export const useContacts = create<ContactsStore>()((set, get) => ({
  contacts: [],
  labels: DEFAULT_LABELS,
  ready: false,
  photosReady: false,
  now: 0,
  filters: EMPTY_FILTERS,
  sort: { field: "name", dir: "asc" },
  view: "list",
  density: "comfortable",
  hiddenColumns: [],
  selectMode: false,
  selection: [],
  anchorId: null,
  activeId: null,
  editing: false,
  detailTab: "overview",
  composing: { open: false },
  dirty: false,
  confirm: null,
  importOpen: false,
  shortcutsOpen: false,
  navOpen: false,
  detailOpen: false,
  focusSearch: 0,

  init: ({ contacts, labels, now }) => {
    if (get().ready) return
    const prefs = readPrefs()
    set({
      now,
      labels: labels ?? DEFAULT_LABELS,
      contacts: contacts ?? buildDemoContacts(now, labels ?? DEFAULT_LABELS),
      ready: true,
      ...(prefs.view && { view: prefs.view }),
      ...(prefs.sort && { sort: prefs.sort }),
      ...(prefs.density && { density: prefs.density }),
      ...(prefs.hiddenColumns && { hiddenColumns: prefs.hiddenColumns }),
    })
  },
  apply: (fn) => set((s) => fn({ contacts: s.contacts, labels: s.labels })),
  restore: (data) => set(data),
  set: (patch) => set((s) => (typeof patch === "function" ? patch(s) : patch)),
}))

export const book = {
  get: () => useContacts.getState(),
  apply: (fn: (data: BookData) => BookData) => useContacts.getState().apply(fn),
  ui: (patch: Partial<UIState> | ((s: ContactsStore) => Partial<UIState>)) => useContacts.getState().set(patch),
  snapshot: (): BookData => {
    const { contacts, labels } = useContacts.getState()
    return { contacts, labels }
  },
}

/** The current time, for event handlers (render code reads the store's `now`). */
export const clock = () => Date.now()

// Pure edits of the book -----------------------------------------------------------------------------------------

const edit = (ids: string[], fn: (c: Contact) => Contact) => (d: BookData): BookData => ({
  ...d,
  contacts: d.contacts.map((c) => (ids.includes(c.id) ? fn(c) : c)),
})

export const ops = {
  update: (id: string, patch: Partial<Contact>) => edit([id], (c) => ({ ...c, ...patch })),
  create: (contact: Contact) => (d: BookData): BookData => ({ ...d, contacts: [...d.contacts, contact] }),
  createMany: (list: Contact[]) => (d: BookData): BookData => ({ ...d, contacts: [...d.contacts, ...list] }),
  remove: (ids: string[]) => (d: BookData): BookData => ({ ...d, contacts: d.contacts.filter((c) => !ids.includes(c.id)) }),
  favourite: (ids: string[], on: boolean) => edit(ids, (c) => ({ ...c, favourite: on })),
  place: (ids: string[], place: Contact["place"]) => edit(ids, (c) => ({ ...c, place })),
  addLabel: (ids: string[], label: string) => edit(ids, (c) => (c.labels.includes(label) ? c : { ...c, labels: [...c.labels, label] })),
  removeLabel: (ids: string[], label: string) => edit(ids, (c) => ({ ...c, labels: c.labels.filter((l) => l !== label) })),
  log: (id: string, entry: Contact["activity"][number]) => edit([id], (c) => ({ ...c, activity: [entry, ...c.activity] })),
  createLabel: (label: Label) => (d: BookData): BookData => ({ ...d, labels: [...d.labels, label] }),
  renameLabel: (id: string, name: string) => (d: BookData): BookData => ({
    ...d,
    labels: d.labels.map((l) => (l.id === id ? { ...l, name } : l)),
  }),
  recolorLabel: (id: string, color: Label["color"]) => (d: BookData): BookData => ({
    ...d,
    labels: d.labels.map((l) => (l.id === id ? { ...l, color } : l)),
  }),
  deleteLabel: (id: string) => (d: BookData): BookData => ({
    labels: d.labels.filter((l) => l.id !== id),
    contacts: d.contacts.map((c) => (c.labels.includes(id) ? { ...c, labels: c.labels.filter((l) => l !== id) } : c)),
  }),
}

// Development only: the store on window.__rapport for the browser console.
if (typeof window !== "undefined" && process.env.NODE_ENV !== "production") {
  ;(window as unknown as { __rapport?: typeof useContacts }).__rapport = useContacts
}

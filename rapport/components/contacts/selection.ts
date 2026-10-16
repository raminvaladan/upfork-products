"use client"

/** Filters, folders and the selection: small state changes shared by the sidebar, toolbar, list and shortcuts. */
import { EMPTY_FILTERS } from "./logic"
import { book } from "./store"
import type { Filters, Folder } from "./types"

export const filters = {
  patch(patch: Partial<Filters>) {
    book.ui((s) => ({ filters: { ...s.filters, ...patch } }))
  },
  folder(folder: Folder) {
    book.ui((s) => ({ filters: { ...s.filters, folder, label: null }, selection: [], anchorId: null, navOpen: false }))
  },
  label(label: string | null) {
    book.ui((s) => ({
      filters: { ...s.filters, label, folder: s.filters.folder === "spam" || s.filters.folder === "blocked" ? s.filters.folder : "all" },
      selection: [],
      anchorId: null,
      navOpen: false,
    }))
  },
  /** Everything but the folder and the sidebar label. */
  clearRefinements() {
    book.ui((s) => ({ filters: { ...EMPTY_FILTERS, folder: s.filters.folder, label: s.filters.label, query: s.filters.query } }))
  },
  clearSearch() {
    book.ui((s) => ({ filters: { ...s.filters, query: "" } }))
  },
  clearAll() {
    book.ui({ filters: EMPTY_FILTERS })
  },
}

export const selection = {
  toggle(id: string) {
    book.ui((s) => ({
      selection: s.selection.includes(id) ? s.selection.filter((x) => x !== id) : [...s.selection, id],
      anchorId: id,
    }))
  },
  /** Shift+click: everything between the last clicked row and this one, in the order shown. */
  range(id: string, order: string[]) {
    const s = book.get()
    const anchor = s.anchorId && order.includes(s.anchorId) ? s.anchorId : id
    const [from, to] = [order.indexOf(anchor), order.indexOf(id)].sort((a, b) => a - b)
    book.ui({ selection: [...new Set([...s.selection, ...order.slice(from, to + 1)])], anchorId: id })
  },
  set(ids: string[]) {
    book.ui({ selection: ids })
  },
  clear() {
    book.ui({ selection: [], anchorId: null })
  },
  exit() {
    book.ui({ selectMode: false, selection: [], anchorId: null })
  },
}

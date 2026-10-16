"use client"

import * as React from "react"
import { commands, guard } from "./commands"
import { isTyping } from "./hooks"
import { filterContacts, sortContacts } from "./logic"
import { filters, selection } from "./selection"
import { book } from "./store"
import { setView } from "./toolbar"
import type { Folder } from "./types"

const GO: Record<string, Folder> = { a: "all", f: "favourites", s: "spam", b: "blocked" }

/** The contact under the keyboard focus (a row, card or table row), or the open one. */
function focusedId(root: HTMLElement | null) {
  const el = document.activeElement as HTMLElement | null
  const id = el && root?.contains(el) ? el.closest<HTMLElement>("[data-id]")?.dataset.id : undefined
  return id ?? book.get().activeId ?? undefined
}

/** The app-wide shortcuts (see ShortcutsDialog). Off while typing, while a dialog or menu is open. */
export function useContactShortcuts(root: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    let pendingG = 0
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
      const s = book.get()
      if (!s.ready || s.composing.open || s.importOpen || s.confirm || s.shortcutsOpen) return
      const target = e.target as HTMLElement | null
      if (isTyping(target) || target?.closest("[role=menu],[role=listbox],[data-slot=popover-content]")) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key

      if (pendingG && Date.now() - pendingG < 1200 && GO[key]) {
        pendingG = 0
        e.preventDefault()
        return guard(() => filters.folder(GO[key]))
      }
      pendingG = 0

      const list = () => sortContacts(filterContacts(s.contacts, s.filters, s.now), s.sort)
      const rows = () => [...(root.current?.querySelectorAll<HTMLElement>("[data-row-button]") ?? [])]
      const step = (dir: 1 | -1) => {
        const ids = list().map((c) => c.id)
        const at = ids.indexOf(s.activeId ?? "")
        const next = ids[at < 0 ? 0 : Math.max(0, Math.min(ids.length - 1, at + dir))]
        if (next && next !== s.activeId) commands.open(next)
      }

      switch (key) {
        case "/":
          e.preventDefault()
          book.ui((x) => ({ focusSearch: x.focusSearch + 1 }))
          return
        case "?":
          e.preventDefault()
          book.ui({ shortcutsOpen: true })
          return
        case "n":
          e.preventDefault()
          commands.compose(s.filters.label ? { labels: [s.filters.label] } : undefined)
          return
        case "g":
          pendingG = Date.now()
          return
        case "1":
        case "2":
        case "3":
          setView((["list", "grid", "table"] as const)[Number(key) - 1])
          return
        case "j":
        case "k":
          if (s.editing) return
          e.preventDefault()
          step(key === "j" ? 1 : -1)
          return
        case "ArrowDown":
        case "ArrowUp": {
          if (root.current?.contains(document.activeElement) && (document.activeElement as HTMLElement).dataset.rowButton !== undefined) return
          const all = rows()
          if (!all.length) return
          e.preventDefault()
          const at = all.findIndex((r) => r.dataset.id === s.activeId)
          all[at < 0 ? 0 : Math.max(0, Math.min(all.length - 1, at + (key === "ArrowDown" ? 1 : -1)))]?.focus()
          return
        }
        case "e": {
          const id = focusedId(root.current)
          const c = s.contacts.find((x) => x.id === id)
          if (c && c.place !== "blocked") {
            e.preventDefault()
            commands.edit(c.id)
          }
          return
        }
        case "f": {
          const id = focusedId(root.current)
          const c = s.contacts.find((x) => x.id === id)
          if (c && c.place === "contacts" && !s.editing) commands.toggleFavourite(c.id)
          return
        }
        case "x": {
          const el = document.activeElement as HTMLElement | null
          const id = el?.dataset.rowButton !== undefined ? el.dataset.id : undefined
          if (id) selection.toggle(id)
          else if (s.selectMode) selection.exit()
          else book.ui({ selectMode: true })
          return
        }
        case "Delete":
        case "Backspace": {
          if (s.editing) return
          const ids = s.selection.length ? s.selection : [focusedId(root.current)].filter((x): x is string => !!x)
          if (ids.length) {
            e.preventDefault()
            commands.remove(ids)
          }
          return
        }
        case "Escape":
          if (s.selection.length || s.selectMode) return selection.exit()
          if (s.editing) return guard(() => book.ui({ editing: false }))
          if (s.activeId) return commands.close()
          if (s.filters.query) return filters.clearSearch()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [root])
}

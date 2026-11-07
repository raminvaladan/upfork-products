"use client"

import { useEffect } from "react"

import { hrefFor, routeById, type Params } from "@/config/routes"

/**
 * The console's keyboard (§10.1): `?` lists these, Quick create is the `create` rows, and the handler below runs them. Each names a route
 * in the registry, so a page that isn't built yet answers 404 until its phase, like the sidebar's links (P7a's Handover). A phase adds its
 * own row here when its page earns a key.
 */
export type Shortcut = { id: string; keys: readonly string[]; group: "go" | "create" | "console"; route?: string; query?: Params; action?: "help" | "search" | "fold" | "theme" }

export const SHORTCUTS: readonly Shortcut[] = [
  { id: "dashboard", keys: ["g", "d"], group: "go", route: "admin.dashboard" },
  { id: "bookings", keys: ["g", "b"], group: "go", route: "admin.bookings" },
  { id: "departures", keys: ["g", "p"], group: "go", route: "admin.departures" },
  { id: "tours", keys: ["g", "t"], group: "go", route: "admin.tours" },
  { id: "customers", keys: ["g", "c"], group: "go", route: "admin.customers" },
  { id: "support", keys: ["g", "i"], group: "go", route: "admin.support" },
  { id: "refunds", keys: ["g", "r"], group: "go", route: "admin.refunds" },
  { id: "reports", keys: ["g", "a"], group: "go", route: "admin.reports" },
  { id: "settings", keys: ["g", "s"], group: "go", route: "admin.settings.general" },
  { id: "newBooking", keys: ["c", "b"], group: "create", route: "admin.bookings.new" },
  { id: "newTour", keys: ["c", "t"], group: "create", route: "admin.tours.new" },
  { id: "newCustomer", keys: ["c", "c"], group: "create", route: "admin.customers", query: { new: "1" } },
  { id: "newCoupon", keys: ["c", "p"], group: "create", route: "admin.promotions.new" },
  { id: "newInvoice", keys: ["c", "i"], group: "create", route: "admin.invoices.new" },
  { id: "search", keys: ["Ctrl", "K"], group: "console", action: "search" },
  { id: "slash", keys: ["/"], group: "console", action: "search" },
  { id: "fold", keys: ["["], group: "console", action: "fold" },
  { id: "theme", keys: ["Shift", "D"], group: "console", action: "theme" },
  { id: "help", keys: ["?"], group: "console", action: "help" },
]

/** A shortcut's address, without a locale (the link adds it). */
export const shortcutHref = (shortcut: Shortcut) => (shortcut.route ? hrefFor(routeById(shortcut.route), { query: shortcut.query }) : null)

const SEQUENCE_MS = 1200
const inField = (target: EventTarget | null) => {
  const element = target as HTMLElement | null
  return Boolean(element?.closest?.("input, textarea, select, [contenteditable='true'], [contenteditable=''], [role='dialog'], [role='menu'], [role='listbox']"))
}

/**
 * Two-key sequences (`g` then `d`), single keys (`?`, `[`, Shift+D). Never inside a field, a dialog or a menu, never with Ctrl, Alt or
 * the meta key held (⌘K belongs to the palette), and never on a key a page already handled.
 */
export function useConsoleShortcuts(run: (shortcut: Shortcut) => void) {
  useEffect(() => {
    let first: string | null = null
    let timer = 0
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.ctrlKey || event.metaKey || event.altKey || inField(event.target)) return
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
      if (first) {
        const found = SHORTCUTS.find((shortcut) => shortcut.keys.length === 2 && shortcut.keys[0] === first && shortcut.keys[1] === key && shortcut.group !== "console")
        first = null
        window.clearTimeout(timer)
        if (found) {
          event.preventDefault()
          run(found)
        }
        return
      }
      if (key === "g" || key === "c") {
        first = key
        timer = window.setTimeout(() => (first = null), SEQUENCE_MS)
        return
      }
      const single = event.key === "?" ? "help" : event.key === "[" ? "fold" : event.shiftKey && key === "d" ? "theme" : null
      if (!single) return
      const found = SHORTCUTS.find((shortcut) => shortcut.id === single)
      if (found) {
        event.preventDefault()
        run(found)
      }
    }
    // On window, so it runs after the document's listeners: keys the palette buffers while it loads (P3.11) arrive here already handled.
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.clearTimeout(timer)
    }
  }, [run])
}

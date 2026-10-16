"use client"

import * as React from "react"
import { useShallow } from "zustand/react/shallow"
import { filterContacts, groupContacts, inFolder, sidebarCounts, sortContacts } from "./logic"
import { useContacts } from "./store"
import type { ContactLinks } from "./types"

/** The list as shown: filtered, sorted and grouped, with the folder's total for "12 of 25 contacts". */
export function useVisible() {
  const { contacts, filters, sort, now, labels } = useContacts(
    useShallow((s) => ({ contacts: s.contacts, filters: s.filters, sort: s.sort, now: s.now, labels: s.labels }))
  )
  return React.useMemo(() => {
    const list = sortContacts(filterContacts(contacts, filters, now), sort)
    const total = contacts.filter((c) => inFolder(c, filters.folder) && (!filters.label || c.labels.includes(filters.label))).length
    return { list, groups: groupContacts(list, sort), total, counts: sidebarCounts(contacts, filters, labels, now) }
  }, [contacts, filters, sort, now, labels])
}

export function useDebounced<T>(value: T, ms: number) {
  const [debounced, setDebounced] = React.useState(value)
  React.useEffect(() => {
    const t = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(t)
  }, [value, ms])
  return debounced
}

export type Layout = "wide" | "medium" | "narrow" | "phone"

/** The layout follows the component's own width (it may sit inside a dashboard), not the window's. */
export function useLayout(ref: React.RefObject<HTMLElement | null>) {
  const [layout, setLayout] = React.useState<Layout | null>(null)
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = (w: number) => setLayout(w >= 1180 ? "wide" : w >= 860 ? "medium" : w >= 640 ? "narrow" : "phone")
    measure(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([entry]) => measure(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return layout
}

/** Fetches and decodes the photos once, so switching folders never flashes initials. Gives up after `timeout`. */
export function usePreloadedPhotos(urls: string[], timeout = 2500) {
  const [done, setDone] = React.useState(false)
  const key = urls.join("|")
  React.useEffect(() => {
    let alive = true
    const list = key ? key.split("|").filter((u) => u && !u.startsWith("data:")) : []
    const loads = list.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image()
          img.decoding = "async"
          img.src = src
          img.decode().then(resolve, resolve)
        })
    )
    Promise.race([Promise.all(loads), new Promise((r) => setTimeout(r, timeout))]).then(() => alive && setDone(true))
    return () => {
      alive = false
    }
  }, [key, timeout])
  return done
}

export const LinksContext = React.createContext<ContactLinks>({})
export const useLinks = () => React.useContext(LinksContext)

/** True while the user types in a field (shortcuts stay out of the way). */
export function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.getAttribute("role") === "combobox"
}

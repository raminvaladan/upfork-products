"use client"

import * as React from "react"
import { useShallow } from "zustand/react/shallow"
import { expand, visibleIn, type Range } from "./logic"
import { useCalendar, type Size } from "./store"
import type { CalendarCategory, Occurrence, Person } from "./types"

/** The occurrences a range shows (your calendars that are on, plus overlaid teammates), memoised. */
export function useOccurrences(start: Date, end: Date): Occurrence[] {
  const { events, tz, me, hidden, team } = useCalendar(
    useShallow((s) => ({ events: s.events, tz: s.settings.timeZone, me: s.me, hidden: s.hidden, team: s.team }))
  )
  const from = start.getTime()
  const to = end.getTime()
  return React.useMemo(
    () => visibleIn(expand(events, new Date(from), new Date(to), tz), { me, hidden, team }),
    [events, from, to, tz, me, hidden, team]
  )
}

export function usePeople() {
  const people = useCalendar((s) => s.people)
  return React.useMemo(() => new Map<string, Person>(people.map((p) => [p.id, p])), [people])
}

export function useCategories() {
  const categories = useCalendar((s) => s.categories)
  return React.useMemo(() => new Map<string, CalendarCategory>(categories.map((c) => [c.id, c])), [categories])
}

/** The layout follows the component's own width (it may sit inside a dashboard), not the window's. */
export function useSize(ref: React.RefObject<HTMLElement | null>, onSize: (size: Size) => void) {
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = (w: number) => onSize(w >= 1200 ? "xl" : w >= 940 ? "lg" : w >= 700 ? "md" : "sm")
    measure(el.getBoundingClientRect().width)
    const ro = new ResizeObserver(([entry]) => measure(entry.contentRect.width))
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, onSize])
}

/** Fetches and decodes the photos once, so avatars never flash initials. Gives up after `timeout`. */
export function usePreloadedPhotos(urls: string[], timeout = 2500) {
  const [done, setDone] = React.useState(false)
  const key = urls.join("|")
  React.useEffect(() => {
    let alive = true
    const list = key ? key.split("|").filter(Boolean) : []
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

/** True while the user types in a field (shortcuts stay out of the way). */
export function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.getAttribute("role") === "combobox"
}

/** Something modal or floating is open (a dialog, a menu, a popover): global shortcuts wait. */
export function overlayOpen() {
  return !!document.querySelector(
    '[role="dialog"][data-open], [role="alertdialog"][data-open], [role="menu"][data-open], [role="listbox"][data-open], [data-slot="popover-content"][data-open]'
  )
}

export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

export type { Range }

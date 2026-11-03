"use client"

import { useEffect, useLayoutEffect, useSyncExternalStore } from "react"

import { getLenis } from "@/components/motion/smooth-scroll"

/**
 * Back from a tour lands on the same card with the same cards loaded (§12 row 23). How many are showing lives outside the component, because a route change unmounts it, and in
 * `sessionStorage`, because a reload or a link from elsewhere forgets everything else. `useSyncExternalStore` gives hydration the server's first page and a client mount the
 * saved count in its very first render, so the list is already tall when the scroll position is set, before the browser paints.
 */
export const PAGE_SIZE = 12

const KEY = "karvan:tours-position"

type Position = { search: string; shown: number; y: number }

const read = (): Position | null => {
  try {
    const raw = window.sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Position) : null
  } catch {
    return null
  }
}

const write = (position: Position) => {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(position))
  } catch {
    // Blocked storage: the module's own copy still covers a back button.
  }
}

let current: Position | null = null
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const position = () => {
  if (!current) current = read() ?? { search: "", shown: PAGE_SIZE, y: 0 }
  return current
}

const getShown = () => {
  const saved = position()
  return saved.search === window.location.search ? saved.shown : PAGE_SIZE
}

export const useShownCount = () => useSyncExternalStore(subscribe, getShown, () => PAGE_SIZE)

export function setShown(shown: number) {
  current = { ...position(), search: window.location.search, shown }
  write(current)
  for (const listener of listeners) listener()
}

/** A changed filter is a new list: it starts from the first page and the top of the results. */
export function resetShown() {
  current = { search: "\0", shown: PAGE_SIZE, y: 0 }
  write(current)
  for (const listener of listeners) listener()
}

let traversed = false
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => {
    traversed = true
  })
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined
  // A back button that crossed a whole page load, or a reload: the same thing for this list.
  if (entry?.type === "back_forward" || entry?.type === "reload") traversed = true
}

/** Remembers the scroll while the list is on screen and puts it back on a return, in the same commit as the cards. */
export function useRestoreScroll() {
  useLayoutEffect(() => {
    const saved = position()
    if (traversed && saved.search === window.location.search && saved.y > 0) {
      window.scrollTo({ top: saved.y, behavior: "instant" })
      getLenis()?.scrollTo(saved.y, { immediate: true, force: true })
    }
    traversed = false
  }, [])

  useEffect(() => {
    let frame = 0
    const remember = () => {
      frame = 0
      current = { ...position(), search: window.location.search, y: window.scrollY, shown: getShown() }
      write(current)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(remember)
    }
    window.addEventListener("scroll", schedule, { passive: true })
    return () => {
      window.removeEventListener("scroll", schedule)
      cancelAnimationFrame(frame)
    }
  }, [])
}

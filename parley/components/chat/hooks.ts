"use client"

import * as React from "react"

/** The current time, refreshed every `interval` ms (smart dates, "last seen", timers). */
export function useNow(interval = 30_000) {
  const [now, setNow] = React.useState(() => Date.now())
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval)
    return () => window.clearInterval(id)
  }, [interval])
  return now
}

/** True from the `xl` breakpoint up (three panes, details as a panel instead of a sheet). */
export function useMediaQuery(query: string) {
  const subscribe = React.useCallback(
    (cb: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener("change", cb)
      return () => mql.removeEventListener("change", cb)
    },
    [query]
  )
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  )
}

export const useIsXl = () => useMediaQuery("(min-width: 1280px)")
export const useIsTouch = () => useMediaQuery("(pointer: coarse)")

/** Long press on touch screens (500 ms, cancelled by moving more than 10 px). */
export function useLongPress(onLongPress: (e: React.PointerEvent) => void, enabled = true) {
  const timer = React.useRef<number | null>(null)
  const origin = React.useRef<{ x: number; y: number } | null>(null)
  const fired = React.useRef(false)
  const clear = () => {
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = null
  }
  return {
    fired,
    handlers: enabled
      ? {
          onPointerDown: (e: React.PointerEvent) => {
            if (e.pointerType !== "touch") return
            fired.current = false
            origin.current = { x: e.clientX, y: e.clientY }
            const event = e
            timer.current = window.setTimeout(() => {
              fired.current = true
              navigator.vibrate?.(8)
              onLongPress(event)
            }, 500)
          },
          onPointerMove: (e: React.PointerEvent) => {
            if (!origin.current || !timer.current) return
            if (Math.hypot(e.clientX - origin.current.x, e.clientY - origin.current.y) > 10) clear()
          },
          onPointerUp: clear,
          onPointerCancel: clear,
          onContextMenu: (e: React.MouseEvent) => {
            if (fired.current) e.preventDefault()
          },
        }
      : {},
  }
}

/** Fades a sideways-scrolling row at whichever edge has more to show (sets --fade-left / --fade-right). */
export function useFadeEdges<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const left = el.scrollLeft > 2
      const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2
      el.style.setProperty("--fade-left", left ? "24px" : "0px")
      el.style.setProperty("--fade-right", right ? "24px" : "0px")
    }
    update()
    el.addEventListener("scroll", update, { passive: true })
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => {
      el.removeEventListener("scroll", update)
      ro.disconnect()
    }
  })
  return ref
}

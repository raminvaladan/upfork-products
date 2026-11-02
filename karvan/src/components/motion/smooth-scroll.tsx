"use client"

import type Lenis from "lenis"
import { useEffect } from "react"

let instance: Lenis | null = null

/** The running Lenis, if any: `lenis.scrollTo` is how a button scrolls without fighting it. */
export const getLenis = () => instance

/** Scrolls to the top with Lenis when it runs, the browser otherwise; at once under reduced motion. */
export function scrollToTop() {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  if (instance && !reduced) instance.scrollTo(0)
  else window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })
}

/**
 * Lenis smooth scrolling, for marketing pages only (brief §3): mount it in the (site) layout, never in the consoles.
 * It stays off with reduced motion. Dialogs, menus and anything marked `data-lenis-prevent` keep their own native scrolling.
 *
 * Lenis isn't visible, so it isn't in the first load: it arrives when the browser has a moment, and scrolling before that is
 * simply native (about 4 KB gzip saved at first paint).
 */
export function SmoothScroll({ enabled = true }: { enabled?: boolean }) {
  useEffect(() => {
    if (!enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let cancelled = false
    const start = () => {
      void import("lenis").then(({ default: LenisClass }) => {
        if (cancelled) return
        instance = new LenisClass({
          lerp: 0.11,
          anchors: true,
          autoRaf: true,
          prevent: (node) => Boolean(node.closest('[role="dialog"], [role="menu"], [role="listbox"], [data-lenis-prevent]')),
        })
      })
    }
    // Safari has no requestIdleCallback.
    const later = window.requestIdleCallback ?? ((callback: () => void) => window.setTimeout(callback, 600))
    const cancelLater = window.cancelIdleCallback ?? window.clearTimeout
    const idle = later(start, { timeout: 2000 })
    return () => {
      cancelled = true
      cancelLater(idle)
      instance?.destroy()
      instance = null
    }
  }, [enabled])
  return null
}

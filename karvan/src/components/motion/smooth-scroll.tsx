"use client"

import Lenis from "lenis"
import { useEffect } from "react"

/**
 * Lenis smooth scrolling, for marketing pages only (brief §3): mount it in the (site) layout, never in the consoles.
 * It stays off with reduced motion. Scroll areas inside it (sheets, menus) need `data-lenis-prevent`.
 */
export function SmoothScroll({ enabled = true }: { enabled?: boolean }) {
  useEffect(() => {
    if (!enabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const lenis = new Lenis({ lerp: 0.11, anchors: true, autoRaf: true })
    return () => lenis.destroy()
  }, [enabled])
  return null
}

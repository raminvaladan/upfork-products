"use client"

import * as React from "react"

/**
 * Fades a scroll area's edge while there is more to see past it (pair with the `scroll-fade` utility in globals.css),
 * so lists end softly instead of being cut by a hard edge. Writes data attributes directly: no re-render on scroll.
 */
export function useScrollFade<T extends HTMLElement>() {
  const cleanup = React.useRef<(() => void) | null>(null)

  return React.useCallback((node: T | null) => {
    cleanup.current?.()
    cleanup.current = null
    if (!node) return

    const update = () => {
      const { scrollTop, scrollHeight, clientHeight } = node
      node.dataset.fadeTop = String(scrollTop > 1)
      node.dataset.fadeBottom = String(scrollTop + clientHeight < scrollHeight - 1)
    }
    update()
    node.addEventListener("scroll", update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(node)
    for (const child of Array.from(node.children)) observer.observe(child)
    cleanup.current = () => {
      node.removeEventListener("scroll", update)
      observer.disconnect()
    }
  }, [])
}

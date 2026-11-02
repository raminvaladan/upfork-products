"use client"

import { flushSync } from "react-dom"

/**
 * Runs a DOM update inside a View Transition where the browser has them, and plainly where it doesn't (brief §5.5).
 * `update` must commit synchronously: state setters go through flushSync so the browser snapshots the new DOM.
 */
export function withViewTransition(update: () => void) {
  const supported = typeof document !== "undefined" && "startViewTransition" in document
  const reduced = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
  if (!supported || reduced) {
    update()
    return
  }
  document.startViewTransition(() => flushSync(update))
}

/** The shared-element name for a card and its detail page: the same name on both ends makes the image travel. */
export const sharedImageName = (id: string) => `media-${id.replace(/[^\w-]/g, "-")}`

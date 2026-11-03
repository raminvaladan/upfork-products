"use client"

import type { MouseEvent } from "react"

/** How long a page may hold the old frame while the next one arrives. After that the transition lets go and the normal navigation carries on: never a frozen page. */
const WAIT_MS = 700
const TARGET = ".tour-gallery-main .gallery-photo, .tour-skeleton-gallery"

/**
 * The card's photo travels into the tour page's gallery (§12 row 24). The name goes on the clicked card only, so it's unique on the way out, and the gallery always carries it on the way in. The
 * skeleton does too, so a slow page still has somewhere to land. Plain clicks only; a new tab, reduced motion or a browser without the API just navigate.
 */
export function goToTour(event: MouseEvent<HTMLElement>, go: () => void) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return
  if (!("startViewTransition" in document) || matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const media = event.currentTarget.closest("[data-tour-card]")?.querySelector<HTMLElement>(".tour-card-media")
  if (!media) return
  event.preventDefault()
  media.style.viewTransitionName = "tour-photo"
  document.startViewTransition(
    () =>
      new Promise<void>((resolve) => {
        const started = performance.now()
        go()
        // A timer, not requestAnimationFrame: rendering is paused while this promise is pending, so a frame callback here never runs and the browser gives up after 4 s with the page frozen (docs/LESSONS.md, P4b).
        const check = () => {
          if (document.querySelector(TARGET) || performance.now() - started > WAIT_MS) {
            media.style.viewTransitionName = ""
            resolve()
          } else window.setTimeout(check, 16)
        }
        check()
      }),
  )
}

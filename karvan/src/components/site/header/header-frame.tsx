"use client"

import { usePathname } from "next/navigation"
import { useEffect, useRef, type ReactNode } from "react"

/** The brief's morph point: past this the bar fades in. */
const SCROLLED_AT = 40
/** Above this the header never hides: the top of a page is where it's needed most. */
const HIDE_AFTER = 220
/**
 * How far you must travel before it reacts. A matter of feel, not of noise: a Lenis glide has no reversals of its own (docs/LESSONS.md,
 * P3). A small nudge while reading shouldn't take the nav away, and revealing wants less travel than hiding, because someone
 * scrolling up is already looking for it.
 */
const HIDE_TRAVEL = 28
const REVEAL_TRAVEL = 10

/**
 * The header's box and its scroll behaviour. It writes two attributes directly and never re-renders: `data-scrolled` and
 * `data-hidden`. Everything visual follows in CSS (`src/styles/shell.css`), by transform and opacity, so scrolling can't
 * shift the layout and React isn't involved on a scroll frame.
 */
export function HeaderFrame({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const pathname = usePathname()

  useEffect(() => {
    const header = ref.current
    if (!header) return
    const reduced = matchMedia("(prefers-reduced-motion: reduce)")
    let lastY = window.scrollY
    let travel = 0
    let frame = 0
    let hidden = false

    const setHidden = (next: boolean) => {
      if (next === hidden) return
      hidden = next
      header.toggleAttribute("data-hidden", next)
    }

    const update = () => {
      frame = 0
      const y = Math.max(0, window.scrollY)
      const delta = y - lastY
      lastY = y
      header.toggleAttribute("data-scrolled", y > SCROLLED_AT)
      if (delta !== 0 && Math.sign(delta) !== Math.sign(travel)) travel = 0
      travel += delta
      const pinned =
        reduced.matches ||
        y < HIDE_AFTER ||
        header.hasAttribute("data-menu-open") ||
        // A keyboard user is inside it. A mouse click leaves focus on a button too, which must not pin it (UpFork L-30Y2).
        Boolean(header.querySelector(":focus-visible")) ||
        Boolean(document.querySelector("[data-header-pin]"))
      if (pinned || travel < -REVEAL_TRAVEL) setHidden(false)
      else if (travel > HIDE_TRAVEL) setHidden(true)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const reveal = () => setHidden(false)

    window.addEventListener("scroll", schedule, { passive: true })
    header.addEventListener("focusin", reveal)
    update()
    return () => {
      window.removeEventListener("scroll", schedule)
      header.removeEventListener("focusin", reveal)
      cancelAnimationFrame(frame)
    }
  }, [])

  // A new page starts with the header in view, wherever the last one was left.
  useEffect(() => {
    ref.current?.removeAttribute("data-hidden")
  }, [pathname])

  return (
    <header ref={ref} data-site-header className="site-header">
      <div aria-hidden="true" className="site-header__scrim" />
      <div aria-hidden="true" className="site-header__bar" />
      {children}
    </header>
  )
}

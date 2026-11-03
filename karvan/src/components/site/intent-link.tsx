"use client"

import { useRef, useState, type ComponentProps } from "react"

import { Link } from "@/lib/i18n/navigation"

/** Long enough that a card sliding under a resting mouse during a scroll isn't a reach for it (a scroll through the home page was 23 RSC requests without this). */
const HOVER_INTENT_MS = 140

/**
 * A Link that prefetches when someone reaches for it, not when it scrolls into view. A menu or a footer with dozens of links in view would otherwise fetch dozens of routes on every page (Meridian's lesson 8.1, UpFork L-ZD37: 27 RSC requests
 * per view; here, measured in docs/PROGRESS.md, P3). `prefetch={false}` alone turns the hover prefetch off too, so the prop changes on intent. A mouse has to stay a moment to count, because Chrome sends hover to whatever passes under a still pointer.
 */
export function IntentLink({ onMouseEnter, onMouseLeave, onFocus, onTouchStart, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false)
  const timer = useRef<number>(undefined)
  return (
    <Link
      {...props}
      prefetch={intent ? null : false}
      onMouseEnter={(event) => {
        timer.current = window.setTimeout(() => setIntent(true), HOVER_INTENT_MS)
        onMouseEnter?.(event)
      }}
      onMouseLeave={(event) => {
        window.clearTimeout(timer.current)
        onMouseLeave?.(event)
      }}
      onFocus={(event) => {
        setIntent(true)
        onFocus?.(event)
      }}
      onTouchStart={(event) => {
        setIntent(true)
        onTouchStart?.(event)
      }}
    />
  )
}

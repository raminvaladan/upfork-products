"use client"

import { useState, type ComponentProps } from "react"

import { Link } from "@/lib/i18n/navigation"

/**
 * A Link that prefetches when someone reaches for it, not when it scrolls into view. A menu or a footer with dozens of links in
 * view would otherwise fetch dozens of routes on every page (Meridian's lesson 8.1, UpFork L-ZD37: 27 RSC requests per view; here,
 * measured in docs/PROGRESS.md, P3). `prefetch={false}` alone turns the hover prefetch off too, so the prop changes on intent.
 */
export function IntentLink({ onMouseEnter, onFocus, onTouchStart, ...props }: ComponentProps<typeof Link>) {
  const [intent, setIntent] = useState(false)
  return (
    <Link
      {...props}
      prefetch={intent ? null : false}
      onMouseEnter={(event) => {
        setIntent(true)
        onMouseEnter?.(event)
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

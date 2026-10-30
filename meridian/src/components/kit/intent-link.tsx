"use client"

import NextLink from "next/link"
import * as React from "react"

/**
 * next/link that prefetches on intent (hover, keyboard focus, touch) instead of on sight. Every route here is dynamic
 * (the root layout reads the appearance cookie), so a default Link prefetches each visible link up to its loading.tsx:
 * about 27 RSC requests per page view from the sidebar and cards alone. Prefetching from the first hover keeps a
 * click as fast — the route's loading skeleton is ready before the pointer lands — without the burst on every view.
 * This is Next's own "prefetch on hover" pattern (`prefetch={false}` turns hover off too, so it flips to `null`).
 */
export default function IntentLink({ prefetch, onMouseEnter, onFocus, onTouchStart, ...props }: React.ComponentProps<typeof NextLink>) {
  const [intent, setIntent] = React.useState(false)
  const want = () => setIntent(true)
  return (
    <NextLink
      {...props}
      prefetch={prefetch === false ? false : intent ? (prefetch ?? null) : false}
      onMouseEnter={(event) => {
        want()
        onMouseEnter?.(event)
      }}
      onFocus={(event) => {
        want()
        onFocus?.(event)
      }}
      onTouchStart={(event) => {
        want()
        onTouchStart?.(event)
      }}
    />
  )
}

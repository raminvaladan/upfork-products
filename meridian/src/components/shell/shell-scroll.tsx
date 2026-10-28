"use client"

import { usePathname } from "next/navigation"
import * as React from "react"

const SCROLL_TOP_AFTER = 600

type ShellScroll = { scrolled: boolean; farDown: boolean; scrollToTop: () => void }

const ShellScrollContext = React.createContext<ShellScroll>({ scrolled: false, farDown: false, scrollToTop: () => {} })

/**
 * The inset panel's own scroll container (§10: the panel scrolls independently of the sidebar). It tells the header
 * when to gain its border (any scroll) and the scroll-to-top button when to appear (600px), and starts every new page
 * at the top.
 */
export function ShellScroller({ children, outside }: { children: React.ReactNode; outside?: React.ReactNode }) {
  const ref = React.useRef<HTMLDivElement>(null)
  const [scrolled, setScrolled] = React.useState(false)
  const [farDown, setFarDown] = React.useState(false)
  const pathname = usePathname()

  React.useEffect(() => {
    ref.current?.scrollTo({ top: 0 })
  }, [pathname])

  const value = React.useMemo<ShellScroll>(
    () => ({
      scrolled,
      farDown,
      scrollToTop: () => {
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ref.current?.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
      },
    }),
    [scrolled, farDown],
  )

  return (
    <ShellScrollContext value={value}>
      <div
        ref={ref}
        data-slot="shell-scroller"
        onScroll={(event) => {
          const top = event.currentTarget.scrollTop
          setScrolled(top > 0)
          setFarDown(top > SCROLL_TOP_AFTER)
        }}
        className="flex min-h-0 flex-1 scrollbar-gutter-stable flex-col overflow-y-auto overscroll-contain"
      >
        {children}
      </div>
      {/* Pinned to the panel, not scrolled with it (the scroll-to-top button). */}
      {outside}
    </ShellScrollContext>
  )
}

export function useShellScroll() {
  return React.useContext(ShellScrollContext)
}

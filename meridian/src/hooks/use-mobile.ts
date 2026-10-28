import * as React from "react"

const MOBILE_BREAKPOINT = 768

/**
 * Whether a media query matches. False on the server and in the hydrating render (so both agree), live afterwards.
 * Built on useSyncExternalStore instead of shadcn's effect + setState, which the React Compiler lint rejects.
 */
export function useMediaQuery(query: string) {
  const subscribe = React.useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query)
      list.addEventListener("change", onChange)
      return () => list.removeEventListener("change", onChange)
    },
    [query],
  )
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Narrower than `breakpoint` (768px by default; the sidebar becomes a sheet below 1024px). */
export function useIsMobile(breakpoint = MOBILE_BREAKPOINT) {
  return useMediaQuery(`(max-width: ${breakpoint - 0.02}px)`)
}

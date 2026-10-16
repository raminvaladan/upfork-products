"use client"

import * as React from "react"

const query = (px: number) => `(max-width: ${px - 0.02}px)`

/** True below `px` (default md, 768 px). Server and first paint: false. */
export function useIsMobile(px = 768) {
  return React.useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query(px))
      mq.addEventListener("change", cb)
      return () => mq.removeEventListener("change", cb)
    },
    () => window.matchMedia(query(px)).matches,
    () => false
  )
}

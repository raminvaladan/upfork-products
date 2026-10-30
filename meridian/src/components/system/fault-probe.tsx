"use client"

import * as React from "react"

/**
 * A test hook for the route error page (§12.23): when a test sets `window.__meridianFailRender = 1` before the page
 * loads, the probe throws once after it mounts (not during hydration, which React would quietly retry), so the error
 * boundary and its "Try again" can be checked. It renders nothing and does nothing otherwise.
 */
export function FaultProbe() {
  const [fail, setFail] = React.useState(false)
  React.useEffect(() => {
    const probe = window as unknown as { __meridianFailRender?: number }
    if (!probe.__meridianFailRender || probe.__meridianFailRender <= 0) return
    probe.__meridianFailRender -= 1
    queueMicrotask(() => setFail(true))
  }, [])
  if (fail) throw new Error("A render fault requested by a test")
  return null
}

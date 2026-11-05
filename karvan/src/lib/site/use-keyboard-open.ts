"use client"

import { useEffect, useState } from "react"

/** A keyboard on a phone doesn't resize the layout, only the visual viewport, so this is the one way to know it's up. A coarse pointer, so a resized desktop window doesn't count. */
export function useKeyboardOpen() {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport || !matchMedia("(pointer: coarse)").matches) return
    const measure = () => setOpen(window.innerHeight - viewport.height > 140)
    viewport.addEventListener("resize", measure)
    return () => viewport.removeEventListener("resize", measure)
  }, [])
  return open
}

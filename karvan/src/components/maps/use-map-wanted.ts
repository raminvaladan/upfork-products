"use client"

import { useEffect, useState, type RefObject } from "react"

/** Comes near the section on a wide screen: the map starts loading. On a phone it waits to be asked: 452 KB and a tile server is a lot to spend unasked on a phone's data, above all from Iran (DECISIONS P4b.6). */
export function useMapWanted(box: RefObject<HTMLElement | null>, ahead = "600px 0px") {
  const [wanted, setWanted] = useState(false)
  useEffect(() => {
    const element = box.current
    if (!element || !matchMedia("(min-width: 64rem)").matches) return
    const observer = new IntersectionObserver(
      (entries) => {
        // Every change since the last delivery, oldest first. The page moving before the first got here gives [not in view, in view], and then nothing more (docs/LESSONS.md, P4c.32).
        if (entries.some((entry) => entry.isIntersecting)) {
          setWanted(true)
          observer.disconnect()
        }
      },
      { rootMargin: ahead },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [box, ahead])
  return [wanted, setWanted] as const
}

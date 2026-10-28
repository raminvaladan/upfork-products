"use client"

import * as React from "react"

import { useMotionAllowed } from "@/components/charts/chart-utils"

/**
 * The hero figure's count-up (§7.5): 700ms ease-out from zero the first time a value arrives, then plain updates (an
 * entity switch or a new asset changes the number at once). Off under reduced motion.
 */
export function useCountUp(value: number | undefined, duration = 700) {
  const motion = useMotionAllowed()
  const played = React.useRef(false)
  const [shown, setShown] = React.useState<number | undefined>(undefined)

  React.useEffect(() => {
    if (value === undefined) return
    if (played.current || !motion) {
      played.current = true
      setShown(value)
      return
    }
    played.current = true
    let frame = 0
    const start = performance.now()
    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      setShown(progress === 1 ? value : value * eased)
      if (progress < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [value, motion, duration])

  return shown ?? value
}

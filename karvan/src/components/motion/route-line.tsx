"use client"

import { animate, motion, useInView, useMotionValue, useReducedMotion, useTransform } from "motion/react"
import { useEffect, useId, useRef } from "react"

import { cn } from "@/lib/utils"

type RouteLineProps = {
  /** An SVG path in the given viewBox. Draw it left to right: it mirrors in RTL. */
  d: string
  viewBox?: string
  /** Seconds for the draw-on. */
  duration?: number
  /** Keep a dot travelling after the draw-on. One ambient loop per viewport at most (brief §5.5). */
  loop?: boolean
  dash?: string
  strokeWidth?: number
  dotRadius?: number
  /** Waypoints at each end. */
  ends?: boolean
  className?: string
}

/**
 * The signature route line (brief §2): a dashed arc that draws itself on, with a dot travelling along it. The dashes
 * stay still while a mask reveals them, so the line never crawls. Reduced motion shows the finished line and no dot.
 */
export function RouteLine({
  d,
  viewBox = "0 0 800 240",
  duration = 2.4,
  loop = false,
  dash = "2 9",
  strokeWidth = 2,
  dotRadius = 5,
  ends = true,
  className,
}: RouteLineProps) {
  const reduced = useReducedMotion()
  const maskId = useId()
  const svg = useRef<SVGSVGElement>(null)
  const track = useRef<SVGPathElement>(null)
  const dot = useRef<SVGCircleElement>(null)
  const inView = useInView(svg, { margin: "-5% 0px" })
  const once = useInView(svg, { once: true, margin: "-5% 0px" })
  const progress = useMotionValue(0)
  const dotOpacity = useMotionValue(0)
  const reveal = useTransform(progress, (value) => value)

  useEffect(() => {
    if (reduced || !once) return
    const place = (value: number) => {
      const path = track.current
      const circle = dot.current
      if (!path || !circle) return
      const point = path.getPointAtLength(path.getTotalLength() * value)
      circle.setAttribute("cx", String(point.x))
      circle.setAttribute("cy", String(point.y))
    }
    const draw = animate(progress, 1, {
      duration,
      ease: [0.45, 0, 0.2, 1],
      onUpdate: place,
    })
    animate(dotOpacity, 1, { duration: 0.3 })
    return () => draw.stop()
  }, [reduced, once, duration, progress, dotOpacity])

  // The travelling dot fades out at the far end and back in at the start, so the jump never shows.
  useEffect(() => {
    if (reduced || !once || !loop || !inView) return
    let stopped = false
    let current: { stop: () => void } | undefined
    const travel = () => {
      const path = track.current
      const circle = dot.current
      if (!path || !circle || stopped) return
      current = animate(0, 1, {
        duration: duration * 2.2,
        ease: "linear",
        onUpdate: (value) => {
          const point = path.getPointAtLength(path.getTotalLength() * value)
          circle.setAttribute("cx", String(point.x))
          circle.setAttribute("cy", String(point.y))
          dotOpacity.set(Math.min(1, Math.min(value, 1 - value) * 14))
        },
        onComplete: travel,
      })
    }
    const wait = setTimeout(travel, duration * 1000 + 300)
    return () => {
      stopped = true
      clearTimeout(wait)
      current?.stop()
    }
  }, [reduced, once, loop, inView, duration, dotOpacity])

  return (
    <svg ref={svg} viewBox={viewBox} fill="none" aria-hidden="true" className={cn("mirror-rtl", className)}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse">
          {reduced ? (
            <path d={d} stroke="white" strokeWidth={strokeWidth + 6} />
          ) : (
            <motion.path
              d={d}
              stroke="white"
              strokeWidth={strokeWidth + 6}
              strokeLinecap="round"
              style={{ pathLength: reveal }}
            />
          )}
        </mask>
      </defs>
      <path
        ref={track}
        d={d}
        stroke="currentColor"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={dash}
        mask={`url(#${maskId})`}
      />
      {!reduced ? (
        <motion.circle ref={dot} r={dotRadius} fill="var(--route-dot, var(--accent))" style={{ opacity: dotOpacity }} />
      ) : null}
      {ends ? <RouteEnds d={d} strokeWidth={strokeWidth} /> : null}
    </svg>
  )
}

/** A ring at the start of the path. The far end's waypoint belongs to whoever owns that destination. */
function RouteEnds({ d, strokeWidth }: { d: string; strokeWidth: number }) {
  const start = d.match(/^M\s*(-?[\d.]+)[\s,]+(-?[\d.]+)/)
  if (!start) return null
  return <circle cx={start[1]} cy={start[2]} r={strokeWidth * 2.2} stroke="currentColor" strokeWidth={strokeWidth} />
}

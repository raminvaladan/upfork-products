"use client"

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react"
import { useRef } from "react"

import { cn } from "@/lib/utils"

type ParallaxProps = {
  children: React.ReactNode
  /** Percent of the element's height, capped at the brief's 8. */
  amount?: number
  className?: string
}

/**
 * Hero media parallax, ≤ 8% (brief §5.5). The clip is on the wrapper and the child is scaled just enough to keep its
 * edges covered at both extremes. Off with reduced motion.
 */
export function Parallax({ children, amount = 8, className }: ParallaxProps) {
  const reduced = useReducedMotion()
  const wrapper = useRef<HTMLDivElement>(null)
  const cap = Math.min(amount, 8)
  const { scrollYProgress } = useScroll({ target: wrapper, offset: ["start end", "end start"] })
  const y = useTransform(scrollYProgress, [0, 1], [`${-cap}%`, `${cap}%`])
  return (
    <div ref={wrapper} className={cn("overflow-hidden", className)}>
      <motion.div className="size-full" style={reduced ? undefined : { y, scale: 1 + (cap * 2) / 100 }}>
        {children}
      </motion.div>
    </div>
  )
}

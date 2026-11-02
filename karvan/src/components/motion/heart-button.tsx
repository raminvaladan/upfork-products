"use client"

import { Heart } from "lucide-react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { useState } from "react"

import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const PARTICLES = Array.from({ length: 10 }, (_, index) => {
  const angle = (index / 10) * Math.PI * 2 + 0.3
  const reach = index % 2 === 0 ? 26 : 19
  return { x: Math.cos(angle) * reach, y: Math.sin(angle) * reach, accent: index % 3 === 0 }
})

type HeartButtonProps = Omit<React.ComponentProps<typeof Button>, "onChange"> & {
  saved?: boolean
  defaultSaved?: boolean
  onSavedChange?: (saved: boolean) => void
  label: string
}

/** Save to wishlist (brief §5.5): the heart pops with a burst of particles. Reduced motion: only the fill changes. */
export function HeartButton({
  saved,
  defaultSaved = false,
  onSavedChange,
  label,
  className,
  ...props
}: HeartButtonProps) {
  const reduced = useReducedMotion()
  const [internal, setInternal] = useState(defaultSaved)
  const [burst, setBurst] = useState(0)
  const on = saved ?? internal

  return (
    <Button
      variant="glass"
      size="icon"
      aria-pressed={on}
      aria-label={label}
      className={cn("rounded-full", className)}
      onClick={() => {
        const next = !on
        setInternal(next)
        onSavedChange?.(next)
        if (next) setBurst((count) => count + 1)
      }}
      {...props}
    >
      <span className="relative grid place-items-center">
        <motion.span
          key={on ? `on-${burst}` : "off"}
          initial={false}
          animate={on && !reduced ? { scale: [1, 1.38, 0.92, 1] } : { scale: 1 }}
          transition={{ type: "tween", duration: 0.45 }}
          className="grid"
        >
          <Heart className={cn("size-5 transition-colors", on ? "fill-highlight text-highlight" : "text-foreground")} />
        </motion.span>
        <AnimatePresence>
          {on && burst > 0 && !reduced
            ? PARTICLES.map((particle, index) => (
                <motion.span
                  key={`${burst}-${index}`}
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute size-1.5 rounded-full",
                    particle.accent ? "bg-accent" : "bg-highlight",
                  )}
                  initial={{ opacity: 1, scale: 1, x: 0, y: 0 }}
                  animate={{ opacity: 0, scale: 0.3, x: particle.x, y: particle.y }}
                  transition={{ duration: 0.6, ease: [0.2, 0.8, 0.2, 1] }}
                />
              ))
            : null}
        </AnimatePresence>
      </span>
    </Button>
  )
}

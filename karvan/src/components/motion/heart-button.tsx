"use client"

import { Heart } from "lucide-react"
import { useState, type CSSProperties } from "react"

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

/**
 * Save to wishlist (brief §5.5): the heart pops with a burst of particles. Every tour card has one, so it costs no `motion`: it's CSS
 * keyframes in cards.css, restarted by a key (DECISIONS P4a.3). Reduced motion: only the fill changes.
 */
export function HeartButton({ saved, defaultSaved = false, onSavedChange, label, className, ...props }: HeartButtonProps) {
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
        <span key={on ? `on-${burst}` : "off"} className={cn("grid", on && burst > 0 && "heart-pop")}>
          <Heart className={cn("size-5 transition-colors", on ? "fill-highlight text-highlight" : "text-foreground")} />
        </span>
        {on && burst > 0
          ? PARTICLES.map((particle, index) => (
              <span
                key={`${burst}-${index}`}
                aria-hidden="true"
                style={{ "--burst-x": `${particle.x}px`, "--burst-y": `${particle.y}px` } as CSSProperties}
                className={cn("heart-particle pointer-events-none absolute size-1.5 rounded-full", particle.accent ? "bg-accent" : "bg-highlight")}
              />
            ))
          : null}
      </span>
    </Button>
  )
}

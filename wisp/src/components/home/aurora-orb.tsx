"use client"

import { motion } from "motion/react"
import { cn } from "@/lib/utils"

export type OrbState = "idle" | "typing" | "thinking" | "responding" | "voice"

const SPIN: Record<OrbState, string> = { idle: "16s", typing: "10s", thinking: "2.6s", responding: "6s", voice: "8s" }

/**
 * The orb, drawn in CSS: a conic swirl of the three aurora colours under a glassy highlight, with a soft glow.
 * idle breathes, typing leans toward the composer, thinking swirls faster, responding pulses, voice follows the
 * microphone. Reduced motion: a still sphere. `mono` greys it out (temporary chat).
 */
export function AuroraOrb({ state = "idle", level = 0, size = 112, mono, className }: { state?: OrbState; level?: number; size?: number; mono?: boolean; className?: string }) {
  const lean = state === "typing" ? { y: 6, scale: 1.03 } : state === "voice" ? { y: 0, scale: 1 + level * 0.14 } : { y: 0, scale: 1 }
  return (
    <motion.div
      aria-hidden
      animate={lean}
      transition={{ type: "spring", stiffness: 160, damping: 18, mass: 0.6 }}
      className={cn("relative shrink-0", mono && "grayscale", className)}
      style={{ width: size, height: size }}
    >
      <div className={cn("motion-aurora absolute inset-[-18%] rounded-full bg-aurora opacity-35 blur-2xl", state === "responding" ? "animate-[orb-pulse_1.1s_ease-in-out_infinite]" : "animate-[orb-breathe_5s_ease-in-out_infinite]")} />
      <div className={cn("motion-aurora absolute inset-0 overflow-hidden rounded-full", state === "idle" && "animate-[orb-breathe_5s_ease-in-out_infinite]", state === "responding" && "animate-[orb-pulse_1.1s_ease-in-out_infinite]")}>
        <div
          className="motion-aurora absolute inset-[-30%] animate-[orb-spin_var(--orb-spin)_linear_infinite] rounded-full"
          style={
            {
              "--orb-spin": SPIN[state],
              background: "conic-gradient(from 90deg, var(--aurora-1), var(--aurora-2), var(--aurora-3), var(--aurora-2), var(--aurora-1))",
              filter: "blur(10px)",
            } as React.CSSProperties
          }
        />
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 70% 75%, color-mix(in oklab, var(--aurora-3) 70%, transparent), transparent 55%)" }} />
        <div className="absolute inset-0 rounded-full" style={{ background: "radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.75), rgb(255 255 255 / 0.12) 28%, transparent 46%)" }} />
        <div className="absolute inset-0 rounded-full ring-1 ring-white/25 ring-inset" />
      </div>
    </motion.div>
  )
}

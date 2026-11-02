"use client"

import { tokenToHex } from "@/lib/colors"

/**
 * Celebration burst (brief §5.5): booking success, coupon copied, tier up. canvas-confetti is loaded on first use and
 * takes the preset's colours. Nothing fires with reduced motion.
 */
export async function fireConfetti(options: { x?: number; y?: number; particleCount?: number } = {}) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
  const { default: confetti } = await import("canvas-confetti")
  const { x = 0.5, y = 0.6, particleCount = 90 } = options
  await confetti({
    particleCount,
    spread: 72,
    startVelocity: 38,
    gravity: 1,
    ticks: 180,
    scalar: 0.9,
    origin: { x, y },
    colors: ["--primary", "--accent", "--highlight", "--lapis"].map((token) => tokenToHex(token)),
    disableForReducedMotion: true,
  })
}

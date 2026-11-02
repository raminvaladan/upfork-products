import { cn } from "@/lib/utils"

/**
 * A desert at dusk, drawn from the preset's illustration tokens, so it restyles with every theme (brief §5.1). It stands
 * in for photography on this page: glass and scrims need something rich behind them, and photos arrive in P2b.
 */
export function Dunes({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 800 480"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={cn("size-full", className)}
    >
      <rect width="800" height="480" fill="var(--illus-sky)" />
      <circle cx="590" cy="170" r="74" fill="var(--illus-sun)" />
      <path d="M0 270C120 230 230 215 360 248c130 33 260 12 440-42v274H0Z" fill="var(--illus-far)" />
      <path d="M0 340c150-62 290-82 430-40 130 40 240 26 370-30v210H0Z" fill="var(--illus-mid)" />
      <path d="M0 410c180-70 330-60 470-26 130 32 230 18 330-20v116H0Z" fill="var(--illus-near)" />
      <path
        d="M470 384c-30-34-40-62-34-108"
        fill="none"
        stroke="var(--illus-near)"
        strokeOpacity="0.28"
        strokeWidth="2"
      />
    </svg>
  )
}

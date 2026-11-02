import { useId } from "react"

import { cn } from "@/lib/utils"

type StampTone = "primary" | "accent" | "highlight" | "lapis"

const toneClass: Record<StampTone, string> = {
  primary: "text-primary-text",
  accent: "text-accent-text",
  highlight: "text-highlight-text",
  lapis: "text-lapis-text",
}

type StampProps = {
  /** The line that runs around a round stamp, or the small line of a rectangular one. */
  ring: string
  /** The big word in the middle: a place, "Best seller", "New". */
  label: string
  shape?: "round" | "rect"
  tone?: StampTone
  /** Degrees, kept within the brief's −6 … +8. */
  rotate?: number
  className?: string
}

/**
 * Passport stamp (brief §2): ink with uneven coverage, slightly crooked. The ink texture is a static mask, and the
 * rotation stays the same in RTL: a stamp is an object on the page.
 */
function Stamp({ ring, label, shape = "round", tone = "primary", rotate = -4, className }: StampProps) {
  const path = useId()
  const style = { rotate: `${Math.max(-6, Math.min(8, rotate))}deg` }

  if (shape === "rect") {
    return (
      <span
        role="img"
        aria-label={`${ring}: ${label}`}
        style={style}
        className={cn(
          "stamp-ink inline-flex flex-col items-center gap-0.5 rounded-md border-2 border-current px-3.5 py-2 text-center select-none",
          toneClass[tone],
          className,
        )}
      >
        <span className="type-overline leading-none">{ring}</span>
        <span className="font-display text-xl leading-tight font-(--display-weight)">{label}</span>
      </span>
    )
  }

  return (
    <span
      role="img"
      aria-label={`${ring}: ${label}`}
      style={style}
      className={cn(
        "stamp-ink relative inline-grid size-28 place-items-center select-none",
        toneClass[tone],
        className,
      )}
    >
      <svg viewBox="0 0 112 112" className="absolute inset-0 size-full" fill="none" aria-hidden="true">
        <circle cx="56" cy="56" r="53" stroke="currentColor" strokeWidth="2.4" />
        <circle
          cx="56"
          cy="56"
          r="35"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="1.5 3.5"
          strokeLinecap="round"
        />
        <defs>
          <path id={path} d="M13 56a43 43 0 1 1 86 0a43 43 0 1 1-86 0" />
        </defs>
        <text fill="currentColor" fontSize="9.5" fontWeight="600" style={{ fontFamily: "var(--app-sans)" }}>
          <textPath href={`#${path}`} startOffset="25%" textAnchor="middle">
            {ring}
          </textPath>
        </text>
      </svg>
      <span className="relative max-w-[58%] text-center font-display text-base leading-none font-(--display-weight)">
        {label}
      </span>
    </span>
  )
}

export { Stamp }

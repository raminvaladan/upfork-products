import { siteConfig } from "@/config/site"
import type { Locale } from "@/lib/i18n/locales"
import { cn } from "@/lib/utils"

/**
 * The monogram: a "K" drawn as a route. The stem is the road you start on; the upper arm climbs to a waypoint (the
 * saffron dot); the lower leg runs on as a dotted route. Below 24 px the leg turns solid, because the dots would blur
 * (`optical`). It is never mirrored in RTL: brand marks keep their shape (brief §13).
 */
export const LOGO_MARK = {
  viewBox: "0 0 48 48",
  stem: "M13 7.5V40.5",
  arm: "M13 26.5C20.5 25.5 28 20 33.6 12.2",
  leg: "M20.8 24.4C26.8 27.8 31.6 33.4 35 40.5",
  dot: { cx: 36.6, cy: 8.4, r: 4.6 },
}

type MarkTone = "brand" | "mono" | "inverted"

function Mark({
  tone = "brand",
  optical = false,
  className,
  style,
}: {
  tone?: MarkTone
  optical?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const line =
    tone === "mono" ? "currentColor" : tone === "inverted" ? "var(--night-foreground)" : "var(--primary-text)"
  const dot = tone === "mono" ? "currentColor" : "var(--accent)"
  return (
    <svg
      viewBox={LOGO_MARK.viewBox}
      fill="none"
      aria-hidden="true"
      style={style}
      className={cn("size-8 shrink-0", className)}
    >
      <path d={LOGO_MARK.stem} stroke={line} strokeWidth="5.4" strokeLinecap="round" />
      <path d={LOGO_MARK.arm} stroke={line} strokeWidth="5.4" strokeLinecap="round" />
      <path
        d={LOGO_MARK.leg}
        stroke={line}
        strokeWidth={optical ? 5.4 : 5.2}
        strokeLinecap="round"
        strokeDasharray={optical ? undefined : "0.1 8.2"}
      />
      <circle {...LOGO_MARK.dot} fill={dot} />
    </svg>
  )
}

/** A rounded tile holding the mark: the app icon, the favicon's shape, and the mark on a photo. */
function TileMark({ tone = "brand", className }: { tone?: MarkTone; className?: string }) {
  return (
    <span
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-[28%]",
        tone === "inverted" ? "bg-night-foreground text-night" : "bg-primary text-primary-foreground",
        className,
      )}
    >
      <svg viewBox={LOGO_MARK.viewBox} fill="none" aria-hidden="true" className="size-[72%]">
        <path d={LOGO_MARK.stem} stroke="currentColor" strokeWidth="5.4" strokeLinecap="round" />
        <path d={LOGO_MARK.arm} stroke="currentColor" strokeWidth="5.4" strokeLinecap="round" />
        <path
          d={LOGO_MARK.leg}
          stroke="currentColor"
          strokeWidth="5.2"
          strokeLinecap="round"
          strokeDasharray="0.1 8.2"
        />
        <circle {...LOGO_MARK.dot} fill="var(--accent)" />
      </svg>
    </span>
  )
}

export type LogoVariant = "full" | "mark" | "mono" | "inverted"

type LogoProps = {
  variant?: LogoVariant
  locale?: Locale
  /** The mark's height in rem, the wordmark follows. */
  size?: number
  className?: string
}

/** Variants of brief §2. `full`: mark + wordmark. `mark`: mark alone. `mono`: one ink. `inverted`: for the night band and photos. */
function Logo({ variant = "full", locale = "en", size = 2, className }: LogoProps) {
  const name = siteConfig.name[locale]
  const tone: MarkTone = variant === "mono" ? "mono" : variant === "inverted" ? "inverted" : "brand"
  const mark = <Mark tone={tone} optical={size < 1.5} className="size-[var(--logo-size)]" />
  const style = { "--logo-size": `${size}rem` } as React.CSSProperties

  if (variant === "mark") {
    return (
      <span role="img" aria-label={name} style={style} className={cn("inline-flex", className)}>
        {mark}
      </span>
    )
  }
  return (
    <span
      role="img"
      aria-label={name}
      style={style}
      className={cn(
        "inline-flex items-center gap-[calc(var(--logo-size)*0.28)]",
        variant === "inverted" && "text-night-foreground",
        className,
      )}
    >
      {mark}
      <span
        lang={locale}
        className="font-display text-[calc(var(--logo-size)*0.92)] leading-none font-(--display-weight) tracking-[var(--display-tracking)]"
      >
        {name}
      </span>
    </span>
  )
}

export { Logo, Mark as LogoMark, TileMark }

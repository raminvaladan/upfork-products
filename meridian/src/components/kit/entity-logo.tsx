import { cn } from "@/lib/utils"

const sizes = {
  xs: "size-6 rounded-md text-[0.625rem]",
  sm: "size-8 rounded-[10px] text-caption",
  md: "size-10 rounded-[10px] text-small font-semibold",
  lg: "size-12 rounded-xl text-body-strong",
} as const

/** Up to two initials: "Kestrel Robotics" → "KR", "Meridian Europe GmbH" → "ME". */
export function initialsOf(name: string) {
  const words = name
    .replace(/[^\p{L}\p{N}\s&-]/gu, "")
    .split(/[\s-]+/)
    .filter((word) => word && !/^(inc|llc|gmbh|ltd|plc|co|&)$/i.test(word))
  return (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?").slice(0, 2)).toUpperCase()
}

export type EntityLogoProps = {
  name: string
  /** Initials to show instead of the ones derived from `name`. */
  initials?: string
  size?: keyof typeof sizes
  /** `brand` is the product's own mark (sapphire → hero tint, §10.1); everything else stays a neutral monogram. */
  tone?: "neutral" | "brand"
  /**
   * A bundled logo (`/logos/{slug}.svg`, §13). Every organisation in the demo is invented, so none ships one; a buyer
   * who adds their counterparties' logos passes the path here and the monogram becomes the fallback.
   */
  src?: string
  className?: string
}

/**
 * A rounded-square logo for an organisation, counterparty or person (§11.3, §7.5): a neutral tile with muted initials —
 * never a random colour — or a bundled logo on the same tile.
 */
export function EntityLogo({ name, initials, size = "sm", tone = "neutral", src, className }: EntityLogoProps) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden font-semibold tracking-tight select-none",
        sizes[size],
        tone === "brand"
          ? "bg-linear-135 from-primary to-(--hero-tint) text-primary-foreground inset-shadow-highlight"
          : "bg-muted text-muted-foreground ring-1 ring-border/60 ring-inset",
        className,
      )}
    >
      {src ? (
        // A local SVG at its natural size: next/image would add nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt="" className="size-full object-contain p-1.5" />
      ) : (
        (initials ?? initialsOf(name))
      )}
    </span>
  )
}

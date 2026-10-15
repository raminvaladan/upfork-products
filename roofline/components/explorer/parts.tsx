"use client"

import { useState, type ComponentProps, type ReactNode } from "react"
import { Bath, BedDouble, Check, Heart, MapPin, Ruler, Star } from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { Property, Status } from "./types"
import { statusMeta, typeMeta } from "./lib/meta"
import { availability, formatArea, formatDay, formatNumber, formatPriceCompact, plural, savings } from "./lib/format"
import { agentPhoto, blurOf, photoSrcSet, photoUrl } from "./lib/photos"
import { useExplorer, useExplorerStore } from "./store"

export function StatusBadge({
  property,
  className,
  long,
}: {
  property: Pick<Property, "status" | "availableFrom">
  className?: string
  long?: boolean
}) {
  const meta = statusMeta[property.status as Status]
  const label =
    property.status === "renting_soon" ? (long ? availability(property) : `From ${formatDay(property.availableFrom)}`) : meta.label
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium whitespace-nowrap shadow-sm",
        meta.badge,
        className,
      )}
    >
      {label}
    </span>
  )
}

export function TypePill({ type, className }: { type: Property["type"]; className?: string }) {
  const meta = typeMeta[type]
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full bg-card/90 px-2.5 text-xs font-medium text-card-foreground shadow-sm backdrop-blur-md",
        className,
      )}
    >
      <span className={cn("size-2 rounded-full", meta.bg)} aria-hidden />
      {meta.label}
    </span>
  )
}

export function SavingsChip({ property, className }: { property: Pick<Property, "price" | "originalPrice">; className?: string }) {
  const pct = savings(property)
  if (!pct) return null
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full bg-primary/10 px-1.5 font-mono text-[11px] font-semibold text-primary tabular-nums dark:bg-chart-2/15 dark:text-chart-1",
        className,
      )}
    >
      −{pct}%
    </span>
  )
}

export function Rating({
  rating,
  count,
  className,
  onClick,
}: {
  rating: number
  count?: number
  className?: string
  onClick?: () => void
}) {
  const body = (
    <>
      <Star className="size-3.5 fill-amber-500 text-amber-500" aria-hidden />
      <span className="font-medium text-foreground tabular-nums">{rating.toFixed(1)}</span>
      {count !== undefined && <span className="text-muted-foreground tabular-nums">({formatNumber(count)})</span>}
    </>
  )
  const cls = cn("inline-flex items-center gap-1 text-sm", className)
  const label = `Rated ${rating.toFixed(1)} out of 5${count !== undefined ? ` from ${plural(count, "review")}` : ""}`
  return onClick ? (
    <button
      type="button"
      onClick={onClick}
      className={cn(cls, "rounded-md underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring")}
      aria-label={`${label}. Show reviews`}
    >
      {body}
    </button>
  ) : (
    <span className={cls} aria-label={label} role="img">
      {body}
    </span>
  )
}

export function Location({ property, className }: { property: Property; className?: string }) {
  const text = `${property.neighbourhood}, ${property.city}, ${property.country}`
  return (
    <p className={cn("flex min-w-0 items-center gap-1 text-sm text-muted-foreground", className)} title={text}>
      <MapPin className="size-3.5 shrink-0" aria-hidden />
      <span className="truncate">{text}</span>
    </p>
  )
}

/** Bed, bath and area with icons and proper plurals; commercial listings leave out bedrooms. */
export function Specs({ property, className }: { property: Property; className?: string }) {
  const unit = useExplorer((s) => s.unit)
  const items = [
    property.bedrooms > 0 && { icon: BedDouble, text: plural(property.bedrooms, "bed") },
    { icon: Bath, text: plural(property.bathrooms, "bath") },
    { icon: Ruler, text: formatArea(property.sqft, unit) },
  ].filter(Boolean) as { icon: typeof Bath; text: string }[]
  return (
    <ul className={cn("flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground", className)}>
      {items.map(({ icon: Icon, text }) => (
        <li key={text} className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Icon className="size-3.5" aria-hidden />
          {text}
        </li>
      ))}
    </ul>
  )
}

export function PriceTag({ property, className, size = "md" }: { property: Property; className?: string; size?: "md" | "lg" }) {
  return (
    <p className={cn("flex flex-wrap items-baseline gap-x-1.5", className)}>
      <span className={cn("font-mono font-semibold tracking-tight tabular-nums", size === "lg" ? "text-xl" : "text-lg")}>
        {formatPriceCompact(property.price)}
      </span>
      <span className="text-sm text-muted-foreground">/mo</span>
      {property.originalPrice && property.originalPrice > property.price && (
        <s
          className="font-mono text-sm text-muted-foreground tabular-nums"
          aria-label={`was ${formatPriceCompact(property.originalPrice)}`}
        >
          {formatPriceCompact(property.originalPrice)}
        </s>
      )}
    </p>
  )
}

const initials = (name: string) =>
  name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase()

export function Person({ src, name, className }: { src: string; name: string; className?: string }) {
  return (
    <Avatar className={cn("bg-muted", className)}>
      <AvatarImage src={src} alt={name} loading="lazy" className="object-cover" />
      <AvatarFallback delayMs={1500} className="text-[0.7em] font-medium">
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

export function AgentAvatar({ property, className }: { property: Property; className?: string }) {
  const base = useExplorer((s) => s.assetBase)
  return <Person src={agentPhoto(property.agent.id, base)} name={property.agent.name} className={className} />
}

type PhotoProps = { photo: string; alt: string; sizes: string; eager?: boolean; className?: string; large?: boolean } & Omit<
  ComponentProps<"img">,
  "src" | "alt" | "sizes"
>

/** A property photo with a blurred preview underneath until the real one has loaded. */
export function Photo({ photo, alt, sizes, eager, className, large, ...rest }: PhotoProps) {
  const base = useExplorer((s) => s.assetBase)
  const [loaded, setLoaded] = useState(false)
  const blur = blurOf(photo)
  return (
    <span
      className={cn("relative block overflow-hidden bg-muted bg-cover bg-center", className)}
      style={blur ? { backgroundImage: `url(${blur})` } : undefined}
    >
      <img
        src={photoUrl(photo, large ? 1600 : 640, base)}
        srcSet={large ? undefined : photoSrcSet(photo, base)}
        sizes={large ? undefined : sizes}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onLoad={() => setLoaded(true)}
        ref={(img) => {
          if (img?.complete && img.naturalWidth) setLoaded(true)
        }}
        className={cn(
          "absolute inset-0 size-full object-cover transition-[opacity,filter] duration-500 motion-reduce:transition-none",
          loaded ? "blur-0 opacity-100" : "opacity-0 blur-sm",
        )}
        {...rest}
      />
    </span>
  )
}

/** The save heart: filled red when saved, with a burst and an Undo toast. */
export function HeartButton({
  property,
  className,
  variant = "overlay",
}: {
  property: Property
  className?: string
  variant?: "overlay" | "plain" | "outline"
}) {
  const saved = useExplorer((s) => s.favourites.includes(property.id))
  const store = useExplorerStore()
  const [burst, setBurst] = useState(0)
  const toggle = () => {
    const nowSaved = store.getState().toggleFavourite(property.id)
    if (nowSaved) setBurst((n) => n + 1)
    toast(nowSaved ? "Saved to favourites" : "Removed from favourites", {
      description: property.name,
      action: { label: "Undo", onClick: () => store.getState().toggleFavourite(property.id) },
    })
  }
  return (
    <Button
      type="button"
      variant={variant === "outline" ? "outline" : "ghost"}
      size="icon"
      aria-pressed={saved}
      aria-label={saved ? `Remove ${property.name} from favourites` : `Save ${property.name} to favourites`}
      onClick={(e) => {
        e.stopPropagation()
        toggle()
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      className={cn(
        "rl-hit relative rounded-full",
        variant === "overlay" && "size-8 bg-card/85 shadow-sm backdrop-blur-md hover:bg-card",
        className,
      )}
    >
      {burst > 0 && saved && (
        <span key={burst} className="rl-burst pointer-events-none absolute inset-0 rounded-full border-2 border-red-500" aria-hidden />
      )}
      <Heart className={cn("size-4 transition-transform active:scale-90", saved ? "fill-red-500 text-red-500" : "text-foreground")} />
    </Button>
  )
}

export function Hint({
  label,
  keys,
  children,
  side = "bottom",
}: {
  label: string
  keys?: string[]
  children: ReactNode
  side?: "top" | "bottom" | "left" | "right"
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side={side} sideOffset={6} className="flex items-center gap-2">
        {label}
        {keys?.map((k) => (
          <Kbd key={k} className="bg-background/20 text-background">
            {k}
          </Kbd>
        ))}
      </TooltipContent>
    </Tooltip>
  )
}

export function VisitedMark({ id }: { id: string }) {
  const visited = useExplorer((s) => s.visited.includes(id))
  if (!visited) return null
  return (
    <span
      className="ml-1 inline-flex size-4 translate-y-px items-center justify-center rounded-full bg-muted align-middle text-muted-foreground"
      title="Viewed"
    >
      <Check className="size-3" aria-label="Viewed" />
    </span>
  )
}

/** A segmented control: one choice from a few, as a row of buttons. */
export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  label,
  className,
}: {
  value: T
  options: { value: T; label: ReactNode; count?: number; disabled?: boolean }[]
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="radiogroup" aria-label={label} className={cn("flex rounded-xl bg-muted p-1", className)}>
      {options.map((o) => {
        const active = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={o.disabled}
            onClick={() => onChange(o.value)}
            className={cn(
              "rl-hit relative flex h-8 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
              active ? "bg-card text-foreground shadow-sm" : "text-foreground/65 hover:text-foreground",
            )}
          >
            {o.label}
            {o.count !== undefined && <span className="font-mono text-xs tabular-nums">{o.count}</span>}
          </button>
        )
      })}
    </div>
  )
}

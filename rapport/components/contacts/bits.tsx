"use client"

import * as React from "react"
import { StarIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { LABEL_DOT, STATUS_LABEL, highlightParts, initials } from "./logic"
import { useContacts } from "./store"
import type { Label, Status } from "./types"

/**
 * A round photo with a subtle ring. Photos are preloaded, so it paints at once; initials on `bg-muted` show only
 * when there is no photo or it fails to load.
 */
export function ContactAvatar({
  person,
  size = 40,
  className,
}: {
  person: { firstName: string; lastName: string; avatar: string }
  size?: number
  className?: string
}) {
  const [failed, setFailed] = React.useState("")
  const src = person.avatar && failed !== person.avatar ? person.avatar : ""
  return (
    <span
      data-slot="avatar"
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted font-medium text-muted-foreground ring-1 ring-border select-none",
        className
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.36)) }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- plain <img>: installs into any React app
        <img src={src} alt="" width={size} height={size} draggable={false} onError={() => setFailed(person.avatar)} className="size-full object-cover" />
      ) : (
        <span aria-hidden>{initials(person)}</span>
      )}
    </span>
  )
}

/** Active: a solid dot. Inactive: a hollow ring. Prospect: a dashed ring. No colour, and the word next to it. */
export function StatusDot({ status, className }: { status: Status; className?: string }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden className={cn("size-2.5 shrink-0", status === "active" ? "text-foreground" : "text-muted-foreground", className)}>
      {status === "active" ? (
        <circle cx="5" cy="5" r="4" fill="currentColor" />
      ) : (
        <circle cx="5" cy="5" r="3.6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray={status === "prospect" ? "2.2 1.55" : undefined} />
      )}
    </svg>
  )
}

export function StatusIndicator({ status, className, hideText }: { status: Status; className?: string; hideText?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs text-muted-foreground", status === "active" && "text-foreground/80", className)}>
      <StatusDot status={status} />
      <span className={cn(hideText && "sr-only")}>{STATUS_LABEL[status]}</span>
    </span>
  )
}

export function LabelDot({ label, className }: { label: Pick<Label, "color">; className?: string }) {
  return <span aria-hidden className={cn("size-2 shrink-0 rounded-full", LABEL_DOT[label.color], className)} />
}

export function LabelChip({ label, className }: { label: Label; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border bg-background/60 px-2 text-xs leading-none font-medium text-foreground/80",
        className
      )}
    >
      <LabelDot label={label} className="size-1.5" />
      {label.name}
    </span>
  )
}

/** Up to `max` chips, then "+N" with the rest in a tooltip. `dots` collapses them to dots (phones). */
export function LabelChips({ ids, max = 2, dots, className }: { ids: string[]; max?: number; dots?: boolean; className?: string }) {
  const all = useContacts((s) => s.labels)
  const labels = ids.map((id) => all.find((l) => l.id === id)).filter((l): l is Label => !!l)
  if (!labels.length) return null
  if (dots)
    return (
      <span className={cn("inline-flex items-center gap-1", className)} aria-label={`Labels: ${labels.map((l) => l.name).join(", ")}`}>
        {labels.map((l) => (
          <LabelDot key={l.id} label={l} />
        ))}
      </span>
    )
  const shown = labels.slice(0, max)
  const rest = labels.slice(max)
  return (
    <span className={cn("inline-flex min-w-0 items-center gap-1", className)}>
      {shown.map((l) => (
        <LabelChip key={l.id} label={l} />
      ))}
      {rest.length > 0 && (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                aria-label={`+${rest.length} more: ${rest.map((l) => l.name).join(", ")}`}
                className="inline-flex h-5 shrink-0 items-center rounded-full border px-1.5 font-mono text-[11px] font-medium text-muted-foreground tabular-nums"
              />
            }
          >
            +{rest.length}
          </TooltipTrigger>
          <TooltipContent side="top" className="flex flex-col items-start gap-1.5 py-2">
            {rest.map((l) => (
              <span key={l.id} className="inline-flex items-center gap-1.5">
                <LabelDot label={l} className="size-1.5" />
                {l.name}
              </span>
            ))}
          </TooltipContent>
        </Tooltip>
      )}
    </span>
  )
}

/** The text with every match of the search marked. */
export function Highlight({ text, query, className }: { text: string; query?: string; className?: string }) {
  const parts = highlightParts(text, query ?? "")
  return (
    <span className={className}>
      {parts.map((p, i) =>
        p.hit ? (
          <mark key={i} className="rounded-[3px] bg-foreground/12 font-semibold text-foreground underline decoration-foreground/30 underline-offset-2">
            {p.text}
          </mark>
        ) : (
          <React.Fragment key={i}>{p.text}</React.Fragment>
        )
      )}
    </span>
  )
}

export function FavouriteStar({ className }: { className?: string }) {
  return <StarIcon aria-label="Favourite" className={cn("size-3.5 shrink-0 fill-foreground text-foreground", className)} />
}

export function NewBadge() {
  return (
    <span className="inline-flex h-4.5 shrink-0 items-center rounded-full bg-primary px-1.5 text-[10px] leading-none font-semibold tracking-wide text-primary-foreground uppercase">
      New
    </span>
  )
}

export interface IconButtonProps extends Omit<React.ComponentProps<typeof Button>, "children"> {
  /** Accessible name, also the tooltip. */
  label: string
  icon: React.ReactNode
  shortcut?: string
  side?: "top" | "bottom" | "left" | "right"
}

/** An icon-only button: always an aria-label, a tooltip on hover and focus, 40 px on touch screens. */
export const IconButton = React.forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, shortcut, side = "bottom", className, variant = "ghost", size = "icon", ...props },
  ref
) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button
            ref={ref}
            variant={variant}
            size={size}
            aria-label={label}
            className={cn("text-muted-foreground hover:text-foreground aria-expanded:text-foreground pointer-coarse:size-10", className)}
            {...props}
          />
        }
      >
        {icon}
      </TooltipTrigger>
      <TooltipContent side={side}>
        {label}
        {shortcut && <Kbd className="ml-1">{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
})

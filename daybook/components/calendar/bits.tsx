"use client"

import * as React from "react"
import { CheckIcon, HelpCircleIcon, XIcon } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { COLORS } from "./data"
import { useCategories, usePeople } from "./hooks"
import { displayName, initials } from "./people"
import { useCalendar } from "./store"
import type { Attendee, CalendarCategory, Occurrence, Person, Rsvp } from "./types"

/** A profile photo; initials on bg-muted only if the photo fails to load. */
export function PersonAvatar({ person, size = "sm", className }: { person?: Person; size?: "xs" | "sm" | "default" | "lg"; className?: string }) {
  const name = person?.name ?? "Unknown"
  return (
    <Avatar
      size={size === "xs" ? "sm" : size}
      className={cn(size === "xs" && "size-4 text-[8px]", className)}
      title={person ? displayName(person) : undefined}
    >
      {person?.avatar && <AvatarImage src={person.avatar} alt="" draggable={false} />}
      <AvatarFallback delay={600} className={cn("font-medium", size === "xs" && "text-[8px]!")}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  )
}

/** Overlapping photos (25%) with a background ring, ending in a +N chip. */
export function AvatarStack({ ids, max = 3, size = "sm", className }: { ids: string[]; max?: number; size?: "xs" | "sm" | "default"; className?: string }) {
  const people = usePeople()
  if (!ids.length) return null
  const shown = ids.slice(0, ids.length > max ? max - 1 : max)
  const more = ids.length - shown.length
  const px = size === "xs" ? "size-4" : size === "sm" ? "size-6" : "size-8"
  const overlap = size === "xs" ? "-ml-1" : size === "sm" ? "-ml-1.5" : "-ml-2"
  const names = ids.map((id) => people.get(id)?.name ?? id)
  return (
    <div className={cn("flex items-center", className)} aria-label={`With ${names.join(", ")}`} role="img">
      {shown.map((id, i) => (
        <PersonAvatar key={id} person={people.get(id)} size={size} className={cn("ring-2 ring-background", i > 0 && overlap)} />
      ))}
      {more > 0 && (
        <span
          className={cn(
            "relative inline-flex shrink-0 items-center justify-center rounded-full bg-muted font-mono font-medium text-muted-foreground tabular-nums ring-2 ring-background",
            px,
            overlap,
            size === "xs" ? "text-[8px]" : "text-[10px]"
          )}
        >
          +{more}
        </span>
      )}
    </div>
  )
}

const RSVP_LABEL: Record<Rsvp, string> = { accepted: "Going", tentative: "Maybe", declined: "Not going", pending: "Awaiting reply" }

/** ✓ / ? / ✕ drawn as small outlined icons on the avatar's corner (no coloured fills). */
export function RsvpIcon({ rsvp, className }: { rsvp: Rsvp; className?: string }) {
  if (rsvp === "pending") return null
  const Icon = rsvp === "accepted" ? CheckIcon : rsvp === "tentative" ? HelpCircleIcon : XIcon
  return (
    <span
      className={cn("absolute -right-1 -bottom-1 z-10 grid size-3.5 place-items-center rounded-full border bg-background text-foreground", className)}
      role="img"
      aria-label={RSVP_LABEL[rsvp]}
    >
      <Icon className="size-2.5" strokeWidth={3} />
    </span>
  )
}

export const rsvpLabel = (r: Rsvp) => RSVP_LABEL[r]

/** A person in a list: photo (with the RSVP mark), name, and "Organizer" or the reply. */
export function PersonRow({ person, attendee, organizer, children }: { person?: Person; attendee?: Attendee; organizer?: boolean; children?: React.ReactNode }) {
  if (!person) return null
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="relative shrink-0">
        <PersonAvatar person={person} size="sm" />
        {attendee && <RsvpIcon rsvp={attendee.rsvp} />}
      </span>
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[13px] font-medium">{displayName(person)}</div>
        <div className="truncate text-[11px] text-muted-foreground">
          {organizer ? "Organizer" : attendee ? rsvpLabel(attendee.rsvp) : person.email}
        </div>
      </div>
      {children}
    </div>
  )
}

export function CategoryDot({ category, className }: { category?: CalendarCategory; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", category ? COLORS[category.color].dot : "bg-muted-foreground", className)} />
}

/**
 * Past events: the tint and the accent bar fade (a veil of the background over them) while the text turns muted, so
 * it still reads at WCAG AA. Needs the event's own fill without its text colour (`fill`).
 */
export const PAST = "isolate text-muted-foreground before:opacity-60 after:absolute after:inset-0 after:-z-10 after:rounded-[inherit] after:bg-background/45"

/** The striped look of "Out of office" (neutral, from the palette's muted tokens). */
export const OOO = "bg-[repeating-linear-gradient(135deg,var(--border)_0_5px,transparent_5px_10px)] text-muted-foreground ring-1 ring-inset ring-border"

/** Category, past and out-of-office look for one occurrence. */
export function useEventLook(o: Occurrence) {
  const categories = useCategories()
  const now = useCalendar((s) => s.now)
  const dimPast = useCalendar((s) => s.settings.dimPast)
  const category = categories.get(o.event.categoryId)
  const colors = COLORS[category?.color ?? "sky"]
  return {
    category,
    colors,
    ooo: o.event.kind === "out-of-office",
    past: dimPast && o.end <= now,
  }
}

/** The teammate's mini photo on an event from their calendar. */
export function OwnerMark({ id, className }: { id?: string; className?: string }) {
  const people = usePeople()
  if (!id) return null
  return <PersonAvatar person={people.get(id)} size="xs" className={cn("ring-1 ring-background", className)} />
}

/** A tooltip on any element (Base UI renders the trigger as the child). */
export function Tip({ label, children, side = "top", kbd }: { label: React.ReactNode; children: React.ReactElement; side?: "top" | "bottom" | "left" | "right"; kbd?: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side}>
        {label}
        {kbd && <kbd className="ml-1 rounded-sm bg-background/20 px-1 font-sans text-[11px] dark:bg-background/10">{kbd}</kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

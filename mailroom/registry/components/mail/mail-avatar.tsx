"use client"

import {
  BotIcon,
  BriefcaseBusinessIcon,
  Building2Icon,
  LandmarkIcon,
  MegaphoneIcon,
  MessagesSquareIcon,
  ServerCogIcon,
  ShoppingBagIcon,
  TagIcon,
  type LucideIcon,
} from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import { initials } from "./format"
import type { OrgIcon, Person } from "./types"

const ORG_ICONS: Record<OrgIcon, LucideIcon> = {
  shopping: ShoppingBagIcon,
  network: BriefcaseBusinessIcon,
  forum: MessagesSquareIcon,
  sale: TagIcon,
  megaphone: MegaphoneIcon,
  server: ServerCogIcon,
  bank: LandmarkIcon,
  bot: BotIcon,
  building: Building2Icon,
}

const SIZES = {
  xs: { box: "size-5", text: "text-[9px]", icon: "size-3", radius: "rounded-[5px]" },
  sm: { box: "size-7", text: "text-[11px]", icon: "size-3.5", radius: "rounded-md" },
  md: { box: "size-9", text: "text-xs", icon: "size-4", radius: "rounded-lg" },
  lg: { box: "size-10", text: "text-sm", icon: "size-[18px]", radius: "rounded-lg" },
  xl: { box: "size-16", text: "text-lg", icon: "size-7", radius: "rounded-xl" },
} as const

export type AvatarSize = keyof typeof SIZES

/**
 * A person's photo (initials only if it fails to load) or, for companies and systems, a rounded square with an
 * icon, so people and organisations are told apart at a glance.
 */
export function MailAvatar({ person, size = "md", className }: { person: Person | undefined; size?: AvatarSize; className?: string }) {
  const s = SIZES[size]
  if (!person) return <span aria-hidden className={cn("shrink-0 rounded-full bg-muted", s.box, className)} />

  if (person.kind === "org") {
    const Icon = ORG_ICONS[person.icon ?? "building"]
    return (
      <span
        aria-hidden
        className={cn(
          "inline-flex shrink-0 items-center justify-center bg-muted text-muted-foreground ring-1 ring-border ring-inset",
          s.box,
          s.radius,
          className,
        )}
      >
        <Icon className={s.icon} strokeWidth={1.75} />
      </span>
    )
  }

  return (
    <Avatar aria-hidden className={cn("ring-1 ring-border", s.box, className)}>
      {person.avatar ? (
        <AvatarImage src={person.avatar} alt="" width={256} height={256} loading="lazy" decoding="async" className="object-cover" />
      ) : null}
      {/* Only shown when there is no photo or it fails: the delay keeps it from flashing while a photo loads. */}
      <AvatarFallback delayMs={person.avatar ? 900 : 0} className={cn("font-medium", s.text)}>
        {initials(person.name)}
      </AvatarFallback>
    </Avatar>
  )
}

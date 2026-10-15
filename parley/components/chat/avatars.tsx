"use client"

import * as React from "react"
import Image from "next/image"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { initials, PRESENCE_DOT, PRESENCE_LABEL, type Presence } from "@/lib/contacts"
import { cn } from "@/lib/utils"
import type { Contact, Conversation } from "./types"

/** next/image optimises our own files; uploads (data:, blob:) and pasted URLs are shown as they are. */
function isLocal(src: string) {
  return src.startsWith("/") && !src.startsWith("//")
}

function Photo({
  src,
  name,
  size,
  height = size,
  fill,
  className,
  onError,
}: {
  src: string
  name: string
  size: number
  /** Mosaic cells fill their (not always square) cell instead. */
  height?: number
  fill?: boolean
  className?: string
  onError: () => void
}) {
  const box = fill ? { fill: true as const } : { width: size, height }
  return (
    <Image
      src={src}
      alt={name}
      {...box}
      sizes={`${Math.max(size, height)}px`}
      unoptimized={!isLocal(src)}
      draggable={false}
      onError={onError}
      className={cn("size-full object-cover", className)}
    />
  )
}

export function PresenceDot({
  presence,
  size = 10,
  className,
  tooltip = true,
}: {
  presence: Presence
  size?: number
  className?: string
  tooltip?: boolean
}) {
  const dot = (
    <span
      role="img"
      aria-label={PRESENCE_LABEL[presence]}
      style={{ width: size, height: size }}
      className={cn(
        "absolute right-0 bottom-0 z-10 block rounded-full ring-2 ring-background before:absolute before:-inset-1.5 before:content-['']",
        PRESENCE_DOT[presence],
        className
      )}
    />
  )
  if (!tooltip) return dot
  return (
    <Tooltip>
      <TooltipTrigger render={dot} />
      <TooltipContent side="bottom">{PRESENCE_LABEL[presence]}</TooltipContent>
    </Tooltip>
  )
}

export interface PersonAvatarProps {
  person: Pick<Contact, "name" | "avatar">
  size?: number
  presence?: Presence
  /** Shows the presence word on hover (default true). */
  presenceTooltip?: boolean
  className?: string
}

export function PersonAvatar({ person, size = 40, presence, presenceTooltip = true, className }: PersonAvatarProps) {
  const [failed, setFailed] = React.useState(false)
  const [lastSrc, setLastSrc] = React.useState(person.avatar)
  if (lastSrc !== person.avatar) {
    setLastSrc(person.avatar)
    setFailed(false)
  }
  const dot = Math.max(8, Math.round(size * 0.25))
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      <Avatar
        className="size-full overflow-hidden ring-1 ring-border after:hidden"
        style={{ width: size, height: size }}
      >
        {person.avatar && !failed ? (
          <Photo src={person.avatar} name={person.name} size={size} onError={() => setFailed(true)} className="rounded-full" />
        ) : (
          <AvatarFallback
            className="font-medium"
            style={{ fontSize: Math.max(10, Math.round(size * 0.36)) }}
            aria-label={person.name}
          >
            {initials(person.name)}
          </AvatarFallback>
        )}
      </Avatar>
      {presence && <PresenceDot presence={presence} size={dot} tooltip={presenceTooltip} />}
    </span>
  )
}

function Cell({
  person,
  size,
  height = size,
  className,
}: {
  person: Pick<Contact, "name" | "avatar">
  size: number
  height?: number
  className?: string
}) {
  const [failed, setFailed] = React.useState(false)
  return (
    <span className={cn("relative block overflow-hidden bg-muted", className)}>
      {person.avatar && !failed ? (
        <Photo src={person.avatar} name={person.name} size={size} height={height} fill onError={() => setFailed(true)} />
      ) : (
        <span
          className="flex size-full items-center justify-center font-medium text-muted-foreground"
          style={{ fontSize: Math.max(8, Math.round(size * 0.38)) }}
        >
          {initials(person.name)}
        </span>
      )}
    </span>
  )
}

export interface GroupAvatarProps {
  name: string
  members: Array<Pick<Contact, "name" | "avatar">>
  photo?: string
  size?: number
  className?: string
}

/**
 * A group's picture: its own photo when it has one, otherwise a mosaic of the members' photos in a rounded
 * square (people are circles, groups are squares): 2 members overlap, 3 split tall + two, 4 make a 2 × 2 grid,
 * and more show three faces and a "+N" cell.
 */
export function GroupAvatar({ name, members, photo, size = 40, className }: GroupAvatarProps) {
  const radius = Math.round(size * 0.28)
  const frame = cn("relative inline-flex shrink-0 overflow-hidden bg-muted ring-1 ring-border", className)
  const style = { width: size, height: size, borderRadius: radius }
  const [photoFailed, setPhotoFailed] = React.useState(false)

  if (photo && !photoFailed) {
    return (
      <span className={frame} style={style} role="img" aria-label={name}>
        <Photo src={photo} name={name} size={size} onError={() => setPhotoFailed(true)} />
      </span>
    )
  }

  const people = members.slice(0, 4)
  const extra = members.length - 3
  const half = Math.ceil(size / 2)

  let body: React.ReactNode
  if (members.length === 0) {
    body = (
      <span className="flex size-full items-center justify-center font-medium text-muted-foreground" style={{ fontSize: size * 0.36 }}>
        {initials(name)}
      </span>
    )
  } else if (members.length === 1) {
    body = <Cell person={people[0]} size={size} className="size-full" />
  } else if (members.length === 2) {
    const d = Math.round(size * 0.62)
    body = (
      <>
        {[people[0], people[1]].map((p, i) => (
          <span
            key={i}
            className={cn("absolute rounded-full ring-2 ring-muted", i === 0 ? "top-[7%] left-[7%]" : "right-[7%] bottom-[7%] z-10")}
            style={{ width: d, height: d }}
          >
            <Cell person={p} size={d} className="size-full rounded-full" />
          </span>
        ))}
      </>
    )
  } else if (members.length === 3) {
    body = (
      <span className="grid size-full grid-cols-2 gap-px bg-background">
        <Cell person={people[0]} size={Math.floor(size / 2)} height={size} className="row-span-2 size-full" />
        <Cell person={people[1]} size={half} className="size-full" />
        <Cell person={people[2]} size={half} className="size-full" />
      </span>
    )
  } else {
    body = (
      <span className="grid size-full grid-cols-2 grid-rows-2 gap-px bg-background">
        {people.slice(0, extra > 1 ? 3 : 4).map((p, i) => (
          <Cell key={i} person={p} size={half} className="size-full" />
        ))}
        {extra > 1 && (
          <span
            className="flex size-full items-center justify-center bg-muted font-mono font-medium text-muted-foreground tabular-nums"
            style={{ fontSize: Math.max(8, Math.round(size * 0.24)) }}
          >
            +{extra}
          </span>
        )}
      </span>
    )
  }

  return (
    <span className={frame} style={style} role="img" aria-label={name}>
      {body}
    </span>
  )
}

export function ConversationAvatar({
  conversation,
  contacts,
  me,
  size = 40,
  presence = true,
  className,
}: {
  conversation: Conversation
  contacts: Record<string, Contact>
  me: Contact
  size?: number
  presence?: boolean
  className?: string
}) {
  if (conversation.kind === "dm") {
    const contact = contacts[conversation.contactId ?? ""]
    const person = contact ?? { name: "Unknown contact", avatar: "" }
    return (
      <PersonAvatar
        person={person}
        size={size}
        presence={presence && contact && !conversation.blocked ? contact.presence : undefined}
        className={className}
      />
    )
  }
  const members = conversation.memberIds
    .filter((id) => id !== "me")
    .map((id) => contacts[id])
    .filter(Boolean)
  // A group of just me and one person still reads as a group: show both of us.
  const shown = members.length === 1 ? [members[0], me] : members
  return <GroupAvatar name={conversation.name ?? "Group"} members={shown} photo={conversation.photo} size={size} className={className} />
}

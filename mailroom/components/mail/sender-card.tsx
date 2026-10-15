"use client"

import * as React from "react"
import { CopyIcon, PenSquareIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useTouch } from "./hooks"
import { MailAvatar } from "./mail-avatar"
import { useMail, useMailActions } from "./mail-context"
import { copyText } from "./thread-utils"
import type { Person } from "./types"

/** Hover (or focus) a sender's name or photo: a card with the photo, address, Copy email and New message. */
export function SenderCard({ person, children }: { person: Person | undefined; children: React.ReactElement }) {
  const me = useMail((s) => s.me)
  const { openCompose } = useMailActions()
  const touch = useTouch()
  if (!person) return children
  const isMe = person.id === me.id

  const content = (
    <>
      <div className="flex items-start gap-3 p-4">
        <MailAvatar person={person} size="xl" />
        <div className="min-w-0 pt-1">
          <div className="truncate font-semibold tracking-tight">{isMe ? `${person.name} (you)` : person.name}</div>
          <div className="truncate text-sm text-muted-foreground">{person.email}</div>
          {person.role && <div className="mt-1 truncate text-xs text-muted-foreground">{person.role}</div>}
        </div>
      </div>
      <div className="flex gap-2 border-t p-2">
        <Button variant="ghost" size="sm" className="flex-1" onClick={() => void copyText(person.email, "Email address copied")}>
          <CopyIcon />
          Copy email
        </Button>
        {!isMe && (
          <Button variant="ghost" size="sm" className="flex-1" onClick={() => openCompose({ to: [person.email] })}>
            <PenSquareIcon />
            New message
          </Button>
        )}
      </div>
    </>
  )

  // No hover on touch screens: a tap opens the same card.
  if (touch)
    return (
      <Popover>
        <PopoverTrigger asChild>{children}</PopoverTrigger>
        <PopoverContent align="start" className="w-72 p-0">
          {content}
        </PopoverContent>
      </Popover>
    )
  return (
    <HoverCard openDelay={350} closeDelay={120}>
      <HoverCardTrigger asChild>{children}</HoverCardTrigger>
      <HoverCardContent align="start" className="w-72 p-0">
        {content}
      </HoverCardContent>
    </HoverCard>
  )
}

"use client"

import * as React from "react"
import { BanIcon, ForwardIcon, LockIcon, PinIcon } from "lucide-react"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { firstName } from "@/lib/contacts"
import { cn } from "@/lib/utils"
import { PersonAvatar } from "./avatars"
import { StatusIcon } from "./chat-list-item"
import { formatFullDate, formatTime } from "./format"
import { useIsTouch, useLongPress } from "./hooks"
import { Markdown } from "./markdown"
import { MessageActionBar, reactTo, startReply } from "./message-actions"
import { AttachmentGrid, FileCard, LinkPreviewCard, Reactions, ReplyQuote, VoiceNote } from "./message-parts"
import { chat } from "./store"
import type { Contact, Message } from "./types"

/** Where a bubble sits in its run of messages from one sender: the corners on the sender's side follow it. */
export type Position = "single" | "first" | "middle" | "last"

const CORNERS: Record<"in" | "out", Record<Position, string>> = {
  in: {
    single: "rounded-2xl",
    first: "rounded-2xl rounded-bl-md",
    middle: "rounded-2xl rounded-l-md",
    last: "rounded-2xl rounded-tl-md",
  },
  out: {
    single: "rounded-2xl",
    first: "rounded-2xl rounded-br-md",
    middle: "rounded-2xl rounded-r-md",
    last: "rounded-2xl rounded-tr-md",
  },
}

function Meta({ message, mine, className }: { message: Message; mine: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 font-mono text-[11px] leading-4 whitespace-nowrap tabular-nums", className)}>
      {message.pinned && <PinIcon aria-label="Pinned" className="size-3 rotate-45" />}
      {message.editedAt && !message.deleted && <span className="font-sans">(edited)</span>}
      <Tooltip>
        <TooltipTrigger render={<time dateTime={new Date(message.createdAt).toISOString()} className="cursor-default" />}>
          {formatTime(message.createdAt)}
        </TooltipTrigger>
        <TooltipContent side="top">
          {formatFullDate(message.createdAt)}
          {message.editedAt ? ` · edited ${formatTime(message.editedAt)}` : ""}
        </TooltipContent>
      </Tooltip>
      {mine && message.kind === "text" && !message.deleted && <StatusIcon status={message.status} className="size-3.5" />}
    </span>
  )
}

export interface MessageRowProps {
  message: Message
  position: Position
  showName: boolean
  showAvatar: boolean
  sender: Pick<Contact, "name" | "avatar"> | undefined
  replyTo: Message | undefined
  replyToName: string
  contacts: Record<string, Contact>
  mentionNames: string[]
  search: { query: string; current: number } | null
  pulse: boolean
}

export const MessageRow = React.memo(function MessageRow({
  message: m,
  position,
  showName,
  showAvatar,
  sender,
  replyTo,
  replyToName,
  contacts,
  mentionNames,
  search,
  pulse,
}: MessageRowProps) {
  const mine = m.senderId === "me"
  const side = mine ? "out" : "in"
  const align = mine ? "end" : "start"
  const isNote = m.kind === "note"
  const isTouch = useIsTouch()
  const longPress = useLongPress(
    () => chat.ui({ actionSheet: { conversationId: m.conversationId, messageId: m.id } }),
    isTouch
  )

  const images = (m.attachments ?? []).filter((a) => a.kind === "image")
  const files = (m.attachments ?? []).filter((a) => a.kind === "file")
  const voices = (m.attachments ?? []).filter((a) => a.kind === "voice")
  const hasText = !!m.text.trim()
  const mediaOnly = !hasText && images.length > 0 && files.length === 0 && voices.length === 0 && !m.replyToId && !m.forwardedFrom

  const reply = () => {
    if (!m.deleted) startReply(m.conversationId, m.id)
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return
    if (e.key === "r" || e.key === "R") {
      e.preventDefault()
      reply()
    }
    if (e.key === "e" || e.key === "E") {
      e.preventDefault()
      chat.ui({ reactRequest: { messageId: m.id, seq: Date.now() } })
    }
  }

  const bubbleTone = isNote
    ? "border border-dashed border-border bg-muted/50 text-foreground"
    : mine
      ? "bg-primary text-primary-foreground"
      : "bg-muted text-foreground"
  const metaTone = isNote ? "text-muted-foreground" : mine ? "text-primary-foreground/65" : "text-muted-foreground"

  const meta = <Meta message={m} mine={mine} className={metaTone} />
  // An invisible copy of the time ends the last line, so the real one (pinned bottom-right) never covers text
  // and only drops to its own line when that line is full.
  const tail = (
    <span aria-hidden className="pointer-events-none invisible ml-2 inline-flex align-baseline select-none">
      <Meta message={m} mine={mine} />
    </span>
  )

  let body: React.ReactNode
  if (m.deleted) {
    body = (
      <div className="relative px-3 py-1.5 text-sm leading-6">
        <span className="flex items-center gap-1.5 italic opacity-75">
          <BanIcon aria-hidden className="size-3.5 shrink-0" />
          This message was deleted
          {tail}
        </span>
        <span className="absolute right-3 bottom-[7px]">{meta}</span>
      </div>
    )
  } else if (mediaOnly) {
    body = (
      <div className="relative p-1">
        <AttachmentGrid images={images} message={m} className="rounded-[13px]" />
        <span className="pointer-events-none absolute right-2.5 bottom-2.5 rounded-full bg-foreground/55 px-1.5 py-0.5 text-background">
          <Meta message={m} mine={mine} className="text-background" />
        </span>
      </div>
    )
  } else {
    const textBlock = hasText ? (
      <Markdown text={m.text} mentionNames={mentionNames} search={search} tail={tail} className="text-sm leading-6" />
    ) : null
    body = (
      <div className={cn("relative px-3 py-1.5", images.length > 0 && "pt-1")}>
        {isNote && (
          <div className="mb-0.5 flex items-center gap-1.5 pt-0.5 text-[11px] font-medium text-muted-foreground">
            <LockIcon aria-hidden className="size-3" />
            Internal note · visible to your team only
          </div>
        )}
        {m.forwardedFrom && (
          <div className="flex items-center gap-1 pt-0.5 text-[11px] font-medium opacity-75">
            <ForwardIcon aria-hidden className="size-3" />
            Forwarded from {m.forwardedFrom}
          </div>
        )}
        {m.replyToId && (
          <ReplyQuote
            original={replyTo}
            senderName={replyToName}
            onJump={() => chat.ui({ focusMessage: { id: m.replyToId!, seq: Date.now() } })}
          />
        )}
        {images.length > 0 && <AttachmentGrid images={images} message={m} className="-mx-2 mb-1.5 rounded-xl" />}
        {files.map((a) => (
          <FileCard key={a.id} a={a} className={cn("my-1", isNote ? "text-foreground" : "")} />
        ))}
        {voices.map((a) => (
          <VoiceNote key={a.id} a={a} />
        ))}
        {textBlock}
        {m.link && <LinkPreviewCard link={m.link} />}
        {(!hasText || m.link) && <div className="h-5" aria-hidden />}
        <span className="absolute right-3 bottom-[7px]">{meta}</span>
      </div>
    )
  }

  return (
    <div
      data-message-id={m.id}
      className={cn(
        "group/row-line relative flex gap-2 px-3 sm:px-4",
        mine ? "flex-row-reverse" : "flex-row",
        position === "first" || position === "single" ? "pt-2" : "pt-0.5",
        pulse && "parley-pulse"
      )}
    >
      <div className="w-8 shrink-0 self-end max-sm:w-7">
        {showAvatar && sender && <PersonAvatar person={sender} size={32} className="max-sm:size-7" presenceTooltip={false} />}
      </div>
      <div className={cn("flex min-w-0 max-w-[min(36rem,78%)] flex-col max-sm:max-w-[85%]", mine ? "items-end" : "items-start")}>
        {showName && (
          <div className="mb-0.5 px-3 text-xs font-medium text-muted-foreground">{sender ? sender.name : ""}</div>
        )}
        <div
          tabIndex={0}
          role="article"
          aria-label={`${mine ? "You" : sender?.name ?? "Someone"}${isNote ? ", internal note" : ""}, ${formatTime(m.createdAt)}`}
          aria-keyshortcuts="R E"
          onKeyDown={onKeyDown}
          onDoubleClick={(e) => {
            if ((e.target as HTMLElement).closest("a,button")) return
            window.getSelection()?.removeAllRanges()
            reply()
          }}
          onMouseDown={(e) => {
            // A double click replies: keep it from also selecting a word (drag-selecting text still works).
            if (e.detail > 1) e.preventDefault()
          }}
          {...longPress.handlers}
          className={cn(
            "group/msg relative max-w-full rounded-2xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card",
            isTouch && "select-none [-webkit-touch-callout:none]"
          )}
        >
          <div className={cn("w-fit max-w-full overflow-hidden", isNote ? "rounded-2xl" : CORNERS[side][position], bubbleTone)}>{body}</div>
          {!m.deleted && m.kind !== "system" && (
            <MessageActionBar message={m} mine={mine} align={align} />
          )}
        </div>
        {m.reactions && m.reactions.length > 0 && (
          <Reactions
            reactions={m.reactions}
            contacts={contacts}
            align={align}
            onToggle={(emoji) => reactTo(m.conversationId, m.id, emoji)}
          />
        )}
      </div>
    </div>
  )
})

export function SystemLine({ message, search }: { message: Message; search: { query: string; current: number } | null }) {
  return (
    <div data-message-id={message.id} className="flex justify-center px-4 py-2">
      <span className="max-w-[80%] text-center text-xs text-muted-foreground">
        <Markdown text={message.text} search={search} className="inline" />
        <span className="ml-1.5 font-mono text-[11px] tabular-nums opacity-80">{formatTime(message.createdAt)}</span>
      </span>
    </div>
  )
}

export function TypingBubble({ person, isGroup }: { person: Pick<Contact, "name" | "avatar">; isGroup: boolean }) {
  return (
    <div className="flex gap-2 px-3 pt-2 sm:px-4" aria-label={`${person.name} is typing`}>
      <div className="w-8 shrink-0 self-end max-sm:w-7">
        <PersonAvatar person={person} size={32} className="max-sm:size-7" presenceTooltip={false} />
      </div>
      <div className="flex flex-col items-start">
        {isGroup && <div className="mb-0.5 px-3 text-xs font-medium text-muted-foreground">{firstName(person.name)}</div>}
        <div className="flex h-9 items-center gap-1 rounded-2xl rounded-bl-md bg-muted px-3.5 text-muted-foreground">
          <span className="parley-typing-dot size-1.5 rounded-full bg-current" />
          <span className="parley-typing-dot size-1.5 rounded-full bg-current" />
          <span className="parley-typing-dot size-1.5 rounded-full bg-current" />
        </div>
      </div>
    </div>
  )
}

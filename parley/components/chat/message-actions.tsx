"use client"

import * as React from "react"
import {
  CopyIcon,
  ForwardIcon,
  LinkIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PinIcon,
  PinOffIcon,
  ReplyIcon,
  SmilePlusIcon,
  Trash2Icon,
  PlusIcon,
} from "lucide-react"
import { toast } from "sonner"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import * as A from "./actions"
import { commands } from "./commands"
import { EmojiPicker, QUICK_REACTIONS, rememberEmoji } from "./emoji-picker"
import { plainText } from "./format"
import { chat, useChat } from "./store"
import type { Message } from "./types"
import { barButton } from "./styles"

export function reactTo(conversationId: string, messageId: string, emoji: string) {
  rememberEmoji(emoji)
  chat.apply((d) => A.react(d, conversationId, messageId, emoji))
}

export function startReply(conversationId: string, messageId: string) {
  chat.ui((s) => ({
    replyTo: { ...s.replyTo, [conversationId]: messageId },
    editing: { ...s.editing, [conversationId]: undefined },
    composerRequest: { seq: Date.now() },
  }))
}

export function startEdit(conversationId: string, messageId: string) {
  chat.ui((s) => ({
    editing: { ...s.editing, [conversationId]: messageId },
    replyTo: { ...s.replyTo, [conversationId]: undefined },
    composerRequest: { seq: Date.now() },
  }))
}

export function copyMessage(m: Message) {
  const text = plainText(m.text) || m.attachments?.map((a) => a.name).join(", ") || ""
  void navigator.clipboard?.writeText(text).then(
    () => toast("Message copied"),
    () => toast("Couldn't copy the message")
  )
}

export function copyMessageLink(m: Message) {
  const url = new URL(window.location.href)
  url.searchParams.set("c", m.conversationId)
  url.searchParams.set("m", m.id)
  void navigator.clipboard?.writeText(url.toString()).then(
    () => toast("Link copied", { description: "It opens this message in the chat." }),
    () => toast("Couldn't copy the link")
  )
}

function BarButton({ label, onClick, children, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            onClick={(e) => {
              e.stopPropagation()
              onClick?.(e)
            }}
            onDoubleClick={(e) => e.stopPropagation()}
            className={barButton}
            {...props}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

export function ReactionPicker({ onPick }: { onPick: (emoji: string) => void }) {
  const [full, setFull] = React.useState(false)
  if (full) return <EmojiPicker onPick={onPick} className="h-[360px]" />
  return (
    <div className="flex items-center gap-0.5 p-1">
      {QUICK_REACTIONS.map((e) => (
        <button
          key={e}
          type="button"
          aria-label={`React with ${e}`}
          onClick={() => onPick(e)}
          className="inline-flex size-9 items-center justify-center rounded-full text-[22px] transition-transform outline-none hover:scale-110 hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none"
        >
          {e}
        </button>
      ))}
      <button
        type="button"
        aria-label="More reactions"
        onClick={() => setFull(true)}
        className="ml-0.5 inline-flex size-9 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <PlusIcon className="size-4" />
      </button>
    </div>
  )
}

/** The bar that floats over a message's top edge on hover or keyboard focus. */
export function MessageActionBar({
  message,
  mine,
  align,
}: {
  message: Message
  mine: boolean
  align: "start" | "end"
}) {
  const [reactOpen, setReactOpen] = React.useState(false)
  const [moreOpen, setMoreOpen] = React.useState(false)
  const reactRequest = useChat((s) => s.reactRequest)
  const conversationId = message.conversationId

  // E on a focused message opens its reaction picker.
  const [seenRequest, setSeenRequest] = React.useState(reactRequest?.seq)
  if (reactRequest && reactRequest.seq !== seenRequest) {
    setSeenRequest(reactRequest.seq)
    if (reactRequest.messageId === message.id) setReactOpen(true)
  }

  const canEdit = mine && message.kind !== "system" && !message.deleted && !!message.text

  return (
    <div
      role="toolbar"
      aria-label="Message actions"
      className={cn(
        "absolute -top-6 z-20 flex items-center gap-0.5 rounded-lg border bg-popover p-0.5 shadow-sm",
        "pointer-events-none opacity-0 transition-opacity duration-150 group-hover/msg:pointer-events-auto group-hover/msg:opacity-100 group-focus-within/msg:pointer-events-auto group-focus-within/msg:opacity-100",
        (reactOpen || moreOpen) && "pointer-events-auto opacity-100",
        "pointer-coarse:hidden",
        align === "start" ? "left-2" : "right-2"
      )}
    >
      <Popover open={reactOpen} onOpenChange={setReactOpen}>
        <Tooltip>
          <TooltipTrigger
            render={
              <PopoverTrigger
                aria-label="React"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                className={barButton}
              />
            }
          >
            <SmilePlusIcon />
          </TooltipTrigger>
          <TooltipContent side="top">React (E)</TooltipContent>
        </Tooltip>
        <PopoverContent side="top" align={align} className="w-auto rounded-xl p-0" onClick={(e) => e.stopPropagation()}>
          <ReactionPicker
            onPick={(emoji) => {
              reactTo(conversationId, message.id, emoji)
              setReactOpen(false)
            }}
          />
        </PopoverContent>
      </Popover>
      <BarButton label="Reply (R)" onClick={() => startReply(conversationId, message.id)}>
        <ReplyIcon />
      </BarButton>
      <BarButton label="Copy" onClick={() => copyMessage(message)}>
        <CopyIcon />
      </BarButton>
      <BarButton label="Forward" onClick={() => chat.ui({ forward: { conversationId, messageId: message.id } })}>
        <ForwardIcon />
      </BarButton>
      <BarButton label={message.pinned ? "Unpin" : "Pin"} onClick={() => commands.pinMessage(conversationId, message.id)}>
        {message.pinned ? <PinOffIcon /> : <PinIcon />}
      </BarButton>
      <DropdownMenu open={moreOpen} onOpenChange={setMoreOpen}>
        <Tooltip>
          <TooltipTrigger
            render={
              <DropdownMenuTrigger
                aria-label="More"
                onClick={(e) => e.stopPropagation()}
                onDoubleClick={(e) => e.stopPropagation()}
                className={barButton}
              />
            }
          >
            <MoreHorizontalIcon />
          </TooltipTrigger>
          <TooltipContent side="top">More</TooltipContent>
        </Tooltip>
        <DropdownMenuContent align={align === "start" ? "start" : "end"} className="w-48">
          {canEdit && (
            <DropdownMenuItem onClick={() => startEdit(conversationId, message.id)}>
              <PencilIcon />
              Edit
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onClick={() => copyMessageLink(message)}>
            <LinkIcon />
            Copy link
          </DropdownMenuItem>
          {mine && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onClick={() => commands.deleteMessage(conversationId, message.id)}>
                <Trash2Icon />
                Delete
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}

/** Long-press on touch screens: React, Reply, Copy, Forward and Delete in a bottom sheet. */
export function MessageActionSheet() {
  const target = useChat((s) => s.actionSheet)
  const message = useChat((s) =>
    s.actionSheet ? s.messages[s.actionSheet.conversationId]?.find((m) => m.id === s.actionSheet!.messageId) : undefined
  )
  const close = () => chat.ui({ actionSheet: null })
  const mine = message?.senderId === "me"
  const item =
    "flex h-12 w-full items-center gap-3 rounded-lg px-3 text-left text-[15px] outline-none active:bg-muted focus-visible:bg-muted [&_svg]:size-5 [&_svg]:text-muted-foreground"
  return (
    <Sheet open={!!target && !!message} onOpenChange={(open) => !open && close()}>
      <SheetContent side="bottom" className="rounded-t-2xl pb-[max(1rem,env(safe-area-inset-bottom))]" showCloseButton={false}>
        <SheetHeader className="pb-0">
          <SheetTitle className="sr-only">Message actions</SheetTitle>
          <SheetDescription className="line-clamp-2 text-center text-xs">{message ? plainText(message.text) || "Attachment" : ""}</SheetDescription>
        </SheetHeader>
        {message && (
          <div className="px-3">
            <div className="mb-2 flex justify-center rounded-2xl bg-muted/60">
              {QUICK_REACTIONS.map((e) => (
                <button
                  key={e}
                  type="button"
                  aria-label={`React with ${e}`}
                  onClick={() => {
                    reactTo(message.conversationId, message.id, e)
                    close()
                  }}
                  className="inline-flex size-12 items-center justify-center rounded-full text-2xl outline-none active:scale-90 focus-visible:bg-muted"
                >
                  {e}
                </button>
              ))}
            </div>
            {!message.deleted && (
              <button type="button" className={item} onClick={() => (startReply(message.conversationId, message.id), close())}>
                <ReplyIcon /> Reply
              </button>
            )}
            <button type="button" className={item} onClick={() => (copyMessage(message), close())}>
              <CopyIcon /> Copy
            </button>
            <button
              type="button"
              className={item}
              onClick={() => (chat.ui({ forward: { conversationId: message.conversationId, messageId: message.id } }), close())}
            >
              <ForwardIcon /> Forward
            </button>
            {mine && !message.deleted && message.text && (
              <button type="button" className={item} onClick={() => (startEdit(message.conversationId, message.id), close())}>
                <PencilIcon /> Edit
              </button>
            )}
            {mine && (
              <button
                type="button"
                className={cn(item, "text-destructive [&_svg]:text-destructive")}
                onClick={() => (close(), commands.deleteMessage(message.conversationId, message.id))}
              >
                <Trash2Icon /> Delete
              </button>
            )}
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}

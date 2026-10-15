"use client"

import * as React from "react"
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  BellIcon,
  BellOffIcon,
  CheckCheckIcon,
  CheckIcon,
  Clock3Icon,
  EraserIcon,
  ImageIcon,
  LinkIcon,
  LockIcon,
  MailCheckIcon,
  MailIcon,
  MicIcon,
  MoreHorizontalIcon,
  PaperclipIcon,
  PinIcon,
  PinOffIcon,
  StarIcon,
  StarOffIcon,
  Trash2Icon,
  BanIcon,
} from "lucide-react"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { ConversationAvatar } from "./avatars"
import { commands } from "./commands"
import { formatBadge, formatFullDate, formatListDate } from "./format"
import { InlineMarkdown } from "./markdown"
import type { Preview } from "./selectors"
import type { Contact, Conversation, MuteDuration } from "./types"
import { rowButton } from "./styles"

export interface ChatListItemProps {
  conversation: Conversation
  title: string
  preview: Preview
  date: number
  now: number
  selected: boolean
  contacts: Record<string, Contact>
  me: Contact
  onOpen: () => void
}

const MUTE_OPTIONS: Array<{ value: MuteDuration; label: string }> = [
  { value: "1h", label: "For 1 hour" },
  { value: "8h", label: "For 8 hours" },
  { value: "1w", label: "For 1 week" },
  { value: "always", label: "Always" },
]

export function TypingDots({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn("inline-flex items-end gap-[3px] pb-[3px]", className)}>
      <span className="parley-typing-dot size-1 rounded-full bg-current" />
      <span className="parley-typing-dot size-1 rounded-full bg-current" />
      <span className="parley-typing-dot size-1 rounded-full bg-current" />
    </span>
  )
}

export function StatusIcon({ status, className }: { status?: string; className?: string }) {
  if (status === "sending") return <Clock3Icon aria-label="Sending" className={cn("size-3.5 shrink-0", className)} />
  if (status === "sent") return <CheckIcon aria-label="Sent" className={cn("size-3.5 shrink-0", className)} />
  if (status === "delivered")
    return <CheckCheckIcon aria-label="Delivered" className={cn("size-3.5 shrink-0 opacity-60", className)} />
  if (status === "read") return <CheckCheckIcon aria-label="Read" className={cn("size-3.5 shrink-0", className)} />
  return null
}

const PREVIEW_ICON = {
  file: PaperclipIcon,
  image: ImageIcon,
  voice: MicIcon,
  note: LockIcon,
  link: LinkIcon,
} as const

function PreviewLine({ preview, unread }: { preview: Preview; unread: boolean }) {
  if (preview.kind === "typing") {
    return (
      <span className="flex min-w-0 items-center gap-1 text-foreground/80">
        <span className="truncate">{preview.who} is typing</span>
        <TypingDots />
      </span>
    )
  }
  if (preview.kind === "draft") {
    return (
      <span className="min-w-0 truncate">
        <span className="font-medium text-foreground">Draft:</span> <InlineMarkdown text={preview.text} />
      </span>
    )
  }
  if (preview.kind === "empty") return <span className="truncate italic">No messages yet</span>
  const Icon = preview.icon && preview.icon in PREVIEW_ICON ? PREVIEW_ICON[preview.icon as keyof typeof PREVIEW_ICON] : null
  return (
    <span className={cn("flex min-w-0 items-center gap-1", unread && "text-foreground/85")}>
      {preview.mine && preview.status && (
        <StatusIcon status={preview.status} className={preview.status === "read" ? "text-foreground" : undefined} />
      )}
      {preview.mine && preview.icon !== "note" && <span className="shrink-0 font-medium text-foreground/80">You:</span>}
      {preview.sender && <span className="shrink-0 font-medium text-foreground/80">{preview.sender}:</span>}
      {Icon && <Icon aria-hidden className="size-3.5 shrink-0" />}
      {preview.icon === "note" && <span className="shrink-0 font-medium text-foreground/80">Note:</span>}
      <span className={cn("truncate", (preview.icon === "deleted" || preview.icon === "system") && "italic")}>
        <InlineMarkdown text={preview.text} />
      </span>
    </span>
  )
}

export function MuteMenuItems({
  conversation,
  now,
  kind,
}: {
  conversation: Conversation
  now: number
  kind: "context" | "dropdown"
}) {
  const muted = conversation.mutedUntil > now
  const Sub = kind === "context" ? ContextMenuSub : DropdownMenuSub
  const SubTrigger = kind === "context" ? ContextMenuSubTrigger : DropdownMenuSubTrigger
  const SubContent = kind === "context" ? ContextMenuSubContent : DropdownMenuSubContent
  const Item = kind === "context" ? ContextMenuItem : DropdownMenuItem
  if (muted) {
    return (
      <Item onClick={() => commands.mute(conversation.id, null)}>
        <BellIcon />
        Unmute
      </Item>
    )
  }
  return (
    <Sub>
      <SubTrigger>
        <BellOffIcon />
        Mute
      </SubTrigger>
      <SubContent>
        {MUTE_OPTIONS.map((o) => (
          <Item key={o.value} onClick={() => commands.mute(conversation.id, o.value)}>
            {o.label}
          </Item>
        ))}
      </SubContent>
    </Sub>
  )
}

/** The row's menu items, shared by the right-click menu and the "More" button. */
function RowMenuItems({ conversation, now, kind }: { conversation: Conversation; now: number; kind: "context" | "dropdown" }) {
  const Item = kind === "context" ? ContextMenuItem : DropdownMenuItem
  const Separator = kind === "context" ? ContextMenuSeparator : DropdownMenuSeparator
  const unread = conversation.unread > 0 || conversation.markedUnread
  const c = conversation
  return (
    <>
      <Item onClick={() => commands.togglePin(c.id)}>
        {c.pinned ? <PinOffIcon /> : <PinIcon />}
        {c.pinned ? "Unpin" : "Pin"}
      </Item>
      <Item onClick={() => commands.toggleRead(c.id)}>
        {unread ? <MailCheckIcon /> : <MailIcon />}
        {unread ? "Mark as read" : "Mark as unread"}
      </Item>
      <MuteMenuItems conversation={c} now={now} kind={kind} />
      <Item onClick={() => commands.toggleFavourite(c.id)}>
        {c.favourite ? <StarOffIcon /> : <StarIcon />}
        {c.favourite ? "Remove from favourites" : "Add to favourites"}
      </Item>
      <Item onClick={() => commands.archive(c.id, !c.archived)}>
        {c.archived ? <ArchiveRestoreIcon /> : <ArchiveIcon />}
        {c.archived ? "Unarchive" : "Archive"}
      </Item>
      <Separator />
      <Item variant="destructive" onClick={() => commands.clearChat(c.id)}>
        <EraserIcon />
        Clear chat
      </Item>
      <Item variant="destructive" onClick={() => commands.deleteChat(c.id)}>
        <Trash2Icon />
        Delete
      </Item>
    </>
  )
}

function QuickAction({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            tabIndex={-1}
            onClick={(e) => {
              e.stopPropagation()
              onClick()
            }}
            className={rowButton}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="top">{label}</TooltipContent>
    </Tooltip>
  )
}

export const ChatListItem = React.memo(function ChatListItem({
  conversation: c,
  title,
  preview,
  date,
  now,
  selected,
  contacts,
  me,
  onOpen,
}: ChatListItemProps) {
  const unread = c.unread > 0 || c.markedUnread
  const muted = c.mutedUntil > now
  const [menuOpen, setMenuOpen] = React.useState(false)

  return (
    <ContextMenu>
      <ContextMenuTrigger
        render={
          <div
            data-selected={selected || undefined}
            data-menu-open={menuOpen || undefined}
            className="group/row relative mx-2 rounded-lg"
          />
        }
      >
        <button
          type="button"
          data-row-button
          data-conversation-id={c.id}
          aria-current={selected ? "page" : undefined}
          aria-label={`${title}${unread ? `, ${c.unread || 1} unread` : ""}`}
          onClick={onOpen}
          className={cn(
            "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors duration-150 outline-none select-none",
            "group-hover/row:bg-muted/75 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
            "group-data-[menu-open]/row:bg-muted/75 group-data-[popup-open]/row:bg-muted/75",
            selected && "bg-muted group-hover/row:bg-muted group-data-[menu-open]/row:bg-muted"
          )}
        >
          <ConversationAvatar conversation={c} contacts={contacts} me={me} size={40} />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-2">
              <span className={cn("truncate text-sm", unread ? "font-semibold text-foreground" : "font-medium text-foreground/90")}>
                {title}
              </span>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <span
                      className={cn(
                        "ml-auto shrink-0 font-mono text-[11px] tabular-nums transition-opacity duration-150",
                        "group-hover/row:opacity-0 group-data-[menu-open]/row:opacity-0",
                        unread ? "font-medium text-foreground" : "text-muted-foreground"
                      )}
                    />
                  }
                >
                  {formatListDate(date, now)}
                </TooltipTrigger>
                <TooltipContent side="top">{formatFullDate(date)}</TooltipContent>
              </Tooltip>
            </span>
            <span className="mt-0.5 flex h-5 items-center gap-2 text-[13px] text-muted-foreground">
              <span className="min-w-0 flex-1">
                <PreviewLine preview={preview} unread={unread} />
              </span>
              <span className="flex shrink-0 items-center gap-1 transition-opacity duration-150 group-hover/row:opacity-0 group-data-[menu-open]/row:opacity-0">
                {c.blocked && <BanIcon aria-label="Blocked" className="size-3.5" />}
                {muted && <BellOffIcon aria-label="Muted" className="size-3.5" />}
                {c.pinned && <PinIcon aria-label="Pinned" className="size-3.5 rotate-45" />}
                {c.unread > 0 ? (
                  <span
                    className={cn(
                      "inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[11px] font-medium tabular-nums",
                      muted ? "bg-muted-foreground text-background" : "bg-primary text-primary-foreground"
                    )}
                  >
                    {formatBadge(c.unread)}
                  </span>
                ) : c.markedUnread ? (
                  <span aria-label="Marked unread" className={cn("size-2.5 rounded-full", muted ? "bg-muted-foreground" : "bg-primary")} />
                ) : null}
              </span>
            </span>
          </span>
        </button>

        {/* Hover quick actions: cross-fade over the date and badge (pointer devices only). */}
        <div
          className={cn(
            "pointer-events-none absolute inset-y-0 right-0 flex items-center gap-0.5 rounded-r-lg pr-2 pl-6 opacity-0 transition-opacity duration-150 [mask-image:linear-gradient(to_right,transparent,black_20px)]",
            "group-hover/row:pointer-events-auto group-hover/row:opacity-100 group-data-[menu-open]/row:pointer-events-auto group-data-[menu-open]/row:opacity-100",
            "pointer-coarse:hidden"
          )}
        >
          <span aria-hidden className={cn("absolute inset-0 rounded-r-lg bg-card")} />
          <span aria-hidden className={cn("absolute inset-0 rounded-r-lg", selected ? "bg-muted" : "bg-muted/75")} />
          <span className="relative flex items-center gap-0.5">
            <QuickAction label={c.pinned ? "Unpin" : "Pin"} onClick={() => commands.togglePin(c.id)}>
              {c.pinned ? <PinOffIcon /> : <PinIcon />}
            </QuickAction>
            <QuickAction label={muted ? "Unmute" : "Mute"} onClick={() => commands.toggleMute(c.id)}>
              {muted ? <BellIcon /> : <BellOffIcon />}
            </QuickAction>
            <QuickAction label={unread ? "Mark as read" : "Mark as unread"} onClick={() => commands.toggleRead(c.id)}>
              {unread ? <MailCheckIcon /> : <MailIcon />}
            </QuickAction>
            <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
              <Tooltip>
                <TooltipTrigger
                  render={
                    <DropdownMenuTrigger
                      aria-label="More actions"
                      tabIndex={-1}
                      onClick={(e) => e.stopPropagation()}
                      className={rowButton}
                    />
                  }
                >
                  <MoreHorizontalIcon />
                </TooltipTrigger>
                <TooltipContent side="top">More</TooltipContent>
              </Tooltip>
              <DropdownMenuContent align="end" className="w-56">
                <RowMenuItems conversation={c} now={now} kind="dropdown" />
              </DropdownMenuContent>
            </DropdownMenu>
          </span>
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent className="w-56">
        <RowMenuItems conversation={c} now={now} kind="context" />
      </ContextMenuContent>
    </ContextMenu>
  )
})

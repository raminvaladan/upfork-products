"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  ArrowLeftIcon,
  BanIcon,
  BellIcon,
  BellOffIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  DownloadIcon,
  EllipsisVerticalIcon,
  EraserIcon,
  LogOutIcon,
  PanelRightIcon,
  PhoneIcon,
  PinIcon,
  PinOffIcon,
  SearchIcon,
  StarIcon,
  StarOffIcon,
  VideoIcon,
  XIcon,
} from "lucide-react"
import { toast } from "sonner"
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
import { PRESENCE_LABEL } from "@/lib/contacts"
import { cn } from "@/lib/utils"
import { ConversationAvatar, PersonAvatar } from "./avatars"
import { TypingDots } from "./chat-list-item"
import { commands } from "./commands"
import { formatFullDate, formatLastSeen, plainText } from "./format"
import { useIsXl, useNow } from "./hooks"
import { IconButton } from "./icon-button"
import { contactOf, otherMembers, titleOf } from "./selectors"
import { chat, lastSeenAt, useChat } from "./store"
import type { Conversation, MuteDuration } from "./types"

const MUTE_OPTIONS: Array<{ value: MuteDuration; label: string }> = [
  { value: "1h", label: "For 1 hour" },
  { value: "8h", label: "For 8 hours" },
  { value: "1w", label: "For 1 week" },
  { value: "always", label: "Always" },
]

export function openDetails(isXl: boolean) {
  if (isXl) chat.ui({ detailsOpen: true })
  else chat.ui({ detailsSheetOpen: true })
}

function exportChat(conversation: Conversation) {
  const s = chat.get()
  const title = titleOf(conversation, s.contacts)
  const lines = (s.messages[conversation.id] ?? []).map((m) => {
    const who = m.senderId === "me" ? s.me.name : m.senderId === "system" ? "—" : s.contacts[m.senderId]?.name ?? "Someone"
    const when = new Date(m.createdAt).toLocaleString("en-US")
    const body = m.deleted
      ? "This message was deleted"
      : [plainText(m.text), ...(m.attachments ?? []).map((a) => `[${a.kind === "image" ? "Image" : "File"}: ${a.name}]`)]
          .filter(Boolean)
          .join(" ")
    const tag = m.kind === "note" ? " (internal note)" : ""
    return `[${when}] ${who}${tag}: ${body}`
  })
  const blob = new Blob([`${title}\nExported ${new Date().toLocaleString("en-US")}\n\n${lines.join("\n")}\n`], {
    type: "text/plain;charset=utf-8",
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-chat.txt`
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  toast("Chat exported", { description: a.download })
}

export function ChatHeader({ conversation, onBack }: { conversation: Conversation; onBack: () => void }) {
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const startedAt = useChat((s) => s.startedAt)
  const typingId = useChat((s) => s.typing[conversation.id])
  const detailsOpen = useChat((s) => s.detailsOpen)
  const searchOpen = useChat((s) => s.search.open)
  const isXl = useIsXl()
  const now = useNow()
  const title = titleOf(conversation, contacts)
  const contact = contactOf(conversation, contacts)
  const muted = conversation.mutedUntil > now
  const isGroup = conversation.kind === "group"

  let subtitle: React.ReactNode
  if (typingId) {
    subtitle = (
      <span className="flex items-center gap-1 text-foreground/80">
        {isGroup ? `${contacts[typingId]?.name.split(" ")[0]} is typing` : "typing"}
        <TypingDots />
      </span>
    )
  } else if (isGroup) {
    const members = conversation.memberIds.map((id) => (id === "me" ? me : contacts[id])).filter(Boolean)
    const online = members.filter((m) => m.presence === "online").length
    const shown = otherMembers(conversation).map((id) => contacts[id]).filter(Boolean).slice(0, 3)
    subtitle = (
      <span className="flex items-center gap-1.5">
        <span className="flex -space-x-1.5 max-sm:hidden">
          {shown.map((m) => (
            <PersonAvatar key={m.id} person={m} size={16} className="rounded-full ring-2 ring-card" />
          ))}
        </span>
        <span className="truncate">
          {members.length} members, {online} online
        </span>
      </span>
    )
  } else if (conversation.blocked) {
    subtitle = "Blocked"
  } else if (contact) {
    subtitle =
      contact.presence === "offline" ? formatLastSeen(lastSeenAt(contact, startedAt), now) : PRESENCE_LABEL[contact.presence].toLowerCase()
  }

  return (
    <header className="flex h-16 shrink-0 items-center gap-1 border-b pr-2 pl-2 sm:pr-3 lg:pl-3">
      <IconButton label="Back to conversations" icon={<ArrowLeftIcon />} onClick={onBack} className="lg:hidden" />
      <button
        type="button"
        onClick={() => {
          if (isXl && detailsOpen) chat.ui({ detailsOpen: false })
          else openDetails(isXl)
        }}
        aria-label={isGroup ? `Open group info for ${title}` : `Open contact info for ${title}`}
        aria-expanded={isXl ? detailsOpen : undefined}
        className="flex min-w-0 items-center gap-3 rounded-lg py-1.5 pr-3 pl-1.5 text-left transition-colors outline-none hover:bg-muted/70 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ConversationAvatar conversation={conversation} contacts={contacts} me={me} size={40} />
        <span className="min-w-0">
          <span className="flex items-center gap-1.5">
            <span className="truncate text-[15px] leading-5 font-semibold">{title}</span>
            {muted && <BellOffIcon aria-label="Muted" className="size-3.5 shrink-0 text-muted-foreground" />}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground">{subtitle}</span>
        </span>
      </button>

      <div className="ml-auto flex shrink-0 items-center gap-0.5">
        <IconButton
          label="Search in conversation"
          icon={<SearchIcon />}
          aria-pressed={searchOpen}
          onClick={() => chat.ui((s) => ({ search: { open: !s.search.open, query: s.search.open ? "" : s.search.query, index: 0 } }))}
          className={cn("max-sm:hidden", searchOpen && "bg-muted text-foreground")}
        />
        <IconButton
          label="Call"
          icon={<PhoneIcon />}
          disabled={conversation.blocked}
          onClick={() => chat.ui({ call: { conversationId: conversation.id, video: false } })}
        />
        <IconButton
          label="Video call"
          icon={<VideoIcon />}
          disabled={conversation.blocked}
          onClick={() => chat.ui({ call: { conversationId: conversation.id, video: true } })}
        />
        <IconButton
          label={isXl && detailsOpen ? "Hide details" : "Show details"}
          icon={<PanelRightIcon />}
          aria-pressed={isXl ? detailsOpen : undefined}
          onClick={() => (isXl ? chat.ui({ detailsOpen: !detailsOpen }) : chat.ui({ detailsSheetOpen: true }))}
          className={cn("max-sm:hidden", isXl && detailsOpen && "bg-muted text-foreground")}
        />
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger
              render={
                <DropdownMenuTrigger
                  aria-label="More actions"
                  className="inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors outline-none hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:bg-muted aria-expanded:text-foreground pointer-coarse:size-10 [&_svg]:size-4"
                />
              }
            >
              <EllipsisVerticalIcon />
            </TooltipTrigger>
            <TooltipContent side="bottom">More actions</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end" className="w-60">
            <DropdownMenuItem onClick={() => chat.ui({ search: { open: true, query: "", index: 0 } })}>
              <SearchIcon />
              Search in conversation
            </DropdownMenuItem>
            {muted ? (
              <DropdownMenuItem onClick={() => commands.mute(conversation.id, null)}>
                <BellIcon />
                Unmute notifications
              </DropdownMenuItem>
            ) : (
              <DropdownMenuSub>
                <DropdownMenuSubTrigger>
                  <BellOffIcon />
                  Mute notifications
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                  {MUTE_OPTIONS.map((o) => (
                    <DropdownMenuItem key={o.value} onClick={() => commands.mute(conversation.id, o.value)}>
                      {o.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuSubContent>
              </DropdownMenuSub>
            )}
            <DropdownMenuItem onClick={() => commands.togglePin(conversation.id)}>
              {conversation.pinned ? <PinOffIcon /> : <PinIcon />}
              {conversation.pinned ? "Unpin conversation" : "Pin conversation"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => commands.toggleFavourite(conversation.id)}>
              {conversation.favourite ? <StarOffIcon /> : <StarIcon />}
              {conversation.favourite ? "Remove from favourites" : "Add to favourites"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => exportChat(conversation)}>
              <DownloadIcon />
              Export chat
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onClick={() => commands.clearChat(conversation.id)}>
              <EraserIcon />
              Clear chat
            </DropdownMenuItem>
            {isGroup ? (
              <DropdownMenuItem variant="destructive" onClick={() => commands.leaveGroup(conversation.id)}>
                <LogOutIcon />
                Leave group
              </DropdownMenuItem>
            ) : (
              contact && (
                <DropdownMenuItem variant="destructive" onClick={() => commands.blockContact(contact.id)}>
                  <BanIcon />
                  {conversation.blocked ? "Unblock contact" : "Block contact"}
                </DropdownMenuItem>
              )
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

/** The slim bar under the header with the newest pinned message. */
export function PinnedBar({ conversation }: { conversation: Conversation }) {
  const list = useChat((s) => s.messages[conversation.id])
  const contacts = useChat((s) => s.contacts)
  const pinned = React.useMemo(() => (list ?? []).filter((m) => m.pinned && !m.deleted), [list])
  const latest = pinned[pinned.length - 1]
  return (
    <AnimatePresence initial={false}>
      {latest && (
        <motion.div
          key="pinned"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="shrink-0 overflow-hidden border-b"
        >
          <div className="flex h-11 items-center gap-2 pr-2 pl-4">
            <PinIcon aria-hidden className="size-3.5 shrink-0 rotate-45 text-muted-foreground" />
            <button
              type="button"
              onClick={() => chat.ui({ focusMessage: { id: latest.id, seq: Date.now() } })}
              className="min-w-0 flex-1 rounded-md px-1 py-1 text-left outline-none hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="block text-[11px] font-medium text-muted-foreground">
                Pinned message{pinned.length > 1 ? ` · ${pinned.length}` : ""} ·{" "}
                {latest.senderId === "me" ? "You" : contacts[latest.senderId]?.name ?? ""}
              </span>
              <span className="block truncate text-[13px]" title={formatFullDate(latest.createdAt)}>
                {plainText(latest.text) || latest.attachments?.[0]?.name || "Attachment"}
              </span>
            </button>
            <IconButton
              label="Unpin message"
              icon={<XIcon />}
              size="icon-sm"
              onClick={() => commands.pinMessage(conversation.id, latest.id)}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

/** Search in the open conversation: a match count, ↑/↓ (or Enter / Shift+Enter) to move between matches. */
export function ConversationSearch({ total }: { total: number }) {
  const search = useChat((s) => s.search)
  const inputRef = React.useRef<HTMLInputElement>(null)
  React.useEffect(() => {
    if (search.open) window.requestAnimationFrame(() => inputRef.current?.focus())
  }, [search.open])
  // Matches run oldest → newest; a new query starts at the newest one (index Infinity, clamped).
  const current = total ? Math.min(search.index, total - 1) : 0
  const move = (delta: number) => {
    if (!total) return
    chat.ui((s) => ({ search: { ...s.search, index: (current + delta + total) % total } }))
  }
  const close = () => chat.ui({ search: { open: false, query: "", index: 0 } })
  return (
    <AnimatePresence initial={false}>
      {search.open && (
        <motion.div
          key="search"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.18, ease: "easeOut" }}
          className="shrink-0 overflow-hidden border-b bg-card"
        >
          <div className="flex h-12 items-center gap-2 px-3">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <input
              ref={inputRef}
              value={search.query}
              onChange={(e) => chat.ui({ search: { open: true, query: e.target.value, index: Infinity } })}
              onKeyDown={(e) => {
                // ↑ / Enter: older match. ↓ / Shift+Enter: newer match.
                if (e.key === "Enter") {
                  e.preventDefault()
                  move(e.shiftKey ? 1 : -1)
                }
                if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                  e.preventDefault()
                  move(e.key === "ArrowUp" ? -1 : 1)
                }
                if (e.key === "Escape") {
                  e.stopPropagation()
                  close()
                }
              }}
              placeholder="Search in conversation"
              aria-label="Search in conversation"
              className="h-9 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
            />
            <span aria-live="polite" className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
              {search.query.trim() ? (total ? `${current + 1} of ${total}` : "No matches") : ""}
            </span>
            <IconButton label="Previous match" icon={<ChevronUpIcon />} size="icon-sm" disabled={!total} onClick={() => move(-1)} />
            <IconButton label="Next match" icon={<ChevronDownIcon />} size="icon-sm" disabled={!total} onClick={() => move(1)} />
            <IconButton label="Close search" icon={<XIcon />} size="icon-sm" onClick={close} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

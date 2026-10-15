"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { ArrowDownIcon } from "lucide-react"
import { Skeleton } from "@/components/ui/skeleton"
import { firstName } from "@/lib/contacts"
import { cn } from "@/lib/utils"
import { ConversationAvatar } from "./avatars"
import { ChatScrollArea } from "./chat-scroll-area"
import { formatDayLabel, formatFullDate, isSameDay } from "./format"
import { useNow } from "./hooks"
import { countMatches } from "./markdown"
import { MessageRow, SystemLine, TypingBubble, type Position } from "./message-bubble"
import { contactOf, titleOf } from "./selectors"
import { chat, useChat } from "./store"
import type { Contact, Conversation, Message } from "./types"

const RUN_GAP = 5 * 60_000

export interface SearchMatch {
  messageId: string
  occurrence: number
}

/** Every match of the in-conversation search, oldest first. */
export function useSearchMatches(conversation: Conversation | undefined): SearchMatch[] {
  const list = useChat((s) => (conversation ? s.messages[conversation.id] : undefined))
  const query = useChat((s) => (s.search.open ? s.search.query : ""))
  const contacts = useChat((s) => s.contacts)
  return React.useMemo(() => {
    const q = query.trim()
    if (!q || !list || !conversation) return []
    const names = mentionNamesOf(conversation, contacts)
    const out: SearchMatch[] = []
    for (const m of list) {
      if (m.deleted) continue
      const n = countMatches(m.text, q, names)
      for (let i = 0; i < n; i++) out.push({ messageId: m.id, occurrence: i })
    }
    return out
  }, [list, query, conversation, contacts])
}

export function mentionNamesOf(conversation: Conversation, contacts: Record<string, Contact>) {
  if (conversation.kind !== "group") return []
  return conversation.memberIds.filter((id) => id !== "me").map((id) => contacts[id]?.name).filter(Boolean) as string[]
}

type Item =
  | { type: "day"; key: string; ts: number }
  | { type: "system"; message: Message }
  | { type: "message"; message: Message; position: Position; showName: boolean; showAvatar: boolean }
  | { type: "unread"; key: string; count: number }

function buildItems(list: Message[], isGroup: boolean, anchorId: string | undefined): Item[][] {
  const days: Item[][] = []
  let day: Item[] = []
  let prev: Message | undefined
  const runs: Array<{ start: number; end: number }> = []
  let runStart = -1
  const flat: Message[] = []

  const closeRun = (endIndex: number) => {
    if (runStart >= 0) runs.push({ start: runStart, end: endIndex })
    runStart = -1
  }

  list.forEach((m, i) => {
    const newDay = !prev || !isSameDay(prev.createdAt, m.createdAt)
    const breaks =
      newDay ||
      m.kind === "system" ||
      !prev ||
      prev.kind === "system" ||
      prev.senderId !== m.senderId ||
      prev.kind !== m.kind ||
      m.createdAt - prev.createdAt > RUN_GAP ||
      m.id === anchorId
    if (breaks) closeRun(i - 1)
    if (m.kind !== "system" && runStart < 0) runStart = i
    flat.push(m)
    prev = m
  })
  closeRun(list.length - 1)

  const positionOf = new Map<string, Position>()
  for (const r of runs) {
    for (let i = r.start; i <= r.end; i++) {
      const p: Position = r.start === r.end ? "single" : i === r.start ? "first" : i === r.end ? "last" : "middle"
      positionOf.set(flat[i].id, p)
    }
  }

  prev = undefined
  const unreadCount = anchorId ? list.length - list.findIndex((m) => m.id === anchorId) : 0
  for (const m of list) {
    if (!prev || !isSameDay(prev.createdAt, m.createdAt)) {
      if (day.length) days.push(day)
      day = [{ type: "day", key: `day-${m.createdAt}`, ts: m.createdAt }]
    }
    if (m.id === anchorId) day.push({ type: "unread", key: `unread-${m.id}`, count: unreadCount })
    if (m.kind === "system") {
      day.push({ type: "system", message: m })
    } else {
      const position = positionOf.get(m.id) ?? "single"
      const mine = m.senderId === "me"
      day.push({
        type: "message",
        message: m,
        position,
        showName: isGroup && !mine && (position === "first" || position === "single"),
        showAvatar: position === "last" || position === "single",
      })
    }
    prev = m
  }
  if (day.length) days.push(day)
  return days
}

export function MessagesSkeleton() {
  const rows = [
    { mine: false, w: "w-56" },
    { mine: false, w: "w-72" },
    { mine: true, w: "w-48" },
    { mine: false, w: "w-64" },
    { mine: true, w: "w-80" },
    { mine: true, w: "w-40" },
  ]
  return (
    <div aria-hidden className="space-y-3 px-4 pt-6 pb-4">
      <Skeleton className="mx-auto h-6 w-20 rounded-full" />
      {rows.map((r, i) => (
        <div key={i} className={cn("flex items-end gap-2", r.mine && "flex-row-reverse")}>
          <Skeleton className="size-8 shrink-0 rounded-full" />
          <Skeleton className={cn("h-10 rounded-2xl", r.w, "max-w-[70%]")} />
        </div>
      ))}
    </div>
  )
}

function IntroCard({ conversation, contacts, me }: { conversation: Conversation; contacts: Record<string, Contact>; me: Contact }) {
  const contact = contactOf(conversation, contacts)
  const title = titleOf(conversation, contacts)
  const members = conversation.memberIds.length
  return (
    <div className="mx-auto flex max-w-sm flex-col items-center px-6 pt-10 pb-6 text-center">
      <ConversationAvatar conversation={conversation} contacts={contacts} me={me} size={80} presence={false} />
      <p className="mt-4 text-[15px] font-semibold">{title}</p>
      <p className="mt-0.5 text-[13px] text-muted-foreground">
        {contact ? contact.role : `${members} members${conversation.description ? ` · ${conversation.description}` : ""}`}
      </p>
      <p className="mt-4 rounded-full border border-dashed px-3 py-1.5 text-xs text-muted-foreground">
        {contact
          ? `This is the beginning of your conversation with ${firstName(contact.name)}`
          : "This is the beginning of your conversation"}
      </p>
    </div>
  )
}

export function MessageList({
  conversation,
  matches,
  className,
}: {
  conversation: Conversation
  matches: SearchMatch[]
  className?: string
}) {
  const ready = useChat((s) => s.ready)
  const list = useChat((s) => s.messages[conversation.id])
  const contacts = useChat((s) => s.contacts)
  const me = useChat((s) => s.me)
  const typingId = useChat((s) => s.typing[conversation.id])
  const focusMessage = useChat((s) => s.focusMessage)
  const anchorId = useChat((s) => s.unreadAnchor[conversation.id])
  const searchQuery = useChat((s) => (s.search.open ? s.search.query.trim() : ""))
  const searchIndex = useChat((s) => s.search.index)
  const now = useNow(60_000)
  const messages = React.useMemo(() => list ?? [], [list])
  const isGroup = conversation.kind === "group"
  const mentionNames = React.useMemo(() => mentionNamesOf(conversation, contacts), [conversation, contacts])

  const viewportRef = React.useRef<HTMLDivElement>(null)
  const atBottomRef = React.useRef(true)
  const [atBottom, setAtBottom] = React.useState(true)
  const [newCount, setNewCount] = React.useState(0)
  const [pulse, setPulse] = React.useState<{ id: string; seq: number } | null>(null)
  // Messages present when the conversation opened don't animate in; new ones fade and rise 8px.
  const [initialIds, setInitialIds] = React.useState<Set<string> | null>(null)
  if (initialIds === null && ready) setInitialIds(new Set(messages.map((m) => m.id)))

  const days = React.useMemo(() => buildItems(messages, isGroup, anchorId), [messages, isGroup, anchorId])
  const hasContent = messages.some((m) => m.kind !== "system")

  const scrollToBottom = React.useCallback((smooth: boolean) => {
    const vp = viewportRef.current
    if (!vp) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    vp.scrollTo({ top: vp.scrollHeight, behavior: smooth && !reduce ? "smooth" : "auto" })
  }, [])

  // First paint of a conversation: to the "New messages" divider if there is one, else to the bottom.
  React.useLayoutEffect(() => {
    if (!ready) return
    const vp = viewportRef.current
    if (!vp) return
    const divider = vp.querySelector<HTMLElement>("[data-unread-divider]")
    if (divider) {
      const top = divider.getBoundingClientRect().top - vp.getBoundingClientRect().top + vp.scrollTop
      vp.scrollTop = Math.max(0, top - 56)
    } else {
      vp.scrollTop = vp.scrollHeight
    }
    atBottomRef.current = vp.scrollHeight - vp.scrollTop - vp.clientHeight < 80
  }, [ready])

  // When the list's own height changes (quick replies, reply bar, the phone keyboard), stay at the bottom if we were there.
  React.useEffect(() => {
    const vp = viewportRef.current
    if (!vp || !ready) return
    const ro = new ResizeObserver(() => {
      if (atBottomRef.current) vp.scrollTop = vp.scrollHeight
    })
    ro.observe(vp)
    return () => ro.disconnect()
  }, [ready])

  // New messages: follow them when already at the bottom (or when I sent it); otherwise count them.
  const lastId = messages[messages.length - 1]?.id
  const prevLast = React.useRef(lastId)
  React.useLayoutEffect(() => {
    if (lastId === prevLast.current) return
    const last = messages[messages.length - 1]
    const grew = !!last && messages.findIndex((m) => m.id === prevLast.current) === messages.length - 2
    prevLast.current = lastId
    if (!last) return
    if (last.senderId === "me" || atBottomRef.current) {
      window.requestAnimationFrame(() => scrollToBottom(true))
    } else if (grew) {
      setNewCount((n) => n + 1)
    }
  }, [lastId, messages, scrollToBottom])

  React.useEffect(() => {
    if (typingId && atBottomRef.current) window.requestAnimationFrame(() => scrollToBottom(true))
  }, [typingId, scrollToBottom])

  // Jump to a message (reply quotes, pinned bar, links) and wash it with --accent.
  React.useEffect(() => {
    if (!focusMessage) return
    const el = viewportRef.current?.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(focusMessage.id)}"]`)
    if (!el) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    el.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" })
    setPulse({ id: focusMessage.id, seq: focusMessage.seq })
    const t = window.setTimeout(() => setPulse(null), 1900)
    return () => window.clearTimeout(t)
  }, [focusMessage])

  // Search: keep the current match in view.
  const current = matches.length ? matches[Math.min(searchIndex, matches.length - 1)] : undefined
  React.useEffect(() => {
    if (!current) return
    window.requestAnimationFrame(() => {
      viewportRef.current?.querySelector<HTMLElement>("[data-current-match]")?.scrollIntoView({ block: "center" })
    })
  }, [current?.messageId, current?.occurrence, current])

  const matchedIds = React.useMemo(() => new Set(matches.map((m) => m.messageId)), [matches])

  const onScroll = () => {
    const vp = viewportRef.current
    if (!vp) return
    const bottom = vp.scrollHeight - vp.scrollTop - vp.clientHeight < 80
    atBottomRef.current = bottom
    if (bottom !== atBottom) setAtBottom(bottom)
    if (bottom && newCount) setNewCount(0)
  }

  const typingPerson = typingId ? contacts[typingId] : undefined

  return (
    <div className={cn("relative min-h-0 flex-1", className)}>
      <ChatScrollArea className="size-full" viewportRef={viewportRef} onViewportScroll={onScroll} viewportClassName="pb-3">
        <div role="log" aria-live="polite" aria-relevant="additions" aria-label={`Messages with ${titleOf(conversation, contacts)}`}>
          {!ready ? (
            <MessagesSkeleton />
          ) : (
            <>
              {!hasContent && <IntroCard conversation={conversation} contacts={contacts} me={me} />}
              {days.map((day) => {
                const head = day[0] as Extract<Item, { type: "day" }>
                return (
                  <section key={head.key} aria-label={formatDayLabel(head.ts, now)} className="relative">
                    <div className="pointer-events-none sticky top-2 z-10 flex justify-center pt-3 pb-1">
                      <span
                        title={formatFullDate(head.ts).split(" at ")[0]}
                        className="pointer-events-auto rounded-full border bg-background/85 px-3 py-1 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-sm"
                      >
                        {formatDayLabel(head.ts, now)}
                      </span>
                    </div>
                    {day.slice(1).map((item) => {
                      if (item.type === "unread") {
                        return (
                          <div key={item.key} data-unread-divider className="flex items-center gap-3 px-4 pt-3 pb-1" role="separator" aria-label="New messages">
                            <span className="h-px flex-1 bg-border" />
                            <span className="text-xs font-medium text-foreground">New messages</span>
                            <span className="h-px flex-1 bg-border" />
                          </div>
                        )
                      }
                      if (item.type === "day") return null
                      const m = item.message
                      const isNew = !!initialIds && !initialIds.has(m.id)
                      const search =
                        searchQuery && matchedIds.has(m.id)
                          ? { query: searchQuery, current: current?.messageId === m.id ? current.occurrence : -1 }
                          : null
                      const content =
                        item.type === "system" ? (
                          <SystemLine message={m} search={search} />
                        ) : (
                          <MessageRow
                            message={m}
                            position={item.position}
                            showName={item.showName}
                            showAvatar={item.showAvatar}
                            sender={m.senderId === "me" ? me : contacts[m.senderId] ?? { name: "Former member", avatar: "" }}
                            replyTo={m.replyToId ? messages.find((x) => x.id === m.replyToId) : undefined}
                            replyToName={(() => {
                              const o = m.replyToId ? messages.find((x) => x.id === m.replyToId) : undefined
                              if (!o) return "Message"
                              return o.senderId === "me" ? "You" : contacts[o.senderId]?.name ?? "Someone"
                            })()}
                            contacts={contacts}
                            mentionNames={mentionNames}
                            search={search}
                            pulse={pulse?.id === m.id}
                          />
                        )
                      return isNew ? (
                        <motion.div
                          key={m.id}
                          initial={{ opacity: 0, y: 8 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2, ease: "easeOut" }}
                        >
                          {content}
                        </motion.div>
                      ) : (
                        <React.Fragment key={m.id}>{content}</React.Fragment>
                      )
                    })}
                  </section>
                )
              })}
              <AnimatePresence>
                {typingPerson && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18, ease: "easeOut" }}
                  >
                    <TypingBubble person={typingPerson} isGroup={isGroup} />
                  </motion.div>
                )}
              </AnimatePresence>
            </>
          )}
        </div>
      </ChatScrollArea>

      <AnimatePresence>
        {ready && !atBottom && (
          <motion.button
            key="to-bottom"
            type="button"
            initial={{ opacity: 0, scale: 0.9, y: 6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 6 }}
            transition={{ duration: 0.16, ease: "easeOut" }}
            onClick={() => {
              scrollToBottom(true)
              setNewCount(0)
            }}
            aria-label={newCount ? `Scroll to bottom, ${newCount} new messages` : "Scroll to bottom"}
            className="absolute right-4 bottom-3 z-20 inline-flex size-10 items-center justify-center rounded-full border bg-background text-muted-foreground shadow-md transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowDownIcon className="size-4" />
            {newCount > 0 && (
              <span className="absolute -top-1.5 -right-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 font-mono text-[11px] font-medium text-primary-foreground tabular-nums">
                {newCount > 99 ? "99+" : newCount}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  )
}

/** Remembers where "New messages" starts before a conversation's unread count is cleared. */
export function anchorUnread(conversationId: string) {
  const s = chat.get()
  const c = s.conversations.find((x) => x.id === conversationId)
  const list = s.messages[conversationId] ?? []
  if (!c || c.unread <= 0) {
    if (s.unreadAnchor[conversationId]) chat.ui((st) => ({ unreadAnchor: { ...st.unreadAnchor, [conversationId]: undefined } }))
    return
  }
  const incoming = list.filter((m) => m.senderId !== "me" && m.kind !== "system")
  const first = incoming[Math.max(0, incoming.length - c.unread)]
  chat.ui((st) => ({ unreadAnchor: { ...st.unreadAnchor, [conversationId]: first?.id } }))
}

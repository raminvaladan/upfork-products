"use client"

import * as React from "react"
import { LayoutGroup, motion } from "motion/react"
import {
  ChevronRightIcon,
  CheckCheckIcon,
  SearchIcon,
  SquarePenIcon,
  StarIcon,
  UserPlusIcon,
  UsersIcon,
  XIcon,
  MessageSquareDashedIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Kbd } from "@/components/ui/kbd"
import { Skeleton } from "@/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { PersonAvatar } from "./avatars"
import { ChatListItem } from "./chat-list-item"
import { ChatScrollArea } from "./chat-scroll-area"
import { useNow } from "./hooks"
import { IconButton } from "./icon-button"
import {
  lastActivity,
  matchesQuery,
  matchesTab,
  previewOf,
  sortByActivity,
  TAB_SECTION,
  tabCounts,
  titleOf,
} from "./selectors"
import { chat, useChat } from "./store"
import type { ChatTab, Conversation } from "./types"

const TABS: Array<{ value: ChatTab; label: string }> = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "groups", label: "Groups" },
  { value: "favourites", label: "Favourites" },
]

export const searchInputId = "parley-conversation-search"

function Section({
  title,
  count,
  defaultOpen = true,
  children,
}: {
  title: string
  count: number
  defaultOpen?: boolean
  children: React.ReactNode
}) {
  return (
    <Collapsible defaultOpen={defaultOpen}>
      <CollapsibleTrigger
        className="group/section mx-2 flex h-8 w-[calc(100%-1rem)] items-center gap-1.5 rounded-md px-2.5 text-[11px] font-medium tracking-wider text-muted-foreground uppercase transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <ChevronRightIcon
          aria-hidden
          className="size-3.5 transition-transform duration-200 ease-out group-data-[panel-open]/section:rotate-90 motion-reduce:transition-none"
        />
        {title}
        <span className="ml-auto font-mono tabular-nums">{count}</span>
      </CollapsibleTrigger>
      <CollapsibleContent className="h-(--collapsible-panel-height) overflow-hidden transition-[height] duration-200 ease-out data-[ending-style]:h-0 data-[starting-style]:h-0 motion-reduce:transition-none">
        <div className="space-y-px pb-2">{children}</div>
      </CollapsibleContent>
    </Collapsible>
  )
}

function ListSkeleton() {
  return (
    <div aria-hidden className="space-y-1 px-2 pt-1">
      <Skeleton className="mx-2.5 my-2 h-3 w-16" />
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className="flex items-center gap-3 px-2.5 py-2.5">
          <Skeleton className={cn("size-10 shrink-0", i % 4 === 0 ? "rounded-[11px]" : "rounded-full")} />
          <div className="flex-1 space-y-2">
            <div className="flex items-center justify-between gap-6">
              <Skeleton className="h-3.5" style={{ width: `${45 + ((i * 17) % 35)}%` }} />
              <Skeleton className="h-3 w-9" />
            </div>
            <Skeleton className="h-3" style={{ width: `${60 + ((i * 23) % 30)}%` }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function EmptyList({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>
  title: string
  description: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-8 pt-14 pb-10 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <p className="mt-4 text-sm font-medium">{title}</p>
      <p className="mt-1 text-[13px] leading-5 text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

export function ChatList({ activeId, onOpen }: { activeId: string | null; onOpen: (id: string) => void }) {
  const ready = useChat((s) => s.ready)
  const me = useChat((s) => s.me)
  const contacts = useChat((s) => s.contacts)
  const conversations = useChat((s) => s.conversations)
  const messages = useChat((s) => s.messages)
  const drafts = useChat((s) => s.drafts)
  const typing = useChat((s) => s.typing)
  const tab = useChat((s) => s.tab)
  const query = useChat((s) => s.query)
  const now = useNow()
  const searchRef = React.useRef<HTMLInputElement>(null)
  const listRef = React.useRef<HTMLDivElement>(null)

  const counts = React.useMemo(() => tabCounts(conversations), [conversations])

  const { pinned, rest, archived } = React.useMemo(() => {
    const data = { contacts, messages }
    const visible = sortByActivity(
      conversations.filter((c) => matchesQuery(c, data, query)),
      messages
    )
    // The open chat stays in the Unread tab after its badge clears, so it does not vanish under the cursor.
    const live = visible.filter((c) => !c.archived && (matchesTab(c, tab) || c.id === activeId))
    return {
      pinned: live.filter((c) => c.pinned),
      rest: live.filter((c) => !c.pinned),
      archived: tab === "all" ? visible.filter((c) => c.archived) : [],
    }
  }, [conversations, contacts, messages, query, tab, activeId])

  const renderRow = (c: Conversation) => (
    <motion.div key={c.id} layout="position" layoutId={`row-${c.id}`} transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}>
      <ChatListItem
        conversation={c}
        title={titleOf(c, contacts)}
        preview={previewOf(c, { contacts, messages, drafts }, typing[c.id], c.id === activeId)}
        date={lastActivity(c, messages)}
        now={now}
        selected={c.id === activeId}
        contacts={contacts}
        me={me}
        onOpen={() => onOpen(c.id)}
      />
    </motion.div>
  )

  // ↑/↓ move between rows, Home/End jump, Enter opens (the rows are buttons).
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return
    const rows = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>("[data-row-button]") ?? [])
    if (!rows.length) return
    const index = rows.indexOf(document.activeElement as HTMLButtonElement)
    let next = index
    if (e.key === "ArrowDown") next = index < 0 ? 0 : Math.min(rows.length - 1, index + 1)
    if (e.key === "ArrowUp") next = index < 0 ? rows.length - 1 : Math.max(0, index - 1)
    if (e.key === "Home") next = 0
    if (e.key === "End") next = rows.length - 1
    e.preventDefault()
    rows[next]?.focus()
    rows[next]?.scrollIntoView({ block: "nearest" })
  }

  const nothing = pinned.length + rest.length + archived.length === 0
  let empty: React.ReactNode = null
  if (ready && nothing) {
    if (query.trim()) {
      empty = (
        <EmptyList
          icon={SearchIcon}
          title="No conversations"
          description={<>No results for ‘{query.trim()}’.</>}
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                chat.ui({ query: "" })
                searchRef.current?.focus()
              }}
            >
              Clear search
            </Button>
          }
        />
      )
    } else if (tab === "unread") {
      empty = <EmptyList icon={CheckCheckIcon} title="You're all caught up." description="New messages will show up here." />
    } else if (tab === "favourites") {
      empty = (
        <EmptyList
          icon={StarIcon}
          title="No favourites yet"
          description="Right-click a chat, or open its ⋮ menu, and choose Add to favourites to keep it here."
        />
      )
    } else if (tab === "groups") {
      empty = (
        <EmptyList
          icon={UsersIcon}
          title="No groups yet"
          description="Bring a few people together in one conversation."
          action={
            <Button size="sm" onClick={() => chat.ui({ newChat: { open: true, tab: "group" } })}>
              New group
            </Button>
          }
        />
      )
    } else {
      empty = (
        <EmptyList
          icon={MessageSquareDashedIcon}
          title="No conversations"
          description="Start a chat with someone from your team."
          action={
            <Button size="sm" onClick={() => chat.ui({ newChat: { open: true, tab: "message" } })}>
              Start a new chat
            </Button>
          }
        />
      )
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b px-4">
        <button
          type="button"
          aria-label="Open my profile"
          onClick={() => chat.ui({ profileOpen: true })}
          className="rounded-full transition-opacity outline-none hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <PersonAvatar person={me} size={32} presence={me.presence} presenceTooltip={false} />
        </button>
        <h2 className="text-lg font-semibold tracking-tight">Chats</h2>
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton
            label="New chat"
            icon={<SquarePenIcon />}
            onClick={() => chat.ui({ newChat: { open: true, tab: "message" } })}
          />
          <IconButton label="Invite to chat" icon={<UserPlusIcon />} onClick={() => chat.ui({ invite: { open: true } })} />
        </div>
      </header>

      <div className="shrink-0 px-3 pt-3">
        <label className="relative block">
          <span className="sr-only">Search conversations</span>
          <SearchIcon aria-hidden className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            ref={searchRef}
            id={searchInputId}
            value={query}
            onChange={(e) => chat.ui({ query: e.target.value })}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.stopPropagation()
                chat.ui({ query: "" })
              }
              if (e.key === "ArrowDown") {
                e.preventDefault()
                listRef.current?.querySelector<HTMLButtonElement>("[data-row-button]")?.focus()
              }
            }}
            placeholder="Search conversations…"
            autoComplete="off"
            spellCheck={false}
            className="h-9 w-full rounded-lg border border-input bg-transparent pr-14 pl-8 text-sm transition-[color,box-shadow] outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 pointer-coarse:h-10"
          />
          {query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                chat.ui({ query: "" })
                searchRef.current?.focus()
              }}
              className="absolute top-1/2 right-1.5 inline-flex size-6 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              <XIcon className="size-3.5" />
            </button>
          ) : (
            <Kbd className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 pointer-coarse:hidden">/</Kbd>
          )}
        </label>
      </div>

      <Tabs value={tab} onValueChange={(v) => chat.ui({ tab: v as ChatTab })} className="mt-2 min-h-0 flex-1 gap-0">
        <TabsList
          variant="line"
          aria-label="Filter conversations"
          className="h-10 w-full shrink-0 justify-start gap-4 rounded-none border-b px-4 py-0"
        >
          {TABS.map((t) => {
            const count = counts[t.value]
            return (
              <TabsTrigger
                key={t.value}
                value={t.value}
                className="h-10 flex-none gap-1.5 rounded-none border-0 px-0 text-[13px] after:bottom-[-1px]! after:h-0.5 data-active:bg-transparent dark:data-active:bg-transparent"
              >
                {t.label}
                <span
                  aria-label={`${count} conversations`}
                  className={cn(
                    "inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-muted px-1 font-mono text-[10.5px] font-medium tabular-nums transition-opacity duration-150",
                    "group-data-active:bg-primary group-data-active:text-primary-foreground",
                    count === 0 && "invisible"
                  )}
                >
                  {count}
                </span>
              </TabsTrigger>
            )
          })}
        </TabsList>

        <ChatScrollArea className="min-h-0 flex-1" viewportClassName="pb-2">
          <div ref={listRef} onKeyDown={onKeyDown} role="list" aria-label="Conversations" className="pt-2">
            {!ready ? (
              <ListSkeleton />
            ) : (
              <LayoutGroup id="chat-list">
                {pinned.length > 0 && (
                  <Section title="Pinned" count={pinned.length}>
                    {pinned.map(renderRow)}
                  </Section>
                )}
                {rest.length > 0 && (
                  <Section title={TAB_SECTION[tab]} count={rest.length}>
                    {rest.map(renderRow)}
                  </Section>
                )}
                {archived.length > 0 && (
                  <Section title="Archived" count={archived.length} defaultOpen={false}>
                    {archived.map(renderRow)}
                  </Section>
                )}
              </LayoutGroup>
            )}
            {empty}
          </div>
        </ChatScrollArea>
      </Tabs>
    </div>
  )
}

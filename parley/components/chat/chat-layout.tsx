"use client"

import "./chat.css"

import * as React from "react"
import { useSearchParams } from "next/navigation"
import { AnimatePresence, MotionConfig, motion } from "motion/react"
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet"
import { TooltipProvider } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import * as A from "./actions"
import { CallOverlay } from "./call-overlay"
import { ChatList, searchInputId } from "./chat-list"
import { setNavigator } from "./commands"
import { ConversationSkeleton, ConversationView } from "./conversation-view"
import { startDemoActivity } from "./demo"
import { DetailsContent } from "./details-panel"
import { ConfirmDialog, ForwardDialog, ShortcutsDialog } from "./dialogs"
import { EmptyState } from "./empty-state"
import { useIsXl } from "./hooks"
import { InviteDialog } from "./invite-dialog"
import { Lightbox } from "./lightbox"
import { MessageActionSheet } from "./message-actions"
import { anchorUnread } from "./message-list"
import { NewChatDialog } from "./new-chat-dialog"
import { ProfileSheet } from "./profile-sheet"
import { chat, useChat } from "./store"

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  if (!el) return false
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)
}

/**
 * The chat app: conversation list (360 px), conversation, and on `xl` a collapsible details panel (320 px).
 * Below `lg` it is one column: the list, then the open conversation full screen with a back button.
 * The open conversation lives in the URL (`?c=<id>`), so chats are deep-linkable and the browser's back works.
 */
/** Writes the URL; sandboxed previews (srcdoc iframes) refuse history calls, and the chat works without them. */
function writeHistory(kind: "push" | "replace", url: URL) {
  try {
    if (kind === "push") window.history.pushState(null, "", url)
    else window.history.replaceState(null, "", url)
    return true
  } catch {
    return false
  }
}

export interface ChatLayoutProps {
  className?: string
  /** The conversation to open when the URL names none (e.g. "product-team"). */
  defaultConversationId?: string
}

export function ChatLayout({ className, defaultConversationId }: ChatLayoutProps) {
  // The open chat lives in the URL (?c=…, and ?m=… for a linked message). Next only syncs useSearchParams with
  // history.pushState, so the layout keeps its own copy, updated on open/close and on back/forward.
  const params = useSearchParams()
  const [route, setRoute] = React.useState<{ c: string | null; m: string | null } | null>(null)
  const urlId = route ? route.c : (params.get("c") ?? defaultConversationId ?? null)
  const urlMessage = route ? route.m : params.get("m")
  const ready = useChat((s) => s.ready)
  const conversations = useChat((s) => s.conversations)
  const detailsOpen = useChat((s) => s.detailsOpen)
  const detailsSheetOpen = useChat((s) => s.detailsSheetOpen)
  const isXl = useIsXl()

  const conversation = React.useMemo(
    () => (urlId ? conversations.find((c) => c.id === urlId) : undefined),
    [urlId, conversations]
  )
  const activeId = conversation?.id ?? null

  // Build the demo data on the client (dates follow the visitor's clock), show skeletons for a moment.
  React.useEffect(() => {
    chat.get().init()
    // Hidden tabs throttle timers: there is nothing to look at anyway, so skip the skeleton there.
    const t = window.setTimeout(
      () => {
        chat.ui({ ready: true })
        startDemoActivity()
      },
      document.visibilityState === "hidden" ? 0 : 550
    )
    return () => window.clearTimeout(t)
  }, [])

  const pushed = React.useRef(false)
  const open = React.useCallback(
    (id: string) => {
      const url = new URL(window.location.href)
      if (url.searchParams.get("c") === id && !url.searchParams.get("m")) return
      url.searchParams.set("c", id)
      url.searchParams.delete("m")
      // Opening from the list adds a history entry (the back button returns to the list); moving from one chat to
      // another replaces it, so Back always lands on the list.
      if (new URL(window.location.href).searchParams.get("c")) {
        writeHistory("replace", url)
      } else {
        pushed.current = writeHistory("push", url)
      }
      setRoute({ c: id, m: null })
    },
    []
  )
  React.useEffect(() => {
    const onPop = () => {
      pushed.current = false
      const url = new URL(window.location.href)
      setRoute({ c: url.searchParams.get("c"), m: url.searchParams.get("m") })
    }
    window.addEventListener("popstate", onPop)
    return () => window.removeEventListener("popstate", onPop)
  }, [])
  const close = React.useCallback(() => {
    if (pushed.current) {
      pushed.current = false
      window.history.back()
      return
    }
    const url = new URL(window.location.href)
    url.searchParams.delete("c")
    url.searchParams.delete("m")
    writeHistory("replace", url)
    setRoute({ c: null, m: null })
  }, [])

  React.useEffect(() => setNavigator({ open, close }), [open, close])

  // Opening a chat: remember where "New messages" starts, then clear its badge (before the messages render, so
  // the list can open at the divider).
  React.useLayoutEffect(() => {
    chat.ui({ activeId, search: { open: false, query: "", index: 0 } })
    if (!activeId) return
    anchorUnread(activeId)
    chat.apply((d) => A.markRead(d, activeId))
  }, [activeId])

  // Deep links to a message (?c=…&m=…).
  React.useEffect(() => {
    if (!ready || !urlMessage) return
    const t = window.setTimeout(() => chat.ui({ focusMessage: { id: urlMessage, seq: Date.now() } }), 120)
    return () => window.clearTimeout(t)
  }, [ready, urlMessage, activeId])

  // Keyboard shortcuts (⌘/Ctrl K is left to the dashboard's command palette).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return
      const s = chat.get()
      const dialogOpen = s.profileOpen || s.invite.open || s.newChat.open || !!s.call || !!s.lightbox || s.shortcutsOpen || !!s.forward || !!s.confirm
      if (e.altKey && (e.key === "ArrowUp" || e.key === "ArrowDown") && !dialogOpen) {
        const rows = Array.from(document.querySelectorAll<HTMLElement>("[data-row-button]"))
        if (!rows.length) return
        e.preventDefault()
        const ids = rows.map((r) => r.dataset.conversationId!)
        const i = s.activeId ? ids.indexOf(s.activeId) : -1
        const next = e.key === "ArrowDown" ? (i < 0 ? 0 : Math.min(ids.length - 1, i + 1)) : i < 0 ? ids.length - 1 : Math.max(0, i - 1)
        open(ids[next])
        rows[next].scrollIntoView({ block: "nearest" })
        return
      }
      if (isTyping(e.target) || e.metaKey || e.ctrlKey || e.altKey || dialogOpen) return
      if (e.key === "/") {
        e.preventDefault()
        const input = document.getElementById(searchInputId) as HTMLInputElement | null
        if (input && input.getClientRects().length) {
          input.focus()
        } else {
          // Phones: the list is behind the open conversation; go back to it first.
          close()
          window.setTimeout(() => (document.getElementById(searchInputId) as HTMLInputElement | null)?.focus(), 50)
        }
      } else if (e.key === "?") {
        e.preventDefault()
        chat.ui({ shortcutsOpen: true })
      } else if (e.key === "Escape") {
        const id = s.activeId
        if (s.search.open) chat.ui({ search: { open: false, query: "", index: 0 } })
        else if (id && (s.replyTo[id] || s.editing[id]))
          chat.ui((st) => ({ replyTo: { ...st.replyTo, [id]: undefined }, editing: { ...st.editing, [id]: undefined } }))
        else if (s.detailsSheetOpen) chat.ui({ detailsSheetOpen: false })
        else if (id && window.matchMedia("(min-width: 1280px)").matches && s.detailsOpen) chat.ui({ detailsOpen: false })
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, close])

  const showPanel = isXl && detailsOpen && !!conversation

  return (
    <MotionConfig reducedMotion="user">
      <TooltipProvider delay={350}>
        <div
          data-slot="chat"
          className={cn(
            "flex h-full min-h-0 overflow-hidden bg-card text-card-foreground sm:rounded-xl sm:border",
            className
          )}
        >
          <aside
            aria-label="Conversations"
            className={cn("flex min-h-0 w-full flex-col lg:w-[360px] lg:shrink-0 lg:border-r", (activeId || (urlId && !ready)) && "max-lg:hidden")}
          >
            <ChatList activeId={activeId} onOpen={open} />
          </aside>

          <main className={cn("min-h-0 min-w-0 flex-1", !activeId && !(urlId && !ready) && "max-lg:hidden")} aria-label="Conversation">
            {conversation ? (
              <ConversationView conversation={conversation} onBack={close} />
            ) : urlId && !ready ? (
              <ConversationSkeleton />
            ) : (
              <EmptyState />
            )}
          </main>

          <AnimatePresence initial={false}>
            {showPanel && (
              <motion.aside
                key="details"
                aria-label="Details"
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 320, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="min-h-0 shrink-0 overflow-hidden border-l"
              >
                <div className="h-full w-[320px]">
                  <DetailsContent conversation={conversation} onClose={() => chat.ui({ detailsOpen: false })} />
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>

        <Sheet open={!isXl && detailsSheetOpen && !!conversation} onOpenChange={(o) => chat.ui({ detailsSheetOpen: o })}>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-none data-[side=right]:lg:max-w-sm"
          >
            {conversation && (
              <DetailsContent conversation={conversation} onClose={() => chat.ui({ detailsSheetOpen: false })} Title={SheetTitle} />
            )}
          </SheetContent>
        </Sheet>

        <ProfileSheet />
        <InviteDialog />
        <NewChatDialog />
        <ForwardDialog />
        <ConfirmDialog />
        <ShortcutsDialog />
        <CallOverlay />
        <Lightbox />
        <MessageActionSheet />
      </TooltipProvider>
    </MotionConfig>
  )
}

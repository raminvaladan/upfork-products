"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { BanIcon, UploadIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ChatHeader, ConversationSearch, PinnedBar } from "./chat-header"
import { commands } from "./commands"
import { Composer, type ComposerHandle } from "./composer"
import { Skeleton } from "@/components/ui/skeleton"
import { MessageList, MessagesSkeleton, useSearchMatches } from "./message-list"
import { QuickReplies } from "./quick-replies"
import { contactOf } from "./selectors"
import { useChat } from "./store"
import type { Conversation } from "./types"

/** What a deep-linked conversation shows while the chat loads. */
export function ConversationSkeleton() {
  return (
    <div aria-hidden className="flex h-full min-h-0 flex-col">
      <div className="flex h-16 shrink-0 items-center gap-3 border-b px-4">
        <Skeleton className="size-10 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-3.5 w-36" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="min-h-0 flex-1">
        <MessagesSkeleton />
      </div>
      <div className="px-4 pb-4">
        <Skeleton className="h-[108px] w-full rounded-xl" />
      </div>
    </div>
  )
}

export function ConversationView({ conversation, onBack }: { conversation: Conversation; onBack: () => void }) {
  const contacts = useChat((s) => s.contacts)
  const matches = useSearchMatches(conversation)
  const composerRef = React.useRef<ComposerHandle>(null)
  const [dragging, setDragging] = React.useState(false)
  const depth = React.useRef(0)
  const contact = contactOf(conversation, contacts)

  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files")

  return (
    <div
      className="relative flex h-full min-h-0 flex-col"
      onDragEnter={(e) => {
        if (!hasFiles(e) || conversation.blocked) return
        e.preventDefault()
        depth.current += 1
        setDragging(true)
      }}
      onDragOver={(e) => {
        if (!hasFiles(e) || conversation.blocked) return
        e.preventDefault()
        e.dataTransfer.dropEffect = "copy"
      }}
      onDragLeave={(e) => {
        if (!hasFiles(e)) return
        depth.current = Math.max(0, depth.current - 1)
        if (depth.current === 0) setDragging(false)
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return
        e.preventDefault()
        depth.current = 0
        setDragging(false)
        if (e.dataTransfer.files.length) composerRef.current?.addFiles(e.dataTransfer.files)
      }}
    >
      <ChatHeader conversation={conversation} onBack={onBack} />
      <ConversationSearch total={matches.length} />
      <PinnedBar conversation={conversation} />
      <MessageList key={conversation.id} conversation={conversation} matches={matches} />
      {conversation.blocked ? (
        <div className="flex shrink-0 flex-col items-center gap-2 border-t px-4 py-4 text-center">
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <BanIcon className="size-4" />
            You blocked {contact?.name ?? "this contact"}.
          </p>
          {contact && (
            <Button variant="outline" size="sm" onClick={() => commands.blockContact(contact.id)}>
              Unblock
            </Button>
          )}
        </div>
      ) : (
        <>
          <QuickReplies conversation={conversation} />
          <Composer key={conversation.id} ref={composerRef} conversation={conversation} />
        </>
      )}

      <AnimatePresence>
        {dragging && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="pointer-events-none absolute inset-2 z-40 flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-foreground/30 bg-background/90 backdrop-blur-sm"
          >
            <span className="flex size-12 items-center justify-center rounded-full bg-muted">
              <UploadIcon className="size-5" />
            </span>
            <p className="text-sm font-medium">Drop files to attach</p>
            <p className="text-xs text-muted-foreground">Images, PDF, DOC, TXT or ZIP</p>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

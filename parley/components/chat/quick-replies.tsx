"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { Kbd } from "@/components/ui/kbd"
import { cn } from "@/lib/utils"
import { useFadeEdges } from "./hooks"
import { chat, useChat } from "./store"
import type { Conversation } from "./types"

/** The chat's three suggested replies. A click puts the text in the composer (it doesn't send); Tab takes the first. */
export function QuickReplies({ conversation }: { conversation: Conversation }) {
  const draft = useChat((s) => s.drafts[conversation.id] ?? "")
  const editing = useChat((s) => !!s.editing[conversation.id])
  const isNote = useChat((s) => s.mode[conversation.id] === "note")
  const ref = useFadeEdges<HTMLDivElement>()
  const visible = !draft.trim() && !editing && !isNote && !conversation.blocked && conversation.quickReplies.length > 0
  return (
    <AnimatePresence initial={false}>
      {visible && (
        <motion.div
          key="quick"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.16, ease: "easeOut" }}
          className="shrink-0 overflow-hidden"
        >
          <div ref={ref} className="parley-fade-x flex items-center gap-2 overflow-x-auto px-3 pt-1 pb-2 sm:px-4" aria-label="Suggested replies">
            {conversation.quickReplies.map((text, i) => (
              <button
                key={text}
                type="button"
                onClick={() => chat.ui({ composerRequest: { seq: Date.now(), insert: text } })}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center gap-2 rounded-full border bg-background px-3 text-[13px] whitespace-nowrap transition-colors outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-10"
                )}
              >
                {text}
                {i === 0 && <Kbd className="h-4 min-w-0 px-1 text-[10px] pointer-coarse:hidden">Tab</Kbd>}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

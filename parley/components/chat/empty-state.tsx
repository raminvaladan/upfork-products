"use client"

import { MessageSquareIcon, SquarePenIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { chat } from "./store"

/** The conversation pane with nothing selected. */
export function EmptyState() {
  return (
    <div className="flex h-full flex-col items-center justify-center px-8 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <MessageSquareIcon className="size-7" />
      </span>
      <h2 className="mt-5 text-lg font-semibold tracking-tight">Select a conversation</h2>
      <p className="mt-1 text-sm text-muted-foreground">Choose from your existing conversations</p>
      <Button className="mt-5" onClick={() => chat.ui({ newChat: { open: true, tab: "message" } })}>
        <SquarePenIcon />
        Start a new chat
      </Button>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground pointer-coarse:hidden">
        <span className="inline-flex items-center gap-1.5">
          <Kbd>/</Kbd> Search
        </span>
        <span className="inline-flex items-center gap-1.5">
          <KbdGroup>
            <Kbd>Alt</Kbd>
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd>
          </KbdGroup>
          Switch chats
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd>?</Kbd> All shortcuts
        </span>
      </div>
    </div>
  )
}

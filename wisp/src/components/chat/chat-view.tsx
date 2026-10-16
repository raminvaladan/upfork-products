"use client"

import * as React from "react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { MessageSquareDashedIcon, SquarePenIcon } from "lucide-react"
import { toast } from "sonner"
import { Composer, type ComposerSubmit } from "@/components/composer/composer"
import { PageFrame } from "@/components/shell/page-frame"
import { Skeleton } from "@/components/ui/skeleton"
import { send, stop } from "@/lib/chat/runner"
import { threadOf, useWorkspace } from "@/lib/chat/store"
import { useUi } from "@/lib/ui"
import { CanvasPanel } from "./canvas-panel"
import { ChatHeaderEnd, ChatHeaderStart } from "./chat-header"
import { MessageList } from "./message-list"

function Empty({ title, body, icon }: { title: string; body: string; icon: React.ReactNode }) {
  const t = useTranslations("chat")
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-2xl bg-accent text-accent-foreground">{icon}</span>
      <h1 className="text-lg font-semibold">{title}</h1>
      <p className="max-w-sm text-sm text-muted-foreground">{body}</p>
      <Link href="/" className="mt-2 inline-flex h-9 items-center gap-2 rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
        <SquarePenIcon className="size-4" />
        {t("startNew")}
      </Link>
    </div>
  )
}

/** One conversation: header, the virtualized messages, the docked composer over a fade, and Canvas beside it. */
export function ChatView({ id }: { id: string }) {
  const t = useTranslations("chat")
  const hydrated = useWorkspace((s) => s.hydrated)
  const chat = useWorkspace((s) => s.chats[id])
  const messages = useWorkspace((s) => s.messages)
  const thread = React.useMemo(() => threadOf(chat, messages), [chat, messages])
  const streaming = thread.some((i) => i.message.status === "streaming")
  const scrollRef = React.useRef<HTMLDivElement>(null)
  const dockRef = React.useRef<HTMLDivElement>(null)
  const [inset, setInset] = React.useState(140)
  const initial = React.useMemo(() => (chat ? { mode: chat.mode, style: chat.style, model: chat.model } : undefined), [chat?.mode, chat?.style, chat?.model]) // eslint-disable-line react-hooks/exhaustive-deps

  React.useLayoutEffect(() => {
    const el = dockRef.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setInset(Math.round(e.contentRect.height) + 16))
    ro.observe(el)
    return () => ro.disconnect()
  }, [chat?.id])

  // ⌘⇧C copies the last code block of the conversation.
  React.useEffect(() => {
    const on = async (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || !e.shiftKey || e.key.toLowerCase() !== "c") return
      e.preventDefault()
      const last = [...thread].reverse().find((i) => i.message.role === "assistant" && /```/.test(i.message.content))
      const code = last && /```[^\n]*\n([\s\S]*?)```/g.exec(last.message.content)?.[1]
      if (!code) return toast(t("noCode"))
      try {
        await navigator.clipboard.writeText(code)
      } catch {}
      toast.success(t("copyLastCode"))
    }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  }, [thread, t])

  if (!hydrated)
    return (
      <PageFrame>
        <div className="mx-auto grid w-full max-w-[760px] gap-6 px-6 py-10">
          <Skeleton className="ms-auto h-12 w-2/3 rounded-2xl" />
          <Skeleton className="h-32 w-full rounded-2xl" />
          <Skeleton className="ms-auto h-10 w-1/2 rounded-2xl" />
        </div>
      </PageFrame>
    )
  if (!chat)
    return (
      <PageFrame>
        <Empty title={t("notFound")} body={t("notFoundBody")} icon={<MessageSquareDashedIcon className="size-5" />} />
      </PageFrame>
    )

  const submit = (o: ComposerSubmit) => send(chat.id, o)
  const editLast = () => {
    const last = [...thread].reverse().find((i) => i.message.role === "user")
    if (last) useUi.setState({ editing: last.message.id })
  }

  return (
    <div className="flex min-h-0 flex-1">
      <div className="relative flex min-w-0 flex-1 flex-col">
        <PageFrame bare scrollRef={scrollRef} start={<ChatHeaderStart chat={chat} />} end={<ChatHeaderEnd chat={chat} />}>
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pt-16 [scrollbar-width:thin]">
            {thread.length ? <MessageList key={chat.id} thread={thread} scrollRef={scrollRef} bottomInset={inset} /> : <Empty title={t("welcome")} body={t("welcomeBody")} icon={<SquarePenIcon className="size-5" />} />}
          </div>
          <div data-no-print className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-card from-60% via-card/90 to-transparent pt-6">
            <div ref={dockRef} className="pointer-events-auto mx-auto w-full max-w-[760px] px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] in-data-[layout=compact]:max-w-[680px] sm:px-6">
              <Composer variant="docked" onSubmit={submit} streaming={streaming} onStop={() => stop({ chatId: chat.id })} onEditLast={editLast} initial={initial} />
            </div>
          </div>
        </PageFrame>
      </div>
      <CanvasPanel />
    </div>
  )
}

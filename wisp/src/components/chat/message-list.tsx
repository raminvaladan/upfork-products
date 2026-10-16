"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { useVirtualizer } from "@tanstack/react-virtual"
import { ArrowDownIcon } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useNow } from "@/components/shell/sidebar"
import type { ThreadItem } from "@/lib/chat/store"
import { cn } from "@/lib/utils"
import { preparseMarkdown } from "./markdown"
import { AssistantMessage, UserMessage } from "./message"

type Row = { kind: "date"; key: string; label: string } | { kind: "msg"; key: string; item: ThreadItem; latest: boolean; prompt: string }

const startOfDay = (t: number) => new Date(t).setHours(0, 0, 0, 0)

function useRows(thread: ThreadItem[]) {
  const t = useTranslations("chat")
  const locale = useLocale()
  const now = useNow()
  return React.useMemo(() => {
    const rows: Row[] = []
    const today = startOfDay(now)
    const fmt = new Intl.DateTimeFormat(`${locale}-u-nu-latn`, { weekday: "long", month: "long", day: "numeric" })
    let day = -1
    let lastPrompt = ""
    thread.forEach((item, i) => {
      const d = startOfDay(item.message.createdAt)
      if (d !== day) {
        day = d
        rows.push({ kind: "date", key: `d${d}`, label: d === today ? t("today") : d === today - 86_400_000 ? t("yesterday") : fmt.format(d) })
      }
      if (item.message.role === "user") lastPrompt = item.message.content
      rows.push({ kind: "msg", key: item.message.id, item, latest: i === thread.length - 1, prompt: lastPrompt })
    })
    return rows
  }, [thread, t, locale, now])
}

/**
 * The conversation, virtualized (smooth with hundreds of messages): a 760 px reading column, date separators, a
 * view that sticks to the bottom while an answer streams, and a "Scroll to end" pill with a count of new messages.
 */
export function MessageList({ thread, scrollRef, bottomInset }: { thread: ThreadItem[]; scrollRef: React.RefObject<HTMLDivElement | null>; bottomInset: number }) {
  const t = useTranslations("chat")
  const rows = useRows(thread)
  const [atBottom, setAtBottom] = React.useState(true)
  const stick = React.useRef(true)
  // How long the conversation was when the reader scrolled away (null: at the bottom).
  const [leftAt, setLeftAt] = React.useState<number | null>(null)
  const unseen = leftAt === null ? 0 : Math.max(0, thread.length - leftAt)

  // Once per chat (keyed on its first message), parse the finished answers in idle time, newest first.
  const firstId = thread[0]?.message.id
  React.useEffect(
    () => preparseMarkdown(thread.filter((i) => i.message.role === "assistant" && i.message.status !== "streaming").map((i) => ({ content: i.message.content, cited: !!i.message.research?.sources.length }))),
    [firstId] // eslint-disable-line react-hooks/exhaustive-deps
  )

  // The compiler skips this component on purpose: TanStack Virtual's API can't be memoized.
  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: rows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: (i) => (rows[i]?.kind === "date" ? 44 : 160),
    getItemKey: (i) => rows[i].key,
    overscan: 6,
  })

  const toBottom = React.useCallback(
    (smooth = false) => {
      const el = scrollRef.current
      if (!el) return
      el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" })
    },
    [scrollRef]
  )

  // Open at the end of the conversation.
  React.useLayoutEffect(() => {
    if (!rows.length) return
    virtualizer.scrollToIndex(rows.length - 1, { align: "end" })
    const id = requestAnimationFrame(() => toBottom())
    return () => cancelAnimationFrame(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  React.useEffect(() => {
    const el = scrollRef.current
    if (!el) return
    const on = () => {
      const bottom = el.scrollHeight - el.scrollTop - el.clientHeight < 96
      stick.current = bottom
      setAtBottom(bottom)
      setLeftAt((v) => (bottom ? null : (v ?? thread.length)))
    }
    el.addEventListener("scroll", on, { passive: true })
    return () => el.removeEventListener("scroll", on)
  }, [scrollRef, thread.length])

  // While at the bottom, stay there as answers grow; otherwise count what arrives.
  const total = virtualizer.getTotalSize()
  React.useLayoutEffect(() => {
    if (stick.current) toBottom()
  }, [total, thread, toBottom])

  return (
    <>
      <div className="relative mx-auto w-full max-w-[760px] px-4 in-data-[layout=compact]:max-w-[680px] sm:px-6" style={{ height: total + bottomInset }}>
        {virtualizer.getVirtualItems().map((v) => {
          const row = rows[v.index]
          return (
            <div key={v.key} ref={virtualizer.measureElement} data-index={v.index} className="absolute inset-x-4 top-0 sm:inset-x-6" style={{ transform: `translateY(${v.start}px)` }}>
              {row.kind === "date" ? (
                <div className="flex items-center gap-3 py-3" role="separator" aria-label={row.label}>
                  <span className="h-px flex-1 bg-border" />
                  <span className="text-[11px] font-medium text-muted-foreground">{row.label}</span>
                  <span className="h-px flex-1 bg-border" />
                </div>
              ) : (
                <div className="py-4">{row.item.message.role === "user" ? <UserMessage item={row.item} /> : <AssistantMessage item={row.item} latest={row.latest} prompt={row.prompt} />}</div>
              )}
            </div>
          )
        })}
      </div>
      <AnimatePresence>
        {!atBottom && (
          <motion.button
            type="button"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              stick.current = true
              toBottom(true)
            }}
            data-no-print
            className={cn("absolute start-1/2 z-20 inline-flex h-8 -translate-x-1/2 items-center gap-1.5 rounded-full border bg-card px-3 text-xs font-medium shadow-lg outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring rtl:translate-x-1/2")}
            style={{ bottom: bottomInset + 8 }}
          >
            <ArrowDownIcon className="size-3.5" />
            {t("scrollToEnd")}
            {unseen > 0 && <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">{t("newMessages", { count: unseen, n: String(unseen) })}</span>}
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )
}

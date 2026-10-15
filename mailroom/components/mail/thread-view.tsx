"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { BellOffIcon, ChevronDownIcon, ClockIcon, FileTextIcon, MailIcon, PenSquareIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { EmptyState } from "./empty-state"
import { fullDate, htmlToText, relativeTime } from "./format"
import { useNow, useReducedMotionPref } from "./hooks"
import { InlineReply } from "./inline-reply"
import { MailAvatar } from "./mail-avatar"
import { useMail, useMailActions, useMailContext } from "./mail-context"
import { MailToolbar } from "./mail-toolbar"
import { MessageCard } from "./message-card"
import { Keys, LabelPill, TEXT_ON_MUTED } from "./parts"
import { lastDate, participants, threadSender } from "./selectors"
import { SenderCard } from "./sender-card"
import { describeSnooze } from "./snooze-menu"
import type { Thread } from "./types"

/** The reading pane: toolbar, the conversation, and the reply box pinned underneath. */
export function ThreadView({ onBack }: { onBack?: () => void }) {
  const selectedId = useMail((s) => s.selectedId)
  const thread = useMail((s) => (s.selectedId ? (s.threads.find((t) => t.id === s.selectedId) ?? null) : null))

  return (
    <div className="@container flex h-full min-w-0 flex-col bg-background">
      <MailToolbar thread={thread} onBack={onBack} />
      {thread ? (
        thread.folder === "drafts" ? (
          <DraftPreview key={thread.id} thread={thread} />
        ) : (
          <ThreadBody key={thread.id} thread={thread} />
        )
      ) : (
        <NoSelection gone={!!selectedId} />
      )}
    </div>
  )
}

function ThreadBody({ thread }: { thread: Thread }) {
  const people = useMail((s) => s.people)
  const labels = useMail((s) => s.labels)
  const me = useMail((s) => s.me)
  const { emit, config } = useMailContext()
  const phone = config.layout === "one"
  const now = useNow()
  const reduce = useReducedMotionPref()
  const scroller = React.useRef<HTMLDivElement>(null)

  const messages = thread.messages
  const latest = messages[messages.length - 1]
  const earlier = messages.slice(0, -1)
  const [showEarlier, setShowEarlier] = React.useState(earlier.length < 2)
  const [open, setOpen] = React.useState<Set<string>>(() => new Set([latest.id]))
  const sender = people[threadSender(thread, me.id)]
  const threadLabels = thread.labels.map((id) => labels.find((l) => l.id === id)).filter((l) => !!l)
  const everyone = participants(thread, me.id)
  const date = lastDate(thread)

  // A reply (or forward) just added: open it and bring it into view.
  const count = React.useRef(messages.length)
  React.useEffect(() => {
    if (messages.length > count.current) {
      setOpen((o) => new Set(o).add(latest.id))
      const viewport = scroller.current?.querySelector<HTMLElement>("[data-slot=scroll-area-viewport]")
      requestAnimationFrame(() => viewport?.scrollTo({ top: viewport.scrollHeight, behavior: reduce ? "auto" : "smooth" }))
    }
    count.current = messages.length
  }, [messages.length, latest.id, reduce])

  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const earlierSenders = [...new Set(earlier.map((m) => m.from))]

  return (
    <>
      <ScrollArea ref={scroller} className="min-h-0 flex-1 [&_[data-slot=scroll-area-viewport]>div]:!block">
        <div className="mx-auto w-full max-w-[880px] px-4 py-6 sm:px-6">
          <header>
            <h1 className="text-xl font-semibold tracking-tight text-balance">{thread.subject}</h1>
            {(threadLabels.length > 0 || thread.muted || thread.snoozedUntil) && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                {threadLabels.map((label) => (
                  <LabelPill key={label.id} label={label} onClick={() => emit({ type: "open-labels" })} />
                ))}
                {thread.snoozedUntil && (
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs text-muted-foreground ring-1 ring-border ring-inset">
                    <ClockIcon className="size-3" />
                    Snoozed until {describeSnooze(new Date(thread.snoozedUntil), now)}
                  </span>
                )}
                {thread.muted && (
                  <span className="inline-flex h-6 items-center gap-1.5 rounded-full bg-muted px-2.5 text-xs text-muted-foreground ring-1 ring-border ring-inset">
                    <BellOffIcon className="size-3" />
                    Muted
                  </span>
                )}
              </div>
            )}

            <div className="mt-5 flex items-center gap-3">
              <SenderCard person={sender}>
                <button
                  type="button"
                  aria-label={`About ${sender?.name}`}
                  className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <MailAvatar person={sender} size="lg" />
                </button>
              </SenderCard>
              <div className="min-w-0 flex-1 leading-tight">
                {phone ? (
                  <span className="block max-w-full truncate text-sm font-semibold">{sender?.id === me.id ? "You" : sender?.name}</span>
                ) : (
                  <SenderCard person={sender}>
                    <button
                      type="button"
                      className="flex h-6 max-w-full items-center truncate rounded-sm text-sm font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {sender?.id === me.id ? "You" : sender?.name}
                    </button>
                  </SenderCard>
                )}
                <div className="mt-0.5 truncate text-xs text-muted-foreground">
                  Reply-To: <span className="text-foreground/80">{thread.replyTo ?? sender?.email}</span>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                <AvatarStack ids={everyone} />
                <Tooltip>
                  <TooltipTrigger asChild>
                    <time dateTime={date} className="hidden font-mono text-xs text-muted-foreground tabular-nums @sm:inline">
                      {relativeTime(date, now)}
                    </time>
                  </TooltipTrigger>
                  <TooltipContent>{fullDate(date)}</TooltipContent>
                </Tooltip>
              </div>
            </div>
          </header>

          <div className="mt-6 grid grid-cols-1 gap-3">
            {earlier.length > 0 && (
              <AnimatePresence initial={false} mode="popLayout">
                {showEarlier ? (
                  <motion.div
                    key="earlier"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    transition={{ duration: reduce ? 0 : 0.22, ease: [0.2, 0, 0, 1] }}
                    className="-m-1 overflow-hidden p-1"
                  >
                    <div className="grid grid-cols-1 gap-3">
                      {earlier.map((m) => (
                        <MessageCard key={m.id} message={m} open={open.has(m.id)} onToggle={() => toggle(m.id)} now={now} />
                      ))}
                    </div>
                  </motion.div>
                ) : (
                  <motion.button
                    key="pill"
                    type="button"
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduce ? 0 : 0.12 }}
                    onClick={() => setShowEarlier(true)}
                    aria-expanded={false}
                    className="group/earlier relative flex h-11 items-center gap-3 rounded-xl border border-dashed bg-muted/30 px-4 text-sm text-muted-foreground transition-colors outline-none hover:bg-muted/60 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="flex -space-x-1.5">
                      {earlierSenders.slice(0, 4).map((id) => (
                        <MailAvatar key={id} person={people[id]} size="xs" className="size-6 ring-2 ring-background" />
                      ))}
                    </span>
                    <span className="font-medium">
                      {earlier.length} earlier {earlier.length === 1 ? "message" : "messages"}
                    </span>
                    <ChevronDownIcon className="ml-auto size-4 transition-transform duration-200 group-hover/earlier:translate-y-0.5 motion-reduce:transition-none" />
                  </motion.button>
                )}
              </AnimatePresence>
            )}
            <MessageCard message={latest} open={open.has(latest.id)} onToggle={() => toggle(latest.id)} now={now} />
          </div>
        </div>
      </ScrollArea>
      <InlineReply thread={thread} />
    </>
  )
}

function AvatarStack({ ids }: { ids: string[] }) {
  const people = useMail((s) => s.people)
  const me = useMail((s) => s.me)
  const shown = ids.slice(0, 3)
  const rest = ids.length - shown.length
  const names = ids.map((id) => (id === me.id ? "You" : (people[id]?.name ?? id)))
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <div className="flex -space-x-2" tabIndex={0} aria-label={`Participants: ${names.join(", ")}`} role="group">
          {shown.map((id) => (
            <MailAvatar key={id} person={people[id]} size="sm" className="ring-2 ring-background" />
          ))}
          {rest > 0 && (
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full bg-muted font-mono text-[10px] font-medium ring-2 ring-background",
                TEXT_ON_MUTED,
              )}
            >
              +{rest}
            </span>
          )}
        </div>
      </TooltipTrigger>
      <TooltipContent className="max-w-64">{names.join(", ")}</TooltipContent>
    </Tooltip>
  )
}

function DraftPreview({ thread }: { thread: Thread }) {
  const { openCompose } = useMailActions()
  const draft = thread.draft
  const text = draft ? htmlToText(draft.html) : thread.messages[0].text
  const edit = () => draft && openCompose(draft, thread.id)
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center p-6">
      <EmptyState
        icon={FileTextIcon}
        title={thread.subject || "(no subject)"}
        description={
          <>
            <span className="block">To {draft?.to.join(", ") || "no one yet"}</span>
            <span className="mt-2 line-clamp-4 block whitespace-pre-line">{text || "No text yet."}</span>
          </>
        }
      >
        <Button onClick={edit}>
          <PenSquareIcon />
          Continue editing
        </Button>
      </EmptyState>
    </div>
  )
}

function NoSelection({ gone }: { gone: boolean }) {
  const { showShortcuts } = useMailContext()
  return (
    <div className="flex min-h-0 flex-1 items-center justify-center p-6">
      <EmptyState
        icon={MailIcon}
        title={gone ? "No conversation open" : "Select a conversation"}
        description="Choose an email from the list to read it here."
      >
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Keys keys="J" /> <Keys keys="K" /> to move
          </span>
          <span className="flex items-center gap-1.5">
            <Keys keys="C" /> to compose
          </span>
          <button
            type="button"
            onClick={showShortcuts}
            className="flex items-center gap-1.5 rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Keys keys="?" /> all shortcuts
          </button>
        </div>
      </EmptyState>
    </div>
  )
}

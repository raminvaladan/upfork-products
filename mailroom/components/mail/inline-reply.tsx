"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import { ChevronDownIcon, ForwardIcon, ReplyAllIcon, ReplyIcon, SendIcon, XIcon, type LucideIcon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Switch } from "@/components/ui/switch"
import { Editor, preloadEditor, type RichTextHandle } from "./editor"
import { attachmentKind, fileSize, fullDate, isEmail } from "./format"
import { useReducedMotionPref } from "./hooks"
import { MailAvatar } from "./mail-avatar"
import { useMail, useMailActions, useMailContext, useMailEvent } from "./mail-context"
import { ActionButton, Keys } from "./parts"
import { RecipientInput } from "./recipient-input"
import { modKey } from "./keys"
import type { Attachment, ReplyMode, Thread } from "./types"
import { useThreadActions } from "./use-thread-actions"

const MODES: Record<ReplyMode, { label: string; icon: LucideIcon }> = {
  reply: { label: "Reply", icon: ReplyIcon },
  replyAll: { label: "Reply all", icon: ReplyAllIcon },
  forward: { label: "Forward", icon: ForwardIcon },
}

/**
 * The reply box under a conversation: a one-line pill that opens into a composer (Reply / Reply all / Forward,
 * formatting, attachments, Mute this thread, Send with ⌘↵). The draft saves itself; Esc folds it and keeps it.
 */
export function InlineReply({ thread }: { thread: Thread }) {
  const people = useMail((s) => s.people)
  const me = useMail((s) => s.me)
  const saved = useMail((s) => s.replyDrafts[thread.id])
  const { reply, setReplyDraft } = useMailActions()
  const { config } = useMailContext()
  const threadActions = useThreadActions()
  const reduce = useReducedMotionPref()

  const [expanded, setExpanded] = React.useState(false)
  const [mode, setMode] = React.useState<ReplyMode>(saved?.mode ?? "reply")
  const [empty, setEmpty] = React.useState(!saved?.html)
  const [forwardTo, setForwardTo] = React.useState<string[]>([])
  const [files, setFiles] = React.useState<Attachment[]>([])
  const [status, setStatus] = React.useState<"idle" | "saving" | "saved">(saved ? "saved" : "idle")
  const editor = React.useRef<RichTextHandle>(null)
  const fileInput = React.useRef<HTMLInputElement>(null)
  const saveTimer = React.useRef<ReturnType<typeof setTimeout>>(undefined)
  const latestHTML = React.useRef(saved?.html ?? "")
  /** What the editor starts with when it opens (it remounts each time the box opens). */
  const [startHTML, setStartHTML] = React.useState(saved?.html ?? "")
  const mounted = React.useRef(true)
  React.useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      clearTimeout(saveTimer.current)
    }
  }, [])

  const last = thread.messages[thread.messages.length - 1]
  const senderId = last.from === me.id ? last.to[0] : last.from
  const sender = people[senderId]
  const others = [...new Set([last.from, ...last.to, ...(last.cc ?? [])])].filter((id) => id !== me.id && id !== senderId)
  const canReplyAll = others.length > 0
  const recipients = mode === "reply" ? [senderId] : mode === "replyAll" ? [senderId, ...others] : []
  const ready = !empty && (mode !== "forward" || (forwardTo.length > 0 && forwardTo.every(isEmail)))

  const expand = (next?: ReplyMode) => {
    if (next) setMode(next === "replyAll" && !canReplyAll ? "reply" : next)
    setExpanded(true)
    if (expanded) requestAnimationFrame(() => editor.current?.focus())
  }

  useMailEvent((event) => {
    if (event.type === "reply") expand(event.mode)
  })

  const persist = (html: string, isEmpty: boolean, m = mode) => {
    latestHTML.current = html
    setEmpty(isEmpty)
    setStatus("saving")
    clearTimeout(saveTimer.current)
    saveTimer.current = setTimeout(() => {
      setReplyDraft(thread.id, isEmpty ? null : { html, mode: m, savedAt: Date.now() })
      if (mounted.current) setStatus(isEmpty ? "idle" : "saved")
    }, 700)
  }

  const send = () => {
    const html = editor.current?.getHTML() ?? ""
    if (!ready || !html) return
    const body = mode === "forward" ? `${html}${forwarded(thread, people, me.id)}` : html
    const sentMode = mode
    const sentFiles = files
    const undo = reply(thread.id, mode, body, { forwardTo, attachments: files })
    config.onReply?.(thread, mode, body)
    clearTimeout(saveTimer.current)
    setReplyDraft(thread.id, null)
    editor.current?.clear()
    setFiles([])
    setForwardTo([])
    setStartHTML("")
    latestHTML.current = ""
    setExpanded(false)
    setStatus("idle")
    toast(mode === "forward" ? "Message forwarded" : "Reply sent", {
      duration: 5000,
      action: {
        label: "Undo",
        onClick: () => {
          undo()
          setReplyDraft(thread.id, { html, mode: sentMode, savedAt: Date.now() })
          if (!mounted.current) return
          latestHTML.current = html
          setStartHTML(html)
          setMode(sentMode)
          setFiles(sentFiles)
          setEmpty(false)
          setExpanded(true)
        },
      },
    })
  }

  const collapse = () => {
    setStartHTML(latestHTML.current)
    setExpanded(false)
  }

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return
    // Copy now: the input is cleared right after, which empties the live FileList.
    const picked = [...list]
    setFiles((current) => [
      ...current,
      ...picked.map((f) => ({
        id: `${f.name}-${f.size}-${f.lastModified}`,
        name: f.name,
        size: f.size,
        kind: attachmentKind(f.name, f.type),
        url: URL.createObjectURL(f),
      })),
    ])
  }

  const ModeIcon = MODES[mode].icon
  const name = sender?.name ?? "the sender"

  return (
    <div className="shrink-0 border-t bg-background px-3 py-3 sm:px-4">
      <AnimatePresence initial={false} mode="popLayout">
        {!expanded ? (
          <motion.div
            key="pill"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.12 }}
            className="flex items-center gap-2"
          >
            <button
              type="button"
              onClick={() => expand()}
              onFocus={preloadEditor}
              onPointerEnter={preloadEditor}
              className="flex h-11 min-w-0 flex-1 items-center gap-3 rounded-xl border bg-background px-4 text-left text-sm text-muted-foreground shadow-xs transition-colors outline-none hover:bg-muted/40 focus-visible:ring-[3px] focus-visible:ring-ring/50 dark:bg-input/20"
            >
              <ModeIcon className="size-4 shrink-0" />
              {saved ? (
                <span className="min-w-0 truncate">
                  <span className="font-medium text-destructive">Draft</span>
                  <span className="text-foreground/80">
                    {" "}
                    · {MODES[saved.mode].label} to {name}
                  </span>
                </span>
              ) : (
                <span className="truncate">{mode === "forward" ? "Forward this conversation…" : `${MODES[mode].label} to ${name}…`}</span>
              )}
              <Keys keys="R" className="ml-auto hidden sm:inline-flex" />
            </button>
            {config.layout === "one" && (
              <>
                {canReplyAll && <ActionButton label="Reply all" icon={ReplyAllIcon} size="icon" onClick={() => expand("replyAll")} />}
                <ActionButton label="Forward" icon={ForwardIcon} size="icon" onClick={() => expand("forward")} />
              </>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="composer"
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.18, ease: [0.2, 0, 0, 1] }}
            className="rounded-xl border bg-background p-3 shadow-sm ring-4 ring-muted/60 dark:bg-input/10"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              if (e.dataTransfer.files.length) {
                e.preventDefault()
                addFiles(e.dataTransfer.files)
              }
            }}
          >
            <div className="flex min-w-0 items-center gap-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="-ml-1 gap-1.5 px-2" aria-label={`${MODES[mode].label}, change`}>
                    <ModeIcon />
                    <span className="hidden @md:inline">{MODES[mode].label}</span>
                    <ChevronDownIcon className="size-3.5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" className="w-44">
                  <DropdownMenuRadioGroup
                    value={mode}
                    onValueChange={(value) => {
                      setMode(value as ReplyMode)
                      persist(latestHTML.current, empty, value as ReplyMode)
                    }}
                  >
                    {(Object.keys(MODES) as ReplyMode[]).map((m) => (
                      <DropdownMenuRadioItem key={m} value={m} disabled={m === "replyAll" && !canReplyAll}>
                        {MODES[m].label}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              {mode === "forward" ? (
                <RecipientInput
                  id={`forward-${thread.id}`}
                  label="To"
                  value={forwardTo}
                  onChange={setForwardTo}
                  placeholder="Recipients"
                  autoFocus
                  className="min-w-0 flex-1"
                />
              ) : (
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <div className="flex shrink-0 -space-x-1.5">
                    {recipients.slice(0, 3).map((id) => (
                      <MailAvatar key={id} person={people[id]} size="xs" className="size-6 ring-2 ring-background" />
                    ))}
                  </div>
                  <span className="min-w-0 truncate text-sm">
                    <span className="text-muted-foreground">to </span>
                    {recipients.map((id) => people[id]?.name ?? id).join(", ")}
                  </span>
                </div>
              )}

              <ActionButton label="Fold reply" keys="Esc" icon={XIcon} size="icon-xs" className="size-7" onClick={collapse} />
            </div>

            <Editor
              ref={editor}
              initialHTML={startHTML}
              placeholder={mode === "forward" ? "Add a note…" : `Reply to ${name}…`}
              ariaLabel={mode === "forward" ? "Forward note" : `Reply to ${name}`}
              toolbar="mini"
              toolbarPosition="bottom"
              autoFocus={mode !== "forward"}
              onChange={(html, isEmpty) => persist(html, isEmpty)}
              onAttach={() => fileInput.current?.click()}
              onSubmit={send}
              onEscape={collapse}
              className="mt-2"
              contentClassName="max-h-[min(40vh,320px)] min-h-[84px] overflow-y-auto px-1 py-1"
              footer={
                <div className="ml-auto flex items-center gap-3">
                  <span aria-live="polite" className="hidden text-xs text-muted-foreground @lg:inline">
                    {status === "saving" ? "Saving…" : status === "saved" ? "Saved" : ""}
                  </span>
                  <div className="flex items-center gap-2">
                    <Switch id={`mute-${thread.id}`} checked={thread.muted} onCheckedChange={() => threadActions.toggleMute(thread.id)} />
                    <label htmlFor={`mute-${thread.id}`} className="text-xs whitespace-nowrap text-muted-foreground">
                      Mute this thread
                    </label>
                  </div>
                  <Button size="sm" onClick={send} disabled={!ready} className="gap-2">
                    <SendIcon />
                    Send
                    <span className="hidden font-mono text-[11px] font-normal opacity-60 @md:inline">{modKey()}↵</span>
                  </Button>
                </div>
              }
            />

            {files.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Attachments">
                {files.map((f) => (
                  <li
                    key={f.id}
                    className="inline-flex h-7 items-center gap-1.5 rounded-full bg-muted pr-1 pl-3 text-xs ring-1 ring-border ring-inset"
                  >
                    <span className="max-w-40 truncate">{f.name}</span>
                    <span className="font-mono text-muted-foreground">{fileSize(f.size)}</span>
                    <button
                      type="button"
                      aria-label={`Remove ${f.name}`}
                      onClick={() => setFiles((list) => list.filter((x) => x.id !== f.id))}
                      className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-foreground/10 hover:text-foreground"
                    >
                      <XIcon className="size-3" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <input
              ref={fileInput}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                addFiles(e.target.files)
                e.target.value = ""
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function forwarded(thread: Thread, people: Record<string, { name: string; email: string }>, meId: string): string {
  const m = thread.messages[thread.messages.length - 1]
  const from = people[m.from]
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  const body =
    m.html ??
    `<p>${esc(m.text)
      .replace(/\n{2,}/g, "</p><p>")
      .replace(/\n/g, "<br>")}</p>`
  return `<p></p><blockquote><p>---------- Forwarded message ----------<br>From: ${esc(
    m.from === meId ? "You" : `${from?.name ?? ""} <${from?.email ?? ""}>`,
  )}<br>Date: ${esc(fullDate(m.date))}<br>Subject: ${esc(thread.subject)}</p>${body}</blockquote>`
}

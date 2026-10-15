"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  BoldIcon,
  CodeIcon,
  FileIcon,
  ItalicIcon,
  ListIcon,
  LockIcon,
  MessageSquareIcon,
  MicIcon,
  PaperclipIcon,
  PencilIcon,
  ReplyIcon,
  SendHorizontalIcon,
  SmileIcon,
  StrikethroughIcon,
  Trash2Icon,
  TypeIcon,
  XIcon,
  CheckIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Kbd } from "@/components/ui/kbd"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import * as A from "./actions"
import { PersonAvatar } from "./avatars"
import { afterSend, simulateUploads } from "./demo"
import { EmojiPicker } from "./emoji-picker"
import { FILE_KIND_LABEL, fileKind, formatBytes, formatDuration, plainText } from "./format"
import { useIsTouch } from "./hooks"
import { LinkPopover } from "./link-popover"
import { chat, clock, newId, useChat } from "./store"
import { activeMarks, replaceRange, toggleList, toggleMark, type Mark } from "./textarea-format"
import type { Attachment, Contact, Conversation } from "./types"
import { toolButton } from "./styles"

export const ACCEPT = "image/*,.pdf,.doc,.docx,.txt,.zip"
const MAX_LINES = 8
const LINE = 24

interface Pending {
  id: string
  file: File
  url: string
  kind: "image" | "file"
  width?: number
  height?: number
}

export interface ComposerHandle {
  addFiles: (files: FileList | File[]) => void
  focus: () => void
}

function readImageSize(url: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const img = new window.Image()
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight })
    img.onerror = () => resolve({ width: 4, height: 3 })
    img.src = url
  })
}

function FormatButton({
  label,
  shortcut,
  active,
  onClick,
  children,
}: {
  label: string
  shortcut?: string
  active?: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <button
            type="button"
            aria-label={label}
            aria-pressed={active}
            onMouseDown={(e) => e.preventDefault()}
            onClick={onClick}
            className={cn(toolButton, active && "bg-muted text-foreground")}
          />
        }
      >
        {children}
      </TooltipTrigger>
      <TooltipContent side="top">
        {label}
        {shortcut && <Kbd className="ml-1">{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  )
}

function MentionList({
  people,
  active,
  onPick,
  onHover,
}: {
  people: Contact[]
  active: number
  onPick: (c: Contact) => void
  onHover: (i: number) => void
}) {
  return (
    <div
      role="listbox"
      aria-label="Mention someone"
      className="absolute bottom-full left-2 z-30 mb-2 w-64 overflow-hidden rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10"
    >
      <div className="px-2 py-1 text-[11px] font-medium text-muted-foreground">Members</div>
      {people.map((p, i) => (
        <button
          key={p.id}
          type="button"
          role="option"
          aria-selected={i === active}
          onMouseDown={(e) => e.preventDefault()}
          onMouseEnter={() => onHover(i)}
          onClick={() => onPick(p)}
          className={cn("flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm", i === active && "bg-accent")}
        >
          <PersonAvatar person={p} size={24} presence={p.presence} presenceTooltip={false} />
          <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
          <span className="truncate text-xs text-muted-foreground">{p.role}</span>
        </button>
      ))}
    </div>
  )
}

export const Composer = React.forwardRef<ComposerHandle, { conversation: Conversation }>(function Composer(
  { conversation },
  ref
) {
  const id = conversation.id
  const me = useChat((s) => s.me)
  const contacts = useChat((s) => s.contacts)
  const mode = useChat((s) => s.mode[id] ?? "reply")
  const replyToId = useChat((s) => s.replyTo[id])
  const editingId = useChat((s) => s.editing[id])
  const composerRequest = useChat((s) => s.composerRequest)
  const messages = useChat((s) => s.messages[id])
  const savedDraft = useChat((s) => s.drafts[id] ?? "")
  const isTouch = useIsTouch()

  const [value, setValue] = React.useState(savedDraft)
  const [pending, setPending] = React.useState<Pending[]>([])
  const [marks, setMarks] = React.useState<Set<Mark | "list">>(new Set())
  const [emojiOpen, setEmojiOpen] = React.useState(false)
  const [linkOpen, setLinkOpen] = React.useState(false)
  const [linkText, setLinkText] = React.useState("")
  const [showFormatting, setShowFormatting] = React.useState(false)
  const [recording, setRecording] = React.useState<number | null>(null)
  const [recordNow, setRecordNow] = React.useState(0)
  const [mention, setMention] = React.useState<{ query: string; start: number; active: number } | null>(null)
  const textareaRef = React.useRef<HTMLTextAreaElement>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const selectionRef = React.useRef<[number, number]>([0, 0])

  const replyTo = replyToId ? messages?.find((m) => m.id === replyToId) : undefined
  const editing = editingId ? messages?.find((m) => m.id === editingId) : undefined
  const isNote = mode === "note"
  const isGroup = conversation.kind === "group"

  // Drafts: saved per conversation while you type, restored when you come back.
  React.useEffect(() => {
    if (!editing) chat.apply((d) => A.setDraft(d, id, value))
  }, [value, id, editing])

  // Entering edit mode loads the message; leaving it restores the draft.
  const [editLoaded, setEditLoaded] = React.useState<string | undefined>(undefined)
  if (editing?.id !== editLoaded) {
    setEditLoaded(editing?.id)
    if (editing) setValue(editing.text)
    else if (editLoaded) setValue(chat.get().drafts[id] ?? "")
  }

  const resize = React.useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${Math.min(el.scrollHeight, MAX_LINES * LINE + 16)}px`
  }, [])
  React.useLayoutEffect(resize, [value, resize])

  const focus = React.useCallback(() => {
    const el = textareaRef.current
    if (!el) return
    el.focus()
    const end = el.value.length
    el.setSelectionRange(end, end)
  }, [])

  const addFiles = React.useCallback(async (list: FileList | File[]) => {
    const files = Array.from(list)
    const next: Pending[] = []
    for (const file of files) {
      const url = URL.createObjectURL(file)
      const isImage = file.type.startsWith("image/")
      const size = isImage ? await readImageSize(url) : undefined
      next.push({ id: newId("att"), file, url, kind: isImage ? "image" : "file", ...size })
    }
    setPending((p) => [...p, ...next].slice(0, 10))
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }, [])

  React.useImperativeHandle(ref, () => ({ addFiles, focus }), [addFiles, focus])

  // Requests from elsewhere: Reply/Edit focus the input, quick replies insert their text, ⌘⇧K opens the link form.
  const lastRequest = React.useRef(composerRequest?.seq)
  React.useEffect(() => {
    if (!composerRequest || composerRequest.seq === lastRequest.current) return
    lastRequest.current = composerRequest.seq
    const el = textareaRef.current
    if (!el) return
    if (composerRequest.insert) {
      el.focus()
      const sep = el.value && !/\s$/.test(el.value) ? " " : ""
      replaceRange(el, el.value.length, el.value.length, sep + composerRequest.insert)
    } else if (composerRequest.link) {
      setLinkText(el.value.slice(el.selectionStart, el.selectionEnd))
      selectionRef.current = [el.selectionStart, el.selectionEnd]
      setLinkOpen(true)
    } else {
      window.requestAnimationFrame(focus)
    }
  }, [composerRequest, focus])

  React.useEffect(() => {
    if (recording === null) return
    const t = window.setInterval(() => setRecordNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [recording])

  const pendingRef = React.useRef(pending)
  React.useEffect(() => {
    pendingRef.current = pending
  }, [pending])
  React.useEffect(
    () => () => {
      // Object URLs of attachments that were never sent.
      for (const p of pendingRef.current) URL.revokeObjectURL(p.url)
    },
    []
  )

  const members = React.useMemo(
    () => conversation.memberIds.filter((m) => m !== "me").map((m) => contacts[m]).filter(Boolean),
    [conversation.memberIds, contacts]
  )
  const mentionPeople = React.useMemo(() => {
    if (!mention) return []
    const q = mention.query.toLowerCase()
    return members.filter((p) => p.name.toLowerCase().includes(q) || p.name.toLowerCase().split(" ").some((w) => w.startsWith(q))).slice(0, 6)
  }, [mention, members])

  const updateMarks = () => {
    const el = textareaRef.current
    if (!el) return
    setMarks(activeMarks(el.value, el.selectionStart, el.selectionEnd))
    if (isGroup) {
      const before = el.value.slice(0, el.selectionStart)
      const match = /(^|\s)@([\p{L}'.-]*(?: [\p{L}'.-]*)?)$/u.exec(before)
      if (match && match[2].length <= 24) {
        const start = el.selectionStart - match[2].length - 1
        setMention((m) => ({ query: match[2], start, active: m && m.start === start ? m.active : 0 }))
      } else setMention(null)
    }
  }

  const pickMention = (c: Contact) => {
    const el = textareaRef.current
    if (!el || !mention) return
    replaceRange(el, mention.start, el.selectionStart, `@${c.name} `)
    setMention(null)
  }

  const text = value.trim()
  const canSend = !!text || pending.length > 0

  const cancelReplyOrEdit = () =>
    chat.ui((s) => ({ replyTo: { ...s.replyTo, [id]: undefined }, editing: { ...s.editing, [id]: undefined } }))

  const send = () => {
    if (!canSend) return
    const now = clock()
    if (editing) {
      if (text) chat.apply((d) => A.editMessage(d, id, editing.id, value.trim(), now))
      cancelReplyOrEdit()
      setValue(chat.get().drafts[id] ?? "")
      return
    }
    const attachments: Attachment[] = pending.map((p) =>
      p.kind === "image"
        ? { id: p.id, kind: "image", name: p.file.name || "Pasted image.png", size: p.file.size, mime: p.file.type, url: p.url, width: p.width, height: p.height }
        : { id: p.id, kind: "file", name: p.file.name, size: p.file.size, mime: p.file.type, url: p.url, progress: 0 }
    )
    const messageId = newId("msg")
    const payload = { id: messageId, text: value.trim(), attachments, replyToId, now }
    if (isNote) {
      chat.apply((d) => A.addNote(d, id, payload))
    } else {
      chat.apply((d) => A.sendMessage(d, id, payload))
      afterSend(id, messageId)
    }
    const sent = chat.get().messages[id]?.find((m) => m.id === messageId)
    if (sent) simulateUploads(id, sent)
    pendingRef.current = []
    setPending([])
    setValue("")
    setMention(null)
    cancelReplyOrEdit()
  }

  const sendVoice = () => {
    if (recording === null) return
    const seconds = Math.max(1, Math.round((Date.now() - recording) / 1000))
    setRecording(null)
    const messageId = newId("msg")
    const voice: Attachment = { id: newId("att"), kind: "voice", name: "Voice message", size: seconds * 16000, duration: seconds }
    const payload = { id: messageId, text: "", attachments: [voice], replyToId, now: Date.now() }
    if (isNote) chat.apply((d) => A.addNote(d, id, payload))
    else {
      chat.apply((d) => A.sendMessage(d, id, payload))
      afterSend(id, messageId)
    }
    cancelReplyOrEdit()
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const el = e.currentTarget
    const mod = e.metaKey || e.ctrlKey
    if (mention && mentionPeople.length) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        const d = e.key === "ArrowDown" ? 1 : -1
        setMention({ ...mention, active: (mention.active + d + mentionPeople.length) % mentionPeople.length })
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault()
        pickMention(mentionPeople[mention.active] ?? mentionPeople[0])
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        e.stopPropagation()
        setMention(null)
        return
      }
    }
    if (mod && !e.shiftKey && (e.key === "b" || e.key === "B")) {
      e.preventDefault()
      toggleMark(el, "bold")
      return
    }
    if (mod && !e.shiftKey && (e.key === "i" || e.key === "I")) {
      e.preventDefault()
      toggleMark(el, "italic")
      return
    }
    if (mod && e.shiftKey && (e.key === "k" || e.key === "K")) {
      e.preventDefault()
      setLinkText(el.value.slice(el.selectionStart, el.selectionEnd))
      selectionRef.current = [el.selectionStart, el.selectionEnd]
      setLinkOpen(true)
      return
    }
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && !(isTouch && !mod)) {
      e.preventDefault()
      send()
      return
    }
    if (e.key === "ArrowUp" && !el.value && !editing && !pending.length) {
      const mine = [...(messages ?? [])].reverse().find((m) => m.senderId === "me" && m.kind === "text" && !m.deleted && m.text)
      if (mine) {
        e.preventDefault()
        chat.ui((s) => ({ editing: { ...s.editing, [id]: mine.id }, replyTo: { ...s.replyTo, [id]: undefined } }))
      }
      return
    }
    if (e.key === "Escape" && (replyTo || editing)) {
      e.preventDefault()
      e.stopPropagation()
      cancelReplyOrEdit()
      if (editing) setValue(chat.get().drafts[id] ?? "")
      return
    }
    if (e.key === "Tab" && !e.shiftKey && !el.value && !editing && conversation.quickReplies.length) {
      e.preventDefault()
      replaceRange(el, 0, 0, conversation.quickReplies[0])
    }
  }

  const onPaste = (e: React.ClipboardEvent) => {
    const files = Array.from(e.clipboardData.files)
    if (files.length) {
      e.preventDefault()
      void addFiles(files)
    }
  }

  const setMode = (m: "reply" | "note") => {
    chat.ui((s) => ({ mode: { ...s.mode, [id]: m } }))
    window.requestAnimationFrame(() => textareaRef.current?.focus())
  }

  const applyMark = (mark: Mark) => {
    const el = textareaRef.current
    if (!el) return
    toggleMark(el, mark)
    updateMarks()
  }

  const insertLink = (markdown: string) => {
    const el = textareaRef.current
    if (!el) return
    const [s, e] = selectionRef.current
    replaceRange(el, s, e, markdown)
  }

  const recordSeconds = recording === null ? 0 : Math.max(0, (recordNow - recording) / 1000)
  const replySender = replyTo ? (replyTo.senderId === "me" ? me : contacts[replyTo.senderId]) : undefined

  const formatting = (
    <>
      <FormatButton label="Bold" shortcut="Ctrl B" active={marks.has("bold")} onClick={() => applyMark("bold")}>
        <BoldIcon />
      </FormatButton>
      <FormatButton label="Italic" shortcut="Ctrl I" active={marks.has("italic")} onClick={() => applyMark("italic")}>
        <ItalicIcon />
      </FormatButton>
      <FormatButton label="Strikethrough" active={marks.has("strike")} onClick={() => applyMark("strike")}>
        <StrikethroughIcon />
      </FormatButton>
      <FormatButton label="Code" active={marks.has("code")} onClick={() => applyMark("code")}>
        <CodeIcon />
      </FormatButton>
      <LinkPopover
        open={linkOpen}
        onOpenChange={(o) => {
          if (o) {
            const el = textareaRef.current
            if (el) {
              selectionRef.current = [el.selectionStart, el.selectionEnd]
              setLinkText(el.value.slice(el.selectionStart, el.selectionEnd))
            }
          }
          setLinkOpen(o)
          if (!o) window.requestAnimationFrame(() => textareaRef.current?.focus())
        }}
        initialText={linkText}
        onInsert={insertLink}
      />
      <FormatButton
        label="Bulleted list"
        active={marks.has("list")}
        onClick={() => {
          const el = textareaRef.current
          if (!el) return
          toggleList(el)
          updateMarks()
        }}
      >
        <ListIcon />
      </FormatButton>
    </>
  )

  return (
    <div className="shrink-0 px-3 pb-3 sm:px-4 sm:pb-4">
      <div
        className={cn(
          "@container/composer relative rounded-xl border bg-background transition-[border-color,box-shadow,background-color] duration-150",
          "focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/25",
          isNote && "border-dashed border-foreground/35 bg-muted/40 focus-within:border-foreground/50"
        )}
      >
        {/* Reply / Internal note */}
        <div className="flex h-10 items-center gap-1 border-b border-inherit px-2" role="tablist" aria-label="Message type">
          {(
            [
              { value: "reply", label: "Reply", icon: MessageSquareIcon },
              { value: "note", label: "Internal note", icon: LockIcon },
            ] as const
          ).map((t) => (
            <button
              key={t.value}
              type="button"
              role="tab"
              aria-selected={mode === t.value}
              onClick={() => setMode(t.value)}
              className={cn(
                "relative inline-flex h-10 items-center gap-1.5 px-2 text-[13px] font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:text-foreground",
                "after:absolute after:inset-x-2 after:bottom-[-1px] after:h-0.5 after:rounded-full after:bg-foreground after:opacity-0 after:transition-opacity",
                mode === t.value && "text-foreground after:opacity-100"
              )}
            >
              <t.icon aria-hidden className="size-3.5" />
              {t.label}
            </button>
          ))}
          <AnimatePresence initial={false}>
            {isNote && (
              <motion.span
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="ml-auto flex items-center gap-1.5 pr-1 text-xs text-muted-foreground"
              >
                <LockIcon aria-hidden className="size-3" />
                <span className="sm:hidden">Team only</span>
                <span className="max-sm:hidden">Only your team can see notes</span>
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Reply / edit bar */}
        <AnimatePresence initial={false}>
          {(replyTo || editing) && (
            <motion.div
              key={editing ? `edit-${editing.id}` : `reply-${replyTo?.id}`}
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-3 pt-2.5">
                {editing ? (
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                    <PencilIcon className="size-3.5" />
                  </span>
                ) : replySender ? (
                  <PersonAvatar person={replySender} size={28} presenceTooltip={false} />
                ) : (
                  <ReplyIcon className="size-4 text-muted-foreground" />
                )}
                <div className="min-w-0 flex-1 border-l-2 border-foreground/40 pl-2.5">
                  <div className="text-xs font-semibold">
                    {editing ? "Editing message" : <>Replying to {replyTo?.senderId === "me" ? "yourself" : replySender?.name}</>}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {plainText((editing ?? replyTo)?.text ?? "") ||
                      ((editing ?? replyTo)?.attachments?.[0]?.kind === "image" ? "Photo" : (editing ?? replyTo)?.attachments?.[0]?.name)}
                  </div>
                </div>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <button
                        type="button"
                        aria-label={editing ? "Cancel editing" : "Cancel reply"}
                        onClick={() => {
                          cancelReplyOrEdit()
                          if (editing) setValue(chat.get().drafts[id] ?? "")
                          textareaRef.current?.focus()
                        }}
                        className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-10"
                      />
                    }
                  >
                    <XIcon className="size-4" />
                  </TooltipTrigger>
                  <TooltipContent side="top">
                    Cancel <Kbd className="ml-1">Esc</Kbd>
                  </TooltipContent>
                </Tooltip>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Attachments waiting to be sent */}
        {pending.length > 0 && (
          <div className="parley-no-scrollbar flex gap-2 overflow-x-auto px-3 pt-3" aria-label="Attachments">
            {pending.map((p) => {
              const kind = fileKind({ name: p.file.name, mime: p.file.type, kind: p.kind })
              return (
                <div key={p.id} className="group/chip relative flex h-14 max-w-56 shrink-0 items-center gap-2.5 rounded-lg border bg-card py-1.5 pr-8 pl-1.5">
                  {p.kind === "image" ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.url} alt="" className="size-11 rounded-md object-cover ring-1 ring-border" />
                  ) : (
                    <span className="flex size-11 flex-col items-center justify-center rounded-md bg-muted text-muted-foreground">
                      <FileIcon className="size-4" />
                      <span className="mt-0.5 font-mono text-[8.5px] font-semibold">{FILE_KIND_LABEL[kind]}</span>
                    </span>
                  )}
                  <span className="min-w-0">
                    <span className="block truncate text-xs font-medium" title={p.file.name}>
                      {p.file.name || "Pasted image"}
                    </span>
                    <span className="block font-mono text-[11px] text-muted-foreground tabular-nums">{formatBytes(p.file.size)}</span>
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${p.file.name || "attachment"}`}
                    onClick={() => {
                      URL.revokeObjectURL(p.url)
                      setPending((list) => list.filter((x) => x.id !== p.id))
                    }}
                    className="absolute top-1 right-1 inline-flex size-6 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </div>
              )
            })}
          </div>
        )}

        {/* Small screens: formatting opens in its own row */}
        {showFormatting && (
          <div className="flex items-center gap-0.5 px-2 pt-2 sm:hidden" role="toolbar" aria-label="Formatting">
            {formatting}
          </div>
        )}

        <div className="relative">
          {mention && mentionPeople.length > 0 && (
            <MentionList
              people={mentionPeople}
              active={Math.min(mention.active, mentionPeople.length - 1)}
              onPick={pickMention}
              onHover={(i) => setMention({ ...mention, active: i })}
            />
          )}
          {recording !== null ? (
            <div className="flex h-[52px] items-center gap-3 px-4" role="status" aria-live="polite">
              <span className="parley-recording size-2.5 rounded-full bg-destructive" aria-hidden />
              <span className="text-sm font-medium">Recording</span>
              <span className="font-mono text-sm text-muted-foreground tabular-nums">{formatDuration(recordSeconds)}</span>
              <span aria-hidden className="flex h-6 flex-1 items-center gap-[3px] overflow-hidden text-muted-foreground">
                {Array.from({ length: 28 }, (_, i) => (
                  <span key={i} className="parley-voice-bar h-full w-[3px] rounded-full bg-current/50" style={{ animationDelay: `${(i % 7) * 0.11}s` }} />
                ))}
              </span>
            </div>
          ) : (
            <textarea
              ref={textareaRef}
              value={value}
              rows={1}
              onChange={(e) => {
                setValue(e.target.value)
                window.requestAnimationFrame(updateMarks)
              }}
              onSelect={updateMarks}
              onKeyDown={onKeyDown}
              onPaste={onPaste}
              onBlur={() => window.setTimeout(() => setMention(null), 120)}
              placeholder={isNote ? "Write an internal note..." : editing ? "Edit your message..." : "Type your message..."}
              aria-label={isNote ? "Internal note" : "Message"}
              enterKeyHint={isTouch ? "enter" : "send"}
              className="block max-h-[208px] min-h-[52px] w-full resize-none bg-transparent px-4 py-3.5 text-sm leading-6 outline-none placeholder:text-muted-foreground"
              style={{ height: LINE + 28 }}
            />
          )}
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-0.5 px-2 pb-2">
          {recording !== null ? (
            <>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setRecording(null)}
                className="text-muted-foreground hover:text-foreground"
              >
                <Trash2Icon />
                Cancel
              </Button>
              <Button type="button" size="sm" className="ml-auto" onClick={sendVoice}>
                <SendHorizontalIcon />
                {isNote ? "Add note" : "Send voice note"}
              </Button>
            </>
          ) : (
            <>
              <div className="flex items-center gap-0.5 max-sm:hidden" role="toolbar" aria-label="Formatting">
                {formatting}
              </div>
              <span className="sm:hidden">
                <FormatButton label="Formatting" active={showFormatting} onClick={() => setShowFormatting((v) => !v)}>
                  <TypeIcon />
                </FormatButton>
              </span>
              <span aria-hidden className="mx-1 h-5 w-px bg-border max-sm:hidden" />
              <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
                <Tooltip>
                  <TooltipTrigger
                    render={
                      <PopoverTrigger
                        aria-label="Insert emoji"
                        onMouseDown={() => {
                          const el = textareaRef.current
                          if (el) selectionRef.current = [el.selectionStart, el.selectionEnd]
                        }}
                        className={toolButton}
                      />
                    }
                  >
                    <SmileIcon />
                  </TooltipTrigger>
                  <TooltipContent side="top">Insert emoji</TooltipContent>
                </Tooltip>
                <PopoverContent side="top" align="start" className="w-auto overflow-hidden rounded-xl p-0">
                  <EmojiPicker
                    autoFocus={!isTouch}
                    onPick={(emoji) => {
                      const el = textareaRef.current
                      if (!el) return
                      const [s, e] = selectionRef.current
                      replaceRange(el, s, e, emoji)
                      selectionRef.current = [s + emoji.length, s + emoji.length]
                    }}
                  />
                </PopoverContent>
              </Popover>
              <FormatButton label="Attach file" onClick={() => fileRef.current?.click()}>
                <PaperclipIcon />
              </FormatButton>
              <input
                ref={fileRef}
                type="file"
                multiple
                accept={ACCEPT}
                className="sr-only"
                tabIndex={-1}
                aria-hidden
                onChange={(e) => {
                  if (e.target.files?.length) void addFiles(e.target.files)
                  e.target.value = ""
                }}
              />
              <FormatButton
                label="Record a voice note"
                onClick={() => {
                  setRecordNow(Date.now())
                  setRecording(Date.now())
                }}
              >
                <MicIcon />
              </FormatButton>
              <div className="ml-auto flex items-center gap-2">
                <span className="hidden text-[11px] whitespace-nowrap text-muted-foreground @[640px]/composer:inline">
                  <Kbd>Enter</Kbd> to send · <Kbd>Shift</Kbd> + <Kbd>Enter</Kbd> new line
                </span>
                <Button
                  type="button"
                  onClick={send}
                  disabled={!canSend}
                  aria-label={editing ? "Save changes" : isNote ? "Add note" : "Send message"}
                  className={cn("h-8 gap-1.5 px-3 pointer-coarse:h-10", !isNote && !editing && "max-sm:w-10 max-sm:px-0")}
                >
                  {editing ? <CheckIcon /> : isNote ? <LockIcon /> : <SendHorizontalIcon />}
                  <span className={cn(!isNote && !editing && "max-sm:sr-only")}>{editing ? "Save" : isNote ? "Add note" : "Send"}</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
})

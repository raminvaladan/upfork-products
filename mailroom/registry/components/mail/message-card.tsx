"use client"

import * as React from "react"
import { AnimatePresence, motion } from "motion/react"
import {
  ChevronsDownUpIcon,
  CopyIcon,
  DownloadIcon,
  FileArchiveIcon,
  FileIcon,
  FileSpreadsheetIcon,
  FileTextIcon,
  ForwardIcon,
  ImageIcon,
  MoreHorizontalIcon,
  PresentationIcon,
  ReplyAllIcon,
  ReplyIcon,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { fileSize, fullDate, messageDate, snippet } from "./format"
import { useReducedMotionPref } from "./hooks"
import { MailAvatar } from "./mail-avatar"
import { useMail, useMailContext } from "./mail-context"
import { ActionButton, EDITOR_CLASSES } from "./parts"
import { SenderCard } from "./sender-card"
import { copyText } from "./thread-utils"
import type { Attachment, AttachmentKind, Message } from "./types"

/** One message in a conversation: open (header, body, attachments) or folded to a single line. */
export function MessageCard({ message, open, onToggle, now }: { message: Message; open: boolean; onToggle: () => void; now: Date }) {
  const people = useMail((s) => s.people)
  const me = useMail((s) => s.me)
  const { emit, config } = useMailContext()
  const phone = config.layout === "one"
  const reduce = useReducedMotionPref()
  const sender = people[message.from]
  const mine = message.from === me.id
  const name = mine ? "You" : (sender?.name ?? "Unknown sender")
  const recipients = [...message.to, ...(message.cc ?? [])].map((id) => (id === me.id ? "me" : (people[id]?.name ?? id)))

  return (
    <article
      aria-label={`Message from ${name}, ${messageDate(message.date, now)}`}
      className={cn(
        "group/message rounded-xl border transition-colors duration-150",
        mine ? "bg-muted/40" : "bg-card",
        !open && "hover:bg-muted/50",
      )}
    >
      {open ? (
        <header
          className="flex items-start gap-3 px-4 pt-4 sm:px-5"
          // Clicking the header (outside its buttons) folds the message; the menu's Collapse does it from the keyboard.
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("button, a, [role=menu]")) onToggle()
          }}
        >
          <SenderCard person={sender}>
            <button
              type="button"
              aria-label={`About ${name}`}
              data-hit={40}
              className="relative shrink-0 rounded-full outline-none after:absolute after:-inset-0.5 after:content-[''] focus-visible:ring-2 focus-visible:ring-ring"
            >
              <MailAvatar person={sender} size="md" />
            </button>
          </SenderCard>
          <div className="min-w-0 flex-1 leading-tight">
            <div className="flex min-w-0 items-baseline gap-2">
              {phone ? (
                <span className="max-w-full shrink-0 truncate text-sm font-semibold">{name}</span>
              ) : (
                <SenderCard person={sender}>
                  <button
                    type="button"
                    className="-my-0.5 flex h-6 max-w-full shrink-0 items-center truncate rounded-sm text-sm font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {name}
                  </button>
                </SenderCard>
              )}
              <span className="hidden min-w-0 truncate text-xs text-muted-foreground @2xl:inline">{sender?.email}</span>
            </div>
            <span className="mt-1 block max-w-full truncate text-xs text-muted-foreground">to {recipients.join(", ")}</span>
          </div>
          {/* The date, which gives way to Reply, Forward and ⋮ on hover or focus. */}
          <div className="relative flex h-7 shrink-0 items-center">
            <Tooltip>
              <TooltipTrigger asChild>
                <time
                  dateTime={message.date}
                  className="font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums transition-opacity duration-150 group-hover/message:opacity-0 group-has-[[data-message-actions]:focus-visible]/message:opacity-0"
                >
                  {messageDate(message.date, now)}
                </time>
              </TooltipTrigger>
              <TooltipContent>{fullDate(message.date)}</TooltipContent>
            </Tooltip>
            <div
              data-message-actions
              className="pointer-events-none absolute inset-y-0 right-0 flex items-center gap-0.5 opacity-0 transition-opacity duration-150 group-hover/message:pointer-events-auto group-hover/message:opacity-100 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100 has-[[data-state=open]]:pointer-events-auto has-[[data-state=open]]:opacity-100"
            >
              <ActionButton
                label="Reply"
                icon={ReplyIcon}
                size="icon-xs"
                className="size-7"
                onClick={() => emit({ type: "reply", mode: "reply" })}
              />
              <ActionButton
                label="Forward"
                icon={ForwardIcon}
                size="icon-xs"
                className="size-7"
                onClick={() => emit({ type: "reply", mode: "forward" })}
              />
              <MessageMenu message={message} onCollapse={onToggle} />
            </div>
          </div>
        </header>
      ) : (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={false}
          className="flex w-full min-w-0 items-center gap-3 rounded-xl px-4 py-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring sm:px-5"
        >
          <MailAvatar person={sender} size="sm" />
          <span className="w-28 shrink-0 truncate text-sm font-medium sm:w-36">{name}</span>
          <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{snippet(message.text)}</span>
          <time dateTime={message.date} className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
            {messageDate(message.date, now)}
          </time>
        </button>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            key="body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: reduce ? 0 : 0.2, ease: [0.2, 0, 0, 1] }}
            className="overflow-hidden"
          >
            <div className="px-4 pt-3 pb-5 sm:px-5 sm:pl-[68px]">
              <MessageBody message={message} />
              {message.attachments?.length ? <Attachments files={message.attachments} /> : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  )
}

function MessageMenu({ message, onCollapse }: { message: Message; onCollapse: () => void }) {
  const { emit } = useMailContext()
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-xs"
              aria-label="Message actions"
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <MoreHorizontalIcon />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Message actions</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onSelect={() => emit({ type: "reply", mode: "reply" })}>
          <ReplyIcon />
          Reply
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => emit({ type: "reply", mode: "replyAll" })}>
          <ReplyAllIcon />
          Reply all
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => emit({ type: "reply", mode: "forward" })}>
          <ForwardIcon />
          Forward
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void copyText(message.text, "Message text copied")}>
          <CopyIcon />
          Copy text
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onCollapse}>
          <ChevronsDownUpIcon />
          Collapse
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/* ── Body ───────────────────────────────────────────────────────────────────────────────────────────────────── */

type Block =
  | { kind: "p"; lines: string[] }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[]; start: number }
  | { kind: "quote"; lines: string[] }

/** Plain text into paragraphs (line breaks kept), lists and quoted text. */
export function parseBody(text: string): Block[] {
  const blocks: Block[] = []
  const last = () => blocks[blocks.length - 1]
  let broken = true
  for (const raw of text.split("\n")) {
    const line = raw.trimEnd()
    if (!line.trim()) {
      broken = true
      continue
    }
    const quote = /^\s*>\s?(.*)$/.exec(line)
    const bullet = /^\s*[-•*]\s+(.*)$/.exec(line)
    const numbered = /^\s*(\d+)[.)]\s+(.*)$/.exec(line)
    const prev = last()
    if (quote) {
      if (prev?.kind === "quote") prev.lines.push(quote[1])
      else blocks.push({ kind: "quote", lines: [quote[1]] })
    } else if (bullet) {
      if (prev?.kind === "ul" && !broken) prev.items.push(bullet[1])
      else blocks.push({ kind: "ul", items: [bullet[1]] })
    } else if (numbered) {
      if (prev?.kind === "ol" && !broken) prev.items.push(numbered[2])
      else blocks.push({ kind: "ol", items: [numbered[2]], start: Number(numbered[1]) })
    } else if (prev?.kind === "p" && !broken) prev.lines.push(line)
    else blocks.push({ kind: "p", lines: [line] })
    broken = false
  }
  return blocks
}

function MessageBody({ message }: { message: Message }) {
  if (message.html)
    return (
      <div
        className={cn(EDITOR_CLASSES, "max-w-[68ch] text-[15px] leading-7 text-pretty break-words text-foreground/90 [&_p+p]:mt-3")}
        dangerouslySetInnerHTML={{ __html: message.html }}
      />
    )

  return (
    <div className="max-w-[68ch] text-[15px] leading-7 text-pretty break-words text-foreground/90">
      {parseBody(message.text).map((block, i) => {
        if (block.kind === "p")
          return (
            <p key={i} className="mt-3 first:mt-0">
              {block.lines.map((line, j) => (
                <React.Fragment key={j}>
                  {j > 0 && <br />}
                  {line}
                </React.Fragment>
              ))}
            </p>
          )
        if (block.kind === "ul")
          return (
            <ul key={i} className="mt-3 list-disc space-y-1 pl-5 marker:text-muted-foreground first:mt-0">
              {block.items.map((item, j) => (
                <li key={j}>{item}</li>
              ))}
            </ul>
          )
        if (block.kind === "ol")
          return (
            <ol
              key={i}
              start={block.start}
              className="mt-3 list-decimal space-y-1 pl-5 marker:font-mono marker:text-xs marker:text-muted-foreground first:mt-0"
            >
              {block.items.map((item, j) => (
                <li key={j} className="pl-1">
                  {item}
                </li>
              ))}
            </ol>
          )
        return <QuotedText key={i} lines={block.lines} />
      })}
    </div>
  )
}

function QuotedText({ lines }: { lines: string[] }) {
  const [shown, setShown] = React.useState(false)
  const id = React.useId()
  return (
    <div className="mt-3">
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            aria-expanded={shown}
            aria-controls={id}
            aria-label={shown ? "Hide quoted text" : "Show quoted text"}
            data-hit
            onClick={() => setShown((s) => !s)}
            className="inline-flex h-4 items-center rounded-full bg-muted px-2 text-xs leading-none tracking-[0.2em] text-muted-foreground ring-1 ring-border outline-none ring-inset hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            •••
          </button>
        </TooltipTrigger>
        <TooltipContent>{shown ? "Hide quoted text" : "Show quoted text"}</TooltipContent>
      </Tooltip>
      {shown && (
        <blockquote id={id} className="mt-2 border-l-2 pl-3 text-muted-foreground">
          {lines.map((line, j) => (
            <React.Fragment key={j}>
              {j > 0 && <br />}
              {line}
            </React.Fragment>
          ))}
        </blockquote>
      )}
    </div>
  )
}

/* ── Attachments ────────────────────────────────────────────────────────────────────────────────────────────── */

const FILE_ICONS: Record<AttachmentKind, LucideIcon> = {
  pdf: FileTextIcon,
  image: ImageIcon,
  doc: FileTextIcon,
  sheet: FileSpreadsheetIcon,
  slides: PresentationIcon,
  archive: FileArchiveIcon,
  other: FileIcon,
}

const KIND_NAMES: Record<AttachmentKind, string> = {
  pdf: "PDF",
  image: "Image",
  doc: "Document",
  sheet: "Spreadsheet",
  slides: "Slides",
  archive: "Archive",
  other: "File",
}

function Attachments({ files }: { files: Attachment[] }) {
  return (
    <div className="mt-5">
      <div className="mb-2 text-xs font-medium text-muted-foreground">
        {files.length} {files.length === 1 ? "attachment" : "attachments"}
      </div>
      <ul className="grid gap-2 sm:grid-cols-[repeat(auto-fill,minmax(14rem,1fr))]">
        {files.map((file) => (
          <li key={file.id}>
            <FileCard file={file} />
          </li>
        ))}
      </ul>
    </div>
  )
}

export function FileCard({ file }: { file: Attachment }) {
  const Icon = FILE_ICONS[file.kind]
  return (
    <div className="group/file relative flex h-14 items-center gap-3 rounded-lg border bg-background p-2 pr-3 transition-colors hover:bg-muted/40">
      <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted ring-1 ring-border ring-inset">
        {file.kind === "image" && file.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={file.url} alt="" width={40} height={40} loading="lazy" className="size-full object-cover" />
        ) : (
          <Icon className="size-[18px] text-muted-foreground" strokeWidth={1.75} />
        )}
      </span>
      <span className="min-w-0 flex-1 pr-7">
        <span className="block truncate text-sm font-medium">{file.name}</span>
        <span className="block font-mono text-xs text-muted-foreground tabular-nums">
          {KIND_NAMES[file.kind]} · {fileSize(file.size)}
        </span>
      </span>
      {file.url ? (
        <Tooltip>
          <TooltipTrigger asChild>
            <a
              href={file.url}
              download={file.name}
              aria-label={`Download ${file.name}`}
              className="absolute right-2 flex size-8 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity duration-150 outline-none group-hover/file:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring [@media(pointer:coarse)]:opacity-100"
            >
              <DownloadIcon className="size-4" />
            </a>
          </TooltipTrigger>
          <TooltipContent>Download</TooltipContent>
        </Tooltip>
      ) : null}
    </div>
  )
}

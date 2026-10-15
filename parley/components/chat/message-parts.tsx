"use client"

import * as React from "react"
import Image from "next/image"
import { AnimatePresence, motion } from "motion/react"
import { DownloadIcon, FileArchiveIcon, FileIcon, FileImageIcon, FileSpreadsheetIcon, FileTextIcon, PauseIcon, PlayIcon } from "lucide-react"
import { toast } from "sonner"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { FILE_KIND_LABEL, fileKind, formatBytes, formatDuration, plainText } from "./format"
import { chat } from "./store"
import type { Attachment, Contact, LinkPreview, Message, Reaction } from "./types"

/* ───────────────────────── Reactions ───────────────────────── */

function names(ids: string[], contacts: Record<string, Contact>) {
  const list = ids.map((id) => (id === "me" ? "You" : contacts[id]?.name ?? "Someone"))
  if (list.length <= 1) return list.join("")
  return `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`
}

export function Reactions({
  reactions,
  contacts,
  align,
  onToggle,
}: {
  reactions: Reaction[]
  contacts: Record<string, Contact>
  align: "start" | "end"
  onToggle: (emoji: string) => void
}) {
  if (!reactions.length) return null
  return (
    <div className={cn("mt-1 flex flex-wrap gap-1", align === "end" ? "justify-end" : "justify-start")}>
      <AnimatePresence initial={false}>
        {reactions.map((r) => {
          const mine = r.userIds.includes("me")
          return (
            <motion.span
              key={r.emoji}
              layout="position"
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ duration: 0.16, ease: "easeOut" }}
            >
              <Tooltip>
                <TooltipTrigger
                  render={
                    <button
                      type="button"
                      aria-pressed={mine}
                      aria-label={`${r.emoji} ${r.userIds.length}: ${names(r.userIds, contacts)}. ${mine ? "Remove your reaction" : "React with " + r.emoji}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        onToggle(r.emoji)
                      }}
                      onDoubleClick={(e) => e.stopPropagation()}
                      className={cn(
                        "inline-flex h-6 items-center gap-1 rounded-full border px-1.5 text-[13px] leading-none transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:h-8 pointer-coarse:px-2",
                        mine ? "border-primary bg-primary/10" : "border-border bg-background hover:bg-muted"
                      )}
                    />
                  }
                >
                  <span>{r.emoji}</span>
                  <span className="font-mono text-[11px] font-medium tabular-nums">{r.userIds.length}</span>
                </TooltipTrigger>
                <TooltipContent side="top" className="max-w-56">
                  {names(r.userIds, contacts)} reacted with {r.emoji}
                </TooltipContent>
              </Tooltip>
            </motion.span>
          )
        })}
      </AnimatePresence>
    </div>
  )
}

/* ───────────────────────── Reply quote ───────────────────────── */

export function ReplyQuote({
  original,
  senderName,
  onJump,
}: {
  original: Message | undefined
  senderName: string
  onJump: () => void
}) {
  const text = !original
    ? "Original message is no longer available"
    : original.deleted
      ? "This message was deleted"
      : plainText(original.text) || (original.attachments?.[0]?.kind === "image" ? "Photo" : original.attachments?.[0]?.name ?? "Attachment")
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        if (original) onJump()
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      aria-label={`Replying to ${senderName}: ${text}. Jump to the message`}
      className="mt-0.5 mb-1 block w-full min-w-40 rounded-md border-l-2 border-current/40 bg-current/[0.06] py-1 pr-2.5 pl-2 text-left transition-colors outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-current/50"
    >
      <span className="block text-xs leading-4 font-semibold">{senderName}</span>
      <span className="line-clamp-2 block text-xs leading-4 opacity-80">{text}</span>
    </button>
  )
}

/* ───────────────────────── Images ───────────────────────── */

function GridImage({
  a,
  className,
  sizes,
  onOpen,
  overlay,
}: {
  a: Attachment
  className?: string
  sizes: string
  onOpen: () => void
  overlay?: React.ReactNode
}) {
  const local = !!a.url && a.url.startsWith("/")
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation()
        onOpen()
      }}
      onDoubleClick={(e) => e.stopPropagation()}
      aria-label={`Open image ${a.caption ?? a.name}`}
      className={cn("group/img relative block overflow-hidden bg-current/10 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset", className)}
    >
      {a.url && (
        <Image
          src={a.url}
          alt={a.caption ?? a.name}
          fill
          sizes={sizes}
          unoptimized={!local}
          placeholder={a.blurDataURL ? "blur" : "empty"}
          blurDataURL={a.blurDataURL}
          draggable={false}
          className="object-cover transition-transform duration-300 ease-out group-hover/img:scale-[1.02] motion-reduce:transition-none"
        />
      )}
      {overlay}
    </button>
  )
}

/** 1–4 images in a grid (more show "+N" on the fourth); a click opens the lightbox. */
export function AttachmentGrid({
  images,
  message,
  className,
}: {
  images: Attachment[]
  message: Message
  className?: string
}) {
  const open = (index: number) =>
    chat.ui({ lightbox: { images, index, senderId: message.senderId, at: message.createdAt } })
  if (images.length === 1) return <SingleImage a={images[0]} message={message} className={className} />
  const shown = images.slice(0, 4)
  const more = images.length - 4
  return (
    <div
      className={cn(
        "grid w-[320px] max-w-full gap-1 overflow-hidden",
        shown.length === 2 ? "aspect-[2/1] grid-cols-2" : "aspect-square grid-cols-2 grid-rows-2",
        className
      )}
    >
      {shown.map((a, i) => (
        <GridImage
          key={a.id}
          a={a}
          sizes="160px"
          onOpen={() => open(i)}
          className={cn("size-full", shown.length === 3 && i === 0 && "row-span-2")}
          overlay={
            i === 3 && more > 0 ? (
              <span className="absolute inset-0 flex items-center justify-center bg-foreground/50 font-mono text-lg font-semibold text-background">
                +{more}
              </span>
            ) : undefined
          }
        />
      ))}
    </div>
  )
}

/** A single image keeps its own proportions (clamped), rounded with the bubble. */
export function SingleImage({ a, message, className }: { a: Attachment; message: Message; className?: string }) {
  const ratio = a.width && a.height ? Math.max(0.75, Math.min(a.width / a.height, 1.8)) : 4 / 3
  const width = Math.round(Math.min(360, 300 * Math.sqrt(ratio)))
  return (
    <div className={cn("relative overflow-hidden", className)} style={{ width, maxWidth: "100%", aspectRatio: String(ratio) }}>
      <GridImage
        a={a}
        sizes={`${width}px`}
        onOpen={() => chat.ui({ lightbox: { images: [a], index: 0, senderId: message.senderId, at: message.createdAt } })}
        className="absolute inset-0 size-full"
      />
    </div>
  )
}

/* ───────────────────────── Files ───────────────────────── */

const KIND_ICON = {
  pdf: FileTextIcon,
  doc: FileTextIcon,
  sheet: FileSpreadsheetIcon,
  zip: FileArchiveIcon,
  img: FileImageIcon,
  txt: FileTextIcon,
  audio: FileIcon,
  file: FileIcon,
}

export function downloadAttachment(a: Attachment) {
  if (a.url && a.url !== "#") {
    const link = document.createElement("a")
    link.href = a.url
    link.download = a.name
    link.rel = "noopener"
    link.click()
    return
  }
  toast(`${a.name}`, { description: "Demo attachment: connect your file storage to download it." })
}

export function FileCard({ a, className }: { a: Attachment; className?: string }) {
  const kind = fileKind(a)
  const Icon = KIND_ICON[kind]
  const uploading = a.progress !== undefined
  return (
    <div
      className={cn(
        "flex w-80 max-w-full items-center gap-3 rounded-xl bg-current/[0.06] p-2.5 ring-1 ring-current/10",
        className
      )}
    >
      <span className="relative flex h-10 w-9 shrink-0 flex-col items-center justify-center rounded-md bg-current/10">
        <Icon aria-hidden className="size-4 opacity-80" />
        <span className="mt-0.5 font-mono text-[8.5px] leading-none font-semibold tracking-wide">{FILE_KIND_LABEL[kind]}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="line-clamp-2 block text-[13px] leading-5 font-medium [overflow-wrap:anywhere]" title={a.name}>
          {a.name}
        </span>
        {uploading ? (
          <span className="mt-1 block">
            <span
              role="progressbar"
              aria-label={`Uploading ${a.name}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round((a.progress ?? 0) * 100)}
              className="block h-1 overflow-hidden rounded-full bg-current/15"
            >
              <span
                className="block h-full rounded-full bg-current transition-[width] duration-150 ease-out"
                style={{ width: `${Math.round((a.progress ?? 0) * 100)}%` }}
              />
            </span>
            <span className="mt-0.5 block font-mono text-[11px] tabular-nums opacity-70">
              {formatBytes(Math.round(a.size * (a.progress ?? 0)))} of {formatBytes(a.size)}
            </span>
          </span>
        ) : (
          <span className="block font-mono text-[11px] leading-4 tabular-nums opacity-70">
            {formatBytes(a.size)} · {FILE_KIND_LABEL[kind]}
          </span>
        )}
      </span>
      <button
        type="button"
        aria-label={`Download ${a.name}`}
        disabled={uploading}
        onClick={(e) => {
          e.stopPropagation()
          downloadAttachment(a)
        }}
        onDoubleClick={(e) => e.stopPropagation()}
        className="inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors outline-none hover:bg-current/10 focus-visible:ring-2 focus-visible:ring-current/50 disabled:opacity-40 pointer-coarse:size-10"
      >
        <DownloadIcon className="size-4" />
      </button>
    </div>
  )
}

/* ───────────────────────── Link preview ───────────────────────── */

export function LinkPreviewCard({ link, className }: { link: LinkPreview; className?: string }) {
  return (
    <a
      href={link.url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      className={cn(
        "mt-1.5 mb-0.5 block w-80 max-w-full overflow-hidden rounded-xl bg-current/[0.06] ring-1 ring-current/10 transition-colors outline-none hover:bg-current/[0.09] focus-visible:ring-2 focus-visible:ring-current/50",
        className
      )}
    >
      {link.image && (
        <span className="relative block aspect-[1.91/1] w-full bg-current/10">
          <Image
            src={link.image.src}
            alt=""
            fill
            sizes="320px"
            placeholder={link.image.blurDataURL ? "blur" : "empty"}
            blurDataURL={link.image.blurDataURL}
            className="object-cover"
          />
        </span>
      )}
      <span className="block px-3 py-2.5">
        <span className="block font-mono text-[11px] tracking-wide opacity-70">{link.domain}</span>
        <span className="mt-0.5 line-clamp-2 block text-[13px] leading-5 font-semibold">{link.title}</span>
        {link.description && <span className="mt-0.5 line-clamp-2 block text-xs leading-4 opacity-80">{link.description}</span>}
      </span>
    </a>
  )
}

/* ───────────────────────── Voice note ───────────────────────── */

const BARS = [3, 5, 8, 6, 9, 12, 7, 10, 14, 9, 6, 11, 15, 10, 7, 12, 8, 5, 9, 13, 8, 6, 10, 7, 4, 6, 9, 5, 3, 5]

export function VoiceNote({ a }: { a: Attachment }) {
  const duration = a.duration ?? 4
  const [playing, setPlaying] = React.useState(false)
  const [progress, setProgress] = React.useState(0)
  React.useEffect(() => {
    if (!playing) return
    const started = performance.now() - progress * duration * 1000
    let frame = 0
    const tick = () => {
      const p = Math.min(1, (performance.now() - started) / (duration * 1000))
      setProgress(p)
      if (p < 1) frame = requestAnimationFrame(tick)
      else {
        setPlaying(false)
        setProgress(0)
      }
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, duration])
  return (
    <div className="flex w-64 max-w-full items-center gap-2.5 py-0.5">
      <button
        type="button"
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        onClick={(e) => {
          e.stopPropagation()
          setPlaying((p) => !p)
        }}
        onDoubleClick={(e) => e.stopPropagation()}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-current/15 transition-colors outline-none hover:bg-current/20 focus-visible:ring-2 focus-visible:ring-current/50"
      >
        {playing ? <PauseIcon className="size-4 fill-current" /> : <PlayIcon className="size-4 translate-x-px fill-current" />}
      </button>
      <span aria-hidden className="flex h-8 flex-1 items-center gap-[2px]">
        {BARS.map((h, i) => (
          <span
            key={i}
            className={cn("w-[3px] rounded-full transition-opacity", i / BARS.length < progress ? "bg-current" : "bg-current/35")}
            style={{ height: h * 1.6 }}
          />
        ))}
      </span>
      <span className="font-mono text-[11px] tabular-nums opacity-75">
        {formatDuration(playing || progress ? progress * duration : duration)}
      </span>
    </div>
  )
}

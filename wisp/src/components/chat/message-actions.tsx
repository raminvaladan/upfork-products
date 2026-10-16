"use client"

import * as React from "react"
import { useTranslations } from "next-intl"
import { CheckIcon, CopyIcon, DownloadIcon, ImagesIcon, Link2Icon, PencilLineIcon, RefreshCwIcon, ThumbsDownIcon, ThumbsUpIcon, Volume2Icon, VolumeXIcon } from "lucide-react"
import { toast } from "sonner"
import { ProviderGlyph } from "@/components/brand/provider-glyph"
import { prefillComposer } from "@/components/composer/composer"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { MODELS } from "@/config/models"
import { regenerate } from "@/lib/chat/runner"
import { patchMessage } from "@/lib/chat/store"
import type { Message } from "@/lib/chat/types"
import { cn } from "@/lib/utils"
import { downloadImage } from "./image-result"

export const actionButton =
  "inline-flex size-8 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring data-[state=open]:bg-accent pointer-coarse:size-10 [&_svg]:size-4"

function Act({ label, onClick, children, pressed, asTrigger }: { label: string; onClick?: () => void; children: React.ReactNode; pressed?: boolean; asTrigger?: boolean }) {
  const button = (
    <button type="button" aria-label={label} aria-pressed={pressed} onClick={onClick} className={cn(actionButton, pressed && "text-foreground")}>
      {children}
    </button>
  )
  if (asTrigger) return button
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

/** Plain text of Markdown, for reading aloud and copying. */
export const plain = (md: string) =>
  md
    .replace(/```[\s\S]*?```/g, "")
    .replace(/[#>*_`~|]/g, "")
    .replace(/\[(\d+)\]/g, "")
    .replace(/\n{2,}/g, "\n")
    .trim()

function useReadAloud() {
  const [speaking, setSpeaking] = React.useState(false)
  React.useEffect(() => () => window.speechSynthesis?.cancel(), [])
  const toggle = (text: string, lang: string) => {
    if (!("speechSynthesis" in window)) return
    if (speaking) {
      window.speechSynthesis.cancel()
      setSpeaking(false)
      return
    }
    const u = new SpeechSynthesisUtterance(text)
    u.lang = lang
    u.onend = () => setSpeaking(false)
    u.onerror = () => setSpeaking(false)
    window.speechSynthesis.cancel()
    window.speechSynthesis.speak(u)
    setSpeaking(true)
  }
  return { speaking, toggle }
}

function RegenerateMenu({ message }: { message: Message }) {
  const t = useTranslations("chat")
  const tc = useTranslations("composer")
  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger aria-label={t("regenerate")} className={actionButton}>
            <RefreshCwIcon />
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("regenerate")}</TooltipContent>
      </Tooltip>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuItem onSelect={() => regenerate(message.id)}>
          <RefreshCwIcon />
          {t("regenerate")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">{tc("model")}</DropdownMenuLabel>
        {MODELS.map((m) => (
          <DropdownMenuItem key={m.id} onSelect={() => regenerate(message.id, m.id)}>
            <ProviderGlyph glyph={m.glyph} />
            {t("regenerateWith", { model: m.name })}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function FeedbackButton({ message }: { message: Message }) {
  const t = useTranslations("chat")
  const [open, setOpen] = React.useState(false)
  const [reason, setReason] = React.useState<string | null>(null)
  const [comment, setComment] = React.useState("")
  const on = message.feedback === "dislike"
  return (
    <Popover
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o && !on) patchMessage(message.id, { feedback: "dislike" })
      }}
    >
      <Tooltip>
        <TooltipTrigger asChild>
          <PopoverTrigger aria-label={t("dislike")} aria-pressed={on} className={cn(actionButton, on && "text-foreground")}>
            <ThumbsDownIcon className={cn(on && "fill-current")} />
          </PopoverTrigger>
        </TooltipTrigger>
        <TooltipContent>{t("dislike")}</TooltipContent>
      </Tooltip>
      <PopoverContent align="start" className="w-72" aria-label={t("feedbackTitle")}>
        <p className="text-sm font-semibold">{t("feedbackTitle")}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {(["inaccurate", "notHelpful", "unsafe", "other"] as const).map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={reason === r}
              onClick={() => setReason(reason === r ? null : r)}
              className={cn("h-7 rounded-full border px-3 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", reason === r && "border-primary/30 bg-accent text-accent-foreground")}
            >
              {t(r)}
            </button>
          ))}
        </div>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={3} placeholder={t("comment")} aria-label={t("comment")} className="mt-3 w-full resize-none rounded-lg border bg-background p-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" />
        <button
          type="button"
          onClick={() => {
            setOpen(false)
            toast.success(t("thanks"))
          }}
          className="mt-2 inline-flex h-8 w-full items-center justify-center rounded-lg bg-primary text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {t("sendFeedback")}
        </button>
      </PopoverContent>
    </Popover>
  )
}

/** Under an answer: Like, Dislike (with a reason), Regenerate (or another model), Copy, Read aloud, Share. */
export function TextActions({ message, lang, branch }: { message: Message; lang: string; branch?: React.ReactNode }) {
  const t = useTranslations("chat")
  const [copied, setCopied] = React.useState(false)
  const voice = useReadAloud()
  return (
    <div className="flex items-center gap-0.5">
      {branch}
      <Act label={t("like")} pressed={message.feedback === "like"} onClick={() => patchMessage(message.id, { feedback: message.feedback === "like" ? undefined : "like" })}>
        <ThumbsUpIcon className={cn(message.feedback === "like" && "fill-current")} />
      </Act>
      <FeedbackButton message={message} />
      <RegenerateMenu message={message} />
      <Act
        label={copied ? t("copiedText") : t("copyText")}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(message.content)
          } catch {}
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <CheckIcon className="text-success" /> : <CopyIcon />}
      </Act>
      <Act label={voice.speaking ? t("stopReading") : t("readAloud")} pressed={voice.speaking} onClick={() => voice.toggle(plain(message.content), lang)}>
        {voice.speaking ? <VolumeXIcon /> : <Volume2Icon />}
      </Act>
      <Act
        label={t("shareMessage")}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(`${window.location.origin}/chat/${message.chatId}#${message.id}`)
          } catch {}
          toast.success(t("messageLinkCopied"))
        }}
      >
        <Link2Icon />
      </Act>
    </div>
  )
}

/** Under images: Copy, Read aloud, Download, Regenerate, Variations, Edit prompt. */
export function ImageActions({ message, lang, branch, prompt }: { message: Message; lang: string; branch?: React.ReactNode; prompt: string }) {
  const t = useTranslations("chat")
  const voice = useReadAloud()
  const first = message.images?.[0]
  return (
    <div className="flex flex-wrap items-center gap-0.5">
      {branch}
      <Act
        label={t("copyImage")}
        onClick={async () => {
          if (!first) return
          try {
            const blob = await (await fetch(first.src)).blob()
            const png = await new Promise<Blob>((resolve) => {
              const img = new Image()
              img.onload = () => {
                const c = document.createElement("canvas")
                c.width = img.naturalWidth
                c.height = img.naturalHeight
                c.getContext("2d")!.drawImage(img, 0, 0)
                c.toBlob((b) => resolve(b ?? blob), "image/png")
              }
              img.src = URL.createObjectURL(blob)
            })
            await navigator.clipboard.write([new ClipboardItem({ "image/png": png })])
            toast.success(t("imageCopied"))
          } catch {
            toast(t("imageCopied"))
          }
        }}
      >
        <CopyIcon />
      </Act>
      <Act label={voice.speaking ? t("stopReading") : t("readAloud")} pressed={voice.speaking} onClick={() => voice.toggle((message.images ?? []).map((i) => i.alt).join(". "), lang)}>
        {voice.speaking ? <VolumeXIcon /> : <Volume2Icon />}
      </Act>
      <Act label={t("download")} onClick={() => first && void downloadImage(first)}>
        <DownloadIcon />
      </Act>
      <RegenerateMenu message={message} />
      <Act label={t("variations")} onClick={() => regenerate(message.id)}>
        <ImagesIcon />
      </Act>
      <Act
        label={t("editPrompt")}
        onClick={() => prefillComposer(prompt)}
      >
        <PencilLineIcon />
      </Act>
    </div>
  )
}

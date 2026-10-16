"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { ArrowUpIcon, AtSignIcon, Code2Icon, FileTextIcon, ImageIcon, PaperclipIcon, SquareIcon, TelescopeIcon } from "lucide-react"
import { create } from "zustand"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { BRAND } from "@/config/brand"
import { DEFAULT_MODEL } from "@/config/models"
import { useWorkspace } from "@/lib/chat/store"
import type { Attachment, Mode, ResponseStyle } from "@/lib/chat/types"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/utils"
import { ACCEPT, AttachmentTray, toPending, useSimulatedUpload, type PendingFile } from "./attachments"
import { ModeChips, ModelPicker, StyleMenu } from "./controls"
import { VoiceButton, VoiceStrip, useVoice } from "./voice"

/** Other parts of the app can fill the composer (Prompt Library → Insert, "Edit prompt"). */
export const useComposerBus = create<{ text: string; seq: number }>(() => ({ text: "", seq: 0 }))
export const prefillComposer = (text: string) => useComposerBus.setState((s) => ({ text, seq: s.seq + 1 }))

export interface ComposerSubmit {
  text: string
  attachments: Attachment[]
  mode: Mode | null
  style: ResponseStyle
  model: string
}

export interface ComposerProps {
  variant: "hero" | "docked"
  onSubmit: (o: ComposerSubmit) => void
  streaming?: boolean
  onStop?: () => void
  /** ↑ in an empty composer: edit the last question. */
  onEditLast?: () => void
  initial?: { mode?: Mode | null; style?: ResponseStyle; model?: string }
  onTyping?: (typing: boolean) => void
  onVoiceLevel?: (level: number) => void
  autoFocus?: boolean
  className?: string
}

const SLASH: { cmd: string; mode: Mode | null; icon: React.ComponentType<{ className?: string }>; label: "slashImage" | "slashResearch" | "slashCode" | "slashSummarize" }[] = [
  { cmd: "/image", mode: "image", icon: ImageIcon, label: "slashImage" },
  { cmd: "/research", mode: "research", icon: TelescopeIcon, label: "slashResearch" },
  { cmd: "/code", mode: null, icon: Code2Icon, label: "slashCode" },
  { cmd: "/summarize", mode: null, icon: FileTextIcon, label: "slashSummarize" },
]

type Suggestion = { id: string; label: string; detail?: string; icon: React.ComponentType<{ className?: string }>; insert: string; mode?: Mode | null; group: string }

export function Composer({ variant, onSubmit, streaming, onStop, onEditLast, initial, onTyping, onVoiceLevel, autoFocus, className }: ComposerProps) {
  const t = useTranslations("composer")
  const locale = useLocale()
  const sendKey = useWorkspace((s) => s.settings.sendKey)
  const projects = useWorkspace((s) => s.projects)
  const [text, setText] = React.useState("")
  const [files, setFiles] = React.useState<PendingFile[]>([])
  const [mode, setMode] = React.useState<Mode | null>(initial?.mode ?? null)
  const [style, setStyle] = React.useState<ResponseStyle>(initial?.style ?? "default")
  const [model, setModel] = React.useState(initial?.model ?? DEFAULT_MODEL)
  const [styleOpen, setStyleOpen] = React.useState(false)
  const [dragging, setDragging] = React.useState(false)
  const [focused, setFocused] = React.useState(false)
  const [placeholder, setPlaceholder] = React.useState(1)
  const [active, setActive] = React.useState(0)
  const [caret, setCaret] = React.useState(0)
  const ref = React.useRef<HTMLTextAreaElement>(null)
  const fileRef = React.useRef<HTMLInputElement>(null)
  const upload = useSimulatedUpload(setFiles)
  const dock = variant === "docked"

  const voice = useVoice({
    onText: (said) => setText((v) => (v ? `${v.trimEnd()} ${said}` : said)),
    onLevel: onVoiceLevel,
  })

  // The chat's own settings arrive after the store loads.
  const [seenInitial, setSeenInitial] = React.useState(initial)
  if (initial !== seenInitial && (initial?.mode !== seenInitial?.mode || initial?.model !== seenInitial?.model || initial?.style !== seenInitial?.style)) {
    setSeenInitial(initial)
    if (initial?.mode !== undefined) setMode(initial.mode)
    if (initial?.style) setStyle(initial.style)
    if (initial?.model) setModel(initial.model)
  }

  // Prefill from the Prompt Library or "Edit prompt".
  const bus = useComposerBus()
  const [seenSeq, setSeenSeq] = React.useState(bus.seq)
  if (bus.seq !== seenSeq) {
    setSeenSeq(bus.seq)
    setText(bus.text)
  }
  React.useEffect(() => {
    if (bus.seq) ref.current?.focus()
  }, [bus.seq])

  React.useEffect(() => {
    const focus = () => ref.current?.focus()
    window.addEventListener("wisp:focus-composer", focus)
    if (autoFocus && window.matchMedia("(pointer: fine)").matches) focus()
    return () => window.removeEventListener("wisp:focus-composer", focus)
  }, [autoFocus])

  // A rotating example while empty.
  React.useEffect(() => {
    if (text) return
    const id = setInterval(() => setPlaceholder((p) => (p % 5) + 1), 3600)
    return () => clearInterval(id)
  }, [text])

  // 1 → 10 lines.
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = "auto"
    const line = parseFloat(getComputedStyle(el).lineHeight) || 22
    el.style.height = `${Math.min(el.scrollHeight, line * 10 + 4)}px`
  }, [text])

  React.useEffect(() => onTyping?.(focused || text.length > 0), [focused, text, onTyping])

  // Files dropped anywhere on the page come here.
  React.useEffect(() => {
    let depth = 0
    const hasFiles = (e: DragEvent) => e.dataTransfer?.types.includes("Files")
    const enter = (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth++
      setDragging(true)
    }
    const leave = (e: DragEvent) => {
      if (!hasFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (!depth) setDragging(false)
    }
    const over = (e: DragEvent) => hasFiles(e) && e.preventDefault()
    const drop = (e: DragEvent) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth = 0
      setDragging(false)
      if (e.dataTransfer?.files.length) add(e.dataTransfer.files)
    }
    window.addEventListener("dragenter", enter)
    window.addEventListener("dragleave", leave)
    window.addEventListener("dragover", over)
    window.addEventListener("drop", drop)
    return () => {
      window.removeEventListener("dragenter", enter)
      window.removeEventListener("dragleave", leave)
      window.removeEventListener("dragover", over)
      window.removeEventListener("drop", drop)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function add(list: FileList | File[]) {
    const pending = toPending(list)
    setFiles((f) => [...f, ...pending])
    upload(pending)
  }

  // Slash commands at the start, @-mentions anywhere.
  const before = text.slice(0, caret)
  const slash = /^\/\w*$/.exec(before)?.[0]
  const mention = /(?:^|\s)@([\w-]*)$/.exec(before)?.[1]
  const suggestions: Suggestion[] = React.useMemo(() => {
    if (slash !== undefined)
      return SLASH.filter((s) => s.cmd.startsWith(slash)).map((s) => ({ id: s.cmd, label: s.cmd, detail: t(s.label), icon: s.icon, insert: `${s.cmd} `, mode: s.mode, group: t("commands") }))
    if (mention !== undefined) {
      const q = mention.toLowerCase()
      return [
        ...Object.values(projects)
          .filter((p) => p.name.toLowerCase().includes(q))
          .map((p) => ({ id: p.id, label: p.name, detail: p.emoji, icon: AtSignIcon, insert: `@${p.name} `, group: t("mentionProjects") })),
        ...files.filter((f) => f.name.toLowerCase().includes(q)).map((f) => ({ id: f.id, label: f.name, icon: PaperclipIcon, insert: `@${f.name} `, group: t("mentionFiles") })),
      ].slice(0, 8)
    }
    return []
  }, [slash, mention, projects, files, t])
  const menuOpen = suggestions.length > 0
  const pick = (s: Suggestion) => {
    const start = slash !== undefined ? 0 : before.lastIndexOf("@")
    const next = text.slice(0, start) + s.insert + text.slice(caret)
    setText(next)
    if (s.mode !== undefined && s.mode !== null) setMode(s.mode)
    requestAnimationFrame(() => {
      const pos = start + s.insert.length
      ref.current?.setSelectionRange(pos, pos)
      setCaret(pos)
      ref.current?.focus()
    })
  }

  const uploading = files.some((f) => f.progress < 1)
  const canSend = (text.trim().length > 0 || files.length > 0) && !uploading
  const submit = () => {
    if (!canSend) return
    if (voice.active) voice.stop()
    onSubmit({ text: text.trim(), attachments: files.map((f) => ({ id: f.id, name: f.name, size: f.size, type: f.type, url: f.url })), mode, style, model })
    setText("")
    setFiles([])
    setCaret(0)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (menuOpen) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()
        setActive((i) => (i + (e.key === "ArrowDown" ? 1 : suggestions.length - 1)) % suggestions.length)
        return
      }
      if (e.key === "Enter" || e.key === "Tab") {
        e.preventDefault()
        pick(suggestions[Math.min(active, suggestions.length - 1)])
        return
      }
      if (e.key === "Escape") {
        e.preventDefault()
        setText((v) => v + " ")
        return
      }
    }
    if (e.key === "." && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      setStyleOpen((o) => !o)
      return
    }
    if (e.key === "Escape" && streaming) {
      e.preventDefault()
      onStop?.()
      return
    }
    if (e.key === "ArrowUp" && !text && onEditLast) {
      e.preventDefault()
      onEditLast()
      return
    }
    if (e.key === "Enter" && !e.nativeEvent.isComposing) {
      const mod = e.metaKey || e.ctrlKey
      if (sendKey === "mod-enter" ? mod : !e.shiftKey && !mod) {
        e.preventDefault()
        if (streaming && !canSend) return
        submit()
      }
    }
  }

  const count = text.length

  return (
    <div className={cn("relative w-full", className)}>
      {dragging && (
        <div aria-hidden className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/60 backdrop-blur-sm">
          <div className="rounded-3xl bg-aurora p-[2px] shadow-glow-iris">
            <div className="flex flex-col items-center gap-1 rounded-[calc(1.5rem-2px)] bg-card px-12 py-10 text-center">
              <PaperclipIcon className="mb-2 size-6 text-primary" />
              <p className="text-base font-semibold">{t("dropTitle")}</p>
              <p className="text-sm text-muted-foreground">{t("dropBody")}</p>
            </div>
          </div>
        </div>
      )}

      {/* The aurora focus ring: a gradient border that drifts while the composer has focus. */}
      <div className={cn("group/composer relative rounded-2xl p-px transition-shadow duration-300", focused ? "bg-aurora bg-[length:200%_200%] motion-aurora animate-[aurora-pan_7s_ease-in-out_infinite] shadow-glow-iris" : "bg-border")}>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
          className="@container/composer relative rounded-[calc(var(--radius)*1.8-1px)] bg-card shadow-surface"
        >
          <AttachmentTray files={files} onRemove={(id) => setFiles((f) => f.filter((x) => x.id !== id))} />
          {voice.active && <VoiceStrip levels={voice.levels} interim={voice.interim} />}

          {menuOpen && (
            <div id="composer-suggestions" role="listbox" aria-label={suggestions[0]?.group} className="absolute inset-x-2 bottom-full z-20 mb-2 max-h-64 overflow-y-auto rounded-xl border bg-popover p-1 text-popover-foreground shadow-lg">
              <p className="px-2 pt-1 pb-1.5 text-[11px] font-medium text-muted-foreground">{suggestions[0]?.group}</p>
              {suggestions.map((s, i) => (
                <div
                  key={s.id}
                  role="option"
                  id={`suggest-${s.id}`}
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault()
                    pick(s)
                  }}
                  onMouseEnter={() => setActive(i)}
                  className={cn("flex cursor-default items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm", i === active && "bg-accent text-accent-foreground")}
                >
                  <s.icon className="size-4 text-muted-foreground" />
                  <span className="font-medium">{s.label}</span>
                  {s.detail && <span className="truncate text-xs text-muted-foreground">{s.detail}</span>}
                </div>
              ))}
            </div>
          )}

          <label className="sr-only" htmlFor={`composer-${variant}`}>
            {t("label", { brand: BRAND.name })}
          </label>
          <textarea
            id={`composer-${variant}`}
            ref={ref}
            rows={1}
            value={text}
            dir="auto"
            placeholder={t(`placeholder${placeholder}` as "placeholder1")}
            onChange={(e) => {
              setText(e.target.value)
              setCaret(e.target.selectionStart)
              setActive(0)
            }}
            onSelect={(e) => setCaret(e.currentTarget.selectionStart)}
            onKeyDown={onKeyDown}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            onPaste={(e) => {
              const pasted = [...e.clipboardData.files]
              if (pasted.length) {
                e.preventDefault()
                add(pasted)
              }
            }}
            aria-autocomplete="list"
            aria-controls={menuOpen ? "composer-suggestions" : undefined}
            aria-activedescendant={menuOpen ? `suggest-${suggestions[Math.min(active, suggestions.length - 1)]?.id}` : undefined}
            className={cn(
              "block w-full resize-none bg-transparent px-4 text-[15px] leading-relaxed outline-none placeholder:text-muted-foreground/80",
              dock ? "pt-3 pb-1.5" : "min-h-14 pt-4 pb-2"
            )}
          />

          <div className="flex items-center gap-1.5 px-2 pb-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  aria-label={t("attach")}
                  onClick={() => fileRef.current?.click()}
                  className="inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-10"
                >
                  <PaperclipIcon className="size-[18px]" />
                </button>
              </TooltipTrigger>
              <TooltipContent>{t("attach")}</TooltipContent>
            </Tooltip>
            <input
              ref={fileRef}
              type="file"
              multiple
              accept={ACCEPT}
              className="sr-only"
              tabIndex={-1}
              aria-hidden
              onChange={(e) => {
                const list = e.target.files ? [...e.target.files] : []
                e.target.value = ""
                if (list.length) add(list)
              }}
            />
            <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto [scrollbar-width:none] [mask-image:linear-gradient(to_right,black_calc(100%-16px),transparent)] rtl:[mask-image:linear-gradient(to_left,black_calc(100%-16px),transparent)]">
              <ModeChips value={mode} onChange={setMode} />
              <StyleMenu style={style} onStyle={setStyle} mode={mode} onMode={setMode} open={styleOpen} onOpenChange={setStyleOpen} />
            </div>
            <ModelPicker value={model} onChange={setModel} compact={dock} />
            <VoiceButton active={voice.active} onStart={() => void voice.start()} onStop={voice.stop} />
            {streaming && !canSend ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button type="button" onClick={onStop} aria-label={t("stop")} className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-foreground text-background outline-none transition-transform focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 pointer-coarse:size-10">
                    <SquareIcon className="size-3.5 fill-current" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {t("stop")} <kbd className="ms-1 font-sans opacity-70">Esc</kbd>
                </TooltipContent>
              </Tooltip>
            ) : (
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="submit"
                    disabled={!canSend}
                    aria-label={t("send")}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground outline-none transition-[transform,opacity] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 enabled:hover:scale-105 disabled:cursor-not-allowed disabled:opacity-35 pointer-coarse:size-10"
                  >
                    <ArrowUpIcon className="size-[18px]" />
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  {t("send")} · {sendKey === "mod-enter" ? t("sendWithMod") : t("newLine")}
                </TooltipContent>
              </Tooltip>
            )}
          </div>
        </form>
      </div>
      <p className="mt-2 flex items-center justify-center gap-2 px-2 text-center text-xs text-muted-foreground">
        {count > 0 && (
          <span className="font-mono tabular-nums" aria-live="polite">
            {t("chars", { count, n: formatNumber(count, locale) })}
          </span>
        )}
        {count > 0 && <span aria-hidden>·</span>}
        <span>{t("disclaimer", { brand: BRAND.name })}</span>
      </p>
    </div>
  )
}

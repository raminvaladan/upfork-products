"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { AlertTriangleIcon, PencilIcon, RotateCcwIcon, SquareIcon } from "lucide-react"
import { LogoMark } from "@/components/brand/logo"
import { FileTypeIcon, fileSize } from "@/components/composer/attachments"
import { AuroraOrb } from "@/components/home/aurora-orb"
import { UserAvatar } from "@/components/shell/user-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { BRAND } from "@/config/brand"
import { editMessage, retry, showBranch } from "@/lib/chat/runner"
import { patchMessage, type ThreadItem } from "@/lib/chat/store"
import { useUi } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { ImageResults } from "./image-result"
import { Markdown } from "./markdown"
import { ImageActions, TextActions, actionButton } from "./message-actions"
import { BranchSwitcher, ResearchStepper, ThinkingPanel } from "./message-parts"

function Branch({ item }: { item: ThreadItem }) {
  if (item.siblings.length < 2) return null
  const go = (d: number) => showBranch(item.message.chatId, item.message.parentId, item.siblings[item.index + d])
  return <BranchSwitcher index={item.index} total={item.siblings.length} onPrev={() => go(-1)} onNext={() => go(1)} />
}

export const UserMessage = React.memo(function UserMessage({ item }: { item: ThreadItem }) {
  const t = useTranslations("chat")
  const tc = useTranslations("common")
  const locale = useLocale()
  const m = item.message
  const editingRequested = useUi((s) => s.editing === m.id)
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(m.content)
  if (editingRequested && !editing) {
    setEditing(true)
    setDraft(m.content)
    useUi.setState({ editing: null })
  }
  const images = m.attachments?.filter((a) => a.url) ?? []
  const files = m.attachments?.filter((a) => !a.url) ?? []

  return (
    <div id={m.id} className="group/msg flex scroll-mt-20 flex-col items-end gap-1.5">
      {(images.length > 0 || files.length > 0) && (
        <div className="flex max-w-[85%] flex-wrap justify-end gap-2">
          {images.map((a) => (
            // eslint-disable-next-line @next/next/no-img-element -- the visitor's own upload
            <img key={a.id} src={a.url} alt={a.name} className="size-24 rounded-xl border object-cover" />
          ))}
          {files.map((a) => (
            <span key={a.id} className="flex h-12 items-center gap-2 rounded-xl border bg-card px-3 text-xs">
              <FileTypeIcon name={a.name} type={a.type} className="text-muted-foreground" />
              <span className="max-w-40 truncate font-medium">{a.name}</span>
              <span className="text-muted-foreground">{fileSize(a.size, locale)}</span>
            </span>
          ))}
        </div>
      )}
      <div className="flex max-w-full items-end gap-2.5">
        {!editing && (
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={() => {
                  setDraft(m.content)
                  setEditing(true)
                }}
                aria-label={t("edit")}
                className={cn(actionButton, "mb-1 opacity-0 group-hover/msg:opacity-100 focus-visible:opacity-100 pointer-coarse:opacity-100")}
              >
                <PencilIcon />
              </button>
            </TooltipTrigger>
            <TooltipContent>{t("edit")}</TooltipContent>
          </Tooltip>
        )}
        {editing ? (
          <form
            className="w-[min(36rem,85vw)] rounded-2xl border border-ring bg-card p-2 shadow-glow-iris"
            onSubmit={(e) => {
              e.preventDefault()
              if (draft.trim() && draft.trim() !== m.content) editMessage(m.id, draft.trim())
              setEditing(false)
            }}
          >
            <label className="sr-only" htmlFor={`edit-${m.id}`}>
              {t("editLabel")}
            </label>
            <textarea
              id={`edit-${m.id}`}
              autoFocus
              value={draft}
              dir="auto"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.stopPropagation()
                  setEditing(false)
                }
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  e.currentTarget.form?.requestSubmit()
                }
              }}
              rows={Math.min(8, draft.split("\n").length + 1)}
              className="block w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed outline-none"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setEditing(false)} className="h-8 rounded-lg px-3 text-sm font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                {tc("cancel")}
              </button>
              <button type="submit" disabled={!draft.trim()} className="h-8 rounded-lg bg-primary px-3 text-sm font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50">
                {t("saveAndSend")}
              </button>
            </div>
          </form>
        ) : (
          m.content && (
            <div dir="auto" className="max-w-[min(36rem,85%)] rounded-2xl rounded-ee-md bg-accent px-4 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap text-accent-foreground">
              {m.content}
            </div>
          )
        )}
        <UserAvatar size={30} className="mb-0.5" />
      </div>
      <div className="pe-10">
        <Branch item={item} />
      </div>
    </div>
  )
})

export const AssistantMessage = React.memo(function AssistantMessage({ item, latest, prompt }: { item: ThreadItem; latest: boolean; prompt: string }) {
  const t = useTranslations("chat")
  const locale = useLocale()
  const m = item.message
  const streaming = m.status === "streaming"
  const thinkingLive = streaming && !!m.thinking && !m.thinking.done
  const waiting = streaming && !m.content && !m.thinking && !m.research && !m.images?.length && m.mode !== "image"
  const isImage = !!m.images?.length || m.mode === "image"

  return (
    <div id={m.id} className="group/msg flex scroll-mt-20 gap-3">
      <span className="mt-0.5 shrink-0" aria-hidden>
        {streaming ? <AuroraOrb size={28} state={thinkingLive || waiting ? "thinking" : "responding"} /> : <LogoMark className="size-7" />}
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <span className="sr-only">{t("assistant", { brand: BRAND.name })}</span>
        {m.thinking && <ThinkingPanel thinking={m.thinking} />}
        {m.research && <ResearchStepper research={m.research} streaming={streaming} />}
        {isImage && <ImageResults images={m.images ?? []} progress={m.progress ?? (streaming ? 0 : 1)} feedback={m.feedback} onFeedback={(f) => patchMessage(m.id, { feedback: m.feedback === f ? undefined : f })} />}
        <div aria-live={streaming ? "polite" : undefined} aria-busy={streaming || undefined}>
          {waiting ? (
            <p className="text-shimmer text-[15px] font-medium">{t("thinking")}</p>
          ) : (
            m.content && <Markdown content={m.content} streaming={streaming} sources={m.research?.sources} chatId={m.chatId} className={cn(isImage && "mt-3 text-muted-foreground")} />
          )}
        </div>
        {m.status === "stopped" && (
          <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">
            <SquareIcon className="size-2.5 fill-current" />
            {t("stopped")}
          </p>
        )}
        {m.status === "error" && (
          <div role="alert" className="mt-1 flex flex-wrap items-center gap-3 rounded-xl border border-destructive/40 bg-destructive/5 px-3 py-2.5 text-sm">
            <AlertTriangleIcon className="size-4 shrink-0 text-destructive" />
            <span className="min-w-0 flex-1">
              <span className="font-medium text-destructive">{t("error")}</span>
              {m.error && <span className="block text-xs text-muted-foreground">{m.error}</span>}
            </span>
            <button type="button" onClick={() => retry(m.id)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-card px-3 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              <RotateCcwIcon className="size-3.5" />
              {t("retry")}
            </button>
          </div>
        )}
        {!streaming && m.status !== "error" && (
          <div className={cn("mt-2 -ms-2 transition-opacity", latest ? "opacity-100" : "opacity-0 group-hover/msg:opacity-100 group-focus-within/msg:opacity-100 pointer-coarse:opacity-100")}>
            {isImage ? <ImageActions message={m} lang={locale} branch={<Branch item={item} />} prompt={prompt} /> : <TextActions message={m} lang={locale} branch={<Branch item={item} />} />}
          </div>
        )}
      </div>
    </div>
  )
})

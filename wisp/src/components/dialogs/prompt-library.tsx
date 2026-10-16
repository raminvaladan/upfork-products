"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { CornerDownLeftIcon, PlayIcon, SearchIcon, TextCursorInputIcon } from "lucide-react"
import { prefillComposer } from "@/components/composer/composer"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DEFAULT_MODEL } from "@/config/models"
import { PROMPT_CATEGORIES, PROMPTS, type PromptCategory } from "@/config/prompts"
import { chatUrl } from "@/lib/chat/commands"
import { startChat } from "@/lib/chat/runner"
import { ws } from "@/lib/chat/store"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"

/** Show all → 25 prompts in six categories, searchable; Insert fills the composer, Run starts a chat. */
export function PromptLibraryDialog({ open }: { open: boolean }) {
  const t = useTranslations("library")
  const tp = useTranslations("prompts")
  const router = useRouter()
  const [cat, setCat] = React.useState<PromptCategory | "all">("all")
  const [q, setQ] = React.useState("")
  const query = q.trim().toLowerCase()
  const list = PROMPTS.filter((p) => (cat === "all" || p.category === cat) && (!query || `${tp(`${p.id}Title`)} ${tp(p.id)}`.toLowerCase().includes(query)))

  const insert = (id: string) => {
    ui.close()
    if (window.location.pathname !== "/") router.push("/")
    setTimeout(() => prefillComposer(tp(id)), 60)
  }
  const run = (id: string) => {
    ui.close()
    const chat = startChat({ text: tp(id), attachments: [], mode: null, style: "default", model: DEFAULT_MODEL, temporary: ws.get().temporary })
    router.push(chatUrl(chat))
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && ui.close()}>
      <DialogContent className="flex max-h-[min(44rem,calc(100dvh-2rem))] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b px-6 pt-5 pb-4 text-start">
          <DialogTitle className="font-display text-2xl font-normal">{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
          <div className="relative mt-3">
            <SearchIcon aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t("search")}
              aria-label={t("search")}
              className="h-10 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40"
            />
          </div>
          <div role="tablist" aria-label={t("title")} className="mt-3 flex gap-1.5 overflow-x-auto [scrollbar-width:none]">
            {(["all", ...PROMPT_CATEGORIES] as const).map((c) => (
              <button
                key={c}
                type="button"
                role="tab"
                aria-selected={cat === c}
                onClick={() => setCat(c)}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center rounded-full border px-3 text-[13px] font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring",
                  cat === c && "border-primary/30 bg-accent text-accent-foreground"
                )}
              >
                {t(c)}
              </button>
            ))}
          </div>
        </DialogHeader>
        <div className="min-h-0 flex-1 overflow-y-auto p-4 [scrollbar-width:thin]">
          {!list.length && <p className="py-10 text-center text-sm text-muted-foreground">{t("empty", { query: q })}</p>}
          <ul className="grid gap-3 sm:grid-cols-2">
            {list.map((p) => (
              <li key={p.id} className="flex flex-col gap-2 rounded-xl border bg-card p-4 shadow-surface">
                <span className="text-[11px] font-medium text-muted-foreground">{t(p.category)}</span>
                <p className="text-sm font-semibold">{tp(`${p.id}Title`)}</p>
                <p className="line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">{tp(p.id)}</p>
                <div className="mt-auto flex gap-2 pt-1">
                  <button type="button" onClick={() => insert(p.id)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                    <TextCursorInputIcon className="size-3.5" />
                    {t("insert")}
                  </button>
                  <button type="button" onClick={() => run(p.id)} className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-medium text-primary-foreground outline-none hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                    <PlayIcon className="size-3.5 rtl:-scale-x-100" />
                    {t("run")}
                    <CornerDownLeftIcon aria-hidden className="size-3 opacity-60" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </DialogContent>
    </Dialog>
  )
}

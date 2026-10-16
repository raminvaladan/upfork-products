"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { Command } from "cmdk"
import { FolderPlusIcon, MoonIcon, SearchIcon, SettingsIcon, SparklesIcon, SquarePenIcon } from "lucide-react"
import { KIND_ICON } from "@/components/shell/chat-row"
import { useNow } from "@/components/shell/sidebar"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { useAppearanceStore, useResolvedMode } from "@/hooks/use-appearance"
import { chatUrl } from "@/lib/chat/commands"
import { dateGroupOf, relativeTime, type DateGroup } from "@/lib/chat/groups"
import { threadOf, useWorkspace } from "@/lib/chat/store"
import type { ChatKind } from "@/lib/chat/types"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"
import { plain } from "@/components/chat/message-actions"

function Mark({ text, query }: { text: string; query: string }) {
  const q = query.trim()
  if (!q) return <>{text}</>
  const i = text.toLowerCase().indexOf(q.toLowerCase())
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-sm bg-accent px-0.5 text-accent-foreground">{text.slice(i, i + q.length)}</mark>
      {text.slice(i + q.length)}
    </>
  )
}

const itemCls = "flex cursor-default items-center gap-3 rounded-lg px-2.5 py-2 text-sm outline-none data-[selected=true]:bg-accent data-[selected=true]:text-accent-foreground"

export function CommandPalette({ open }: { open: boolean }) {
  const t = useTranslations("palette")
  const tc = useTranslations("common")
  const router = useRouter()
  const locale = useLocale()
  const now = useNow()
  const chats = useWorkspace((s) => s.chats)
  const messages = useWorkspace((s) => s.messages)
  const resolved = useResolvedMode()
  const setAppearance = useAppearanceStore((s) => s.set)
  const [query, setQuery] = React.useState("")
  const [kind, setKind] = React.useState<ChatKind | "all">("all")
  const [selected, setSelected] = React.useState("")

  const q = query.trim().toLowerCase()
  const results = React.useMemo(() => {
    const list = Object.values(chats)
      .filter((c) => !c.archived && !c.id.startsWith("t_") && (kind === "all" || c.kind === kind))
      .filter((c) => !q || c.title.toLowerCase().includes(q) || Object.values(messages).some((m) => m.chatId === c.id && m.content.toLowerCase().includes(q)))
      .sort((a, b) => b.updatedAt - a.updatedAt)
    const groups = new Map<DateGroup, typeof list>()
    for (const c of list) {
      const g = dateGroupOf(c.updatedAt, now)
      groups.set(g, [...(groups.get(g) ?? []), c])
    }
    return (["today", "yesterday", "previous7", "older"] as DateGroup[]).filter((g) => groups.has(g)).map((g) => ({ group: g, chats: groups.get(g)! }))
  }, [chats, messages, kind, q, now])

  const previewChat = chats[selected]
  const preview = React.useMemo(() => (previewChat ? threadOf(previewChat, messages).slice(-4) : []), [previewChat, messages])

  const go = (path: string) => {
    ui.close()
    setQuery("")
    router.push(path)
  }
  const actions = [
    { id: "a-new", label: t("newChat"), icon: SquarePenIcon, run: () => go("/") },
    { id: "a-project", label: t("newProject"), icon: FolderPlusIcon, run: () => ui.open({ type: "project" }) },
    { id: "a-theme", label: t("toggleTheme"), icon: MoonIcon, run: () => (setAppearance({ mode: resolved === "dark" ? "light" : "dark" }), ui.close()) },
    { id: "a-settings", label: t("openSettings"), icon: SettingsIcon, run: () => ui.open({ type: "settings" }) },
    { id: "a-upgrade", label: t("goUpgrade"), icon: SparklesIcon, run: () => go("/upgrade") },
  ].filter((a) => !q || a.label.toLowerCase().includes(q))

  return (
    <Dialog open={open} onOpenChange={(o) => !o && ui.close()}>
      <DialogContent showCloseButton={false} className="top-[12vh] max-h-[min(36rem,80dvh)] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-3xl">
        <DialogTitle className="sr-only">{t("title")}</DialogTitle>
        <DialogDescription className="sr-only">{t("hint")}</DialogDescription>
        <Command shouldFilter={false} loop value={selected} onValueChange={setSelected} className="flex min-h-0 flex-col" label={t("title")}>
          <div className="flex items-center gap-2 border-b px-4">
            <SearchIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
            <Command.Input value={query} onValueChange={setQuery} placeholder={t("placeholder")} className="h-14 w-full bg-transparent text-[15px] outline-none placeholder:text-muted-foreground" />
            <kbd dir="ltr" className="hidden rounded border px-1.5 text-[10px] text-muted-foreground sm:inline">Esc</kbd>
          </div>
          <div role="radiogroup" aria-label={t("filters")} className="flex gap-1.5 overflow-x-auto border-b px-4 py-2 [scrollbar-width:none]">
            {(["all", "text", "code", "image"] as const).map((k) => (
              <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn("h-7 shrink-0 rounded-full border px-3 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", kind === k && "border-primary/30 bg-accent text-accent-foreground")}>
                {t(k)}
              </button>
            ))}
          </div>
          <div className="grid min-h-0 flex-1 md:grid-cols-[1fr_17rem]">
            <Command.List className="max-h-[min(26rem,60dvh)] overflow-y-auto p-2 [scrollbar-width:thin]">
              <Command.Empty className="py-10 text-center text-sm text-muted-foreground">{q ? t("noResults", { query }) : t("empty")}</Command.Empty>
              {results.map((g) => (
                <Command.Group key={g.group} heading={tc(g.group)} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
                  {g.chats.map((c) => {
                    const Icon = KIND_ICON[c.kind]
                    return (
                      <Command.Item key={c.id} value={c.id} onSelect={() => go(chatUrl(c.id))} className={itemCls}>
                        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                          <Icon className="size-4" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">
                            <Mark text={c.title} query={q} />
                          </span>
                          <span className="block text-xs text-muted-foreground">{t("lastMessage", { time: relativeTime(c.updatedAt, now, locale) })}</span>
                        </span>
                      </Command.Item>
                    )
                  })}
                </Command.Group>
              ))}
              {actions.length > 0 && (
                <Command.Group heading={t("actions")} className="[&_[cmdk-group-heading]]:px-2.5 [&_[cmdk-group-heading]]:pt-2 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-[11px] [&_[cmdk-group-heading]]:font-medium [&_[cmdk-group-heading]]:text-muted-foreground">
                  {actions.map((a) => (
                    <Command.Item key={a.id} value={a.id} onSelect={a.run} className={itemCls}>
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border text-muted-foreground">
                        <a.icon className="size-4" />
                      </span>
                      {a.label}
                    </Command.Item>
                  ))}
                </Command.Group>
              )}
            </Command.List>
            <aside aria-label={t("preview")} className="hidden min-h-0 overflow-y-auto border-s bg-muted/30 p-4 md:block">
              {previewChat ? (
                <>
                  <p className="text-sm font-semibold">{previewChat.title}</p>
                  <p className="mb-3 text-xs text-muted-foreground">{relativeTime(previewChat.updatedAt, now, locale)}</p>
                  <ol className="grid gap-2">
                    {preview.map(({ message: m }) => (
                      <li key={m.id} className={cn("rounded-lg px-3 py-2 text-xs leading-relaxed", m.role === "user" ? "ms-6 bg-accent text-accent-foreground" : "me-2 border bg-card text-muted-foreground")}>
                        <span className="line-clamp-4">{plain(m.content) || (m.images?.length ? `🖼 ${m.images.length}` : "…")}</span>
                      </li>
                    ))}
                  </ol>
                </>
              ) : (
                <p className="text-xs text-muted-foreground">{t("hint")}</p>
              )}
            </aside>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  )
}

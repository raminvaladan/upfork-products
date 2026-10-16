"use client"

import * as React from "react"
import { useLocale, useTranslations } from "next-intl"
import { ArchiveIcon, ArchiveRestoreIcon, ListFilterIcon, SearchIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"
import { KIND_ICON } from "@/components/shell/chat-row"
import { useNow } from "@/components/shell/sidebar"
import { Checkbox } from "@/components/ui/checkbox"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useChatCommands } from "@/lib/chat/commands"
import { relativeTime } from "@/lib/chat/groups"
import { useWorkspace } from "@/lib/chat/store"
import type { ChatKind } from "@/lib/chat/types"
import { ui } from "@/lib/ui"
import { cn } from "@/lib/utils"

/** Archived chats: search, filters behind a toggle, sort, multi-select with Restore / Delete selected. */
export function ArchivedDialog({ open }: { open: boolean }) {
  const t = useTranslations("archived")
  const tp = useTranslations("palette")
  const locale = useLocale()
  const now = useNow()
  const cmd = useChatCommands()
  const chats = useWorkspace((s) => s.chats)
  const [q, setQ] = React.useState("")
  const [filters, setFilters] = React.useState(false)
  const [kind, setKind] = React.useState<ChatKind | "all">("all")
  const [sort, setSort] = React.useState<"newest" | "oldest" | "az">("newest")
  const [picked, setPicked] = React.useState<string[]>([])

  const archived = Object.values(chats).filter((c) => c.archived)
  const list = archived
    .filter((c) => (kind === "all" || c.kind === kind) && (!q.trim() || c.title.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => (sort === "az" ? a.title.localeCompare(b.title, locale) : sort === "oldest" ? a.updatedAt - b.updatedAt : b.updatedAt - a.updatedAt))
  const live = picked.filter((id) => list.some((c) => c.id === id))
  const all = list.length > 0 && live.length === list.length

  const restore = (ids: string[]) => {
    cmd.restore(ids)
    setPicked((p) => p.filter((x) => !ids.includes(x)))
    toast.success(ids.length === 1 ? t("restored", { title: chats[ids[0]]?.title ?? "" }) : t("restoredMany", { count: ids.length, n: String(ids.length) }))
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && ui.close()}>
      <DialogContent className="flex max-h-[min(40rem,calc(100dvh-2rem))] flex-col gap-0 p-0 sm:max-w-xl">
        <DialogHeader className="border-b px-5 pt-5 pb-4 text-start">
          <DialogTitle>{t("title")}</DialogTitle>
          <DialogDescription>{t("description")}</DialogDescription>
          <div className="mt-3 flex gap-2">
            <div className="relative flex-1">
              <SearchIcon aria-hidden className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t("search")} aria-label={t("search")} className="h-9 w-full rounded-lg border bg-background ps-9 pe-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/40" />
            </div>
            <button type="button" aria-pressed={filters} aria-label={t("toggleFilters")} onClick={() => setFilters(!filters)} className={cn("inline-flex size-9 items-center justify-center rounded-lg border text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", filters && "bg-accent text-accent-foreground")}>
              <ListFilterIcon className="size-4" />
            </button>
            <Select value={sort} onValueChange={(v) => setSort(v as typeof sort)}>
              <SelectTrigger aria-label={t("sort")} className="h-9 w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">{t("newest")}</SelectItem>
                <SelectItem value="oldest">{t("oldest")}</SelectItem>
                <SelectItem value="az">{t("az")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {filters && (
            <div role="radiogroup" aria-label={tp("filters")} className="mt-2 flex flex-wrap gap-1.5">
              {(["all", "text", "code", "image"] as const).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} className={cn("h-7 rounded-full border px-3 text-xs font-medium text-muted-foreground outline-none hover:bg-accent hover:text-accent-foreground focus-visible:ring-2 focus-visible:ring-ring", kind === k && "border-primary/30 bg-accent text-accent-foreground")}>
                  {tp(k)}
                </button>
              ))}
            </div>
          )}
        </DialogHeader>

        {list.length > 0 && (
          <div className="flex items-center gap-3 border-b px-5 py-2">
            <label className="flex items-center gap-2.5 text-sm">
              <Checkbox checked={all ? true : live.length ? "indeterminate" : false} onCheckedChange={() => setPicked(all ? [] : list.map((c) => c.id))} aria-label={t("selectAll")} />
              {live.length ? t("selected", { count: live.length, n: String(live.length) }) : t("selectAll")}
            </label>
            <div className="ms-auto flex gap-1.5">
              <button type="button" disabled={!live.length} onClick={() => restore(live)} className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40">
                <ArchiveRestoreIcon className="size-3.5" />
                {t("restoreSelected")}
              </button>
              <button
                type="button"
                disabled={!live.length}
                onClick={() => {
                  cmd.remove(live)
                  setPicked([])
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium text-destructive outline-none hover:bg-destructive/10 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
              >
                <Trash2Icon className="size-3.5" />
                {t("deleteSelected")}
              </button>
            </div>
          </div>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto p-2 [scrollbar-width:thin]">
          {!archived.length ? (
            <div className="flex flex-col items-center gap-2 py-14 text-center">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
                <ArchiveIcon className="size-5" />
              </span>
              <p className="text-sm font-semibold">{t("empty")}</p>
              <p className="max-w-xs text-xs text-muted-foreground">{t("emptyBody")}</p>
            </div>
          ) : !list.length ? (
            <p className="py-10 text-center text-sm text-muted-foreground">{t("noMatch")}</p>
          ) : (
            <ul>
              {list.map((c) => {
                const Icon = KIND_ICON[c.kind]
                const on = live.includes(c.id)
                return (
                  <li key={c.id} className={cn("group/row flex items-center gap-3 rounded-lg px-3 py-2 hover:bg-accent/40", on && "bg-accent/50")}>
                    <Checkbox checked={on} onCheckedChange={(v) => setPicked((p) => (v ? [...p, c.id] : p.filter((x) => x !== c.id)))} aria-label={c.title} />
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      <Icon className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.title}</span>
                      <span className="block text-xs text-muted-foreground">{t("archivedOn", { time: relativeTime(c.updatedAt, now, locale) })}</span>
                    </span>
                    <button type="button" onClick={() => restore([c.id])} className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-card px-2.5 text-xs font-medium outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                      <ArchiveRestoreIcon className="size-3.5" />
                      {t("restore")}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

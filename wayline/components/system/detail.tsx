"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { Check, ChevronLeft, ChevronRight, Copy, Link2, Printer, Star } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"
import { useFavorites } from "@/lib/favorites"
import type { EntityType } from "@/lib/domain/types"
import { ALL_VOCABS, type StatusDef, type VocabName, type Family } from "@/lib/domain/status"
import { FAMILY_CLASS } from "./status-badge"
import { useFormat } from "@/lib/format"
import { useDb, useNow } from "@/lib/data/store"
import { UserAvatar } from "@/components/shell/user-menu"
import { USERS } from "@/lib/data/seed/catalog"
import { entityHref, typeOfId } from "@/lib/domain/ids"
import { EntityLink } from "./entity"
import { Card } from "./page"
import { toast } from "sonner"

/** Copy link · print · favorite · previous/next record ([ and ] keys). */
export function RecordActions({ type, id, label, prev, next, children }: { type: EntityType; id: string; label: string; prev?: string | null; next?: string | null; children?: React.ReactNode }) {
  const router = useRouter()
  const fav = useFavorites((s) => s.items.some((x) => x.href === entityHref(type, id)))
  const toggle = useFavorites((s) => s.toggle)
  const [copied, setCopied] = useState(false)
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable || e.metaKey || e.ctrlKey || document.querySelector("[role=dialog][data-state=open]")) return
      if (e.key === "[" && prev) router.push(entityHref(type, prev))
      if (e.key === "]" && next) router.push(entityHref(type, next))
    }
    window.addEventListener("keydown", on)
    return () => window.removeEventListener("keydown", on)
  }, [prev, next, router, type])
  return (
    <div className="flex items-center gap-1.5 print:hidden">
      {children}
      <div className="flex items-center rounded-[10px] border bg-surface">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={fav ? "Remove from favorites" : "Add to favorites"} onClick={() => toggle({ type, id, label, href: entityHref(type, id) })}>
              <Star className={cn(fav && "fill-current text-warning-line")} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{fav ? "Unpin" : "Pin to sidebar"}</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Copy link"
              onClick={() => {
                navigator.clipboard?.writeText(location.href)
                setCopied(true)
                toast.success("Link copied")
                setTimeout(() => setCopied(false), 1200)
              }}
            >
              {copied ? <Check className="text-success-fg" /> : <Link2 />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Copy link</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Print" onClick={() => window.print()}>
              <Printer />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Print or save as PDF</TooltipContent>
        </Tooltip>
        <span className="mx-0.5 h-5 w-px bg-border" />
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Previous record" disabled={!prev} asChild={!!prev}>
              {prev ? (
                <Link href={entityHref(type, prev)}>
                  <ChevronLeft className="rtl:-scale-x-100" />
                </Link>
              ) : (
                <ChevronLeft className="rtl:-scale-x-100" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Previous [</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label="Next record" disabled={!next} asChild={!!next}>
              {next ? (
                <Link href={entityHref(type, next)}>
                  <ChevronRight className="rtl:-scale-x-100" />
                </Link>
              ) : (
                <ChevronRight className="rtl:-scale-x-100" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Next ]</TooltipContent>
        </Tooltip>
      </div>
    </div>
  )
}

/** Lifecycle stepper read from status.ts, with timestamps where known. */
export function StatusStepper<V extends VocabName>({ vocab, flow, current, times, className }: { vocab: V; flow: string[]; current: string; times?: Partial<Record<string, number>>; className?: string }) {
  const f = useFormat()
  const now = useNow(60_000)
  const defs = ALL_VOCABS[vocab] as Record<string, StatusDef>
  const idx = flow.indexOf(current)
  const off = idx < 0
  return (
    <ol className={cn("flex w-full items-start overflow-x-auto rounded-[var(--radius)] border bg-surface px-2 py-3 shadow-card", className)} aria-label="Lifecycle">
      {flow.map((s, i) => {
        const done = !off && i < idx
        const cur = !off && i === idx
        const d = defs[s]
        return (
          <li key={s} className="relative flex min-w-[110px] flex-1 flex-col items-center gap-1.5 px-1 text-center" aria-current={cur ? "step" : undefined}>
            {i > 0 && <span aria-hidden className={cn("absolute top-3 h-0.5", done || cur ? "bg-success-line" : "bg-border")} style={{ insetInlineStart: "calc(-50% + 16px)", insetInlineEnd: "calc(50% + 16px)" }} />}
            <span className={cn("relative z-[1] flex size-6 items-center justify-center rounded-full border-2", done ? "border-success-line bg-success-line text-white" : cur ? cn("border-transparent", FAMILY_CLASS[d.family].dot, "text-white") : "border-border-strong bg-surface text-faint-foreground")}>
              {done ? <Check className="size-3.5" strokeWidth={3} /> : <d.icon className="size-3" strokeWidth={2.4} />}
            </span>
            <span className={cn("text-[12px] leading-tight", cur ? "font-semibold" : done ? "text-foreground" : "text-muted-foreground")}>{d.label}</span>
            {times?.[s] ? <span className="num text-[11px] text-faint-foreground">{f.when(times[s]!, now)}</span> : <span className="h-[14px]" />}
          </li>
        )
      })}
    </ol>
  )
}

export interface TimelineItem {
  id: string
  at: number
  title: React.ReactNode
  detail?: React.ReactNode
  family: Family
  actor?: string
  icon?: React.ComponentType<{ className?: string }>
  future?: boolean
}

/** Vertical timeline with the route-line motif: solid for what happened, dashed for what's planned. */
export function Timeline({ items, empty = "Nothing yet." }: { items: TimelineItem[]; empty?: string }) {
  const f = useFormat()
  const now = useNow(30_000)
  if (!items.length) return <p className="py-6 text-center text-[13px] text-muted-foreground">{empty}</p>
  return (
    <ol className="relative">
      {items.map((it, i) => {
        const user = it.actor ? USERS.find((u) => u[0] === it.actor) : undefined
        const last = i === items.length - 1
        return (
          <li key={it.id} className="relative flex gap-3 pb-4 last:pb-0">
            {!last && <span aria-hidden className={cn("absolute start-[11px] top-6 bottom-0 w-0", it.future || items[i + 1]?.future ? "border-s-2 border-dashed border-border-strong" : "border-s-2 border-success-line/50")} />}
            <span className={cn("relative z-[1] mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full", it.future ? "border-2 border-dashed border-border-strong bg-surface" : cn(FAMILY_CLASS[it.family].bg, FAMILY_CLASS[it.family].text))}>
              {it.icon ? <it.icon className="size-3.5" /> : <span className={cn("size-2 rounded-full", FAMILY_CLASS[it.family].dot)} />}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className={cn("text-[13px] font-medium", it.future && "text-muted-foreground")}>{it.title}</p>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <time tabIndex={0} className="num text-[12px] text-faint-foreground">
                      {it.future && f.day(it.at, now) === "Today" ? `ETA ${f.time(it.at)}` : f.when(it.at, now)}
                    </time>
                  </TooltipTrigger>
                  <TooltipContent>{f.dateTime(it.at)}</TooltipContent>
                </Tooltip>
              </div>
              {it.detail && <div className="mt-0.5 text-[12.5px] text-muted-foreground">{it.detail}</div>}
              {user && (
                <p className="mt-1 flex items-center gap-1.5 text-[12px] text-faint-foreground">
                  <UserAvatar name={user[1]} hue={[...user[1]].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7) % 360} size={16} /> {user[1]}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** The activity log entries for a record, newest first, with field diffs. */
export function ActivityCard({ type, id, extra = [] }: { type: EntityType; id: string; extra?: TimelineItem[] }) {
  const db = useDb()
  const items = useMemo(() => {
    const list: TimelineItem[] = db.activity
      .filter((e) => e.entity.id === id || (e.summary.includes(id) && e.entity.type !== type))
      .slice(0, 30)
      .map((e) => ({
        id: e.id,
        at: e.at,
        title: <Linkify text={e.summary} />,
        detail: e.diff?.length ? (
          <span className="flex flex-wrap gap-x-3">
            {e.diff.map((d) => (
              <span key={d.field}>
                {d.field}: <span className="line-through decoration-critical-line/60">{d.from}</span> → <span className="font-medium text-foreground">{d.to}</span>
              </span>
            ))}
          </span>
        ) : undefined,
        family: (e.action.includes("cancel") ? "neutral" : e.action.includes("hold") ? "warning" : e.action.includes("fail") ? "critical" : "info") as Family,
        actor: e.actor === "system" ? undefined : e.actor,
      }))
    return [...extra, ...list].sort((a, b) => b.at - a.at)
  }, [db, id, type, extra])
  return (
    <Card title="Activity" description="Everything that happened to this record">
      <Timeline items={items} empty="No activity recorded yet." />
    </Card>
  )
}

/** Turns IDs inside a sentence into links. */
export function Linkify({ text }: { text: string }) {
  const parts = text.split(/(\b(?:ORD|SHP|RT|PO|TRF|ADJ)-[\dA-Z-]+\b|\b(?:TRK|VAN|RFR|BIKE|DRV|CLI|SUP)-\d+\b|\bWH-(?:NY|NJ)-[A-Z]\b)/g)
  return (
    <>
      {parts.map((p, i) => {
        const t = typeOfId(p)
        return t ? <EntityLink key={i} type={t} id={p} preview={false} /> : <span key={i}>{p}</span>
      })}
    </>
  )
}

/** Copy-to-clipboard ID chip whose icon morphs to a check for 1.2 s. */
export function CopyId({ id }: { id: string }) {
  const [ok, setOk] = useState(false)
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(id)
        setOk(true)
        setTimeout(() => setOk(false), 1200)
      }}
      className="num inline-flex items-center gap-1 rounded-md px-1 text-muted-foreground hover:bg-accent hover:text-foreground"
      aria-label={`Copy ${id}`}
    >
      {id}
      {ok ? <Check className="size-3 text-success-fg" /> : <Copy className="size-3" />}
    </button>
  )
}

/** Neighbouring IDs in a list (for prev/next). */
export function neighbours(ids: string[], id: string): [string | null, string | null] {
  const i = ids.indexOf(id)
  if (i < 0) return [null, null]
  return [ids[i - 1] ?? null, ids[i + 1] ?? null]
}

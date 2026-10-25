"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { AtSign, Bell, BellOff, CheckCheck, Settings } from "lucide-react"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useExceptions } from "@/lib/data/hooks"
import { useData, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { FAMILY_CLASS } from "@/components/system/status-badge"
import { SEVERITY, type Family } from "@/lib/domain/status"
import { entityHref } from "@/lib/domain/ids"
import { cn } from "@/lib/utils"
import { useSettings } from "@/lib/settings"
import { acknowledgeException } from "@/lib/api"
import type { EntityType } from "@/lib/domain/types"
import { localMinutes } from "@/lib/data/time"

interface Note {
  id: string
  at: number
  family: Family
  title: string
  detail: string
  href: string
  mention?: boolean
  critical?: boolean
  exceptionId?: string
  acked?: boolean
}

const MENTIONS: Array<{ from: string; ago: number; type: EntityType; text: string }> = [
  { from: "Samira Khan", ago: 34, type: "route", text: "can you take a look at the Bronx stops on this one before 1 PM?" },
  { from: "Marcus Reed", ago: 190, type: "po", text: "short receipt logged, photos attached. Need finance to chase." },
  { from: "Keisha Grant", ago: 420, type: "order", text: "client called, they want the window moved to the afternoon." },
]

export function useNotes(): Note[] {
  const ex = useExceptions()
  const db = useData((s) => s.db)
  const now = useNow(15_000)
  return useMemo(() => {
    const notes: Note[] = ex
      .filter((x) => x.state !== "resolved" && x.state !== "snoozed")
      .map((x) => ({
        id: x.id,
        at: x.at,
        family: SEVERITY[x.severity].family,
        title: x.title,
        detail: x.detail,
        href: `/exceptions?x=${encodeURIComponent(x.id)}`,
        critical: x.severity === "critical",
        exceptionId: x.id,
        acked: x.state === "acknowledged",
      }))
    if (db) {
      const route = db.routes.find((r) => r.vehicle === "TRK-208" && r.date <= now && r.date > now - 86_400_000)
      const po = db.pos.find((p) => p.status === "partial")
      const order = db.orders.find((o) => o.status === "pending_review")
      const ids: Record<string, string | undefined> = { route: route?.id, po: po?.id, order: order?.id }
      for (const m of MENTIONS) {
        const id = ids[m.type]
        if (!id) continue
        notes.push({ id: `mention-${m.type}`, at: now - m.ago * 60_000, family: "planned", title: `${m.from} mentioned you on ${id}`, detail: `“${m.text}”`, href: entityHref(m.type, id), mention: true })
      }
    }
    return notes.sort((a, b) => b.at - a.at)
  }, [ex, db, now])
}

export function NotificationsBell() {
  const notes = useNotes()
  const read = useData((s) => s.overlay.read)
  const commit = useData((s) => s.commit)
  const now = useNow(15_000)
  const quiet = useSettings((s) => s.quietHours)
  const tz = useSettings((s) => s.timeZone)
  const f = useFormat()
  const [tab, setTab] = useState<"all" | "mentions" | "critical">("all")
  const unread = notes.filter((n) => !read.has(n.id)).length
  const shown = notes.filter((n) => (tab === "mentions" ? n.mention : tab === "critical" ? n.critical : true))
  const groups = useMemo(() => {
    const g: Array<[string, Note[]]> = [["Now", []], ["Today", []], ["Earlier", []]]
    for (const n of shown) {
      const age = now - n.at
      if (age < 60 * 60_000) g[0][1].push(n)
      else if (age < 18 * 3_600_000) g[1][1].push(n)
      else g[2][1].push(n)
    }
    return g.filter(([, l]) => l.length)
  }, [shown, now])
  const inQuiet = (() => {
    if (!quiet.enabled || !now) return false
    const m = localMinutes(now, tz)
    const [fh, fm] = quiet.from.split(":").map(Number)
    const [th, tm] = quiet.to.split(":").map(Number)
    const a = fh * 60 + fm
    const b = th * 60 + tm
    return a > b ? m >= a || m < b : m >= a && m < b
  })()

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`} className="relative">
          <Bell />
          {unread > 0 && (
            <span className="num absolute -end-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-background bg-critical-line px-1 text-[9.5px] font-semibold leading-none text-white">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(420px,calc(100vw-24px))] p-0">
        <div className="flex items-center justify-between px-4 pt-3.5 pb-2">
          <p className="text-[15px] font-semibold">Notifications</p>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" disabled={!unread} onClick={() => commit({ t: "notification.read", at: Date.now(), ids: notes.map((n) => n.id) })}>
              <CheckCheck /> Mark all read
            </Button>
            <Button variant="ghost" size="icon-sm" asChild aria-label="Notification settings">
              <Link href="/settings/notifications">
                <Settings />
              </Link>
            </Button>
          </div>
        </div>
        <div className="px-4 pb-2">
          <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
            <TabsList className="w-full">
              <TabsTrigger value="all">All</TabsTrigger>
              <TabsTrigger value="mentions">Mentions</TabsTrigger>
              <TabsTrigger value="critical">Critical</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        {inQuiet && (
          <p className="mx-4 mb-2 flex items-center gap-2 rounded-md bg-surface-sunken px-2.5 py-1.5 text-[12px] text-muted-foreground">
            <BellOff className="size-3.5" /> Quiet hours ({quiet.from}–{quiet.to}): only critical alerts send push and SMS.
          </p>
        )}
        <div className="max-h-[min(520px,70vh)] overflow-y-auto pb-2">
          {groups.length === 0 && (
            <div className="px-6 py-10 text-center">
              <AtSign className="mx-auto size-5 text-faint-foreground" />
              <p className="mt-2 font-medium">Nothing here</p>
              <p className="text-[13px] text-muted-foreground">Mentions and alerts for you will show up here.</p>
            </div>
          )}
          {groups.map(([label, list]) => (
            <div key={label}>
              <p className="micro px-4 pt-2 pb-1 text-faint-foreground">{label}</p>
              <ul>
                {list.map((n) => (
                  <li key={n.id} className={cn("group relative flex gap-3 px-4 py-2.5 hover:bg-accent", !read.has(n.id) && "bg-[color-mix(in_oklch,var(--signal)_5%,transparent)]")}>
                    <span className={cn("mt-1.5 size-2 shrink-0 rounded-full", FAMILY_CLASS[n.family].dot)} aria-hidden />
                    <div className="min-w-0 flex-1">
                      <Link href={n.href} onClick={() => commit({ t: "notification.read", at: Date.now(), ids: [n.id] })} className="block text-[13px] font-medium leading-snug after:absolute after:inset-0">
                        {n.title}
                      </Link>
                      <p className="mt-0.5 line-clamp-2 text-[12.5px] text-muted-foreground">{n.detail}</p>
                      <div className="mt-1 flex items-center gap-2 text-[12px] text-faint-foreground">
                        <span className="num">{f.relative(n.at, now)}</span>
                        {n.exceptionId && !n.acked && (
                          <button
                            type="button"
                            className="relative z-10 rounded px-1.5 py-0.5 font-medium text-signal-ink hover:bg-accent"
                            onClick={() => {
                              acknowledgeException(n.exceptionId!)
                              commit({ t: "notification.read", at: Date.now(), ids: [n.id] })
                            }}
                          >
                            Acknowledge
                          </button>
                        )}
                        {n.acked && <span className="text-info-fg">Acknowledged</span>}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  )
}

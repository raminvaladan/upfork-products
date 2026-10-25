"use client"

import Link from "next/link"
import { useEffect, useMemo, useRef, useState } from "react"
import { AtSign, CircleCheck, Copy, Eye, FileText, Mail, MessageSquareText, Phone, Send, TriangleAlert, Upload } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/system/page"
import { Badge, StatusBadge } from "@/components/system/status-badge"
import { UserAvatar, useCurrentUser } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { cn } from "@/lib/utils"
import { hashString } from "@/lib/data/seed/rng"
import { documentStatus, type HealthBand, type PartnerDocument } from "@/lib/data/selectors/network"
import type { StatusDef } from "@/lib/domain/status"
import type { Contact, ServiceLevel } from "@/lib/domain/types"
import { DAY, HOUR } from "@/lib/data/time"

export const SERVICE_LABEL: Record<ServiceLevel, string> = { same_day: "Same-day", next_day: "Next-day", standard: "Standard", scheduled: "Scheduled" }

/** Account / supplier health bands. Not a lifecycle status, so it lives here rather than in status.ts. */
export const HEALTH: Record<HealthBand, StatusDef> = {
  healthy: { label: "Healthy", family: "success", icon: CircleCheck, hint: "Score 80 or more" },
  watch: { label: "Watch", family: "warning", icon: Eye, hint: "Score 60–79: one area is slipping" },
  at_risk: { label: "At risk", family: "critical", icon: TriangleAlert, hint: "Score below 60: act this week" },
}

export function HealthBadge({ band, score, size = "sm", className }: { band: HealthBand; score?: number; size?: "sm" | "md"; className?: string }) {
  return <Badge def={HEALTH[band]} size={size} label={score !== undefined ? `${HEALTH[band].label} · ${score}` : undefined} className={className} />
}

/** Reads and writes a small JSON value in localStorage (per browser), surviving private mode failures. */
export function useLocalList<T>(key: string, initial: T[] = []) {
  const [list, setList] = useState<T[]>(initial)
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) setList(JSON.parse(raw) as T[])
    } catch {}
  }, [key])
  const save = (next: T[]) => {
    setList(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
    } catch {}
  }
  return [list, save] as const
}

// ── Contacts ───────────────────────────────────────────────────────────────────────────────────────────────
export function ContactsCard({ contacts, title = "Contacts" }: { contacts: Contact[]; title?: string }) {
  return (
    <Card title={title} description={`${contacts.length} ${contacts.length === 1 ? "person" : "people"} on file`}>
      <ul className="divide-y divide-dashed">
        {contacts.map((c) => (
          <li key={c.email} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
            <UserAvatar name={c.name} hue={hashString(c.name) % 360} size={32} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{c.name}</p>
              <p className="truncate text-[12px] text-muted-foreground">{c.role}</p>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[12px]">
                <a href={`mailto:${c.email}`} className="inline-flex min-w-0 items-center gap-1 text-signal-ink hover:underline">
                  <Mail className="size-3.5 shrink-0" />
                  <span className="truncate">{c.email}</span>
                </a>
                <a href={`tel:${c.phone.replace(/[^\d+]/g, "")}`} className="num inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                  <Phone className="size-3.5" />
                  {c.phone}
                </a>
              </div>
            </div>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={`Copy ${c.name}'s email`}
                  onClick={() => {
                    navigator.clipboard?.writeText(c.email)
                    toast.success("Email copied", { description: c.email })
                  }}
                >
                  <Copy />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Copy email</TooltipContent>
            </Tooltip>
          </li>
        ))}
      </ul>
    </Card>
  )
}

// ── Documents ──────────────────────────────────────────────────────────────────────────────────────────────
interface UploadedDoc {
  id: string
  name: string
  at: number
  size: number
}

/** Contracts and certificates with expiry states (shared Valid / Expiring / Expired thresholds). */
export function DocumentsCard({ docs, storageKey, description }: { docs: PartnerDocument[]; storageKey: string; description?: string }) {
  const f = useFormat()
  const now = useNow(60_000)
  const [uploads, setUploads] = useLocalList<UploadedDoc>(`wayline:docs:${storageKey}`)
  const input = useRef<HTMLInputElement>(null)
  const expiring = docs.filter((d) => documentStatus(d, now) === "expiring" || documentStatus(d, now) === "expired").length
  return (
    <Card
      title="Documents"
      description={description ?? (expiring ? `${expiring} need${expiring === 1 ? "s" : ""} renewing` : "Everything on file is current")}
      actions={
        <>
          <input
            ref={input}
            type="file"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (!file) return
              setUploads([{ id: `${Date.now()}`, name: file.name, at: now, size: file.size }, ...uploads].slice(0, 6))
              toast.success("Document added", { description: `${file.name} is stored in this browser only (demo).` })
              e.target.value = ""
            }}
          />
          <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
            <Upload /> Upload
          </Button>
        </>
      }
    >
      <ul className="divide-y divide-dashed">
        {docs.map((d) => {
          const st = documentStatus(d, now)
          return (
            <li key={d.id} className="flex items-start gap-3 py-2.5 first:pt-0 last:pb-0">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px] border bg-surface-sunken text-muted-foreground">
                <FileText className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium">{d.name}</p>
                <p className="num truncate text-[12px] text-muted-foreground">{d.number}</p>
                <p className="text-[12px] text-faint-foreground">{d.expiresAt ? `Expires ${f.date(d.expiresAt)}` : "No expiry"}</p>
              </div>
              {st ? <StatusBadge vocab="doc" status={st} /> : <span className="micro mt-1 text-faint-foreground">{d.kind}</span>}
            </li>
          )
        })}
        {uploads.map((u) => (
          <li key={u.id} className="flex items-start gap-3 py-2.5 last:pb-0">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-dashed bg-surface text-signal-ink">
              <Upload className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium">{u.name}</p>
              <p className="text-[12px] text-faint-foreground">
                Uploaded {f.relative(u.at, now)} · <span className="num">{Math.max(1, Math.round(u.size / 1024))} KB</span>
              </p>
            </div>
            <span className="micro mt-1 text-faint-foreground">This browser</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

// ── Notes with @mentions ───────────────────────────────────────────────────────────────────────────────────
interface Note {
  id: string
  author: string
  at: number
  text: string
}

const NOTE_SEEDS = [
  "Receiving closes at 3 PM on Fridays — book the morning windows. @{ops} please keep Friday slots clear.",
  "Asked for photo POD on every pallet delivery after last month's dispute. Drivers briefed.",
  "Prefers one consolidated delivery per site per day. @{ops} flagged two split shipments last week.",
  "Quarterly review booked. @{ops} to bring the on-time trend and the damage report.",
]

/** Notes thread for a record, with an @mention picker over the team (stored per browser; seeded notes are shared). */
export function NotesCard({ entity, seedAuthor, extraSeed }: { entity: string; seedAuthor: string; extraSeed?: string }) {
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const me = useCurrentUser()
  const users = useMemo(() => db.users.filter((u) => u.status === "active"), [db.users])
  const byName = useMemo(() => new Map(users.map((u) => [u.name, u])), [users])
  const seed = useMemo<Note[]>(() => {
    const h = hashString(entity)
    const author = db.users.find((u) => u.id === seedAuthor)?.name
    const ops = author === "Samira Khan" ? "Keisha Grant" : "Samira Khan"
    const fill = (t: string) => t.replace("{ops}", ops)
    const out: Note[] = [{ id: `${entity}-n1`, author: seedAuthor, at: db.anchor - ((h % 9) + 2) * DAY - 3 * HOUR, text: fill(NOTE_SEEDS[h % NOTE_SEEDS.length]) }]
    if (extraSeed) out.push({ id: `${entity}-n0`, author: seedAuthor, at: db.anchor - ((h % 30) + 14) * DAY, text: extraSeed })
    return out
  }, [entity, seedAuthor, extraSeed, db.users, db.anchor])
  const [mine, setMine] = useLocalList<Note>(`wayline:notes:${entity}`)
  const [text, setText] = useState("")
  const [query, setQuery] = useState<string | null>(null)
  const [hi, setHi] = useState(0)
  const ta = useRef<HTMLTextAreaElement>(null)
  const matches = query === null ? [] : users.filter((u) => u.name.toLowerCase().includes(query.toLowerCase())).slice(0, 5)

  const onChange = (v: string) => {
    setText(v)
    const caret = ta.current?.selectionStart ?? v.length
    const m = v.slice(0, caret).match(/@([A-Za-z]*)$/)
    setQuery(m ? m[1] : null)
    setHi(0)
  }
  const pick = (name: string) => {
    const caret = ta.current?.selectionStart ?? text.length
    const before = text.slice(0, caret).replace(/@([A-Za-z]*)$/, `@${name} `)
    const next = before + text.slice(caret)
    setText(next)
    setQuery(null)
    requestAnimationFrame(() => {
      ta.current?.focus()
      ta.current?.setSelectionRange(before.length, before.length)
    })
  }
  const post = () => {
    const body = text.trim()
    if (!body) return
    setMine([{ id: `${Date.now()}`, author: me.id, at: now, text: body }, ...mine])
    setText("")
    const mentioned = users.filter((u) => body.includes(`@${u.name}`))
    toast.success("Note added", { description: mentioned.length ? `${mentioned.map((u) => u.name).join(", ")} ${mentioned.length === 1 ? "was" : "were"} notified (demo).` : "Visible to everyone with access to this record." })
  }
  const notes = [...mine, ...seed].sort((a, b) => b.at - a.at)

  return (
    <Card title="Notes" description="Type @ to mention a teammate">
      <div className="relative">
        <Textarea
          ref={ta}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => {
            if (query !== null && matches.length && ["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(e.key)) {
              e.preventDefault()
              if (e.key === "ArrowDown") setHi((i) => (i + 1) % matches.length)
              else if (e.key === "ArrowUp") setHi((i) => (i - 1 + matches.length) % matches.length)
              else if (e.key === "Escape") setQuery(null)
              else pick(matches[hi].name)
            } else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault()
              post()
            }
          }}
          placeholder="Add a note for the team…"
          aria-label="New note"
          aria-autocomplete="list"
          aria-expanded={query !== null && matches.length > 0}
          className="min-h-20 resize-none text-[13px]"
        />
        {query !== null && matches.length > 0 && (
          <ul role="listbox" aria-label="Mention a teammate" className="absolute inset-x-0 top-full z-20 mt-1 overflow-hidden rounded-[10px] border bg-surface-raised p-1 shadow-float">
            {matches.map((u, i) => (
              <li key={u.id} role="option" aria-selected={i === hi}>
                <button
                  type="button"
                  onMouseDown={(e) => (e.preventDefault(), pick(u.name))}
                  onMouseEnter={() => setHi(i)}
                  className={cn("flex w-full items-center gap-2 rounded-[7px] px-2 py-1.5 text-start text-[13px]", i === hi && "bg-accent")}
                >
                  <UserAvatar name={u.name} hue={u.hue} size={22} />
                  <span className="font-medium">{u.name}</span>
                  <span className="truncate text-[12px] text-muted-foreground">{u.title}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="flex items-center gap-1 text-[12px] text-faint-foreground">
          <AtSign className="size-3.5" /> mentions notify by email
        </span>
        <Button size="sm" onClick={post} disabled={!text.trim()}>
          <Send /> Post note
        </Button>
      </div>
      <ul className="mt-4 space-y-3">
        {notes.map((n) => {
          const author = db.users.find((u) => u.id === n.author)
          return (
            <li key={n.id} className="flex gap-2.5">
              <UserAvatar name={author?.name ?? "Wayline"} hue={author?.hue ?? 120} size={26} />
              <div className="min-w-0 flex-1 rounded-[10px] bg-surface-sunken px-3 py-2">
                <p className="flex flex-wrap items-baseline justify-between gap-x-2 text-[12px]">
                  <span className="font-semibold">{author?.name ?? "Wayline"}</span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <time tabIndex={0} className="num text-faint-foreground">
                        {f.relative(n.at, now)}
                      </time>
                    </TooltipTrigger>
                    <TooltipContent>{f.dateTime(n.at)}</TooltipContent>
                  </Tooltip>
                </p>
                <p className="mt-0.5 text-[13px] leading-relaxed break-words">
                  <MentionText text={n.text} names={byName} />
                </p>
              </div>
            </li>
          )
        })}
        {notes.length === 0 && (
          <li className="flex flex-col items-center gap-1 py-4 text-center text-[13px] text-muted-foreground">
            <MessageSquareText className="size-5 text-faint-foreground" /> No notes yet.
          </li>
        )}
      </ul>
    </Card>
  )
}

function MentionText({ text, names }: { text: string; names: Map<string, { id: string; name: string }> }) {
  const list = [...names.keys()].sort((a, b) => b.length - a.length).map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  if (!list.length) return <>{text}</>
  const parts = text.split(new RegExp(`(@(?:${list.join("|")}))`, "g"))
  return (
    <>
      {parts.map((p, i) => {
        const u = p.startsWith("@") ? names.get(p.slice(1)) : undefined
        return u ? (
          <Link key={i} href={`/settings/team?user=${u.id}`} className="rounded-[5px] bg-planned-bg px-1 font-medium text-planned-fg hover:underline">
            {p}
          </Link>
        ) : (
          <span key={i}>{p}</span>
        )
      })}
    </>
  )
}

/** Compact label/value used under charts and in KPI side panels. */
export function MiniStat({ label, value, hint, className }: { label: string; value: React.ReactNode; hint?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0", className)}>
      <p className="truncate text-[12px] text-muted-foreground">{label}</p>
      <p className="num truncate text-[15px] font-semibold">{value}</p>
      {hint && <p className="truncate text-[11.5px] text-faint-foreground">{hint}</p>}
    </div>
  )
}

/** "Your role can't…" wrapper: keeps the control visible but disabled, with the reason in a tooltip. */
export function CanTooltip({ allowed, reason, children }: { allowed: boolean; reason: string; children: React.ReactElement }) {
  if (allowed) return children
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className="inline-flex">
          {children}
        </span>
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  )
}

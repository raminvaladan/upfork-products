"use client"

import { useEffect, useRef, useState } from "react"
import { CheckCheck, PhoneCall, SendHorizontal } from "lucide-react"
import { toast } from "sonner"
import { Card } from "@/components/system/page"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { UserAvatar, useCurrentUser } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat, type Formatter } from "@/lib/format"
import { DOC_LABEL, docsState, driverLive } from "@/lib/data/selectors/ops"
import { SITE_BY_ID } from "@/lib/data/network"
import { MINUTE } from "@/lib/data/time"
import type { DB } from "@/lib/data/db-types"
import type { Driver } from "@/lib/domain/types"
import { cn } from "@/lib/utils"

interface Message {
  id: string
  from: "dispatch" | "driver"
  text: string
  at: number
  read?: boolean
}

const QUICK = ["What's your ETA?", "Take your break when you can.", "Call me when you're parked.", "Next customer moved to the afternoon."]

/** A few believable messages from today, built from the driver's live situation. */
function seed(db: DB, d: Driver, now: number, me: string, f: Formatter): Message[] {
  const first = d.name.split(" ")[0]
  const l = driverLive(db, d, now)
  const docs = docsState(d.docs, now)
  const out: Message[] = []
  const add = (from: Message["from"], text: string, at: number) => out.push({ id: `m${out.length}`, from, text, at, read: true })
  if (l.status === "blocked") {
    const doc = docs.expired[0]
    add("dispatch", `Hi ${first}, your ${DOC_LABEL[doc.kind].toLowerCase()} expired, so the system has you blocked from dispatch until we have a new one on file.`, now - 3 * 60 * MINUTE)
    add("driver", "Sorry, lost track of it. I booked the exam for tomorrow at 8.", now - 170 * MINUTE)
    add("dispatch", "Thanks. Send a photo of the new card and I'll upload it straight away.", now - 165 * MINUTE)
    return out
  }
  if (l.status === "on_leave") {
    add("dispatch", `Enjoy the time off, ${first}. Your Thursday route is covered.`, now - 26 * 60 * MINUTE)
    add("driver", "Thanks! Back as planned, see you then.", now - 25 * 60 * MINUTE)
    return out
  }
  const rl = l.route
  if (rl && rl.departed) {
    const r = rl.route
    add("dispatch", `Morning ${first} — you're on ${r.vehicle} today, ${rl.total} stops. ${me} on the desk if you need anything.`, r.departAt - 25 * MINUTE)
    add("driver", "Loaded and rolling. Lift gate checked.", r.departAt + 3 * MINUTE)
    const delay = r.delays.find((x) => x.at <= now)
    if (delay && rl.delayMin >= 5) {
      add("driver", `${delay.cause} on ${delay.road.split(" · ").pop()}. Barely moving.`, Math.min(now - 4 * MINUTE, delay.at + 6 * MINUTE))
      add("dispatch", "Seen it on the map. I've sent the next customers your new ETA, no need to call them.", Math.min(now - 2 * MINUTE, delay.at + 9 * MINUTE))
    } else if (rl.next) {
      const site = SITE_BY_ID.get(rl.next.site)
      add("dispatch", `Heads up: the customer at ${site?.street ?? "the next stop"} asked for the side entrance.`, Math.max(r.departAt + 20 * MINUTE, now - 35 * MINUTE))
      add("driver", "Got it, thanks.", Math.max(r.departAt + 22 * MINUTE, now - 33 * MINUTE))
    }
    return out
  }
  if (rl && !rl.departed) {
    add("dispatch", `Hi ${first}, ${rl.route.id} on ${rl.route.vehicle} departs at ${f.time(rl.route.departAt)}. Dock 4 is yours.`, now - 50 * MINUTE)
    add("driver", "On my way in.", now - 46 * MINUTE)
    return out
  }
  add("dispatch", `${first}, could you take an extra stop in the morning if we get a late order?`, now - 4 * 60 * MINUTE)
  add("driver", "Sure, just send it before 7.", now - 235 * MINUTE)
  return out
}

function reply(text: string): string {
  const t = text.toLowerCase()
  if (/eta|how long|when/.test(t)) return "About 15 minutes out, traffic's moving now."
  if (/break/.test(t)) return "Will do after this stop."
  if (/call/.test(t)) return "Parked in 5, I'll ring you."
  if (/moved|reschedul|afternoon/.test(t)) return "Noted, I'll swap it with the next one."
  return "Copy that."
}

/** UI-only chat with the driver: messages live in component state (nothing is sent in the demo). */
export function MessagesPanel({ driver: d }: { driver: Driver }) {
  const db = useDb()
  const now = useNow(1_000)
  const f = useFormat()
  const me = useCurrentUser()
  const first = d.name.split(" ")[0]
  const [list, setList] = useState<Message[]>(() => seed(db, d, now, me?.name.split(" ")[0] ?? "Dispatch", f))
  const [text, setText] = useState("")
  const [typing, setTyping] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([])
  const seq = useRef(0)
  const live = driverLive(db, d, now)

  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: "smooth" })
  }, [list.length, typing])
  useEffect(() => {
    inputRef.current?.focus({ preventScroll: true })
  }, [])

  const canReply = live.status !== "on_leave" && live.status !== "off_duty"

  const send = (body: string) => {
    const msg = body.trim()
    if (!msg) return
    seq.current += 1
    const id = `u${seq.current}`
    setList((l) => [...l, { id, from: "dispatch", text: msg, at: now }])
    setText("")
    if (!canReply) return
    timers.current.push(setTimeout(() => setList((l) => l.map((m) => (m.id === id ? { ...m, read: true } : m))), 1200))
    timers.current.push(setTimeout(() => setTyping(true), 1600))
    timers.current.push(
      setTimeout(() => {
        setTyping(false)
        setList((l) => [...l, { id: `r${id}`, from: "driver", text: reply(msg), at: now + 3_000, read: true }])
      }, 3600),
    )
  }

  return (
    <Card flush className="overflow-hidden">
      <header className="flex flex-wrap items-center gap-3 border-b px-[var(--card-p)] py-3">
        <UserAvatar name={d.name} hue={d.hue} size={38} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 text-[14px] font-semibold">
            {d.name} <StatusBadge vocab="driver" status={live.status} />
          </p>
          <p className="truncate text-[12.5px] text-muted-foreground">
            {live.vehicle ? (
              <>
                On <EntityLink type="vehicle" id={live.vehicle.id} /> · {live.route ? `${live.route.done} of ${live.route.total} stops done` : live.reason}
              </>
            ) : (
              live.reason
            )}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => toast(`Calling ${d.name}…`, { description: `${d.phone} (demo — no call is placed)` })}>
          <PhoneCall /> Call
        </Button>
      </header>
      <div ref={scroller} className="h-[min(460px,60dvh)] space-y-2 overflow-y-auto bg-surface-sunken/50 px-[var(--card-p)] py-4" role="log" aria-live="polite" aria-label={`Conversation with ${d.name}`}>
        <p className="micro mx-auto w-fit rounded-full bg-surface px-2.5 py-1 text-faint-foreground">Today</p>
        {list.map((m, i) => {
          const mine = m.from === "dispatch"
          const grouped = list[i - 1]?.from === m.from
          return (
            <div key={m.id} className={cn("flex items-end gap-2 fade-up", mine ? "justify-end" : "justify-start", grouped && "-mt-1")}>
              {!mine && <span className="w-7 shrink-0">{!grouped && <UserAvatar name={d.name} hue={d.hue} size={26} />}</span>}
              <div className={cn("max-w-[78%] rounded-[16px] px-3.5 py-2 text-[13.5px] leading-snug", mine ? "rounded-ee-[6px] bg-[color-mix(in_oklch,var(--signal)_32%,var(--surface))] text-foreground" : "rounded-es-[6px] border bg-surface")}>
                <p className="whitespace-pre-wrap break-words">{m.text}</p>
                <p className={cn("num mt-0.5 flex items-center justify-end gap-1 text-[10.5px]", mine ? "text-muted-foreground" : "text-faint-foreground")}>
                  {f.time(m.at)}
                  {mine && <CheckCheck className={cn("size-3", m.read ? "opacity-100" : "opacity-40")} aria-label={m.read ? "Read" : "Delivered"} />}
                </p>
              </div>
            </div>
          )
        })}
        {typing && (
          <div className="flex items-end gap-2">
            <span className="w-7 shrink-0" />
            <div className="flex items-center gap-1 rounded-[16px] rounded-es-[6px] border bg-surface px-3.5 py-3" aria-label={`${first} is typing`}>
              {[0, 1, 2].map((i) => (
                <span key={i} className="size-1.5 rounded-full bg-muted-foreground/60 motion-safe:animate-pulse" style={{ animationDelay: `${i * 160}ms` }} />
              ))}
            </div>
          </div>
        )}
        {!canReply && <p className="pt-2 text-center text-[12px] text-faint-foreground">{first} is {live.status === "on_leave" ? "on leave" : "off duty"} — messages are delivered when they&apos;re back on shift.</p>}
      </div>
      <div className="border-t px-[var(--card-p)] py-3">
        <div className="-mx-1 mb-2 flex gap-1.5 overflow-x-auto px-1 pb-0.5">
          {QUICK.map((q) => (
            <button key={q} type="button" onClick={() => send(q)} className="h-8 shrink-0 rounded-full border px-3 text-[12.5px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground">
              {q}
            </button>
          ))}
        </div>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            send(text)
          }}
        >
          <label htmlFor="driver-msg" className="sr-only">
            Message {first}
          </label>
          <Input ref={inputRef} id="driver-msg" value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${first}`} className="h-10 flex-1" autoComplete="off" />
          <Button type="submit" size="icon" className="size-10" disabled={!text.trim()} aria-label="Send message">
            <SendHorizontal className="rtl:-scale-x-100" />
          </Button>
        </form>
        <p className="mt-1.5 text-[11.5px] text-faint-foreground">Demo chat — messages stay in this tab and aren&apos;t sent anywhere.</p>
      </div>
    </Card>
  )
}

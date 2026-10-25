"use client"

import { useEffect, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useData, useClock } from "@/lib/data/store"
import { eventsBetween } from "@/lib/data/selectors/events"
import { entityHref } from "@/lib/domain/ids"

/**
 * Turns the simulation's event stream into calm feedback: toasts only for critical events, and a polite
 * screen-reader summary at most once every 10 seconds.
 */
export function LiveFeed() {
  const router = useRouter()
  const db = useData((s) => s.db)
  const now = useClock((s) => s.now)
  const last = useRef(0)
  const lastSpoken = useRef(0)
  const pending = useRef<string[]>([])
  const [message, setMessage] = useState("")
  useEffect(() => {
    if (!db || !now) return
    if (!last.current || now < last.current || now - last.current > 30 * 60_000) {
      last.current = now
      return
    }
    const events = eventsBetween(db, last.current, now)
    last.current = now
    for (const e of events) {
      if (e.family === "critical" || (e.kind === "delay" && e.vehicle)) {
        toast(e.title, {
          description: e.detail,
          icon: <span className={e.family === "critical" ? "size-2 rounded-full bg-critical-line" : "size-2 rounded-full bg-warning-line"} />,
          action: { label: "View", onClick: () => router.push(entityHref(e.entity.type, e.entity.id)) },
        })
      }
      pending.current.push(e.title)
    }
    if (pending.current.length && Date.now() - lastSpoken.current > 10_000) {
      const list = pending.current.splice(0)
      lastSpoken.current = Date.now()
      setMessage(list.length === 1 ? list[0] : `${list.length} updates: ${list.slice(0, 3).join("; ")}`)
    }
  }, [db, now, router])
  return (
    <div aria-live="polite" role="status" className="sr-only">
      {message}
    </div>
  )
}

/** Keeps the clock ticking through tab switches without a burst of stale toasts. */
export function useVisibilityReset() {
  useEffect(() => {
    const on = () => {
      if (document.visibilityState === "visible") useClock.setState((s) => ({ now: s.now }))
    }
    document.addEventListener("visibilitychange", on)
    return () => document.removeEventListener("visibilitychange", on)
  }, [])
}

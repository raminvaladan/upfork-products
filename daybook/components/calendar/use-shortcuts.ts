"use client"

import * as React from "react"
import { addDays, isSameDay } from "date-fns"
import { toast } from "sonner"
import { useCommands } from "./commands"
import { duration } from "./format"
import { isTyping, overlayOpen } from "./hooks"
import { expand, visibleIn } from "./logic"
import { useCalendarApi } from "./store"
import type { View } from "./types"

const VIEW_KEYS: Record<string, View> = { m: "month", w: "week", d: "day", a: "agenda" }

/** M W D A, T, J K and ← →, C, /, [, ? — never while typing or while a dialog or menu is open. */
export function useCalendarShortcuts(root: React.RefObject<HTMLElement | null>) {
  const api = useCalendarApi()
  const commands = useCommands()
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      const s = api.getState()
      if (!s.ready || s.editor || s.confirm || s.scopeAsk || overlayOpen()) return
      // Only when the calendar (or nothing in particular) has the focus.
      const target = e.target as HTMLElement | null
      const inside = !target || target === document.body || !!root.current?.contains(target)
      if (!inside) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      const onGrid = !!target?.closest?.('[role="gridcell"], [data-occurrence-key], [role="grid"], [data-slot="calendar"]')
      const run = (fn: () => void) => {
        e.preventDefault()
        fn()
      }
      if (VIEW_KEYS[key] && !e.shiftKey) return run(() => commands.setView(VIEW_KEYS[key]))
      if (key === "t") return run(commands.today)
      if (key === "j") return run(() => commands.step(1))
      if (key === "k") return run(() => commands.step(-1))
      if ((key === "ArrowRight" || key === "ArrowLeft") && !onGrid && !target?.closest?.("[role=toolbar], [role=radiogroup], [role=tablist]"))
        return run(() => commands.step(key === "ArrowRight" ? 1 : -1))
      if (key === "c") {
        return run(() => {
          const base = new Date(s.date)
          const now = s.now
          let start: Date
          if (isSameDay(base, now)) {
            start = new Date(now)
            start.setMinutes(0, 0, 0)
            start.setHours(Math.min(23, start.getHours() + 1))
          } else {
            start = new Date(base)
            start.setHours(9, 0, 0, 0)
          }
          commands.openCreate(start, new Date(start.getTime() + 3600000), false)
        })
      }
      if (key === "/") return run(() => s.set({ searchOpen: true }))
      if (key === "?") return run(() => s.set({ shortcutsOpen: true }))
      if (key === "[") return run(() => (s.size === "xl" || s.size === "lg" ? s.set({ sidebarOpen: !s.sidebarOpen }) : s.set({ navOpen: !s.navOpen })))
      if (key === "Escape" && (s.selectedKey || s.quickCreate)) return run(() => s.set({ selectedKey: null, quickCreate: null }))
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [api, commands, root])
}

/** Reminders while the page is open: a toast when one is due ("Team Meeting starts in 10 min"). */
export function useReminders() {
  const api = useCalendarApi()
  const commands = useCommands()
  React.useEffect(() => {
    const fired = new Set<string>()
    let first = true
    const check = () => {
      const s = api.getState()
      if (!s.ready) return
      const now = s.now
      const list = visibleIn(expand(s.events, addDays(now, -1), addDays(now, 2), s.settings.timeZone), { me: s.me, hidden: [], team: [] })
      for (const o of list) {
        if (o.allDay) continue
        for (const r of o.event.reminders ?? []) {
          const id = `${o.key}:${r}`
          const due = o.start.getTime() - r * 60000
          if (fired.has(id) || now.getTime() < due || now >= o.start) continue
          fired.add(id)
          // Reminders that were already due when the page opened stay quiet.
          if (first && now.getTime() - due > 60000) continue
          toast(`${o.event.title} starts in ${duration(Math.max(1, Math.round((o.start.getTime() - now.getTime()) / 60000)))}`, {
            description: o.event.location,
            action: { label: "Open", onClick: () => commands.openEdit(o.key) },
          })
        }
      }
      first = false
    }
    check()
    return api.subscribe((s, prev) => s.now !== prev.now && check())
  }, [api, commands])
}

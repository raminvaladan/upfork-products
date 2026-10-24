"use client"

import * as React from "react"
import { addDays, isSameDay, startOfDay } from "date-fns"
import { CalendarPlusIcon, HistoryIcon, MapPinIcon, PlusIcon, RepeatIcon, VideoIcon } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { AvatarStack, OwnerMark, useEventLook } from "./bits"
import { useCommands } from "./commands"
import { useEventProps } from "./event-item"
import { dateKey, dateLong, dayOfSpan, relativeDay, spansDays, time } from "./format"
import { useOccurrences } from "./hooks"
import { AGENDA_DAYS, occursOn, plainText } from "./logic"
import { useCalendar } from "./store"
import type { Occurrence } from "./types"

export function AgendaView() {
  const { date, now, agendaDays, showPast, set } = useCalendar(
    useShallow((s) => ({ date: s.date, now: s.now, agendaDays: s.agendaDays, showPast: s.agendaShowPast, set: s.set }))
  )
  const commands = useCommands()
  const start = startOfDay(date)
  const from = showPast ? addDays(start, -AGENDA_DAYS) : start
  const end = addDays(start, agendaDays)
  const occurrences = useOccurrences(from, end)
  const isPast = (o: Occurrence) => o.end <= now
  const pastCount = useOccurrences(addDays(start, -AGENDA_DAYS), end).filter((o) => isPast(o)).length
  const shown = showPast ? occurrences : occurrences.filter((o) => !isPast(o))

  const groups = React.useMemo(() => {
    const out: { day: Date; items: Occurrence[] }[] = []
    for (let d = from; d < end; d = addDays(d, 1)) {
      const items = shown.filter((o) => occursOn(o, d) && (showPast || !isPast(o)))
      if (items.length) out.push({ day: d, items })
    }
    return out
  }, [shown, from.getTime(), end.getTime(), showPast]) // eslint-disable-line react-hooks/exhaustive-deps

  // Load the next 30 days when the end of the list scrolls into view.
  const sentinel = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    const el = sentinel.current
    if (!el) return
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && set((s) => ({ agendaDays: Math.min(s.agendaDays + 30, 365) })), {
      rootMargin: "200px",
    })
    io.observe(el)
    return () => io.disconnect()
  }, [set, groups.length])

  return (
    <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain" data-agenda-scroll="">
      {!showPast && pastCount > 0 && (
        <div className="flex justify-center border-b py-2">
          <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => set({ agendaShowPast: true })}>
            <HistoryIcon /> Show earlier events ({pastCount})
          </Button>
        </div>
      )}
      {groups.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-24 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-muted">
            <CalendarPlusIcon className="size-5 text-muted-foreground" />
          </span>
          <div>
            <p className="text-[15px] font-semibold">No upcoming events</p>
            <p className="mt-1 text-[13px] text-muted-foreground">Nothing on your calendars for the next {agendaDays} days.</p>
          </div>
          <Button
            size="sm"
            onClick={() => {
              const s = new Date(now)
              s.setMinutes(0, 0, 0)
              s.setHours(s.getHours() + 1)
              commands.openCreate(s, new Date(s.getTime() + 3600000), false)
            }}
          >
            <PlusIcon /> New event
          </Button>
        </div>
      ) : (
        <div className="pb-10">
          {groups.map((g) => (
            <section key={dateKey(g.day)} aria-label={dateLong(g.day)}>
              <header className="sticky top-0 z-10 flex items-baseline gap-2 border-b bg-background/95 px-4 py-2 backdrop-blur-sm sm:px-6">
                <span className={cn("text-[13px] font-semibold", isSameDay(g.day, now) && "text-foreground")}>{relativeDay(g.day, now) ?? dateLong(g.day)}</span>
                {relativeDay(g.day, now) && <span className="text-[12px] text-muted-foreground">{dateLong(g.day)}</span>}
                <span className="ml-auto font-mono text-[11px] text-muted-foreground tabular-nums">
                  {g.items.length} event{g.items.length === 1 ? "" : "s"}
                </span>
              </header>
              <ul className="divide-y divide-border/60 px-2 sm:px-4">
                {g.items.map((o) => (
                  <li key={`${o.key}:${dateKey(g.day)}`}>
                    <AgendaRow o={o} day={g.day} />
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <div ref={sentinel} className="h-px" />
        </div>
      )}
    </div>
  )
}

function AgendaRow({ o, day }: { o: Occurrence; day: Date }) {
  const hour12 = useCalendar((s) => s.settings.hour12)
  const { colors, ooo, past } = useEventLook(o)
  const { props, sr } = useEventProps(o, { id: `agenda:${o.key}:${dateKey(day)}`, area: "month", disabled: true })
  const multi = spansDays(o)
  const span = multi ? dayOfSpan(o, day) : null
  const people = [...new Set([o.event.organizerId, ...(o.event.attendees ?? []).map((a) => a.personId)].filter(Boolean) as string[])]
  const startsToday = isSameDay(o.start, day)
  const endsToday = isSameDay(new Date(o.end.getTime() - 1), day)
  const text = plainText(o.event.description)
  return (
    <div
      {...props}
      className={cn(
        "group/event relative my-1 flex cursor-pointer gap-3 rounded-lg py-2.5 pr-3 pl-4 outline-none hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring data-selected:bg-accent/60 sm:gap-4",
        past && "text-muted-foreground [&_img]:opacity-60"
      )}
    >
      <span aria-hidden className={cn("absolute inset-y-2.5 left-1.5 w-[3px] rounded-full", ooo ? "bg-muted-foreground/40" : colors.dot, past && "opacity-50")} />
      <div className="w-[4.5rem] shrink-0 pt-px font-mono text-[12px] leading-5 tabular-nums">
        {o.allDay || (multi && !startsToday && !endsToday) ? (
          <span className="text-muted-foreground">All day</span>
        ) : (
          <>
            <div>{startsToday ? time(o.start, hour12) : "—"}</div>
            <div className="text-muted-foreground">{endsToday ? time(o.end, hour12) : "→"}</div>
          </>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <OwnerMark id={o.owner} />
          <span className="truncate text-[14px] font-semibold">{o.event.title}</span>
          {span && (
            <span className="shrink-0 rounded-full bg-muted px-1.5 py-px font-mono text-[10px] font-medium text-muted-foreground">
              Day {span.n} of {span.total}
            </span>
          )}
          {o.event.recurrence && <RepeatIcon aria-label="Repeats" className="size-3 shrink-0 text-muted-foreground" />}
        </div>
        {(o.event.location || o.event.videoUrl) && (
          <div className="mt-0.5 flex min-w-0 items-center gap-3 text-[12px] text-muted-foreground">
            {o.event.location && (
              <span className="flex min-w-0 items-center gap-1">
                <MapPinIcon aria-hidden className="size-3.5 shrink-0" />
                <span className="truncate">{o.event.location}</span>
              </span>
            )}
            {o.event.videoUrl && (
              <span className="flex shrink-0 items-center gap-1">
                <VideoIcon aria-hidden className="size-3.5" /> Video call
              </span>
            )}
          </div>
        )}
        {text && <p className="mt-1 line-clamp-2 text-[12px] leading-relaxed text-muted-foreground">{text}</p>}
      </div>
      {people.length > 1 && <AvatarStack ids={people} max={4} className="hidden shrink-0 self-center sm:flex" />}
      {sr}
    </div>
  )
}

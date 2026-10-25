"use client"

import Link from "next/link"
import { useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, Search, ShieldAlert, Plane, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { EntityLink } from "@/components/system/entity"
import { EmptyState } from "@/components/system/states"
import { UserAvatar } from "@/components/shell/user-menu"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { addDays, driverWeek, weekStartOf, type RosterDay } from "@/lib/data/selectors/fleet"
import { WAREHOUSE_SITES, WAREHOUSE_BY_CODE, type WarehouseCode } from "@/lib/data/network"
import type { Driver } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { dayStart } from "@/lib/data/time"

/** Week grid: drivers × Mon–Sun with shifts, leave, compliance blocks and who is on duty right now. */
export function Roster() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [offset, setOffset] = useState(0)
  const [wh, setWh] = useState<WarehouseCode | "all">("all")
  const [q, setQ] = useState("")
  const thisWeek = weekStartOf(now, db.tz)
  const today = dayStart(now, db.tz)
  const start = addDays(thisWeek, offset * 7, db.tz)
  const days = Array.from({ length: 7 }, (_, i) => addDays(start, i, db.tz))

  const query = q.trim().toLowerCase()
  const rows = db.drivers
    .filter((d) => (wh === "all" || d.home === wh) && (!query || d.name.toLowerCase().includes(query) || d.id.toLowerCase().includes(query)))
    .map((d) => ({ d, week: driverWeek(db, d, now, start) }))
    .sort((a, b) => a.d.home.localeCompare(b.d.home) || a.d.name.localeCompare(b.d.name))

  const perDay = days.map((_, i) => rows.filter((r) => r.week[i].kind === "shift").length)
  const onNow = rows.filter((r) => r.week.some((x) => x.onNow)).length

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-[10px] border bg-surface">
          <Button variant="ghost" size="icon-sm" aria-label="Previous week" onClick={() => setOffset(offset - 1)}>
            <ChevronLeft className="rtl:-scale-x-100" />
          </Button>
          <span className="num min-w-[140px] px-1 text-center text-[13px] font-medium">
            {f.date(days[0], false)} – {f.date(days[6], false)}
          </span>
          <Button variant="ghost" size="icon-sm" aria-label="Next week" onClick={() => setOffset(offset + 1)}>
            <ChevronRight className="rtl:-scale-x-100" />
          </Button>
        </div>
        <Button variant="outline" size="sm" className="h-9" disabled={offset === 0} onClick={() => setOffset(0)}>
          <CalendarDays /> This week
        </Button>
        <div className="relative min-w-[180px] flex-1 md:max-w-[260px]">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Driver name or ID" className="h-9 ps-8" aria-label="Search drivers" />
        </div>
        <div className="flex max-w-full items-center gap-1 overflow-x-auto" role="radiogroup" aria-label="Warehouse">
          {(["all", ...WAREHOUSE_SITES.map((w) => w.code)] as Array<WarehouseCode | "all">).map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={wh === c}
              onClick={() => setWh(c)}
              className={cn("h-9 shrink-0 rounded-full border px-3 text-[12.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", wh === c && "border-signal-ink bg-signal text-on-signal hover:text-on-signal")}
            >
              {c === "all" ? "All warehouses" : WAREHOUSE_BY_CODE.get(c)!.short}
            </button>
          ))}
        </div>
        {offset === 0 && (
          <span className="flex items-center gap-1.5 text-[12.5px] text-muted-foreground md:ms-auto">
            <span className="relative flex size-2.5 items-center justify-center" aria-hidden>
              <span className="absolute size-2.5 rounded-full bg-success-line opacity-50 motion-safe:animate-[live-ping_2.4s_cubic-bezier(0.2,0.8,0.2,1)_infinite]" />
              <span className="relative size-1.5 rounded-full bg-success-line" />
            </span>
            <span className="num font-medium text-foreground">{onNow}</span> on duty now
          </span>
        )}
      </div>

      <div className="min-w-0 overflow-hidden rounded-[var(--radius)] border bg-surface shadow-card">
        {rows.length === 0 ? (
          <EmptyState icon={Users} title="No drivers match" description="Clear the search or pick another warehouse to see the roster." action={<Button variant="outline" onClick={() => (setQ(""), setWh("all"))}>Clear filters</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1000px] border-separate border-spacing-0 text-[12.5px]" aria-label="Driver roster">
              <thead className="sticky top-0 z-[3]">
                <tr>
                  <th scope="col" className="sticky start-0 z-[2] h-11 w-[150px] border-b bg-surface-sunken px-3 sm:w-[220px] sm:px-4 text-start text-[12px] font-medium text-muted-foreground">
                    Driver
                  </th>
                  {days.map((d, i) => {
                    const isToday = d === today
                    return (
                      <th key={d} scope="col" className={cn("h-11 border-b border-s bg-surface-sunken px-2 text-center font-medium", isToday && "bg-[color-mix(in_oklch,var(--signal)_16%,var(--surface-sunken))]")}>
                        <span className={cn("block text-[12px]", isToday ? "text-foreground" : "text-muted-foreground")}>{f.weekday(d)}</span>
                        <span className={cn("num block text-[11.5px]", isToday ? "font-semibold text-foreground" : "text-faint-foreground")}>{isToday ? "Today" : f.date(d, false)}</span>
                        <span className="sr-only">{perDay[i]} on shift</span>
                      </th>
                    )
                  })}
                </tr>
              </thead>
              <tbody>
                {rows.map(({ d, week }) => (
                  <RosterRow key={d.id} d={d} week={week} now={now} />
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td className="sticky start-0 z-[1] border-t bg-surface-sunken px-3 py-2 text-[12px] text-muted-foreground sm:px-4">On shift</td>
                  {perDay.map((n, i) => (
                    <td key={i} className="num border-t border-s bg-surface-sunken py-2 text-center text-[12px] font-medium">
                      {n}
                    </td>
                  ))}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-[4px] border bg-surface" /> Shift
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-[4px] bg-info-bg ring-1 ring-info-line/40 ring-inset" /> Shift with a route
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-3 w-5 rounded-[4px] bg-success-bg ring-2 ring-success-line ring-inset" /> On duty now
        </li>
        <li className="flex items-center gap-1.5">
          <Plane className="size-3.5" /> Leave
        </li>
        <li className="flex items-center gap-1.5">
          <ShieldAlert className="size-3.5 text-critical-fg" /> Blocked (expired document)
        </li>
      </ul>
    </div>
  )
}

function RosterRow({ d, week, now }: { d: Driver; week: RosterDay[]; now: number }) {
  return (
    <tr className="group">
      <th scope="row" className="sticky start-0 z-[1] border-b bg-surface px-3 py-2 text-start font-normal group-last:border-b-0 sm:px-4">
        <span className="flex min-w-0 items-center gap-2.5">
          <UserAvatar name={d.name} hue={d.hue} size={28} className="hidden sm:inline-flex" />
          <span className="min-w-0">
            <Link href={`/drivers/${d.id}`} className="block truncate text-[13px] font-medium hover:underline">
              {d.name}
            </Link>
            <span className="num block text-[11.5px] text-muted-foreground">
              {d.id} · {WAREHOUSE_BY_CODE.get(d.home)?.short}
            </span>
          </span>
        </span>
      </th>
      {week.map((x) => (
        <td key={x.day} className={cn("border-s border-b p-1.5 align-middle group-last:border-b-0", x.today && "bg-[color-mix(in_oklch,var(--signal)_6%,var(--surface))]")}>
          <Cell x={x} now={now} />
        </td>
      ))}
    </tr>
  )
}

function Cell({ x, now }: { x: RosterDay; now: number }) {
  const f = useFormat()
  if (x.kind === "off") return <span className="flex h-[46px] items-center justify-center text-[11.5px] text-faint-foreground">Off</span>
  if (x.kind === "leave")
    return (
      <span className="flex h-[46px] flex-col items-center justify-center gap-0.5 rounded-[8px] text-center text-[11.5px] text-neutral-fg" style={{ background: "repeating-linear-gradient(135deg, var(--color-neutral-bg) 0 6px, transparent 6px 12px)" }} title={x.reason}>
        <Plane className="size-3.5" />
        <span className="max-w-full truncate px-1">{x.reason.replace(/ \(approved\)$/, "")}</span>
      </span>
    )
  if (x.kind === "blocked")
    return (
      <span className="flex h-[46px] flex-col items-center justify-center gap-0.5 rounded-[8px] bg-critical-bg text-center text-[11.5px] font-medium text-critical-fg" title="An expired document blocks dispatch">
        <ShieldAlert className="size-3.5" />
        Blocked
      </span>
    )
  const past = x.end !== null && x.end < now
  return (
    <span
      className={cn(
        "relative flex h-[46px] flex-col justify-center gap-0.5 rounded-[8px] border px-1.5",
        x.route ? "border-transparent bg-info-bg ring-1 ring-info-line/40 ring-inset" : "bg-surface",
        x.onNow && "bg-success-bg ring-2 ring-success-line",
        past && !x.onNow && "opacity-60",
      )}
      title={x.extra ? "Extra shift (outside the regular pattern)" : undefined}
    >
      <span className="num flex items-center gap-1 whitespace-nowrap text-[11px] font-medium">
        {x.onNow && <span className="size-1.5 shrink-0 rounded-full bg-success-line" aria-hidden />}
        {x.start !== null && x.end !== null ? f.window(x.start, x.end) : "Shift"}
      </span>
      {x.route ? (
        <EntityLink type="vehicle" id={x.route.vehicle} className="truncate text-[11px]" preview={false} />
      ) : (
        <span className="text-[11px] text-faint-foreground">{x.onNow ? "On duty" : x.extra ? "Extra shift" : "No route"}</span>
      )}
    </span>
  )
}

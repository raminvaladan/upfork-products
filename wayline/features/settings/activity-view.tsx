"use client"

import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsString, useQueryState } from "nuqs"
import { ArrowRight, Bot, History } from "lucide-react"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { EntityLink } from "@/components/system/entity"
import { CopyId } from "@/components/system/detail"
import { Facts } from "@/components/system/page"
import { UserAvatar } from "@/components/shell/user-menu"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useUi } from "@/lib/ui-store"
import { DAY, dayStart } from "@/lib/data/time"
import type { ActivityEvent, User } from "@/lib/domain/types"
import { LinkifyAll, useSettingsCrumbs } from "./shared"

export const MODULE_LABEL: Record<ActivityEvent["module"], string> = {
  orders: "Orders",
  shipments: "Shipments",
  fleet: "Fleet",
  drivers: "Drivers",
  routes: "Routes",
  inventory: "Inventory",
  warehouses: "Warehouses",
  partners: "Clients & suppliers",
  settings: "Settings",
  system: "System",
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

export function ActivitySettings() {
  useSettingsCrumbs("activity")
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [eventId, setEventId] = useQueryState("event", parseAsString.withOptions({ history: "replace" }))
  const users = useMemo(() => new Map(db.users.map((u) => [u.id, u])), [db])
  const rows = db.activity
  const today = dayStart(now, db.tz)
  const selected = eventId ? rows.find((e) => e.id === eventId) ?? null : null
  const actorName = (id: string) => (id === "system" ? "System" : users.get(id)?.name ?? id)

  const views: Array<ViewDef<ActivityEvent>> = [
    { id: "all", label: "All" },
    { id: "today", label: "Today", filter: (e) => e.at >= today },
    { id: "7d", label: "7 days", filter: (e) => e.at >= today - 6 * DAY },
    { id: "30d", label: "30 days", filter: (e) => e.at >= today - 29 * DAY },
  ]
  const filters = useMemo<Array<FilterDef<ActivityEvent>>>(() => {
    const actors = new Map<string, number>()
    const modules = new Map<string, number>()
    const actions = new Map<string, number>()
    for (const e of rows) {
      actors.set(e.actor, (actors.get(e.actor) ?? 0) + 1)
      modules.set(e.module, (modules.get(e.module) ?? 0) + 1)
      actions.set(e.action, (actions.get(e.action) ?? 0) + 1)
    }
    return [
      { id: "user", label: "User", options: [...actors].sort((a, b) => b[1] - a[1]).map(([id, n]) => ({ value: id, label: id === "system" ? "System" : users.get(id)?.name ?? id, count: n })), match: (e, v) => v.includes(e.actor) },
      { id: "module", label: "Module", options: [...modules].sort((a, b) => b[1] - a[1]).map(([m, n]) => ({ value: m, label: MODULE_LABEL[m as ActivityEvent["module"]] ?? cap(m), count: n })), match: (e, v) => v.includes(e.module) },
      { id: "action", label: "Action", options: [...actions].sort((a, b) => b[1] - a[1]).map(([a, n]) => ({ value: a, label: cap(a), count: n })), match: (e, v) => v.includes(e.action) },
    ]
  }, [rows, users])

  const columns = useMemo<Array<ColumnDef<ActivityEvent, unknown>>>(
    () => [
      {
        id: "at",
        accessorFn: (e) => e.at,
        header: "When",
        meta: { sticky: "start", width: 150, label: "When", csv: (e) => new Date(e.at).toISOString() },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <button type="button" data-event-id={row.original.id} onClick={() => setEventId(row.original.id)} className="num text-start whitespace-nowrap hover:underline">
                {f.when(row.original.at, now)}
              </button>
            </TooltipTrigger>
            <TooltipContent>{f.dateTime(row.original.at)}</TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: "actor",
        accessorFn: (e) => actorName(e.actor),
        header: "User",
        meta: { width: 180, label: "User" },
        cell: ({ row }) => <Actor id={row.original.actor} users={users} />,
      },
      { id: "module", accessorFn: (e) => MODULE_LABEL[e.module], header: "Module", meta: { width: 140, label: "Module" }, cell: ({ row }) => <span className="text-muted-foreground">{MODULE_LABEL[row.original.module]}</span> },
      { id: "action", accessorFn: (e) => e.action, header: "Action", meta: { width: 130, label: "Action", csv: (e) => cap(e.action) }, cell: ({ row }) => cap(row.original.action) },
      {
        id: "summary",
        accessorFn: (e) => e.summary,
        header: "What happened",
        enableSorting: false,
        meta: { width: 380, label: "What happened" },
        cell: ({ row }) => (
          <span className="line-clamp-1">
            <LinkifyAll text={row.original.summary} users={users} />
          </span>
        ),
      },
      {
        id: "record",
        accessorFn: (e) => e.entity.id,
        header: "Record",
        meta: { width: 150, label: "Record", csv: (e) => e.entity.id },
        cell: ({ row }) => <RecordLink event={row.original} users={users} />,
      },
      {
        id: "changes",
        accessorFn: (e) => e.diff?.length ?? 0,
        header: "Changes",
        meta: { width: 100, label: "Changes", align: "end", csv: (e) => (e.diff ?? []).map((d) => `${d.field}: ${d.from} → ${d.to}`).join("; ") },
        cell: ({ row }) => (row.original.diff?.length ? <span className="num">{row.original.diff.length} field{row.original.diff.length === 1 ? "" : "s"}</span> : <span className="text-faint-foreground">—</span>),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [f, now, users, setEventId],
  )

  const openFromRow = (target: HTMLElement) => {
    const row = target.closest("tr[data-row-index], li")
    const id = row?.querySelector("[data-event-id]")?.getAttribute("data-event-id")
    if (id) setEventId(id)
  }

  return (
    <div
      onClick={(e) => {
        const t = e.target as HTMLElement
        if (t.closest("a,button,input,[role=checkbox],[role=menuitem],[role=tab]")) return
        openFromRow(t)
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).matches("tr[data-row-index]")) openFromRow(e.target as HTMLElement)
      }}
    >
      <DataTable
        id="activity"
        data={rows}
        columns={columns}
        getRowId={(e) => e.id}
        searchPlaceholder="What happened, record ID or person"
        search={(e, q) => e.summary.toLowerCase().includes(q) || e.entity.id.toLowerCase().includes(q) || actorName(e.actor).toLowerCase().includes(q)}
        views={views}
        filters={filters}
        initialSort={[{ id: "at", desc: true }]}
        virtualize
        height={680}
        onPreview={(e) => setEventId(e.id)}
        rowClassName={() => "cursor-pointer"}
        exportName="activity-log"
        mobileCard={(e) => (
          <div className="min-w-0" data-event-id={e.id}>
            <p className="line-clamp-2 text-[13px] font-medium">
              <LinkifyAll text={e.summary} users={users} />
            </p>
            <p className="mt-0.5 text-[12px] text-muted-foreground">
              {actorName(e.actor)} · {MODULE_LABEL[e.module]} · <span className="num">{f.when(e.at, now)}</span>
            </p>
          </div>
        )}
        empty={{ icon: History, title: "No activity yet", description: "Every change made in this workspace — orders, routes, stock, settings — is recorded here with who made it." }}
      />
      <EventDrawer event={selected} users={users} onClose={() => setEventId(null)} />
    </div>
  )
}

function Actor({ id, users }: { id: string; users: Map<string, User> }) {
  if (id === "system")
    return (
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="flex size-6 items-center justify-center rounded-full bg-surface-sunken">
          <Bot className="size-3.5" />
        </span>
        System
      </span>
    )
  const u = users.get(id)
  return (
    <span className="flex min-w-0 items-center gap-2">
      <UserAvatar name={u?.name ?? id} hue={u?.hue ?? 0} size={24} />
      {u ? (
        <EntityLink type="user" id={u.id} preview={false} className="truncate font-normal text-foreground">
          {u.name}
        </EntityLink>
      ) : (
        <span className="num truncate">{id}</span>
      )}
    </span>
  )
}

function RecordLink({ event, users }: { event: ActivityEvent; users: Map<string, User> }) {
  const { type, id } = event.entity
  if (type === "user")
    return (
      <EntityLink type="user" id={id} preview={false} className="truncate">
        {users.get(id)?.name ?? id}
      </EntityLink>
    )
  return <EntityLink type={type} id={id} />
}

function EventDrawer({ event: e, users, onClose }: { event: ActivityEvent | null; users: Map<string, User>; onClose: () => void }) {
  const dir = useUi((s) => s.dir)
  const f = useFormat()
  const now = useNow(60_000)
  return (
    <Sheet open={!!e} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side={dir === "rtl" ? "left" : "right"} className="w-full gap-0 overflow-y-auto p-0 sm:max-w-[480px]">
        {e && (
          <>
            <SheetHeader className="border-b px-5 py-4">
              <p className="micro text-faint-foreground">
                {MODULE_LABEL[e.module]} · {cap(e.action)}
              </p>
              <SheetTitle className="pe-8 leading-snug">
                <LinkifyAll text={e.summary} users={users} />
              </SheetTitle>
              <SheetDescription>
                {f.dateTime(e.at)} · {f.relative(e.at, now)}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-6 px-5 py-5">
              <Facts
                rows={[
                  ["Event", <CopyId key="id" id={e.id} />],
                  ["By", <Actor key="a" id={e.actor} users={users} />],
                  ["Record", <RecordLink key="r" event={e} users={users} />],
                  ["When", <span key="w" className="num">{f.dateTime(e.at)}</span>],
                ]}
              />
              <section aria-labelledby="diff-h">
                <h3 id="diff-h" className="micro mb-2 text-faint-foreground">
                  Changes
                </h3>
                {e.diff?.length ? (
                  <div className="overflow-hidden rounded-[12px] border">
                    <table className="w-full text-[13px]">
                      <thead>
                        <tr className="bg-surface-sunken text-[12px] text-muted-foreground">
                          <th scope="col" className="px-3 py-2 text-start font-medium">
                            Field
                          </th>
                          <th scope="col" className="px-3 py-2 text-start font-medium">
                            Before
                          </th>
                          <th scope="col" className="w-6" aria-hidden />
                          <th scope="col" className="px-3 py-2 text-start font-medium">
                            After
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {e.diff.map((d, i) => (
                          <tr key={i} className="border-t align-top">
                            <th scope="row" className="px-3 py-2.5 text-start font-medium">
                              {d.field}
                            </th>
                            <td className="px-3 py-2.5">
                              <span className="rounded bg-critical-bg px-1.5 py-0.5 text-critical-fg line-through decoration-critical-line/60">{d.from || "—"}</span>
                            </td>
                            <td className="py-2.5 text-faint-foreground">
                              <ArrowRight className="size-3.5 rtl:-scale-x-100" aria-label="changed to" />
                            </td>
                            <td className="px-3 py-2.5">
                              <span className="rounded bg-success-bg px-1.5 py-0.5 font-medium text-success-fg">{d.to || "—"}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="rounded-[12px] border border-dashed px-4 py-5 text-center text-[13px] text-muted-foreground">No field changes recorded — this event is an action, such as a record being created, dispatched or received.</p>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}

"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { CalendarCheck2, CalendarClock, FileWarning, RefreshCw, ShieldAlert, ShieldCheck, ShieldX, Wrench } from "lucide-react"
import { Card } from "@/components/system/page"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import { complianceCalendar, vehicleDocRows, type CalendarItem, type DocRow } from "@/lib/data/selectors/fleet"
import { DOC_STATUS, type DocStatus, type Family } from "@/lib/domain/status"
import { WAREHOUSE_SITES } from "@/lib/data/network"
import { replaceVehicleDoc } from "@/lib/api-fleet"
import type { ComplianceDocument, Vehicle } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { DAY } from "@/lib/data/time"
import { ReplaceDocDialog, expiryText } from "./shared"
import { ScheduleServiceDialog } from "./schedule-service"

const DOC_KINDS: ComplianceDocument["kind"][] = ["insurance", "registration", "inspection", "hazmat"]

function itemFamily(i: CalendarItem): Family {
  if (i.status === "overdue" || i.status === "expired") return "critical"
  if (i.status === "expiring") return "warning"
  if (i.kind === "service") return "planned"
  return "neutral"
}

/** Maintenance & compliance: a 90-day calendar of expiries and services, and every vehicle document. */
export function ComplianceTab() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const canWrite = useCan("Vehicles", "write")
  const cal = useMemo(() => complianceCalendar(db, now, 90), [db, now])
  const docs = useMemo(() => vehicleDocRows(db, now), [db, now])
  const [week, setWeek] = useState<number | null>(null)
  const [allWeeks, setAllWeeks] = useState(false)
  const [replace, setReplace] = useState<{ v: Vehicle; doc: ComplianceDocument } | null>(null)
  const [book, setBook] = useState<{ v: Vehicle; at?: number } | null>(null)

  const upcoming = cal.weeks.flatMap((w) => w.items)
  const docsDue = upcoming.filter((i) => i.kind === "doc" && i.status === "expiring").length
  const services = upcoming.filter((i) => i.kind === "service").length
  const maxItems = Math.max(1, ...cal.weeks.map((w) => w.items.length), cal.overdue.length)
  const groups = week === -1 ? [{ start: -1, label: "Overdue", items: cal.overdue }] : [
    ...(week === null && cal.overdue.length ? [{ start: -1, label: "Overdue", items: cal.overdue }] : []),
    ...cal.weeks.filter((w, i) => (week === null ? w.items.length > 0 && (allWeeks || i < 3) : w.start === week)).map((w) => ({ start: w.start, label: weekLabel(w.start), items: w.items })),
  ]
  const hidden = week === null && !allWeeks ? cal.weeks.slice(3).reduce((a, w) => a + w.items.length, 0) : 0

  function weekLabel(start: number) {
    const first = cal.weeks[0]?.start
    if (start === first) return "This week"
    if (start === cal.weeks[1]?.start) return "Next week"
    return `Week of ${f.date(start, false)}`
  }

  const counts = useMemo(() => {
    const c: Record<DocStatus, number> = { valid: 0, expiring: 0, expired: 0 }
    for (const r of docs) c[r.status]++
    return c
  }, [docs])

  const views: Array<ViewDef<DocRow>> = [
    { id: "docs", label: "All documents" },
    { id: "docs-expired", label: "Expired", filter: (r) => r.status === "expired" },
    { id: "docs-expiring", label: "Expiring in 30 days", filter: (r) => r.status === "expiring" },
    { id: "docs-valid", label: "Valid", filter: (r) => r.status === "valid" },
  ]
  const filters: Array<FilterDef<DocRow>> = [
    { id: "doc_kind", label: "Document", options: DOC_KINDS.map((k) => ({ value: k, label: DOC_LABEL[k], count: docs.filter((r) => r.doc.kind === k).length })), match: (r, v) => v.includes(r.doc.kind) },
    { id: "doc_wh", label: "Warehouse", options: WAREHOUSE_SITES.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.vehicle.home) },
  ]
  const columns = useMemo<Array<ColumnDef<DocRow, unknown>>>(
    () => [
      {
        id: "doc",
        accessorFn: (r) => DOC_LABEL[r.doc.kind],
        header: "Document",
        meta: { sticky: "start", width: 190, label: "Document", csv: (r) => `${DOC_LABEL[r.doc.kind]} ${r.doc.number}` },
        cell: ({ row }) => (
          <div className="min-w-0">
            <p className="font-medium">{DOC_LABEL[row.original.doc.kind]}</p>
            <p className="num text-[12px] text-muted-foreground">{row.original.doc.number}</p>
          </div>
        ),
      },
      {
        id: "vehicle",
        accessorFn: (r) => r.vehicle.id,
        header: "Vehicle",
        meta: { width: 150, label: "Vehicle" },
        cell: ({ row }) => (
          <span className="flex items-center gap-2">
            <VehicleGlyph type={row.original.vehicle.type} className="text-muted-foreground" />
            <EntityLink type="vehicle" id={row.original.vehicle.id} />
          </span>
        ),
      },
      { id: "status", accessorFn: (r) => ({ expired: 0, expiring: 1, valid: 2 })[r.status], header: "Status", meta: { width: 130, label: "Status", csv: (r) => DOC_STATUS[r.status].label }, cell: ({ row }) => <StatusBadge vocab="doc" status={row.original.status} /> },
      {
        id: "expires",
        accessorFn: (r) => r.doc.expiresAt,
        header: "Expires",
        meta: { width: 200, label: "Expires", csv: (r) => new Date(r.doc.expiresAt).toISOString().slice(0, 10) },
        cell: ({ row }) => (
          <div>
            <p className="num">{f.date(row.original.doc.expiresAt)}</p>
            <p className={cn("text-[12px]", row.original.status === "expired" ? "font-medium text-critical-fg" : row.original.status === "expiring" ? "font-medium text-warning-fg" : "text-muted-foreground")}>{expiryText(f, row.original.doc.expiresAt, now)}</p>
          </div>
        ),
      },
      { id: "issued", accessorFn: (r) => r.doc.issuedAt, header: "Issued", meta: { width: 120, label: "Issued", hidden: true, csv: (r) => new Date(r.doc.issuedAt).toISOString().slice(0, 10) }, cell: ({ row }) => <span className="num text-muted-foreground">{f.date(row.original.doc.issuedAt)}</span> },
      { id: "home", accessorFn: (r) => r.vehicle.home, header: "Home", meta: { width: 110, label: "Home" }, cell: ({ row }) => <EntityLink type="warehouse" id={row.original.vehicle.home} className="font-normal text-muted-foreground" /> },
      {
        id: "action",
        header: "",
        enableSorting: false,
        meta: { width: 120, label: "Actions", align: "end" },
        cell: ({ row }) => (
          <Button size="sm" variant={row.original.status === "valid" ? "ghost" : "outline"} disabled={!canWrite} onClick={() => setReplace({ v: row.original.vehicle, doc: row.original.doc })} title={canWrite ? undefined : "Your role can't edit vehicles"}>
            <RefreshCw /> Replace
          </Button>
        ),
      },
    ],
    [f, now, canWrite],
  )

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      <Card
        title="Compliance calendar"
        description="Document expiries and services over the next 90 days. Expired documents block the vehicle."
        actions={
          <div className="hidden items-center gap-3 text-[12.5px] text-muted-foreground sm:flex">
            <span className="flex items-center gap-1.5">
              <ShieldX className="size-3.5 text-critical-fg" /> <span className="num font-medium text-foreground">{cal.overdue.length}</span> overdue
            </span>
            <span className="flex items-center gap-1.5">
              <ShieldAlert className="size-3.5 text-warning-fg" /> <span className="num font-medium text-foreground">{docsDue}</span> expiring
            </span>
            <span className="flex items-center gap-1.5">
              <Wrench className="size-3.5 text-planned-fg" /> <span className="num font-medium text-foreground">{services}</span> services
            </span>
          </div>
        }
      >
        {/* Week strip */}
        <div className="-mx-[var(--card-p)] overflow-x-auto px-[var(--card-p)] pb-1">
          <div className="flex min-w-[760px] gap-1.5" role="tablist" aria-label="Weeks">
            {cal.overdue.length > 0 && (
              <WeekButton label="Overdue" sub={`${cal.overdue.length}`} items={cal.overdue} max={maxItems} active={week === -1} onClick={() => setWeek(week === -1 ? null : -1)} overdue />
            )}
            {cal.weeks.map((w, i) => (
              <WeekButton key={w.start} label={f.date(w.start, false)} current={i === 0} sub={`${w.items.length}`} items={w.items} max={maxItems} active={week === w.start} onClick={() => setWeek(week === w.start ? null : w.start)} />
            ))}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted-foreground">
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {(
              [
                ["critical", "Expired or overdue"],
                ["warning", "Expires within 30 days"],
                ["neutral", "Renewal due"],
                ["planned", "Service"],
              ] as Array<[Family, string]>
            ).map(([fam, label]) => (
              <li key={label} className="flex items-center gap-1.5">
                <span className={cn("size-2 rounded-[3px]", FAMILY_CLASS[fam].dot)} /> {label}
              </li>
            ))}
          </ul>
          {week !== null && (
            <button type="button" onClick={() => setWeek(null)} className="font-medium text-signal-ink hover:underline">
              Show all weeks
            </button>
          )}
        </div>

        {/* Agenda */}
        <div className="mt-4 space-y-5">
          {groups.length === 0 || groups.every((g) => g.items.length === 0) ? (
            <div className="flex flex-col items-center gap-2 rounded-[12px] border border-dashed py-8 text-center">
              <CalendarCheck2 className="size-5 text-success-fg" />
              <p className="font-medium">Nothing due {week === null ? "in the next 90 days" : "this week"}</p>
              <p className="max-w-[44ch] text-[13px] text-muted-foreground">Every document is valid and no service is booked or due by interval in this period.</p>
            </div>
          ) : (
            groups.map((g) => (
              <section key={g.start} aria-label={g.label}>
                <h4 className="mb-1.5 flex items-center gap-2 text-[13px] font-semibold">
                  {g.label}
                  {g.start > 0 && (
                    <span className="num text-[12px] font-normal text-muted-foreground">
                      {f.date(g.start, false)} – {f.date(g.start + 6 * DAY, false)}
                    </span>
                  )}
                  <span className="num rounded-full bg-surface-sunken px-1.5 text-[11.5px] font-medium text-muted-foreground">{g.items.length}</span>
                </h4>
                <ul className="divide-y rounded-[12px] border">
                  {g.items.map((i) => (
                    <AgendaRow key={i.id} item={i} now={now} canWrite={canWrite} onReplace={(v, d) => setReplace({ v, doc: d })} onBook={(v, at) => setBook({ v, at })} />
                  ))}
                </ul>
              </section>
            ))
          )}
          {hidden > 0 && (
            <Button variant="outline" className="w-full" onClick={() => setAllWeeks(true)}>
              Show the rest of the 90 days · <span className="num">{hidden}</span> more
            </Button>
          )}
          {allWeeks && week === null && (
            <Button variant="ghost" className="w-full" onClick={() => setAllWeeks(false)}>
              Show the next 3 weeks only
            </Button>
          )}
        </div>
      </Card>

      <section className="flex flex-col gap-3" aria-label="Vehicle documents">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold">Vehicle documents</h2>
            <p className="text-[13px] text-muted-foreground">
              <span className="num">{docs.length}</span> documents · <span className="num text-critical-fg">{counts.expired}</span> expired · <span className="num text-warning-fg">{counts.expiring}</span> expiring
            </p>
          </div>
        </div>
        <DataTable
          id="fleet-docs"
          data={docs}
          columns={columns}
          getRowId={(r) => r.id}
          rowHref={(r) => `/fleet/${r.vehicle.id}`}
          searchPlaceholder="Vehicle, document number"
          search={(r, q) => r.vehicle.id.toLowerCase().includes(q) || r.doc.number.toLowerCase().includes(q) || DOC_LABEL[r.doc.kind].toLowerCase().includes(q) || r.vehicle.plate.toLowerCase().includes(q)}
          filters={filters}
          views={views}
          initialSort={[{ id: "expires", desc: false }]}
          rowClassName={(r) => (r.status === "expired" ? "[&>td]:bg-[color-mix(in_oklch,var(--critical-line)_5%,var(--surface))]" : undefined)}
          empty={{ icon: FileWarning, title: "No documents on file", description: "Insurance, registration and inspection certificates appear here once vehicles are added." }}
          mobileCard={(r) => (
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">
                  {DOC_LABEL[r.doc.kind]} · <span className="num">{r.vehicle.id}</span>
                </span>
                <StatusBadge vocab="doc" status={r.status} />
              </div>
              <p className={cn("mt-0.5 text-[12.5px]", r.status === "expired" ? "text-critical-fg" : r.status === "expiring" ? "text-warning-fg" : "text-muted-foreground")}>{expiryText(f, r.doc.expiresAt, now)}</p>
            </div>
          )}
        />
      </section>

      <ReplaceDocDialog open={!!replace} onOpenChange={(o) => !o && setReplace(null)} doc={replace?.doc ?? null} owner={replace ? `${replace.v.id} · ${replace.v.model}` : ""} now={now} onConfirm={(doc) => (replace ? replaceVehicleDoc(replace.v, doc) : undefined)} />
      {book && <ScheduleServiceDialog open={!!book} onOpenChange={(o) => !o && setBook(null)} vehicle={book.v} now={now} defaultAt={book.at} />}
    </div>
  )
}

function WeekButton({ label, sub, items, max, active, onClick, overdue, current }: { label: string; sub: string; items: CalendarItem[]; max: number; active: boolean; onClick: () => void; overdue?: boolean; current?: boolean }) {
  const fams: Family[] = ["critical", "warning", "neutral", "planned"]
  const by = fams.map((fam) => ({ fam, n: items.filter((i) => itemFamily(i) === fam).length }))
  return (
    <button
      type="button"
      role="tab"
      aria-selected={active}
      onClick={onClick}
      aria-label={`${current ? "This week, " : overdue ? "" : "Week of "}${label}: ${items.length} item${items.length === 1 ? "" : "s"}`}
      className={cn(
        "flex min-w-[52px] flex-1 flex-col items-stretch gap-1.5 rounded-[10px] border px-1.5 pt-2 pb-1.5 text-center transition-colors hover:bg-accent",
        active && "border-signal-ink bg-[color-mix(in_oklch,var(--signal)_10%,var(--surface))] hover:bg-[color-mix(in_oklch,var(--signal)_14%,var(--surface))]",
        overdue && !active && "border-critical-line/35",
      )}
    >
      <span className={cn("num truncate text-[11px] font-medium", overdue ? "text-critical-fg" : current ? "text-signal-ink" : "text-muted-foreground")}>{label}</span>
      <span className="flex h-12 flex-col-reverse gap-px overflow-hidden rounded-[4px] bg-surface-sunken" aria-hidden>
        {by.map(({ fam, n }) => (n > 0 ? <span key={fam} className={FAMILY_CLASS[fam].dot} style={{ height: `${(n / max) * 100}%`, minHeight: 4 }} /> : null))}
      </span>
      <span className={cn("num text-[12px] font-semibold", items.length === 0 && "text-faint-foreground")}>{sub}</span>
    </button>
  )
}

function AgendaRow({ item, now, canWrite, onReplace, onBook }: { item: CalendarItem; now: number; canWrite: boolean; onReplace: (v: Vehicle, d: ComplianceDocument) => void; onBook: (v: Vehicle, at: number) => void }) {
  const f = useFormat()
  const fam = itemFamily(item)
  const Icon = item.kind === "service" ? (item.estimated ? CalendarClock : Wrench) : item.status === "expired" ? ShieldX : item.status === "expiring" ? ShieldAlert : ShieldCheck
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:flex-nowrap">
      <span className={cn("flex size-8 shrink-0 items-center justify-center rounded-[9px]", FAMILY_CLASS[fam].bg, FAMILY_CLASS[fam].text)}>
        <Icon className="size-4" />
      </span>
      <div className="w-[92px] shrink-0">
        <p className="num text-[13px] font-medium">{f.date(item.at, false)}</p>
        <p className="num text-[11.5px] text-muted-foreground">{f.weekday(item.at)}</p>
      </div>
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 text-[13px]">
          <EntityLink type="vehicle" id={item.vehicle.id} />
          <span className="font-medium">
            {item.kind === "doc" ? `${DOC_LABEL[item.doc!.kind]} ${item.status === "expired" ? "expired" : "expires"}` : item.estimated ? (item.status === "overdue" ? "Service overdue" : "Service due") : item.record!.title}
          </span>
        </p>
        <p className="truncate text-[12px] text-muted-foreground">
          {item.vehicle.model}
          {item.kind === "doc" && (
            <>
              {" · "}
              <span className="num">{item.doc!.number}</span> · {expiryText(f, item.at, now)}
            </>
          )}
          {item.kind === "service" && item.record && ` · ${item.record.vendor} · ${f.time(item.record.startAt)}`}
          {item.kind === "service" && item.estimated && ` · ${item.status === "overdue" ? "past" : "by"} the ${item.vehicle.type === "bike" ? "60" : "90"}-day interval, not booked`}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {item.kind === "doc" ? (
          <StatusBadge vocab="doc" status={item.status as DocStatus} />
        ) : item.estimated ? (
          <span className={cn("inline-flex h-[22px] items-center gap-1.5 rounded-full ps-1.5 pe-2 text-[12px] font-medium", FAMILY_CLASS[fam].badge)}>
            <CalendarClock className="size-3.5" /> {item.status === "overdue" ? "Overdue" : "Not booked"}
          </span>
        ) : (
          <span className={cn("inline-flex h-[22px] items-center gap-1.5 rounded-full ps-1.5 pe-2 text-[12px] font-medium", FAMILY_CLASS.planned.badge)}>
            <Wrench className="size-3.5" /> Booked
          </span>
        )}
        {item.kind === "doc" && item.status !== "valid" && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button size="sm" variant="outline" disabled={!canWrite} onClick={() => onReplace(item.vehicle, item.doc!)}>
                  <RefreshCw /> Replace
                </Button>
              </span>
            </TooltipTrigger>
            {!canWrite && <TooltipContent>Your role can&apos;t edit vehicles</TooltipContent>}
          </Tooltip>
        )}
        {item.kind === "service" && item.estimated && (
          <Button size="sm" variant="outline" disabled={!canWrite} onClick={() => onBook(item.vehicle, Math.max(item.at, now + DAY))}>
            <Wrench /> Book
          </Button>
        )}
        {item.kind === "service" && !item.estimated && (
          <Button size="sm" variant="ghost" asChild>
            <Link href={`/fleet/${item.vehicle.id}#maintenance`}>Open</Link>
          </Button>
        )}
      </div>
    </li>
  )
}

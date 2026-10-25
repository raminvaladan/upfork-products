"use client"

import Link from "next/link"
import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsArrayOf, parseAsString, useQueryState, useQueryStates } from "nuqs"
import { IdCard, Plus, ShieldAlert, Star, UserCheck } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { driverRows, type DriverRow } from "@/lib/data/selectors/fleet"
import { DOC_STATUS, DRIVER_STATUS, type DocStatus, type DriverStatus } from "@/lib/domain/status"
import { WAREHOUSE_SITES } from "@/lib/data/network"
import { DOC_LABEL } from "@/lib/data/selectors/ops"
import { cn } from "@/lib/utils"
import { DriverDocBadge, HoursCell, Rating } from "./driver-cells"
import { Roster } from "./roster"

export function DriversView() {
  useCrumbs([{ label: "Fleet" }, { label: "Drivers" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const rows = useMemo(() => driverRows(db, now), [db, now])
  const canCreate = useCan("Drivers", "create")
  const [tab, setTab] = useQueryState("tab", { defaultValue: "drivers", history: "replace" })
  const [, setQs] = useQueryStates({ f: parseAsArrayOf(parseAsString, ";"), view: parseAsString, page: parseAsString, sort: parseAsString }, { history: "replace" })

  const counts = useMemo(() => {
    const c: Partial<Record<DriverStatus, number>> = {}
    for (const r of rows) c[r.live.status] = (c[r.live.status] ?? 0) + 1
    return c
  }, [rows])
  const onDuty = (counts.on_duty ?? 0) + (counts.on_break ?? 0)
  const blocked = rows.filter((r) => r.live.status === "blocked")
  const rated = rows.filter((r) => r.d.rating > 0)
  const avgRating = rated.length ? rated.reduce((a, r) => a + r.d.rating, 0) / rated.length : 0
  const classes = [...new Set(rows.map((r) => r.d.licenseClass))].sort()
  const cdl = rows.filter((r) => r.d.licenseClass.startsWith("CDL")).length

  const views: Array<ViewDef<DriverRow>> = [
    { id: "all", label: "All" },
    { id: "duty", label: "On duty", filter: (r) => r.live.status === "on_duty" || r.live.status === "on_break" },
    { id: "blocked", label: "Blocked", filter: (r) => r.live.status === "blocked" },
    { id: "leave", label: "On leave", filter: (r) => r.live.status === "on_leave" },
  ]
  const filters: Array<FilterDef<DriverRow>> = [
    { id: "status", label: "Status", options: (Object.keys(DRIVER_STATUS) as DriverStatus[]).map((s) => ({ value: s, label: DRIVER_STATUS[s].label, count: counts[s] ?? 0 })), match: (r, v) => v.includes(r.live.status) },
    { id: "wh", label: "Warehouse", options: WAREHOUSE_SITES.map((w) => ({ value: w.code, label: w.name, count: rows.filter((r) => r.d.home === w.code).length })), match: (r, v) => v.includes(r.d.home) },
    { id: "licence", label: "Licence class", options: classes.map((c) => ({ value: c, label: c, count: rows.filter((r) => r.d.licenseClass === c).length })), match: (r, v) => v.includes(r.d.licenseClass) },
    { id: "docs", label: "Documents", options: (["valid", "expiring", "expired"] as DocStatus[]).map((s) => ({ value: s, label: DOC_STATUS[s].label, count: rows.filter((r) => r.compliance === s).length })), match: (r, v) => v.includes(r.compliance) },
  ]

  const columns = useMemo<Array<ColumnDef<DriverRow, unknown>>>(
    () => [
      {
        id: "name",
        accessorFn: (r) => r.d.name,
        header: "Driver",
        meta: { sticky: "start", width: 220, label: "Driver", csv: (r) => r.d.name },
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar name={row.original.d.name} hue={row.original.d.hue} size={30} />
            <div className="min-w-0">
              <Link href={`/drivers/${row.original.d.id}`} className="block truncate font-semibold hover:underline">
                {row.original.d.name}
              </Link>
              <span className="num text-[12px] text-muted-foreground">{row.original.d.id}</span>
            </div>
          </div>
        ),
      },
      {
        id: "status",
        accessorFn: (r) => r.live.status,
        header: "Status",
        meta: { width: 140, label: "Status", csv: (r) => DRIVER_STATUS[r.live.status].label },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex">
                <StatusBadge vocab="driver" status={row.original.live.status} />
              </span>
            </TooltipTrigger>
            <TooltipContent>{row.original.live.reason}</TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: "vehicle",
        accessorFn: (r) => r.vehicle?.id ?? "",
        header: "Vehicle today",
        meta: { width: 140, label: "Vehicle today" },
        cell: ({ row }) => (row.original.vehicle && row.original.live.status !== "blocked" && row.original.live.status !== "on_leave" ? <EntityLink type="vehicle" id={row.original.vehicle.id} /> : <span className="text-faint-foreground">—</span>),
      },
      {
        id: "route",
        accessorFn: (r) => r.route?.id ?? "",
        header: "Route",
        meta: { width: 150, label: "Route today", hidden: true },
        cell: ({ row }) => (row.original.route ? <EntityLink type="route" id={row.original.route.id} /> : <span className="text-faint-foreground">—</span>),
      },
      { id: "wh", accessorFn: (r) => r.d.home, header: "Warehouse", meta: { width: 110, label: "Warehouse" }, cell: ({ row }) => <EntityLink type="warehouse" id={row.original.d.home} className="font-normal text-muted-foreground" /> },
      { id: "licence", accessorFn: (r) => r.d.licenseClass, header: "Licence", meta: { width: 170, label: "Licence class" }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.d.licenseClass}</span> },
      { id: "docs", accessorFn: (r) => ({ expired: 0, expiring: 1, valid: 2 })[r.compliance], header: "Documents", meta: { width: 190, label: "Documents", csv: (r) => `${DOC_STATUS[r.compliance].label}${r.keyDoc && r.compliance !== "valid" ? ` (${DOC_LABEL[r.keyDoc.kind]})` : ""}` }, cell: ({ row }) => <DriverDocBadge row={row.original} now={now} /> },
      { id: "rating", accessorFn: (r) => r.d.rating, header: "Rating", meta: { width: 90, label: "Rating", align: "end", csv: (r) => r.d.rating.toFixed(2) }, cell: ({ row }) => <Rating value={row.original.d.rating} /> },
      { id: "hours", accessorFn: (r) => r.hoursToday, header: "Hours today", meta: { width: 150, label: "Hours today", align: "end", csv: (r) => r.hoursToday.toFixed(2) }, cell: ({ row }) => <HoursCell hours={row.original.hoursToday} /> },
      { id: "week", accessorFn: (r) => r.hoursWeek, header: "7 days", meta: { width: 90, label: "Hours, 7 days", align: "end", hidden: true, csv: (r) => r.hoursWeek.toFixed(1) }, cell: ({ row }) => <span className="num">{f.duration(row.original.hoursWeek * 60)}</span> },
      { id: "phone", accessorFn: (r) => r.d.phone, header: "Phone", meta: { width: 160, label: "Phone", hidden: true }, cell: ({ row }) => <span className="num">{row.original.d.phone}</span> },
      { id: "langs", accessorFn: (r) => r.d.languages.join(", "), header: "Languages", meta: { width: 170, label: "Languages", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.d.languages.join(", ")}</span> },
      { id: "hired", accessorFn: (r) => r.d.hiredAt, header: "Hired", meta: { width: 110, label: "Hired", hidden: true, csv: (r) => new Date(r.d.hiredAt).toISOString().slice(0, 10) }, cell: ({ row }) => <span className="num text-muted-foreground">{f.date(row.original.d.hiredAt)}</span> },
    ],
    [f, now],
  )

  const switchTab = (t: string) => {
    setQs({ f: null, view: null, page: null, sort: null })
    setTab(t === "drivers" ? null : t)
  }

  return (
    <Page>
      <PageHeader
        title="Drivers"
        description="Who is on duty, what they're driving, and whether their licence and medical card let them be dispatched."
        actions={
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button asChild={canCreate} disabled={!canCreate}>
                  {canCreate ? (
                    <Link href="/drivers/new">
                      <Plus /> Add driver
                    </Link>
                  ) : (
                    <>
                      <Plus /> Add driver
                    </>
                  )}
                </Button>
              </span>
            </TooltipTrigger>
            {!canCreate && <TooltipContent>Your role can&apos;t add drivers</TooltipContent>}
          </Tooltip>
        }
      />
      <KpiRow>
        <KpiTile label="Drivers" icon={IdCard} value={rows.length} format={(v) => f.number(Math.round(v))} footnote={<span className="num">{cdl} CDL · {rows.length - cdl} Class D</span>} definition="Drivers employed by the network, including those on leave or blocked." />
        <KpiTile
          label="On duty now"
          icon={UserCheck}
          value={onDuty}
          format={(v) => f.number(Math.round(v))}
          tone="success"
          footnote={<span className="num">{counts.on_break ?? 0} on break · {counts.on_leave ?? 0} on leave</span>}
          definition="Drivers in their shift or driving a dispatched route right now, including scheduled breaks."
          onClick={() => {
            setTab(null)
            setQs({ view: "duty", f: null, page: null })
          }}
        />
        <KpiTile
          label="Blocked"
          icon={ShieldAlert}
          value={blocked.length}
          format={(v) => f.number(Math.round(v))}
          tone={blocked.length ? "critical" : "default"}
          footnote={blocked.length ? <span className="truncate">{blocked.map((r) => `${r.d.name} · ${r.keyDoc ? DOC_LABEL[r.keyDoc.kind].toLowerCase() : "document"}`).join(", ")}</span> : <span>Every licence and medical card valid</span>}
          definition="Drivers with an expired licence or medical card. They can't be dispatched until a new document is on file."
          onClick={() => {
            setTab(null)
            setQs({ view: "blocked", f: null, page: null })
          }}
        />
        <KpiTile label="Average rating" icon={Star} value={avgRating} format={(v) => f.number1(Math.round(v * 10) / 10)} unit="/ 5" footnote={<span className="num">{rows.filter((r) => r.d.rating >= 4.8).length} drivers at 4.8 or above</span>} definition="Mean customer rating across rated drivers, from proof-of-delivery surveys." />
      </KpiRow>

      <div className="flex items-center gap-1 border-b" role="tablist" aria-label="Sections">
        {(
          [
            ["drivers", "Drivers"],
            ["roster", "Roster"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => switchTab(id)}
            className={cn("relative -mb-px flex h-10 items-center gap-2 border-b-2 border-transparent px-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", tab === id && "border-signal-ink text-foreground")}
          >
            {label}
            {id === "drivers" && <span className="num rounded-full bg-surface-sunken px-1.5 text-[11.5px] text-muted-foreground">{rows.length}</span>}
          </button>
        ))}
      </div>

      {tab === "roster" ? (
        <Roster />
      ) : (
        <DataTable
          id="drivers"
          data={rows}
          columns={columns}
          getRowId={(r) => r.d.id}
          rowHref={(r) => `/drivers/${r.d.id}`}
          searchPlaceholder="Name, ID, phone, vehicle"
          search={(r, q) => r.d.name.toLowerCase().includes(q) || r.d.id.toLowerCase().includes(q) || r.d.phone.includes(q) || (r.vehicle?.id.toLowerCase().includes(q) ?? false)}
          filters={filters}
          views={views}
          initialSort={[{ id: "name", desc: false }]}
          rowClassName={(r) => (r.live.status === "blocked" ? "[&>td]:bg-[color-mix(in_oklch,var(--critical-line)_5%,var(--surface))]" : r.live.status === "on_leave" ? "opacity-80" : undefined)}
          empty={{ icon: IdCard, title: "No drivers yet", description: "Drivers you add appear here with their shift, documents and today's vehicle.", action: canCreate ? <Button asChild><Link href="/drivers/new"><Plus /> Add driver</Link></Button> : undefined }}
          mobileCard={(r) => (
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar name={r.d.name} hue={r.d.hue} size={34} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-semibold">{r.d.name}</span>
                  <StatusBadge vocab="driver" status={r.live.status} />
                </div>
                <p className="truncate text-[12.5px] text-muted-foreground">
                  <span className="num">{r.d.id}</span> · {r.vehicle && r.live.status !== "blocked" ? <span className="num">{r.vehicle.id}</span> : "No vehicle"} · {r.live.reason}
                </p>
              </div>
            </div>
          )}
        />
      )}
    </Page>
  )
}

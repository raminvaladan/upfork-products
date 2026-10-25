"use client"

import Link from "next/link"
import { useEffect, useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsArrayOf, parseAsString, useQueryState, useQueryStates } from "nuqs"
import { CircleGauge, LayoutGrid, LayoutList, Plus, ShieldAlert, Truck } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { VEHICLE_TYPE_LABEL } from "@/components/system/vehicle-glyph"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { useMediaQuery } from "@/lib/use-media"
import { fleetSummary, vehicleRows, type VehicleRow } from "@/lib/data/selectors/fleet"
import { DOC_STATUS, VEHICLE_STATUS, type DocStatus, type VehicleStatus } from "@/lib/domain/status"
import { WAREHOUSE_SITES } from "@/lib/data/network"
import type { VehicleType } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { ComplianceBadge, DriverCell, NextService, StatusGlyph, TYPE_PLURAL, UtilisationCell, VehicleMobileCard } from "./vehicle-cells"
import { VehicleGrid } from "./vehicle-grid"
import { ComplianceTab } from "./compliance-tab"

const TYPES: VehicleType[] = ["truck", "van", "reefer", "bike"]
const UNAVAILABLE: VehicleStatus[] = ["maintenance", "blocked", "out_of_service"]

export function FleetView() {
  useCrumbs([{ label: "Fleet" }, { label: "Vehicles" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const rows = useMemo(() => vehicleRows(db, now), [db, now])
  const sum = useMemo(() => fleetSummary(db, now), [db, now])
  const canCreate = useCan("Vehicles", "create")
  const isMobile = useMediaQuery("(max-width: 767px)")
  const [tab, setTab] = useQueryState("tab", { defaultValue: "vehicles", history: "replace" })
  const [mode, setMode] = useQueryState("mode", { defaultValue: "grid", history: "replace" })
  const [qs, setQs] = useQueryStates({ status: parseAsString, f: parseAsArrayOf(parseAsString, ";").withDefault([]), view: parseAsString, page: parseAsString, sort: parseAsString }, { history: "replace" })

  // Links like /fleet?status=on_route (Operations) become a Status filter.
  useEffect(() => {
    if (!qs.status) return
    const values = qs.status.split(",").filter((s) => s in VEHICLE_STATUS)
    setQs({ status: null, f: values.length ? [`status:${values.join(",")}`] : null, view: null, page: null })
    if (tab !== "vehicles") setTab(null)
  }, [qs.status, setQs, tab, setTab])

  const statusFilter = qs.f.find((p) => p.startsWith("status:"))?.slice(7).split(",") ?? []
  const offRoadActive = UNAVAILABLE.every((s) => statusFilter.includes(s)) && statusFilter.length === UNAVAILABLE.length

  const switchTab = (t: string) => {
    // The two tabs have their own tables; don't carry views, filters or sorting across.
    setQs({ f: null, view: null, page: null, sort: null })
    setTab(t === "vehicles" ? null : t)
  }

  const counts = useMemo(() => {
    const c: Partial<Record<VehicleStatus, number>> = {}
    for (const r of rows) c[r.live.status] = (c[r.live.status] ?? 0) + 1
    return c
  }, [rows])

  const views: Array<ViewDef<VehicleRow>> = [
    { id: "all", label: "All" },
    { id: "road", label: "On the road", filter: (r) => r.live.status === "on_route" || r.live.status === "delayed" },
    { id: "due", label: "Due soon", filter: (r) => r.dueSoon },
    { id: "blocked", label: "Blocked & out of service", filter: (r) => r.live.status === "blocked" || r.live.status === "out_of_service" },
  ]
  const filters: Array<FilterDef<VehicleRow>> = [
    { id: "status", label: "Status", options: (Object.keys(VEHICLE_STATUS) as VehicleStatus[]).map((s) => ({ value: s, label: VEHICLE_STATUS[s].label, count: counts[s] ?? 0 })), match: (r, v) => v.includes(r.live.status) },
    { id: "type", label: "Type", options: TYPES.map((t) => ({ value: t, label: VEHICLE_TYPE_LABEL[t], count: sum.byType[t] })), match: (r, v) => v.includes(r.v.type) },
    { id: "wh", label: "Warehouse", options: WAREHOUSE_SITES.map((w) => ({ value: w.code, label: w.name, count: rows.filter((r) => r.v.home === w.code).length })), match: (r, v) => v.includes(r.v.home) },
    { id: "docs", label: "Compliance", options: (["valid", "expiring", "expired"] as DocStatus[]).map((s) => ({ value: s, label: DOC_STATUS[s].label, count: rows.filter((r) => r.compliance === s).length })), match: (r, v) => v.includes(r.compliance) },
  ]
  const search = (r: VehicleRow, q: string) => r.v.id.toLowerCase().includes(q) || r.v.plate.toLowerCase().includes(q) || r.v.model.toLowerCase().includes(q) || (r.driver?.name.toLowerCase().includes(q) ?? false) || r.v.home.toLowerCase().includes(q)

  const columns = useMemo<Array<ColumnDef<VehicleRow, unknown>>>(
    () => [
      {
        id: "id",
        accessorFn: (r) => r.v.id,
        header: "Vehicle",
        meta: { sticky: "start", width: 210, label: "Vehicle", csv: (r) => r.v.id },
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <StatusGlyph row={row.original} size="sm" />
            <div className="min-w-0">
              <Link href={`/fleet/${row.original.v.id}`} className="num font-semibold hover:underline">
                {row.original.v.id}
              </Link>
              <p className="truncate text-[12px] text-muted-foreground">{row.original.v.model}</p>
            </div>
          </div>
        ),
      },
      {
        id: "status",
        accessorFn: (r) => r.live.status,
        header: "Status",
        meta: { width: 150, label: "Status", csv: (r) => VEHICLE_STATUS[r.live.status].label },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="inline-flex">
                <StatusBadge vocab="vehicle" status={row.original.live.status} />
              </span>
            </TooltipTrigger>
            <TooltipContent>{row.original.live.reason}</TooltipContent>
          </Tooltip>
        ),
      },
      { id: "driver", accessorFn: (r) => r.driver?.name ?? "", header: "Driver today", meta: { width: 180, label: "Driver today" }, cell: ({ row }) => <DriverCell row={row.original} /> },
      {
        id: "route",
        accessorFn: (r) => r.route?.route.id ?? "",
        header: "Route",
        meta: { width: 170, label: "Route today" },
        cell: ({ row }) =>
          row.original.route ? (
            <span className="flex items-center gap-2">
              <EntityLink type="route" id={row.original.route.route.id} />
              <span className="num text-[12px] text-muted-foreground">
                {row.original.route.done}/{row.original.route.total}
              </span>
            </span>
          ) : (
            <span className="text-faint-foreground">—</span>
          ),
      },
      { id: "plate", accessorFn: (r) => r.v.plate, header: "Plate", meta: { width: 100, label: "Plate" }, cell: ({ row }) => <span className="num">{row.original.v.plate}</span> },
      { id: "type", accessorFn: (r) => r.v.type, header: "Type", meta: { width: 120, label: "Type", hidden: true, csv: (r) => VEHICLE_TYPE_LABEL[r.v.type] }, cell: ({ row }) => VEHICLE_TYPE_LABEL[row.original.v.type] },
      { id: "home", accessorFn: (r) => r.v.home, header: "Home", meta: { width: 100, label: "Home" }, cell: ({ row }) => <EntityLink type="warehouse" id={row.original.v.home} className="font-normal text-muted-foreground" /> },
      { id: "util", accessorFn: (r) => r.utilisation, header: "Utilisation", meta: { width: 140, label: "Utilisation (30 d)", csv: (r) => (r.utilisation * 100).toFixed(1) }, cell: ({ row }) => <UtilisationCell value={row.original.utilisation} /> },
      { id: "service", accessorFn: (r) => (r.maintenance.active ? -Infinity : r.maintenance.next.at), header: "Next service", meta: { width: 140, label: "Next service", csv: (r) => new Date(r.maintenance.next.at).toISOString().slice(0, 10) }, cell: ({ row }) => <NextService plan={row.original.maintenance} now={now} /> },
      { id: "docs", accessorFn: (r) => ({ expired: 0, expiring: 1, valid: 2 })[r.compliance], header: "Compliance", meta: { width: 190, label: "Compliance", csv: (r) => DOC_STATUS[r.compliance].label }, cell: ({ row }) => <ComplianceBadge row={row.original} now={now} /> },
      {
        id: "health",
        accessorFn: (r) => r.health.score,
        header: "Health",
        meta: { width: 90, label: "Health score", align: "end" },
        cell: ({ row }) => <span className={cn("num inline-flex h-[22px] min-w-9 items-center justify-center rounded-full px-2 text-[12px] font-semibold", FAMILY_CLASS[row.original.health.family].badge)}>{row.original.health.score}</span>,
      },
      { id: "odo", accessorFn: (r) => r.v.odometerKm, header: "Odometer", meta: { width: 120, label: "Odometer", align: "end", hidden: true, csv: (r) => r.v.odometerKm }, cell: ({ row }) => <span className="num">{f.distance(row.original.v.odometerKm * 1000, 0)}</span> },
      { id: "fuel", accessorFn: (r) => r.v.fuel, header: "Fuel", meta: { width: 100, label: "Fuel", hidden: true }, cell: ({ row }) => row.original.v.fuel },
      { id: "cap", accessorFn: (r) => r.v.capacityKg, header: "Payload", meta: { width: 110, label: "Payload", align: "end", hidden: true, csv: (r) => r.v.capacityKg }, cell: ({ row }) => <span className="num">{f.weight(row.original.v.capacityKg)}</span> },
      { id: "year", accessorFn: (r) => r.v.year, header: "Year", meta: { width: 80, label: "Year", align: "end", hidden: true }, cell: ({ row }) => <span className="num">{row.original.v.year}</span> },
    ],
    [f, now],
  )

  const addButton = (
    <Tooltip>
      <TooltipTrigger asChild>
        <span>
          <Button asChild={canCreate} disabled={!canCreate}>
            {canCreate ? (
              <Link href="/fleet/new">
                <Plus /> Add vehicle
              </Link>
            ) : (
              <>
                <Plus /> Add vehicle
              </>
            )}
          </Button>
        </span>
      </TooltipTrigger>
      {!canCreate && <TooltipContent>Your role can&apos;t add vehicles</TooltipContent>}
    </Tooltip>
  )

  const modeToggle = (
    <div className="hidden rounded-[10px] border bg-surface p-0.5 md:flex" role="radiogroup" aria-label="Layout">
      {(
        [
          ["grid", LayoutGrid, "Grid"],
          ["table", LayoutList, "Table"],
        ] as const
      ).map(([m, Icon, label]) => (
        <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m === "grid" ? null : m)} className={cn("flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground", mode === m && "bg-accent text-foreground")}>
          <Icon className="size-4" /> {label}
        </button>
      ))}
    </div>
  )

  const typeLine = TYPES.filter((t) => sum.byType[t]).map((t) => `${sum.byType[t]} ${TYPE_PLURAL[t]}`).join(" · ")

  return (
    <Page>
      <PageHeader
        title="Vehicles"
        description="Every vehicle in the network: where it is today, who is driving it and whether it's fit for the road."
        actions={
          <>
            {tab === "vehicles" && modeToggle}
            {addButton}
          </>
        }
      />
      <KpiRow>
        <KpiTile label="Fleet size" icon={Truck} value={sum.total} format={(v) => f.number(Math.round(v))} footnote={<span className="truncate">{typeLine}</span>} definition="Vehicles registered to the network, including those off the road." />
        <KpiTile
          label="Available now"
          value={sum.available}
          format={(v) => f.number(Math.round(v))}
          tone="success"
          footnote={<span className="num">{f.percent0(sum.total ? sum.available / sum.total : 0)} of the fleet</span>}
          definition="Vehicles not in maintenance, blocked by compliance or out of service. They can take a route today."
        />
        <KpiTile
          label="Off the road"
          icon={ShieldAlert}
          value={sum.unavailable}
          format={(v) => f.number(Math.round(v))}
          tone={sum.blocked + sum.outOfService > 0 ? "critical" : sum.unavailable ? "warning" : "default"}
          footnote={
            <span className="num">
              {sum.maintenance} maintenance · {sum.blocked} blocked · {sum.outOfService} out of service
            </span>
          }
          definition="In maintenance, blocked by an expired document, or out of service. Click to filter the list."
          active={offRoadActive}
          onClick={() => {
            setTab(null)
            setQs({ f: offRoadActive ? null : [`status:${UNAVAILABLE.join(",")}`], view: null, page: null })
          }}
        />
        <KpiTile
          label="Fleet utilisation"
          icon={CircleGauge}
          value={sum.utilisation}
          format={(v) => f.percent0(v)}
          spark={sum.spark}
          definition="Vehicles with a dispatched route today ÷ vehicles not out of service. The sparkline shows the last 14 days."
        />
      </KpiRow>

      <div className="flex items-center gap-1 border-b" role="tablist" aria-label="Sections">
        {(
          [
            ["vehicles", "Vehicles", rows.length],
            ["compliance", "Maintenance & compliance", rows.filter((r) => r.compliance !== "valid" || r.maintenance.next.overdue).length],
          ] as const
        ).map(([id, label, n]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => switchTab(id)}
            className={cn("relative -mb-px flex h-10 items-center gap-2 border-b-2 border-transparent px-3 text-[13.5px] font-medium text-muted-foreground transition-colors hover:text-foreground", tab === id && "border-signal-ink text-foreground")}
          >
            {label}
            <span className={cn("num rounded-full px-1.5 text-[11.5px]", id === "compliance" && n > 0 ? "bg-warning-bg text-warning-fg" : "bg-surface-sunken text-muted-foreground")}>{n}</span>
          </button>
        ))}
      </div>

      {tab === "compliance" ? (
        <ComplianceTab />
      ) : mode === "grid" && !isMobile ? (
        <VehicleGrid rows={rows} views={views} filters={filters} search={search} now={now} emptyAction={canCreate ? <Button asChild><Link href="/fleet/new"><Plus /> Add vehicle</Link></Button> : undefined} />
      ) : (
        <DataTable
          id="fleet"
          data={rows}
          columns={columns}
          getRowId={(r) => r.v.id}
          rowHref={(r) => `/fleet/${r.v.id}`}
          searchPlaceholder="Vehicle, plate, driver, model"
          search={search}
          filters={filters}
          views={views}
          initialSort={[{ id: "id", desc: false }]}
          rowClassName={(r) => (r.live.status === "blocked" || r.live.status === "out_of_service" ? "[&>td]:bg-[color-mix(in_oklch,var(--critical-line)_4%,var(--surface))]" : undefined)}
          mobileCard={(r) => <VehicleMobileCard row={r} now={now} />}
          empty={{ icon: Truck, title: "No vehicles yet", description: "Vehicles you add appear here with their live status, driver and service plan.", action: canCreate ? <Button asChild><Link href="/fleet/new"><Plus /> Add vehicle</Link></Button> : undefined }}
        />
      )}
    </Page>
  )
}

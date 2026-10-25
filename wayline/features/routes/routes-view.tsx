"use client"

import Link from "next/link"
import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Plus, Route as RouteIcon, Pencil } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { VehicleGlyph } from "@/components/system/vehicle-glyph"
import { Button } from "@/components/ui/button"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, routeLive, type RouteLive } from "@/lib/data/selectors/ops"
import { ROUTE_STATUS, type RouteStatus } from "@/lib/domain/status"
import { WAREHOUSE_SITES } from "@/lib/data/network"
import { DAY, dayStart, MINUTE } from "@/lib/data/time"
import { useCan } from "@/lib/settings"
import type { Route } from "@/lib/domain/types"

interface Row {
  r: Route
  live: RouteLive
  driver: string
  type: "truck" | "van" | "reefer" | "bike"
  onTime: number | null
}

export function RoutesView() {
  useCrumbs([{ label: "Fleet" }, { label: "Route planner" }])
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const canCreate = useCan("Routes", "create")
  const today = dayStart(now, db.tz)
  const rows = useMemo(() => {
    const ix = ix_(db, now)
    const from = today - 14 * DAY
    const out: Row[] = []
    for (let i = db.routes.length - 1; i >= 0; i--) {
      const r = db.routes[i]
      if (r.date < from) continue
      const live = routeLive(db, r, now)
      const visited = live.stops.filter((s) => s.state === "done")
      out.push({ r, live, driver: ix.driver.get(r.driver)?.name ?? r.driver, type: ix.vehicle.get(r.vehicle)?.type ?? "truck", onTime: visited.length ? visited.filter((s) => !s.late).length / visited.length : null })
    }
    return out
  }, [db, now, today])
  const todayRows = rows.filter((x) => x.r.date === today)
  const dispatched = todayRows.filter((x) => x.live.status === "dispatched").length
  const completed = todayRows.filter((x) => x.live.status === "completed").length
  const stopsToday = todayRows.reduce((a, x) => a + x.live.total, 0)
  const doneToday = todayRows.reduce((a, x) => a + x.live.done, 0)

  const views: Array<ViewDef<Row>> = [
    { id: "today", label: "Today", filter: (x) => x.r.date === today },
    { id: "tomorrow", label: "Tomorrow", filter: (x) => x.r.date > today },
    { id: "draft", label: "Drafts & planned", filter: (x) => x.live.status === "draft" || x.live.status === "planned" || x.live.status === "ready" },
    { id: "done", label: "Completed", filter: (x) => x.live.status === "completed" },
    { id: "all", label: "Last 14 days" },
  ]
  const filters: Array<FilterDef<Row>> = [
    { id: "status", label: "Status", options: (Object.keys(ROUTE_STATUS) as RouteStatus[]).map((s) => ({ value: s, label: ROUTE_STATUS[s].label })), match: (x, v) => v.includes(x.live.status) },
    { id: "wh", label: "Warehouse", options: WAREHOUSE_SITES.map((w) => ({ value: w.code, label: w.name })), match: (x, v) => v.includes(x.r.warehouse) },
  ]
  const columns = useMemo<Array<ColumnDef<Row, unknown>>>(
    () => [
      { id: "id", accessorFn: (x) => x.r.id, header: "Route", meta: { sticky: "start", width: 140, label: "Route" }, cell: ({ row }) => <Link href={`/routes/${row.original.r.id}`} className="num font-semibold hover:underline">{row.original.r.id}</Link> },
      { id: "status", accessorFn: (x) => x.live.status, header: "Status", meta: { width: 130, label: "Status", csv: (x) => ROUTE_STATUS[x.live.status].label }, cell: ({ row }) => <StatusBadge vocab="route" status={row.original.live.status} /> },
      { id: "date", accessorFn: (x) => x.r.departAt, header: "Departs", meta: { width: 150, label: "Departs", csv: (x) => new Date(x.r.departAt).toISOString() }, cell: ({ row }) => <span className="num whitespace-nowrap">{f.when(row.original.r.departAt, now)}</span> },
      {
        id: "vehicle",
        accessorFn: (x) => x.r.vehicle,
        header: "Vehicle",
        meta: { width: 120, label: "Vehicle" },
        cell: ({ row }) => (
          <span className="flex items-center gap-1.5">
            <VehicleGlyph type={row.original.type} className="text-muted-foreground" />
            <EntityLink type="vehicle" id={row.original.r.vehicle} />
          </span>
        ),
      },
      { id: "driver", accessorFn: (x) => x.driver, header: "Driver", meta: { width: 160, label: "Driver" }, cell: ({ row }) => <EntityLink type="driver" id={row.original.r.driver} className="font-normal text-foreground">{row.original.driver}</EntityLink> },
      { id: "wh", accessorFn: (x) => x.r.warehouse, header: "From", meta: { width: 90, label: "Warehouse" }, cell: ({ row }) => <span className="num text-muted-foreground">{row.original.r.warehouse}</span> },
      { id: "stops", accessorFn: (x) => x.live.total, header: "Stops", meta: { width: 80, label: "Stops", align: "end", csv: (x) => `${x.live.done}/${x.live.total}` }, cell: ({ row }) => <span className="num">{row.original.live.done}/{row.original.live.total}</span> },
      { id: "dist", accessorFn: (x) => x.r.distanceM, header: "Distance", meta: { width: 100, label: "Distance", align: "end", csv: (x) => Math.round(f.distanceValue(x.r.distanceM)) }, cell: ({ row }) => <span className="num">{f.distance(row.original.r.distanceM)}</span> },
      { id: "dur", accessorFn: (x) => x.r.endAt - x.r.departAt, header: "Duration", meta: { width: 100, label: "Duration", align: "end" }, cell: ({ row }) => <span className="num">{f.duration((row.original.r.endAt - row.original.r.departAt) / MINUTE)}</span> },
      { id: "ontime", accessorFn: (x) => x.onTime ?? -1, header: "On time", meta: { width: 90, label: "On-time", align: "end" }, cell: ({ row }) => <span className="num">{row.original.onTime === null ? "—" : f.percent0(row.original.onTime)}</span> },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        meta: { sticky: "end", width: 64, label: "Actions" },
        cell: ({ row }) =>
          ["draft", "planned", "ready"].includes(row.original.live.status) ? (
            <Button variant="ghost" size="icon-sm" asChild aria-label={`Edit ${row.original.r.id}`}>
              <Link href={`/routes/${row.original.r.id}/edit`}>
                <Pencil />
              </Link>
            </Button>
          ) : null,
      },
    ],
    [f, now],
  )
  return (
    <Page>
      <PageHeader
        title="Route planner"
        description="Each route is one vehicle's plan for a day: stops in order, with times and loads."
        actions={
          <Button asChild disabled={!canCreate}>
            <Link href="/routes/new">
              <Plus /> Plan a route
            </Link>
          </Button>
        }
      />
      <KpiRow>
        <KpiTile label="Routes today" value={todayRows.length} format={(v) => f.number(Math.round(v))} definition="Dispatched, loading and completed routes with today's date." />
        <KpiTile label="On the road" value={dispatched} format={(v) => f.number(Math.round(v))} tone="info" definition="Routes dispatched and not yet back." />
        <KpiTile label="Completed" value={completed} format={(v) => f.number(Math.round(v))} tone="success" definition="Routes with every stop done." />
        <KpiTile label="Route completion" value={stopsToday ? doneToday / stopsToday : 0} format={(v) => f.percent0(v)} definition="Completed stops ÷ planned stops for today's dispatched routes." />
      </KpiRow>
      <DataTable
        id="routes"
        data={rows}
        columns={columns}
        getRowId={(x) => x.r.id}
        rowHref={(x) => `/routes/${x.r.id}`}
        searchPlaceholder="Route, vehicle, driver"
        search={(x, q) => `${x.r.id} ${x.r.vehicle} ${x.driver}`.toLowerCase().includes(q)}
        filters={filters}
        views={views}
        initialSort={[{ id: "date", desc: false }]}
        empty={{ icon: RouteIcon, title: "No routes yet", description: "Plan a route from ready orders; dispatch it and it appears live on the map.", action: <Button asChild><Link href="/routes/new"><Plus /> Plan a route</Link></Button> }}
      />
    </Page>
  )
}

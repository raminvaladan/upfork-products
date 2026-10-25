"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { ClipboardList, Columns3, LayoutList, Plus, Upload } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, orderStatus, orderTotal, orderPackages } from "@/lib/data/selectors/ops"
import { ORDER_STATUS, type OrderStatus } from "@/lib/domain/status"
import type { Order, ServiceLevel, OrderSource } from "@/lib/domain/types"
import { SITE_BY_ID, WAREHOUSE_SITES } from "@/lib/data/network"
import { bulkTransition } from "@/lib/api"
import { useCan } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { DAY, dayStart } from "@/lib/data/time"
import { OrdersKanban } from "./orders-kanban"
import { ImportOrders } from "./import-orders"
import { useQueryState } from "nuqs"

export const SERVICE_LABEL: Record<ServiceLevel, string> = { same_day: "Same-day", next_day: "Next-day", standard: "Standard", scheduled: "Scheduled" }
export const SOURCE_LABEL: Record<OrderSource, string> = { api: "API", portal: "Portal", csv: "CSV", manual: "Manual" }

export interface OrderRow {
  o: Order
  status: OrderStatus
  client: string
  area: string
  total: number
  packages: number
}

export function useOrderRows(days = 30): OrderRow[] {
  const db = useDb()
  const now = useNow(60_000)
  return useMemo(() => {
    const ix = ix_(db, now)
    const from = now - days * DAY
    const out: OrderRow[] = []
    for (let i = db.orders.length - 1; i >= 0; i--) {
      const o = db.orders[i]
      const status = orderStatus(db, o, now)
      // Older history stays reachable through search and Reports; the list shows the working set.
      if (o.createdAt < from && status === "completed") continue
      out.push({ o, status, client: ix.client.get(o.client)?.name ?? o.client, area: SITE_BY_ID.get(o.site)?.area ?? "", total: orderTotal(o), packages: orderPackages(o) })
    }
    return out
  }, [db, now, days])
}

export function OrdersView() {
  useCrumbs([{ label: "Orders" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const rows = useOrderRows()
  const [mode, setMode] = useQueryState("mode", { defaultValue: "table", history: "replace" })
  const [importing, setImporting] = useState(false)
  const canCreate = useCan("Orders", "create")
  const canWrite = useCan("Orders", "write")
  const today = dayStart(now, db.tz)

  const counts = useMemo(() => {
    const c: Record<string, number> = {}
    for (const r of rows) c[r.status] = (c[r.status] ?? 0) + 1
    return c
  }, [rows])
  const todayRows = rows.filter((r) => r.o.createdAt >= today)
  const yesterdayCount = db.orders.filter((o) => o.createdAt >= today - DAY && o.createdAt < now - DAY).length
  const openValue = rows.filter((r) => r.status !== "completed" && r.status !== "cancelled" && r.status !== "draft").reduce((a, r) => a + r.total, 0)
  const spark = useMemo(() => {
    const out = new Array(14).fill(0)
    for (const o of db.orders) {
      const d = Math.floor((today - dayStart(o.createdAt, db.tz)) / DAY)
      if (d >= 0 && d < 14) out[13 - d]++
    }
    return out
  }, [db, today])

  const views: Array<ViewDef<OrderRow>> = [
    { id: "all", label: "All" },
    { id: "review", label: "Needs review", filter: (r) => r.status === "pending_review" },
    { id: "ready", label: "Ready to ship", filter: (r) => r.status === "ready" },
    { id: "today", label: "Today", filter: (r) => r.o.windowFrom >= today && r.o.windowFrom < today + DAY },
    { id: "moving", label: "In fulfilment", filter: (r) => r.status === "in_fulfilment" },
    { id: "hold", label: "On hold", filter: (r) => r.status === "on_hold" },
    { id: "cancelled", label: "Cancelled", filter: (r) => r.status === "cancelled" },
  ]
  const filters: Array<FilterDef<OrderRow>> = [
    { id: "status", label: "Status", options: (Object.keys(ORDER_STATUS) as OrderStatus[]).map((s) => ({ value: s, label: ORDER_STATUS[s].label, count: counts[s] ?? 0 })), match: (r, v) => v.includes(r.status) },
    { id: "source", label: "Source", options: (Object.keys(SOURCE_LABEL) as OrderSource[]).map((s) => ({ value: s, label: SOURCE_LABEL[s] })), match: (r, v) => v.includes(r.o.source) },
    { id: "service", label: "Service", options: (Object.keys(SERVICE_LABEL) as ServiceLevel[]).map((s) => ({ value: s, label: SERVICE_LABEL[s] })), match: (r, v) => v.includes(r.o.service) },
    { id: "wh", label: "Warehouse", options: WAREHOUSE_SITES.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.o.warehouse) },
  ]

  const columns = useMemo<Array<ColumnDef<OrderRow, unknown>>>(
    () => [
      {
        id: "id",
        accessorFn: (r) => r.o.id,
        header: "Order",
        meta: { sticky: "start", width: 128, label: "Order", csv: (r) => r.o.id },
        cell: ({ row }) => (
          <Link href={`/orders/${row.original.o.id}`} className={cn("num font-semibold hover:underline", row.original.status === "cancelled" && "text-muted-foreground line-through")}>
            {row.original.o.id}
          </Link>
        ),
      },
      { id: "status", accessorFn: (r) => r.status, header: "Status", meta: { width: 150, label: "Status", csv: (r) => ORDER_STATUS[r.status].label }, cell: ({ row }) => <StatusBadge vocab="order" status={row.original.status} /> },
      {
        id: "client",
        accessorFn: (r) => r.client,
        header: "Client",
        meta: { width: 200, label: "Client" },
        cell: ({ row }) => (
          <EntityLink type="client" id={row.original.o.client} className="block max-w-[200px] truncate font-normal text-foreground">
            {row.original.client}
          </EntityLink>
        ),
      },
      { id: "dest", accessorFn: (r) => r.area, header: "Deliver to", meta: { width: 160, label: "Deliver to" }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.area}</span> },
      {
        id: "window",
        accessorFn: (r) => r.o.windowFrom,
        header: "Window",
        meta: { width: 170, label: "Window", csv: (r) => `${f.date(r.o.windowFrom)} ${f.window(r.o.windowFrom, r.o.windowTo)}` },
        cell: ({ row }) => (
          <span className="num whitespace-nowrap">
            <span className="text-muted-foreground">{f.day(row.original.o.windowFrom, now).replace(/, \d{4}$/, "")}</span> {f.window(row.original.o.windowFrom, row.original.o.windowTo)}
          </span>
        ),
      },
      {
        id: "sla",
        accessorFn: (r) => r.o.windowTo,
        header: "SLA",
        meta: { width: 110, label: "SLA", align: "end", csv: (r) => Math.round((r.o.windowTo - now) / 60000) },
        cell: ({ row }) => <SlaChip order={row.original.o} status={row.original.status} now={now} />,
      },
      { id: "service", accessorFn: (r) => r.o.service, header: "Service", meta: { width: 110, label: "Service", csv: (r) => SERVICE_LABEL[r.o.service] }, cell: ({ row }) => SERVICE_LABEL[row.original.o.service] },
      { id: "source", accessorFn: (r) => r.o.source, header: "Source", meta: { width: 90, label: "Source", hidden: true }, cell: ({ row }) => <span className="micro text-muted-foreground">{SOURCE_LABEL[row.original.o.source]}</span> },
      { id: "pkgs", accessorFn: (r) => r.packages, header: "Pkgs", meta: { width: 70, label: "Packages", align: "end" }, cell: ({ row }) => <span className="num">{row.original.packages}</span> },
      { id: "wh", accessorFn: (r) => r.o.warehouse, header: "From", meta: { width: 100, label: "Warehouse", hidden: true }, cell: ({ row }) => <span className="num text-muted-foreground">{row.original.o.warehouse}</span> },
      { id: "created", accessorFn: (r) => r.o.createdAt, header: "Created", meta: { width: 110, label: "Created", hidden: true, csv: (r) => new Date(r.o.createdAt).toISOString() }, cell: ({ row }) => <span className="text-muted-foreground">{f.relative(row.original.o.createdAt, now)}</span> },
      { id: "total", accessorFn: (r) => r.total, header: "Total", meta: { width: 120, label: "Total", align: "end", csv: (r) => r.total.toFixed(2) }, cell: ({ row }) => <span className="num font-medium">{f.money(row.original.total)}</span> },
    ],
    [f, now],
  )

  return (
    <Page>
      <PageHeader
        title="Orders"
        description="Client requests to move goods. An order becomes one or more shipments."
        actions={
          <>
            <div className="flex rounded-[10px] border bg-surface p-0.5" role="radiogroup" aria-label="View">
              {(
                [
                  ["table", LayoutList, "Table"],
                  ["kanban", Columns3, "Board"],
                ] as const
              ).map(([m, Icon, label]) => (
                <button key={m} type="button" role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cn("flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-medium text-muted-foreground", mode === m && "bg-accent text-foreground")}>
                  <Icon className="size-4" /> {label}
                </button>
              ))}
            </div>
            <Button variant="outline" onClick={() => setImporting(true)} disabled={!canCreate}>
              <Upload /> Import CSV
            </Button>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button asChild={canCreate} disabled={!canCreate}>
                    {canCreate ? (
                      <Link href="/orders/new">
                        <Plus /> New order
                      </Link>
                    ) : (
                      <>
                        <Plus /> New order
                      </>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              {!canCreate && <TooltipContent>Your role can&apos;t create orders</TooltipContent>}
            </Tooltip>
          </>
        }
      />
      <KpiRow>
        <KpiTile label="Orders today" value={todayRows.length} format={(v) => f.number(Math.round(v))} delta={{ value: (todayRows.length - yesterdayCount) / Math.max(1, yesterdayCount), format: (v) => f.percent0(v), title: "vs yesterday by this time" }} spark={spark} definition="Orders created since midnight, network time." />
        <KpiTile label="Needs review" value={counts.pending_review ?? 0} format={(v) => f.number(Math.round(v))} tone={(counts.pending_review ?? 0) > 0 ? "warning" : "default"} definition="Portal and CSV orders waiting for an operator to confirm them." />
        <KpiTile label="Ready to ship" value={counts.ready ?? 0} format={(v) => f.number(Math.round(v))} definition="Picked and packed orders that need a shipment on a route." />
        <KpiTile label="Open order value" value={openValue} format={(v) => f.moneyCompact(v)} exact={f.money(openValue)} definition="Σ totals of orders not completed, cancelled or draft." />
      </KpiRow>
      {mode === "kanban" ? (
        <OrdersKanban rows={rows} />
      ) : (
        <DataTable
          id="orders"
          data={rows}
          columns={columns}
          getRowId={(r) => r.o.id}
          rowHref={(r) => `/orders/${r.o.id}`}
          searchPlaceholder="Order, client, reference"
          search={(r, q) => r.o.id.toLowerCase().includes(q) || r.client.toLowerCase().includes(q) || r.o.reference.toLowerCase().includes(q) || r.area.toLowerCase().includes(q)}
          filters={filters}
          views={views}
          initialSort={[{ id: "created", desc: true }]}
          selectable={canWrite}
          rowClassName={(r) => (r.status === "cancelled" ? "opacity-70" : undefined)}
          empty={{ icon: ClipboardList, title: "No orders yet", description: "Orders from the client portal, the API and CSV imports land here. Create one by hand to try the flow.", action: <Button asChild><Link href="/orders/new"><Plus /> New order</Link></Button> }}
          bulkActions={(sel, clear) => {
            const can = (to: OrderStatus) => sel.filter((r) => ORDER_STATUS[to] && (r.status === "pending_review" || r.status === "on_hold" || (to === "on_hold" && (r.status === "confirmed" || r.status === "ready"))))
            const confirmable = sel.filter((r) => r.status === "pending_review" || r.status === "on_hold" || r.status === "draft")
            const holdable = can("on_hold").filter((r) => r.status !== "on_hold")
            return (
              <>
                <Button size="sm" disabled={!confirmable.length} onClick={() => (bulkTransition(confirmable.map((r) => r.o), "confirmed"), clear())}>
                  Confirm {confirmable.length || ""}
                </Button>
                <Button size="sm" variant="secondary" disabled={!holdable.length} onClick={() => (bulkTransition(holdable.map((r) => r.o), "on_hold"), clear())}>
                  Put on hold
                </Button>
                <Button size="sm" variant="secondary" asChild>
                  <Link href={`/routes/new?orders=${sel.filter((r) => r.status === "ready" || r.status === "confirmed").map((r) => r.o.id).join(",")}`}>Plan route</Link>
                </Button>
              </>
            )
          }}
        />
      )}
      <ImportOrders open={importing} onOpenChange={setImporting} />
    </Page>
  )
}

export function SlaChip({ order, status, now }: { order: Order; status: OrderStatus; now: number }) {
  const f = useFormat()
  if (status === "completed" || status === "cancelled" || status === "draft") return <span className="text-faint-foreground">—</span>
  const min = Math.round((order.windowTo - now) / 60000)
  const tone = min < 0 ? "bg-critical-bg text-critical-fg" : min < 90 ? "bg-warning-bg text-warning-fg" : "bg-neutral-bg text-neutral-fg"
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span tabIndex={0} className={cn("num inline-flex h-[22px] items-center rounded-full px-2 text-[11.5px] font-medium", tone)}>
          {min < 0 ? `${f.duration(-min)} late` : min < 24 * 60 ? `${f.duration(min)} left` : `${Math.round(min / 1440)} d`}
        </span>
      </TooltipTrigger>
      <TooltipContent>Promised by {f.when(order.windowTo, now)}</TooltipContent>
    </Tooltip>
  )
}

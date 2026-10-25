"use client"

import Link from "next/link"
import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { ArrowLeftRight, ArrowRight, Plus } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { transferEta, transferReceived, transferSummary, transferUnits } from "@/lib/data/selectors/inventory"
import { TRANSFER_STATUS } from "@/lib/domain/status"
import type { StockTransfer } from "@/lib/domain/types"
import { USERS } from "@/lib/data/seed/catalog"
import { cn } from "@/lib/utils"
import { CanButton } from "./shared"

const USER_NAME = new Map(USERS.map((u) => [u[0], u[1]]))

interface Row {
  t: StockTransfer
  from: string
  to: string
  units: number
  received: number
  skus: string
}

export function TransfersView() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Transfers" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const canCreate = useCan("Transfers", "create")
  const sum = useMemo(() => transferSummary(db, now, 30), [db, now])
  const rows = useMemo<Row[]>(() => {
    const ix = ix_(db, now)
    return db.transfers
      .map((t) => ({
        t,
        from: ix.warehouse.get(t.from)?.short ?? t.from,
        to: ix.warehouse.get(t.to)?.short ?? t.to,
        units: transferUnits(t),
        received: transferReceived(t),
        skus: t.lines.map((l) => `${l.sku} ${ix.product.get(l.sku)?.name ?? ""}`).join(" ").toLowerCase(),
      }))
      .reverse()
  }, [db, now])

  const views: Array<ViewDef<Row>> = [
    { id: "all", label: "All" },
    { id: "in_transit", label: TRANSFER_STATUS.in_transit.label, filter: (r) => r.t.status === "in_transit" },
    { id: "draft", label: TRANSFER_STATUS.draft.label, filter: (r) => r.t.status === "draft" },
    { id: "completed", label: TRANSFER_STATUS.completed.label, filter: (r) => r.t.status === "completed" },
    { id: "cancelled", label: TRANSFER_STATUS.cancelled.label, filter: (r) => r.t.status === "cancelled" },
  ]
  const filters: Array<FilterDef<Row>> = [
    { id: "from", label: "From", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.t.from) },
    { id: "to", label: "To", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.t.to) },
  ]

  const columns = useMemo<Array<ColumnDef<Row, unknown>>>(
    () => [
      {
        id: "id",
        accessorFn: (r) => r.t.id,
        header: "Transfer",
        meta: { sticky: "start", width: 150, label: "Transfer" },
        cell: ({ row }) => (
          <Link href={`/stock-transfers/${row.original.t.id}`} className={cn("num font-semibold hover:underline", row.original.t.status === "cancelled" && "text-muted-foreground line-through")}>
            {row.original.t.id}
          </Link>
        ),
      },
      { id: "status", accessorFn: (r) => r.t.status, header: "Status", meta: { width: 130, label: "Status", csv: (r) => TRANSFER_STATUS[r.t.status].label }, cell: ({ row }) => <StatusBadge vocab="transfer" status={row.original.t.status} /> },
      {
        id: "lane",
        accessorFn: (r) => `${r.from} ${r.to}`,
        header: "From → To",
        meta: { width: 230, label: "Lane", csv: (r) => `${r.t.from} > ${r.t.to}` },
        cell: ({ row }) => (
          <span className="flex items-center gap-1.5 whitespace-nowrap">
            <EntityLink type="warehouse" id={row.original.t.from} className="font-normal text-foreground">
              {row.original.from}
            </EntityLink>
            <ArrowRight className="size-3.5 shrink-0 text-faint-foreground rtl:-scale-x-100" aria-label="to" />
            <EntityLink type="warehouse" id={row.original.t.to} className="font-normal text-foreground">
              {row.original.to}
            </EntityLink>
          </span>
        ),
      },
      {
        id: "units",
        accessorFn: (r) => r.units,
        header: "Units",
        meta: { width: 120, align: "end", label: "Units" },
        cell: ({ row }) => (
          <span className="num">
            {f.number(row.original.units)}
            <span className="block text-[11.5px] text-faint-foreground">
              {row.original.t.lines.length} SKU{row.original.t.lines.length === 1 ? "" : "s"}
            </span>
          </span>
        ),
      },
      {
        id: "dispatched",
        accessorFn: (r) => r.t.dispatchedAt ?? Infinity,
        header: "Dispatched",
        meta: { width: 140, label: "Dispatched", csv: (r) => (r.t.dispatchedAt ? new Date(r.t.dispatchedAt).toISOString() : "") },
        cell: ({ row }) => (row.original.t.dispatchedAt ? <span className="num whitespace-nowrap">{f.when(row.original.t.dispatchedAt, now)}</span> : <span className="text-faint-foreground">Not yet</span>),
      },
      {
        id: "arrival",
        accessorFn: (r) => r.t.receivedAt ?? (r.t.dispatchedAt ? transferEta(r.t) : Infinity),
        header: "Received",
        meta: { width: 150, label: "Received", csv: (r) => (r.t.receivedAt ? new Date(r.t.receivedAt).toISOString() : "") },
        cell: ({ row }) => {
          const t = row.original.t
          if (t.receivedAt) return <span className="num whitespace-nowrap">{f.when(t.receivedAt, now)}</span>
          if (t.status === "in_transit")
            return (
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} className={cn("num whitespace-nowrap", transferEta(t) < now ? "text-critical-fg" : "text-muted-foreground")}>
                    {transferEta(t) < now ? "Overdue" : `ETA ${f.when(transferEta(t), now)}`}
                  </span>
                </TooltipTrigger>
                <TooltipContent>Transfers arrive the day after dispatch</TooltipContent>
              </Tooltip>
            )
          return <span className="text-faint-foreground">—</span>
        },
      },
      { id: "by", accessorFn: (r) => USER_NAME.get(r.t.createdBy) ?? r.t.createdBy, header: "Created by", meta: { width: 140, label: "Created by", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{USER_NAME.get(row.original.t.createdBy) ?? row.original.t.createdBy}</span> },
      { id: "created", accessorFn: (r) => r.t.createdAt, header: "Created", meta: { width: 120, label: "Created", hidden: true, csv: (r) => new Date(r.t.createdAt).toISOString() }, cell: ({ row }) => <span className="text-muted-foreground">{f.relative(row.original.t.createdAt, now)}</span> },
    ],
    [f, now],
  )

  return (
    <Page>
      <PageHeader
        title="Transfers"
        description="Stock moved between our warehouses. Dispatch writes transfer-out rows; receiving writes transfer-in rows at the destination."
        actions={
          <CanButton allowed={canCreate} reason="Your role can't create transfers" href="/stock-transfers/new">
            <Plus /> New transfer
          </CanButton>
        }
      />
      <KpiRow>
        <KpiTile label="Dispatched units" value={sum.dispatched} format={(v) => f.number(Math.round(v))} definition="Units on transfers dispatched in the last 30 days (transfer-out rows)." footnote="last 30 days" />
        <KpiTile label="Received units" value={sum.received} format={(v) => f.number(Math.round(v))} definition="Units received at the destination in the last 30 days (transfer-in rows)." footnote="last 30 days" />
        <KpiTile label="In transit units" value={sum.inTransit} format={(v) => f.number(Math.round(v))} tone={sum.inTransit ? "info" : "default"} definition="Units dispatched and not yet received — off the origin's shelves and not on the destination's." footnote={<span className="num">{sum.inTransitCount} transfer{sum.inTransitCount === 1 ? "" : "s"} · {f.money0(sum.inTransitValue)}</span>} />
        <KpiTile label="Drafts" value={sum.drafts} format={(v) => f.number(Math.round(v))} definition="Transfers prepared but not dispatched. Stock hasn't moved yet." footnote="waiting to dispatch" />
      </KpiRow>
      <DataTable
        id="transfers"
        data={rows}
        columns={columns}
        getRowId={(r) => r.t.id}
        rowHref={(r) => `/stock-transfers/${r.t.id}`}
        searchPlaceholder="Transfer, SKU or product"
        search={(r, q) => r.t.id.toLowerCase().includes(q) || r.skus.includes(q)}
        views={views}
        filters={filters}
        exportName="transfers"
        empty={{ icon: ArrowLeftRight, title: "No transfers yet", description: "Transfers rebalance stock between warehouses. Move surplus to where it's running low.", action: canCreate ? <CanButton allowed href="/stock-transfers/new" reason=""><Plus /> New transfer</CanButton> : undefined }}
        mobileCard={(r) => (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="num font-semibold">{r.t.id}</span>
              <StatusBadge vocab="transfer" status={r.t.status} />
            </div>
            <p className="mt-0.5 text-[12.5px] text-muted-foreground">
              {r.from} → {r.to} · <span className="num">{f.number(r.units)} units</span>
            </p>
          </div>
        )}
      />
    </Page>
  )
}

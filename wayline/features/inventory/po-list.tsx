"use client"

import Link from "next/link"
import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { FileInput, Plus } from "lucide-react"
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
import { PO_OPEN, poKpis, poOverdue, poProgress } from "@/lib/data/selectors/inventory"
import { PO_STATUS } from "@/lib/domain/status"
import { ON_TIME_TARGET } from "@/lib/domain/thresholds"
import type { PurchaseOrder } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { CanButton } from "./shared"

export interface PoRow {
  po: PurchaseOrder
  supplier: string
  warehouse: string
  ordered: number
  received: number
  ratio: number
  value: number
  overdue: boolean
  skus: string
}

export function PoListView() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Purchase orders" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const canCreate = useCan("Purchase orders", "create")
  const k = useMemo(() => poKpis(db, now), [db, now])

  const rows = useMemo<PoRow[]>(() => {
    const ix = ix_(db, now)
    return db.pos.map((po) => {
      const pr = poProgress(po)
      return {
        po,
        supplier: ix.supplier.get(po.supplier)?.name ?? po.supplier,
        warehouse: ix.warehouse.get(po.warehouse)?.short ?? po.warehouse,
        ordered: pr.ordered,
        received: pr.received,
        ratio: pr.ratio,
        value: pr.value,
        overdue: poOverdue(po, now),
        skus: po.lines.map((l) => `${l.sku} ${ix.product.get(l.sku)?.name ?? ""}`).join(" ").toLowerCase(),
      }
    })
  }, [db, now])

  const views: Array<ViewDef<PoRow>> = [
    { id: "open", label: "Open", filter: (r) => PO_OPEN.has(r.po.status) },
    { id: "all", label: "All" },
    { id: "draft", label: PO_STATUS.draft.label, filter: (r) => r.po.status === "draft" },
    { id: "confirmed", label: PO_STATUS.confirmed.label, filter: (r) => r.po.status === "confirmed" },
    { id: "in_transit", label: PO_STATUS.in_transit.label, filter: (r) => r.po.status === "in_transit" },
    { id: "partial", label: PO_STATUS.partial.label, filter: (r) => r.po.status === "partial" },
    { id: "received", label: PO_STATUS.received.label, filter: (r) => r.po.status === "received" },
    { id: "cancelled", label: PO_STATUS.cancelled.label, filter: (r) => r.po.status === "cancelled" },
  ]
  const filters: Array<FilterDef<PoRow>> = [
    { id: "supplier", label: "Supplier", options: db.suppliers.map((s) => ({ value: s.id, label: s.name, count: rows.filter((r) => r.po.supplier === s.id).length })), match: (r, v) => v.includes(r.po.supplier) },
    { id: "wh", label: "Ship to", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.po.warehouse) },
    { id: "invoice", label: "Invoice", options: [{ value: "yes", label: "Invoiced" }, { value: "no", label: "Not invoiced" }], match: (r, v) => v.includes(r.po.invoiced ? "yes" : "no") },
  ]

  const columns = useMemo<Array<ColumnDef<PoRow, unknown>>>(
    () => [
      {
        id: "id",
        accessorFn: (r) => r.po.id,
        header: "PO",
        meta: { sticky: "start", width: 150, label: "PO" },
        cell: ({ row }) => (
          <Link href={`/purchase-orders/${row.original.po.id}`} className={cn("num font-semibold hover:underline", row.original.po.status === "cancelled" && "text-muted-foreground line-through")}>
            {row.original.po.id}
          </Link>
        ),
      },
      { id: "status", accessorFn: (r) => r.po.status, header: "Status", meta: { width: 160, label: "Status", csv: (r) => PO_STATUS[r.po.status].label }, cell: ({ row }) => <StatusBadge vocab="po" status={row.original.po.status} /> },
      {
        id: "supplier",
        accessorFn: (r) => r.supplier,
        header: "Supplier",
        meta: { width: 196, label: "Supplier" },
        cell: ({ row }) => (
          <EntityLink type="supplier" id={row.original.po.supplier} className="block max-w-[196px] truncate font-normal text-foreground">
            {row.original.supplier}
          </EntityLink>
        ),
      },
      { id: "wh", accessorFn: (r) => r.warehouse, header: "Ship to", meta: { width: 100, label: "Ship to" }, cell: ({ row }) => <span className="whitespace-nowrap">{row.original.warehouse}</span> },
      {
        id: "received",
        accessorFn: (r) => r.ratio,
        header: "Received",
        meta: { width: 132, label: "Received", csv: (r) => `${r.received}/${r.ordered}` },
        cell: ({ row }) => {
          const r = row.original
          return (
            <div className="flex flex-col gap-1">
              <span className="num text-[12px]">
                {f.number(r.received)} <span className="text-faint-foreground">/ {f.number(r.ordered)}</span>
              </span>
              <span className="relative h-1.5 w-24 overflow-hidden rounded-full bg-surface-sunken" aria-hidden>
                {r.ratio > 0 && <span className={cn("absolute inset-y-0 start-0 rounded-full", r.ratio >= 1 ? "bg-success-line" : "bg-warning-line")} style={{ width: `${r.ratio * 100}%` }} />}
              </span>
            </div>
          )
        },
      },
      { id: "value", accessorFn: (r) => r.value, header: "Value", meta: { width: 112, align: "end", label: "Value", csv: (r) => r.value.toFixed(2) }, cell: ({ row }) => <span className="num font-medium">{f.money0(row.original.value)}</span> },
      {
        id: "expected",
        accessorFn: (r) => r.po.expectedAt,
        header: "Expected",
        meta: { width: 150, label: "Expected", csv: (r) => new Date(r.po.expectedAt).toISOString() },
        cell: ({ row }) => {
          const r = row.original
          const last = r.po.receipts.at(-1)
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="flex flex-col leading-tight">
                  <span className={cn("num whitespace-nowrap", r.overdue && "font-medium text-critical-fg")}>{f.when(r.po.expectedAt, now)}</span>
                  {r.overdue ? <span className="text-[11.5px] text-critical-fg">Late</span> : last ? <span className="num text-[11.5px] text-muted-foreground">Received {f.when(last.at, now)}</span> : null}
                </span>
              </TooltipTrigger>
              <TooltipContent>Expected {f.dateTime(r.po.expectedAt)}</TooltipContent>
            </Tooltip>
          )
        },
      },
      { id: "created", accessorFn: (r) => r.po.createdAt, header: "Created", meta: { width: 120, label: "Created", hidden: true, csv: (r) => new Date(r.po.createdAt).toISOString() }, cell: ({ row }) => <span className="text-muted-foreground">{f.relative(row.original.po.createdAt, now)}</span> },
      { id: "lines", accessorFn: (r) => r.po.lines.length, header: "Lines", meta: { width: 70, align: "end", label: "Lines", hidden: true }, cell: ({ row }) => <span className="num">{row.original.po.lines.length}</span> },
      { id: "invoiced", accessorFn: (r) => (r.po.invoiced ? 1 : 0), header: "Invoice", meta: { width: 100, label: "Invoice", hidden: true, csv: (r) => (r.po.invoiced ? "Invoiced" : "") }, cell: ({ row }) => (row.original.po.invoiced ? <span className="text-success-fg">Invoiced</span> : <span className="text-faint-foreground">—</span>) },
    ],
    [f, now],
  )

  return (
    <Page>
      <PageHeader
        title="Purchase orders"
        description="Stock we've ordered from suppliers, from draft to received."
        actions={
          <CanButton allowed={canCreate} reason="Your role can't create purchase orders" href="/purchase-orders/new">
            <Plus /> New purchase order
          </CanButton>
        }
      />
      <KpiRow>
        <KpiTile label="Open value" value={k.openValue} format={(v) => f.moneyCompact(v)} exact={f.money(k.openValue)} definition="Σ line value (qty × unit cost) of confirmed, in-transit and partially received purchase orders." footnote={<span className="num">{k.open} open POs</span>} />
        <KpiTile label="In transit" value={k.inTransit} format={(v) => f.number(Math.round(v))} tone={k.overdue ? "warning" : "default"} definition="Purchase orders the supplier has shipped and that haven't reached the dock." footnote={<span className={cn("num", k.overdue > 0 && "text-critical-fg")}>{k.overdue ? `${k.overdue} late · ` : ""}{k.dueToday} due today</span>} />
        <KpiTile label="Partially received" value={k.partial} format={(v) => f.number(Math.round(v))} tone={k.partial ? "warning" : "default"} definition="Received with at least one line short. The balance stays open until it arrives or the line is closed." footnote={<span className="num">{f.number(k.partialShort)} units outstanding</span>} />
        <KpiTile label="Supplier on-time" value={k.onTimeRate} format={(v) => f.percent(v)} tone={k.onTimeRate >= ON_TIME_TARGET ? "success" : "warning"} definition="POs whose first receipt came by the expected time (2 h grace) ÷ POs received. Each supplier's rate weighted by its received POs." footnote={<span className="num">{f.number(k.received)} POs received</span>} />
      </KpiRow>
      <DataTable
        id="pos"
        data={rows}
        columns={columns}
        getRowId={(r) => r.po.id}
        rowHref={(r) => `/purchase-orders/${r.po.id}`}
        searchPlaceholder="PO, supplier or SKU"
        search={(r, q) => r.po.id.toLowerCase().includes(q) || r.supplier.toLowerCase().includes(q) || r.skus.includes(q)}
        views={views.map((v) => ({ ...v, count: v.filter ? rows.filter(v.filter).length : rows.length }))}
        filters={filters}
        initialSort={[{ id: "created", desc: true }]}
        rowClassName={(r) => (r.po.status === "cancelled" ? "opacity-70" : undefined)}
        exportName="purchase-orders"
        empty={{ icon: FileInput, title: "No purchase orders yet", description: "Purchase orders bring stock in from suppliers. Raise one from the reorder suggestions on the inventory overview, or start from scratch.", action: canCreate ? <CanButton allowed href="/purchase-orders/new" reason=""><Plus /> New purchase order</CanButton> : undefined }}
        mobileCard={(r) => (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className={cn("num font-semibold", r.po.status === "cancelled" && "line-through")}>{r.po.id}</span>
              <StatusBadge vocab="po" status={r.po.status} />
            </div>
            <p className="mt-0.5 truncate text-[12.5px] text-muted-foreground">
              {r.supplier} → {r.warehouse} · <span className="num">{f.money0(r.value)}</span>
            </p>
            <p className={cn("num text-[12px]", r.overdue ? "text-critical-fg" : "text-faint-foreground")}>
              {f.number(r.received)}/{f.number(r.ordered)} received · expected {f.when(r.po.expectedAt, now)}
            </p>
          </div>
        )}
      />
    </Page>
  )
}

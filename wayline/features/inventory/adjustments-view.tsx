"use client"

import Link from "next/link"
import { useMemo } from "react"
import { useQueryState } from "nuqs"
import type { ColumnDef } from "@tanstack/react-table"
import { Paperclip, Plus, SlidersHorizontal } from "lucide-react"
import { Page, PageHeader, Card, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { adjustmentValue, varianceByReason } from "@/lib/data/selectors/inventory"
import { ADJUSTMENT_STATUS } from "@/lib/domain/status"
import { ADJUSTMENT_APPROVAL_VALUE } from "@/lib/domain/thresholds"
import type { StockAdjustment } from "@/lib/domain/types"
import { USERS } from "@/lib/data/seed/catalog"
import { VarianceChart } from "./charts"
import { CanButton, REASONS, REASON_META, SignedQty } from "./shared"

const USER_NAME = new Map(USERS.map((u) => [u[0], u[1]]))

interface Row {
  a: StockAdjustment
  units: number
  value: number
  abs: number
  products: string
  warehouse: string
}

export function AdjustmentsView() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Adjustments" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const canCreate = useCan("Adjustments", "create")
  const [, setView] = useQueryState("view", { history: "replace" })
  const variance = useMemo(() => varianceByReason(db, now, 30), [db, now])
  const rows = useMemo<Row[]>(() => {
    const ix = ix_(db, now)
    return db.adjustments
      .map((a) => {
        const v = adjustmentValue(db, a)
        return { a, ...v, products: a.lines.map((l) => `${l.sku} ${ix.product.get(l.sku)?.name ?? ""}`).join(" ").toLowerCase(), warehouse: ix.warehouse.get(a.warehouse)?.short ?? a.warehouse }
      })
      .reverse()
  }, [db, now])
  const pending = rows.filter((r) => r.a.status === "pending_approval")
  const ix = ix_(db, now)

  const views: Array<ViewDef<Row>> = [
    { id: "all", label: "All" },
    { id: "pending", label: ADJUSTMENT_STATUS.pending_approval.label, filter: (r) => r.a.status === "pending_approval" },
    { id: "draft", label: ADJUSTMENT_STATUS.draft.label, filter: (r) => r.a.status === "draft" },
    { id: "posted", label: ADJUSTMENT_STATUS.posted.label, filter: (r) => r.a.status === "posted" },
    { id: "writeoffs", label: "Write-offs", filter: (r) => r.value < 0 },
  ]
  const filters: Array<FilterDef<Row>> = [
    { id: "reason", label: "Reason", options: REASONS.map((r) => ({ value: r, label: REASON_META[r].label, count: rows.filter((x) => x.a.reason === r).length })), match: (r, v) => v.includes(r.a.reason) },
    { id: "wh", label: "Warehouse", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.a.warehouse) },
  ]

  const columns = useMemo<Array<ColumnDef<Row, unknown>>>(
    () => [
      {
        id: "id",
        accessorFn: (r) => r.a.id,
        header: "Adjustment",
        meta: { sticky: "start", width: 156, label: "Adjustment" },
        cell: ({ row }) => (
          <Link href={`/stock-adjustments/${row.original.a.id}`} className="num font-semibold hover:underline">
            {row.original.a.id}
          </Link>
        ),
      },
      { id: "status", accessorFn: (r) => r.a.status, header: "Status", meta: { width: 160, label: "Status", csv: (r) => ADJUSTMENT_STATUS[r.a.status].label }, cell: ({ row }) => <StatusBadge vocab="adjustment" status={row.original.a.status} /> },
      { id: "reason", accessorFn: (r) => REASON_META[r.a.reason].label, header: "Reason", meta: { width: 130, label: "Reason" }, cell: ({ row }) => <span className="whitespace-nowrap">{REASON_META[row.original.a.reason].label}</span> },
      {
        id: "product",
        accessorFn: (r) => r.products,
        header: "Product",
        meta: { width: 210, label: "Product", csv: (r) => r.a.lines.map((l) => l.sku).join(" ") },
        cell: ({ row }) => {
          const l = row.original.a.lines[0]
          const p = l ? ix.product.get(l.sku) : undefined
          return (
            <span className="flex min-w-0 items-center gap-1.5">
              <EntityLink type="product" id={l?.sku ?? ""} className="truncate font-normal text-foreground" preview={false}>
                {p?.name ?? l?.sku}
              </EntityLink>
              {row.original.a.lines.length > 1 && <span className="num shrink-0 text-[11.5px] text-muted-foreground">+{row.original.a.lines.length - 1}</span>}
            </span>
          )
        },
      },
      { id: "wh", accessorFn: (r) => r.warehouse, header: "Warehouse", meta: { width: 100, label: "Warehouse" }, cell: ({ row }) => <span className="whitespace-nowrap">{row.original.warehouse}</span> },
      { id: "units", accessorFn: (r) => r.units, header: "Units", meta: { width: 84, align: "end", label: "Units" }, cell: ({ row }) => <SignedQty qty={row.original.units} /> },
      {
        id: "value",
        accessorFn: (r) => r.value,
        header: "Value",
        meta: { width: 120, align: "end", label: "Value", csv: (r) => r.value.toFixed(2) },
        cell: ({ row }) => (
          <span className="flex items-center justify-end gap-1.5">
            {row.original.a.evidence && (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Paperclip className="size-3.5 text-muted-foreground" aria-label="Evidence attached" />
                </TooltipTrigger>
                <TooltipContent>{row.original.a.evidence}</TooltipContent>
              </Tooltip>
            )}
            <SignedQty qty={row.original.value} format={(v) => f.money(v)} />
          </span>
        ),
      },
      { id: "created", accessorFn: (r) => r.a.createdAt, header: "Created", meta: { width: 130, label: "Created", csv: (r) => new Date(r.a.createdAt).toISOString() }, cell: ({ row }) => <span className="num whitespace-nowrap text-muted-foreground">{f.when(row.original.a.createdAt, now)}</span> },
      { id: "by", accessorFn: (r) => USER_NAME.get(r.a.createdBy) ?? r.a.createdBy, header: "Created by", meta: { width: 140, label: "Created by", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{USER_NAME.get(row.original.a.createdBy) ?? row.original.a.createdBy}</span> },
    ],
    [f, now, ix],
  )

  return (
    <Page>
      <PageHeader
        title="Adjustments"
        description={`Corrections to on-hand stock with a reason code. Anything worth more than ${f.money0(ADJUSTMENT_APPROVAL_VALUE)} needs evidence and an approver before it posts.`}
        actions={
          <CanButton allowed={canCreate} reason="Your role can't create adjustments" href="/stock-adjustments/new">
            <Plus /> New adjustment
          </CanButton>
        }
      />
      <KpiRow>
        <KpiTile label="Net variance" value={variance.net} format={(v) => `${v >= 0.5 ? "+" : v <= -0.5 ? "−" : ""}${f.money0(Math.abs(v))}`} tone={variance.net < 0 ? "critical" : "success"} definition="Σ signed value (units × unit cost) of adjustments posted in the last 30 days." footnote="last 30 days" />
        <KpiTile label="Written off" value={-variance.writeOff} format={(v) => f.money0(v)} definition="Value removed by damaged, expired, shrinkage and negative count adjustments in the last 30 days." footnote="last 30 days" />
        <KpiTile
          label="Pending approval"
          value={pending.length}
          format={(v) => f.number(Math.round(v))}
          tone={pending.length ? "warning" : "default"}
          definition={`Adjustments above ${f.money0(ADJUSTMENT_APPROVAL_VALUE)} waiting for finance, an operations manager or an admin.`}
          footnote={<span className="num">{f.money0(pending.reduce((a, r) => a + r.abs, 0))} waiting</span>}
          onClick={() => setView("pending")}
        />
        <KpiTile label="Posted" value={variance.count} format={(v) => f.number(Math.round(v))} definition="Adjustments written to the ledger in the last 30 days." footnote="last 30 days" />
      </KpiRow>

      <Card title="Variance by reason" description="Net value of posted adjustments in the last 30 days. Write-offs to the left, gains to the right.">
        <div className="h-[230px]">
          <VarianceChart list={variance.list} />
        </div>
      </Card>

      <DataTable
        id="adjustments"
        data={rows}
        columns={columns}
        getRowId={(r) => r.a.id}
        rowHref={(r) => `/stock-adjustments/${r.a.id}`}
        searchPlaceholder="Adjustment, SKU or product"
        search={(r, q) => r.a.id.toLowerCase().includes(q) || r.products.includes(q) || r.a.note.toLowerCase().includes(q)}
        views={views}
        filters={filters}
        exportName="adjustments"
        rowClassName={(r) => (r.a.status === "pending_approval" ? "bg-warning-bg/30" : undefined)}
        empty={{ icon: SlidersHorizontal, title: "No adjustments yet", description: "Adjustments correct on-hand stock after damage, expiry or a count. Each one writes a signed ledger row.", action: canCreate ? <CanButton allowed href="/stock-adjustments/new" reason=""><Plus /> New adjustment</CanButton> : undefined }}
        mobileCard={(r) => (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="num font-semibold">{r.a.id}</span>
              <StatusBadge vocab="adjustment" status={r.a.status} />
            </div>
            <p className="mt-0.5 flex flex-wrap gap-x-1.5 text-[12.5px] text-muted-foreground">
              {REASON_META[r.a.reason].label} · {r.warehouse} · <SignedQty qty={r.value} format={(v) => f.money(v)} />
            </p>
          </div>
        )}
      />
      <p className="text-[12.5px] text-muted-foreground">Reason codes: {REASONS.map((r) => `${REASON_META[r].label} — ${REASON_META[r].hint.toLowerCase()}`).join(" · ")}.</p>
    </Page>
  )
}

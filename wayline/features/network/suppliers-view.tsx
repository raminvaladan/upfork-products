"use client"

import Link from "next/link"
import { useMemo } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { Factory, FileInput, PackageCheck, Plus, Timer, Wallet } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { cn } from "@/lib/utils"
import { supplierScore, supplierTotals, type HealthBand } from "@/lib/data/selectors/network"
import type { Supplier } from "@/lib/domain/types"
import { HEALTH, HealthBadge } from "./shared"

interface SupplierRow {
  s: Supplier
  score: ReturnType<typeof supplierScore>
}

export function SuppliersView() {
  useCrumbs([{ label: "Network" }, { label: "Suppliers" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const canCreate = useCan("Clients & suppliers", "create")
  const rows = useMemo<SupplierRow[]>(() => db.suppliers.map((s) => ({ s, score: supplierScore(db, s, now) })), [db, now])
  const totals = useMemo(() => supplierTotals(db, now), [db, now])

  const views: Array<ViewDef<SupplierRow>> = [
    { id: "all", label: "All" },
    { id: "open", label: "Open POs", filter: (r) => r.score.open > 0 },
    { id: "below", label: "Below target", filter: (r) => r.score.band !== "healthy" },
  ]
  const filters: Array<FilterDef<SupplierRow>> = [
    { id: "category", label: "Category", options: [...new Set(rows.map((r) => r.s.category))].sort().map((c) => ({ value: c, label: c, count: rows.filter((r) => r.s.category === c).length })), match: (r, v) => v.includes(r.s.category) },
    { id: "score", label: "Scorecard", options: (Object.keys(HEALTH) as HealthBand[]).map((b) => ({ value: b, label: HEALTH[b].label, count: rows.filter((r) => r.score.band === b).length })), match: (r, v) => v.includes(r.score.band) },
  ]

  const columns = useMemo<Array<ColumnDef<SupplierRow, unknown>>>(
    () => [
      {
        id: "name",
        accessorFn: (r) => r.s.name,
        header: "Supplier",
        meta: { sticky: "start", width: 250, label: "Supplier", csv: (r) => r.s.name },
        cell: ({ row }) => (
          <div className="flex min-w-0 items-center gap-2.5">
            <UserAvatar name={row.original.s.name} hue={row.original.s.hue} size={30} className="rounded-[9px]" />
            <div className="min-w-0">
              <Link href={`/suppliers/${row.original.s.id}`} className="block max-w-[190px] truncate font-medium hover:underline">
                {row.original.s.name}
              </Link>
              <span className="num text-[11.5px] text-muted-foreground">{row.original.s.id}</span>
            </div>
          </div>
        ),
      },
      { id: "category", accessorFn: (r) => r.s.category, header: "Category", meta: { width: 150, label: "Category" }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.s.category}</span> },
      { id: "score", accessorFn: (r) => r.score.score, header: "Scorecard", meta: { width: 140, label: "Scorecard", csv: (r) => r.score.score }, cell: ({ row }) => <HealthBadge band={row.original.score.band} score={row.original.score.score} /> },
      {
        id: "ontime",
        accessorFn: (r) => r.score.onTimeRate,
        header: "On-time",
        meta: { width: 90, align: "end", label: "On-time delivery", csv: (r) => (r.score.onTimeRate * 100).toFixed(1) },
        cell: ({ row }) => <span className={cn("num font-medium", row.original.score.onTimeRate < 0.9 && "text-warning-fg")}>{f.percent0(row.original.score.onTimeRate)}</span>,
      },
      {
        id: "fill",
        accessorFn: (r) => r.score.fillRate,
        header: "Fill rate",
        meta: { width: 90, align: "end", label: "Fill rate", csv: (r) => (r.score.fillRate * 100).toFixed(1) },
        cell: ({ row }) => <span className={cn("num", row.original.score.fillRate < 0.98 && "text-warning-fg")}>{f.percent(row.original.score.fillRate)}</span>,
      },
      {
        id: "lead",
        accessorFn: (r) => r.score.leadDays,
        header: "Lead time",
        meta: { width: 120, align: "end", label: "Lead time (days)", csv: (r) => r.score.leadDays.toFixed(1) },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className={cn("num", row.original.score.leadDays > row.original.s.leadTimeDays + 0.5 && "text-warning-fg")}>
                {f.number1(row.original.score.leadDays)} d <span className="text-faint-foreground">/ {row.original.s.leadTimeDays}</span>
              </span>
            </TooltipTrigger>
            <TooltipContent>Average order-to-receipt vs the promised {row.original.s.leadTimeDays} days</TooltipContent>
          </Tooltip>
        ),
      },
      { id: "spend", accessorFn: (r) => r.score.spend, header: "Spend", meta: { width: 120, align: "end", label: "Spend", csv: (r) => r.score.spend.toFixed(2) }, cell: ({ row }) => <span className="num font-medium">{f.money0(row.original.score.spend)}</span> },
      {
        id: "open",
        accessorFn: (r) => r.score.openValue,
        header: "Open POs",
        meta: { width: 120, align: "end", label: "Open PO value", csv: (r) => r.score.openValue.toFixed(2) },
        cell: ({ row }) =>
          row.original.score.open ? (
            <span className="num">
              {f.money0(row.original.score.openValue)} <span className="text-faint-foreground">· {row.original.score.open}</span>
            </span>
          ) : (
            <span className="text-faint-foreground">—</span>
          ),
      },
      { id: "products", accessorFn: (r) => r.score.products, header: "Products", meta: { width: 90, align: "end", label: "Products" }, cell: ({ row }) => <span className="num">{row.original.score.products}</span> },
      { id: "city", accessorFn: (r) => `${r.s.city}, ${r.s.state}`, header: "Location", meta: { width: 140, label: "Location", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.s.city}, {row.original.s.state}</span> },
      { id: "terms", accessorFn: (r) => r.s.terms, header: "Terms", meta: { width: 90, label: "Terms", hidden: true }, cell: ({ row }) => <span className="text-muted-foreground">{row.original.s.terms}</span> },
    ],
    [f],
  )

  return (
    <Page>
      <PageHeader
        title="Suppliers"
        description="Who we buy from, and how reliably they deliver."
        actions={
          <Tooltip>
            <TooltipTrigger asChild>
              <span>
                <Button asChild={canCreate} disabled={!canCreate}>
                  {canCreate ? (
                    <Link href="/suppliers/new">
                      <Plus /> Add supplier
                    </Link>
                  ) : (
                    <>
                      <Plus /> Add supplier
                    </>
                  )}
                </Button>
              </span>
            </TooltipTrigger>
            {!canCreate && <TooltipContent>Your role can&apos;t add suppliers</TooltipContent>}
          </Tooltip>
        }
      />
      <KpiRow>
        <KpiTile label="Supplier spend" value={totals.spend} format={(v) => f.moneyCompact(v)} exact={f.money(totals.spend)} icon={Wallet} definition="Σ received quantities × unit cost on every supplier's purchase orders." />
        <KpiTile label="Open PO value" value={totals.openValue} format={(v) => f.moneyCompact(v)} exact={f.money(totals.openValue)} icon={FileInput} footnote={<span className="num">{totals.open} open purchase orders</span>} definition="Σ value of purchase orders confirmed, in transit or partially received." />
        <KpiTile label="On-time delivery" value={totals.onTimeRate} format={(v) => f.percent(v)} icon={Timer} tone={totals.onTimeRate >= 0.9 ? "success" : "warning"} footnote={<span className="num">{totals.received} received POs</span>} definition="POs whose first receipt was by the expected date (+2 h grace) ÷ received POs." />
        <KpiTile label="Fill rate" value={totals.fillRate} format={(v) => f.percent(v)} icon={PackageCheck} tone={totals.fillRate >= 0.98 ? "success" : "warning"} definition="Received quantity ÷ ordered quantity on received POs." />
      </KpiRow>
      <DataTable
        id="suppliers"
        data={rows}
        columns={columns}
        getRowId={(r) => r.s.id}
        rowHref={(r) => `/suppliers/${r.s.id}`}
        searchPlaceholder="Supplier, ID, category or city"
        search={(r, q) => r.s.name.toLowerCase().includes(q) || r.s.id.toLowerCase().includes(q) || r.s.category.toLowerCase().includes(q) || r.s.city.toLowerCase().includes(q) || r.s.contact.name.toLowerCase().includes(q)}
        filters={filters}
        views={views}
        initialSort={[{ id: "spend", desc: true }]}
        empty={{ icon: Factory, title: "No suppliers yet", description: "Suppliers fill purchase orders. Add one, then raise a PO to start its scorecard.", action: canCreate ? <Button asChild><Link href="/suppliers/new"><Plus /> Add supplier</Link></Button> : undefined }}
        mobileCard={(r) => (
          <div className="flex items-center gap-2.5">
            <UserAvatar name={r.s.name} hue={r.s.hue} size={34} className="rounded-[10px]" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13.5px] font-medium">{r.s.name}</p>
              <p className="num text-[12px] text-muted-foreground">
                {f.percent0(r.score.onTimeRate)} on time · {f.money0(r.score.spend)}
              </p>
            </div>
            <HealthBadge band={r.score.band} />
          </div>
        )}
      />
    </Page>
  )
}

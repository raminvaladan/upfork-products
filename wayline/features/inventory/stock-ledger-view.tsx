"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { useQueryState, useQueryStates, parseAsString, parseAsArrayOf, parseAsInteger } from "nuqs"
import { ArrowDownLeft, ArrowUpRight, BookOpenText, CircleCheck, Scale, ScanLine, Search, SlidersHorizontal, Sigma } from "lucide-react"
import { Page, PageHeader, Card, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { DataTable, type FilterDef } from "@/components/data-table/data-table"
import { EntityLink } from "@/components/system/entity"
import { InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Input } from "@/components/ui/input"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { useMediaQuery } from "@/lib/use-media"
import { ix_ } from "@/lib/data/selectors/ops"
import { ledgerBalances, ledgerFlow, ledgerNewestFirst, reconcile, type ReconcileRow } from "@/lib/data/selectors/inventory"
import { entityHref } from "@/lib/domain/ids"
import type { LedgerEntry } from "@/lib/domain/types"
import { CATEGORIES, USERS } from "@/lib/data/seed/catalog"
import { DAY } from "@/lib/data/time"
import { cn } from "@/lib/utils"
import { CanButton, LEDGER_META, LEDGER_TYPES, MovementType, Segmented, SignedQty, movementLabel, signedMoney } from "./shared"

const USER_NAME = new Map(USERS.map((u) => [u[0], u[1]]))
const userName = (id: string) => (id === "system" ? "System" : USER_NAME.get(id) ?? id)

type Period = "7" | "30" | "90" | "all"

export function StockLedgerView() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Stock ledger" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [tab, setTab] = useQueryState("tab", { defaultValue: "ledger", history: "replace" })
  // Both tabs share the table's URL keys; clear them when switching so one tab's filters don't leak into the other.
  const [, setTableState] = useQueryStates({ f: parseAsArrayOf(parseAsString, ";"), sort: parseAsString, page: parseAsInteger, view: parseAsString }, { history: "replace" })
  const flow = useMemo(() => ledgerFlow(db, now, 30), [db, now])
  const variances = useMemo(() => reconcile(db).filter((r) => r.variance !== 0), [db])

  return (
    <Page>
      <PageHeader
        title="Stock ledger"
        description="Every signed stock movement, newest first. On hand is the sum of the ledger; Reconcile checks that sum against the bin counts."
        actions={
          <Tabs
            value={tab}
            onValueChange={(v) => {
              setTableState({ f: null, sort: null, page: null, view: null })
              setTab(v)
            }}
          >
            <TabsList>
              <TabsTrigger value="ledger">Ledger</TabsTrigger>
              <TabsTrigger value="reconcile" className="gap-1.5">
                Reconcile
                {variances.length > 0 && <span className="num rounded-full bg-warning-bg px-1.5 text-[11px] font-semibold text-warning-fg">{variances.length}</span>}
              </TabsTrigger>
            </TabsList>
          </Tabs>
        }
      />
      <KpiRow>
        <KpiTile label="Units in" icon={ArrowDownLeft} value={flow.unitsIn} format={(v) => f.number(Math.round(v))} definition="Σ positive ledger quantities in the last 30 days: receipts, transfers in, positive adjustments and returns." footnote="last 30 days" />
        <KpiTile label="Units out" icon={ArrowUpRight} value={-flow.unitsOut} format={(v) => f.number(Math.round(v))} definition="Σ negative ledger quantities in the last 30 days: sales, transfers out and write-offs." footnote="last 30 days" />
        <KpiTile label="Net change" icon={Sigma} value={flow.net} format={(v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${f.number(Math.abs(Math.round(v)))}`} tone={flow.net < 0 ? "warning" : "success"} definition="Net stock change = Σ ledger quantity (signed) in the last 30 days." footnote="units, last 30 days" />
        <KpiTile label="Movements" icon={BookOpenText} value={flow.count} format={(v) => f.number(Math.round(v))} spark={flow.spark} definition="Ledger entries in the last 30 days, opening balances excluded. The sparkline shows the last 14 days." footnote="last 30 days" />
      </KpiRow>
      {tab === "reconcile" ? <ReconcileTab /> : <LedgerTab />}
    </Page>
  )
}

// ── Ledger ─────────────────────────────────────────────────────────────────────────────────────────────────
interface LedgerRow {
  e: LedgerEntry
  name: string
  category: string
  icon: string
  balance: number
}

function LedgerTab() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const isMobile = useMediaQuery("(max-width: 767px)")
  const [periodParam, setPeriod] = useQueryState("period", { history: "replace" })
  const period = (periodParam ?? (isMobile ? "7" : "30")) as Period
  const ix = ix_(db, now)
  const all = useMemo<LedgerRow[]>(() => {
    const bal = ledgerBalances(db)
    const prod = ix_(db, db.anchor).product
    return ledgerNewestFirst(db).map((e) => {
      const p = prod.get(e.sku)
      return { e, name: p?.name ?? e.sku, category: p?.category ?? "", icon: p?.icon ?? "package", balance: bal.get(e.id) ?? 0 }
    })
  }, [db])
  const rows = useMemo(() => (period === "all" ? all : all.filter((r) => r.e.at >= now - Number(period) * DAY)), [all, period, now])

  const filters: Array<FilterDef<LedgerRow>> = useMemo(() => {
    const counts = new Map<string, number>()
    for (const r of rows) counts.set(r.e.type, (counts.get(r.e.type) ?? 0) + 1)
    return [
      { id: "type", label: "Type", options: LEDGER_TYPES.map((t) => ({ value: t, label: LEDGER_META[t].label, count: counts.get(t) ?? 0 })), match: (r, v) => v.includes(r.e.type) },
      { id: "wh", label: "Warehouse", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: (r, v) => v.includes(r.e.warehouse) },
      { id: "category", label: "Category", options: CATEGORIES.map((c) => ({ value: c, label: c })), match: (r, v) => v.includes(r.category) },
    ]
  }, [rows, db.warehouses])

  const columns = useMemo<Array<ColumnDef<LedgerRow, unknown>>>(
    () => [
      {
        id: "at",
        accessorFn: (r) => r.e.at,
        header: "Time",
        meta: { sticky: "start", width: 136, label: "Time", csv: (r) => new Date(r.e.at).toISOString() },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className="num whitespace-nowrap text-muted-foreground">
                {f.when(row.original.e.at, now)}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {f.dateTime(row.original.e.at)} · <span className="num">{row.original.e.id}</span>
            </TooltipContent>
          </Tooltip>
        ),
      },
      { id: "type", accessorFn: (r) => r.e.type, header: "Movement", meta: { width: 150, label: "Movement", csv: (r) => movementLabel(r.e) }, cell: ({ row }) => <MovementType entry={row.original.e} /> },
      {
        id: "product",
        accessorFn: (r) => r.name,
        header: "Product",
        meta: { width: 210, label: "Product", csv: (r) => r.e.sku },
        cell: ({ row }) => (
          <div className="min-w-0">
            <Link href={`/products/${row.original.e.sku}`} className="block truncate font-medium hover:underline" title={row.original.name}>
              {row.original.name}
            </Link>
            <span className="num text-[11.5px] text-muted-foreground">{row.original.e.sku}</span>
          </div>
        ),
      },
      { id: "wh", accessorFn: (r) => r.e.warehouse, header: "Warehouse", meta: { width: 100, label: "Warehouse" }, cell: ({ row }) => <span className="whitespace-nowrap">{ix.warehouse.get(row.original.e.warehouse)?.short}</span> },
      { id: "qty", accessorFn: (r) => r.e.qty, header: "Qty", meta: { width: 84, align: "end", label: "Qty" }, cell: ({ row }) => <SignedQty qty={row.original.e.qty} /> },
      {
        id: "balance",
        accessorFn: (r) => r.balance,
        header: "Balance",
        meta: { width: 92, align: "end", label: "Balance" },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className={cn("num", row.original.balance < 0 && "font-medium text-critical-fg")}>
                {f.number(row.original.balance)}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {row.original.e.sku} at {ix.warehouse.get(row.original.e.warehouse)?.short} after this entry
            </TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: "ref",
        accessorFn: (r) => r.e.ref.id,
        header: "Reference",
        meta: { width: 140, label: "Reference" },
        cell: ({ row }) => (row.original.e.ref.type === "opening" ? <span className="text-muted-foreground">{row.original.e.ref.id}</span> : <EntityLink type={row.original.e.ref.type} id={row.original.e.ref.id} preview={false} />),
      },
      { id: "user", accessorFn: (r) => userName(r.e.user), header: "User", meta: { width: 120, label: "User" }, cell: ({ row }) => <span className="block truncate text-muted-foreground">{userName(row.original.e.user)}</span> },
    ],
    [f, now, ix],
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] text-muted-foreground">
          <span className="num font-medium text-foreground">{f.number(rows.length)}</span> movements {period === "all" ? "in the ledger" : `in the last ${period} days`}
        </p>
        <Segmented
          label="Period"
          value={period}
          onChange={(v) => setPeriod(v === (isMobile ? "7" : "30") ? null : v)}
          options={[
            { value: "7", label: "7D" },
            { value: "30", label: "30D" },
            { value: "90", label: "90D" },
            { value: "all", label: "All" },
          ]}
        />
      </div>
    <DataTable
      id="ledger"
      data={rows}
      columns={columns}
      getRowId={(r) => r.e.id}
      rowHref={(r) => (r.e.ref.type === "opening" ? entityHref("product", r.e.sku) : entityHref(r.e.ref.type, r.e.ref.id))}
      searchPlaceholder="SKU, product or reference"
      search={(r, q) => r.e.sku.toLowerCase().includes(q) || r.name.toLowerCase().includes(q) || r.e.ref.id.toLowerCase().includes(q) || r.e.id.toLowerCase().includes(q)}
      filters={filters}
      virtualize
      height={620}
      exportName="stock-ledger"
      empty={{ icon: BookOpenText, title: "No movements in this period", description: "Receipts, sales, transfers and adjustments write signed rows here. Pick a longer period to see older history." }}
      mobileCard={(r) => (
        <div className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-medium">{r.name}</span>
            <SignedQty qty={r.e.qty} />
          </div>
          <p className="num mt-0.5 truncate text-[12px] text-muted-foreground">
            {movementLabel(r.e)} · {ix.warehouse.get(r.e.warehouse)?.short} · {f.when(r.e.at, now)} · bal {f.number(r.balance)}
          </p>
        </div>
      )}
    />
    </div>
  )
}

// ── Reconcile ──────────────────────────────────────────────────────────────────────────────────────────────
function explain(r: ReconcileRow) {
  const n = Math.abs(r.variance)
  if (r.ledger < 0) return `The ledger went below zero: ${n} units were picked before their receipt was booked. Book the missing receipt, or post a count adjustment so the ledger matches the shelf.`
  if (r.variance < 0) return `The bins hold ${n} fewer units than the ledger says — usually unrecorded damage, a mis-pick or loss. Post a cycle-count adjustment to bring the ledger in line with the count.`
  return `The bins hold ${n} more units than the ledger says — a receipt or return wasn't booked. Find the paperwork, or post a cycle-count adjustment.`
}

function ReconcileTab() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const ix = ix_(db, now)
  const canAdjust = useCan("Adjustments", "create")
  const rows = useMemo(() => reconcile(db), [db])
  const variances = rows.filter((r) => r.variance !== 0)
  const [q, setQ] = useState("")
  const [show, setShow] = useState<"variance" | "all">("variance")
  const list = (show === "variance" ? variances : rows).filter((r) => !q || r.sku.toLowerCase().includes(q.toLowerCase()) || r.product.name.toLowerCase().includes(q.toLowerCase()))
  const net = variances.reduce((a, r) => a + r.value, 0)
  const postHref = (r: ReconcileRow) => `/stock-adjustments/new?sku=${r.sku}&wh=${r.warehouse}&qty=${r.variance}&reason=cycle_count&source=reconcile`

  return (
    <div className="flex flex-col gap-[var(--gutter)]">
      {variances.length === 0 ? (
        <InlineAlert tone="info" title={`All ${rows.length} positions reconcile`}>
          The ledger sum matches the bin count for every SKU in every warehouse.
        </InlineAlert>
      ) : (
        <InlineAlert tone="warning" title={`${variances.length} of ${rows.length} positions don't match the count`}>
          Net difference <span className="num font-medium text-foreground">{signedMoney(f, net)}</span> at unit cost. The ledger is the book of record; the count is what&apos;s physically in the bins. A cycle-count adjustment brings the two back together and leaves an audit trail.
        </InlineAlert>
      )}

      {variances.length > 0 && (
        <div className={cn("grid gap-[var(--gutter)]", variances.length === 1 ? "max-w-[560px]" : variances.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 xl:grid-cols-3")}>
          {variances.slice(0, 6).map((r) => {
            const w = ix.warehouse.get(r.warehouse)!
            const lastCount = (ix.ledgerByKey.get(`${r.sku}|${r.warehouse}`) ?? []).at(-1)
            return (
              <Card key={r.key} className={cn(r.variance < 0 ? "border-critical-line/30" : "border-warning-line/40")}>
                <div className="flex items-start gap-3">
                  <ProductGlyph icon={r.product.icon} category={r.product.category} size={40} />
                  <div className="min-w-0 flex-1">
                    <EntityLink type="product" id={r.sku} className="block truncate text-[14px]">
                      {r.product.name}
                    </EntityLink>
                    <p className="text-[12.5px] text-muted-foreground">
                      <span className="num">{r.sku}</span> at{" "}
                      <EntityLink type="warehouse" id={w.code} className="font-normal">
                        {w.name}
                      </EntityLink>
                    </p>
                  </div>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 rounded-[10px] bg-surface-sunken p-2.5 text-center">
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">Ledger</dt>
                    <dd className="num text-[16px] font-semibold">{f.number(r.ledger)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">Counted</dt>
                    <dd className="num text-[16px] font-semibold">{f.number(r.onHand)}</dd>
                  </div>
                  <div>
                    <dt className="text-[11.5px] text-muted-foreground">Variance</dt>
                    <dd>
                      <SignedQty qty={r.variance} className="text-[16px] font-semibold" />
                    </dd>
                  </div>
                </dl>
                <p className="mt-3 text-[12.5px] text-muted-foreground">{explain(r)}</p>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="num text-[12px] text-faint-foreground">
                    {signedMoney(f, r.value)} · last movement {lastCount ? f.relative(lastCount.at, now) : "—"}
                  </span>
                  <CanButton size="sm" allowed={canAdjust} reason="Your role can't create adjustments" href={postHref(r)}>
                    <SlidersHorizontal /> Post adjustment
                  </CanButton>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      <Card
        title="Positions"
        description="Ledger sum vs counted on hand for every SKU × warehouse, largest differences first"
        flush
      >
        <div className="flex flex-wrap items-center gap-2 border-t px-[var(--card-p)] py-2.5">
          <div className="relative min-w-0 flex-1 sm:max-w-[320px]">
            <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="SKU or product" className="h-9 ps-8" aria-label="Search positions" />
          </div>
          <Segmented
            label="Show"
            value={show}
            onChange={setShow}
            options={[
              { value: "variance", label: `Differences ${variances.length}` },
              { value: "all", label: `All ${rows.length}` },
            ]}
          />
        </div>
        {list.length === 0 ? (
          <p className="flex items-center justify-center gap-2 border-t py-10 text-[13px] text-muted-foreground">
            <CircleCheck className="size-4 text-success-fg" /> {show === "variance" && !q ? "No differences — every position matches its count." : "No positions match."}
          </p>
        ) : (
          <div className="max-h-[520px] overflow-auto border-t">
            <table className="w-full min-w-[680px] text-[13px]">
              <thead className="sticky top-0 z-[1]">
                <tr className="bg-surface-sunken text-[12px] text-muted-foreground">
                  <th className="border-b px-[var(--card-p)] py-2 text-start font-medium">Product</th>
                  <th className="border-b px-3 py-2 text-start font-medium">Warehouse</th>
                  <th className="border-b px-3 py-2 text-end font-medium">Ledger</th>
                  <th className="border-b px-3 py-2 text-end font-medium">Counted</th>
                  <th className="border-b px-3 py-2 text-end font-medium">Variance</th>
                  <th className="border-b px-3 py-2 text-end font-medium">Value</th>
                  <th className="border-b px-[var(--card-p)] py-2 text-end font-medium">
                    <span className="sr-only">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.key} className={cn("border-b last:border-0", r.variance !== 0 && "bg-warning-bg/40")} style={{ height: "calc(var(--row-h) - 8px)" }}>
                    <td className="px-[var(--card-p)]">
                      <Link href={`/products/${r.sku}`} className="font-medium hover:underline">
                        {r.product.name}
                      </Link>
                      <span className="num ms-2 text-[11.5px] text-muted-foreground">{r.sku}</span>
                    </td>
                    <td className="px-3">{ix.warehouse.get(r.warehouse)?.short}</td>
                    <td className="num px-3 text-end">{f.number(r.ledger)}</td>
                    <td className="num px-3 text-end">{f.number(r.onHand)}</td>
                    <td className="px-3 text-end">{r.variance === 0 ? <span className="num text-faint-foreground">0</span> : <SignedQty qty={r.variance} />}</td>
                    <td className="num px-3 text-end text-muted-foreground">{r.variance === 0 ? "—" : signedMoney(f, r.value)}</td>
                    <td className="px-[var(--card-p)] text-end">
                      {r.variance !== 0 ? (
                        <CanButton size="xs" variant="outline" allowed={canAdjust} reason="Your role can't create adjustments" href={postHref(r)}>
                          Adjust
                        </CanButton>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[12px] text-success-fg">
                          <Scale className="size-3.5" /> Matches
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <p className="flex items-center gap-2 text-[12.5px] text-muted-foreground">
        <ScanLine className="size-4" /> Counted means the bin quantities per position (on hand). Every posted receipt, sale, transfer and adjustment moves both, so they only drift apart through unrecorded events.
      </p>
    </div>
  )
}

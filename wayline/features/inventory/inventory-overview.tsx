"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { ArrowRight, Boxes, FileInput, PackageCheck, ScanLine, Warehouse as WarehouseIcon } from "lucide-react"
import { Page, PageHeader, Card, MetaSep, useCrumbs } from "@/components/system/page"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { Meter } from "@/components/system/charts"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { Linkify, Timeline, type TimelineItem } from "@/components/system/detail"
import { InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { healthByCategory, inventoryValue, revenueAtRisk, stockHealthCounts, turnover, warehouseLoad } from "@/lib/data/selectors/metrics"
import { abcAnalysis, belowReorderPoint, inventoryActivity, medianDaysOfCover, reconcile, reorderSuggestions, stockMovement, type ReorderRow } from "@/lib/data/selectors/inventory"
import { ix_ } from "@/lib/data/selectors/ops"
import { STOCK_HEALTH, type Family, type StockHealth } from "@/lib/domain/status"
import { CAPACITY_CRITICAL, CAPACITY_WARNING, STOCK_HEALTH_RATIO } from "@/lib/domain/thresholds"
import { cn } from "@/lib/utils"
import { ABC_COLOR, ParetoChart, WaterfallChart } from "./charts"
import { CanButton, coverLabel, Segmented } from "./shared"

export function InventoryOverview() {
  useCrumbs([{ label: "Inventory" }, { label: "Overview" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [period, setPeriod] = useState<"30" | "60">("30")
  const canPo = useCan("Purchase orders", "create")

  const value = useMemo(() => inventoryValue(db), [db])
  const units = useMemo(() => db.stock.reduce((a, s) => a + s.onHand, 0), [db])
  const counts = useMemo(() => stockHealthCounts(db, now), [db, now])
  const below = useMemo(() => belowReorderPoint(db, now), [db, now])
  const risk = useMemo(() => revenueAtRisk(db, now), [db, now])
  const turn = useMemo(() => turnover(db, Number(period), now), [db, now, period])
  const cover = useMemo(() => medianDaysOfCover(db, now), [db, now])
  const ix = ix_(db, now)

  const atRisk = risk.items
    .map((it) => {
      const row = reorderSuggestions(db, now).find((r) => r.level.sku === it.sku && r.level.warehouse === it.warehouse)
      return { ...it, product: ix.product.get(it.sku)!, warehouse: ix.warehouse.get(it.warehouse)!, next: row?.nextInbound ?? null }
    })
    .sort((a, b) => b.value - a.value)

  return (
    <Page>
      <PageHeader
        title="Inventory overview"
        description="What we hold, what's running low, and what to buy next."
        meta={
          <>
            <span className="num">{f.number(db.products.length)} SKUs</span>
            <MetaSep />
            <span className="num">{f.number(units)} units on hand</span>
            <MetaSep />
            <span>{db.warehouses.length} warehouses</span>
          </>
        }
        actions={
          <>
            <Button variant="outline" asChild>
              <Link href="/products">
                <Boxes /> Products
              </Link>
            </Button>
            <CanButton allowed={canPo} reason="Your role can't create purchase orders" href="/purchase-orders/new">
              <FileInput /> New purchase order
            </CanButton>
          </>
        }
      />

      <KpiRow className="xl:grid-cols-5 sm:[&>*:last-child]:col-span-2 xl:[&>*:last-child]:col-span-1">
        <KpiTile label="Inventory value" value={value} format={(v) => f.moneyCompact(v)} exact={f.money(value)} definition="Σ on hand × unit cost, every SKU in every warehouse." footnote={<span className="num">{f.number(units)} units</span>} />
        <KpiTile
          label="Below reorder point"
          value={below.positions}
          format={(v) => f.number(Math.round(v))}
          tone={below.positions ? "warning" : "default"}
          definition="SKU × warehouse positions whose available stock (on hand − reserved) is under the reorder point."
          footnote={<span className="num">{below.skus} SKUs · {below.total} positions</span>}
          onClick={() => document.getElementById("reorder")?.scrollIntoView({ behavior: "smooth", block: "start" })}
        />
        <KpiTile
          label="Out of stock"
          value={counts.out}
          format={(v) => f.number(Math.round(v))}
          tone={counts.out ? "critical" : "default"}
          definition="Positions with nothing available. Revenue at risk = Σ open-order shortfall × price, for positions where confirmed orders exceed on hand."
          footnote={
            <span className={cn("num", risk.total > 0 && "font-medium text-critical-fg")}>
              {f.money0(risk.total)} revenue at risk
            </span>
          }
        />
        <KpiTile
          label="Turnover"
          value={turn.annualised}
          format={(v) => `${f.number1(v)}×`}
          unit="/ yr"
          definition={`COGS over the last ${period} days ÷ average inventory value over the same days, annualised (× 365 ÷ ${period}). Same figure as Reports.`}
          footnote={<Segmented size="sm" label="Turnover period" value={period} onChange={setPeriod} options={[{ value: "30", label: "30D" }, { value: "60", label: "60D" }]} />}
        />
        <KpiTile label="Days of cover" value={cover} format={(v) => f.number1(v)} unit="days" definition="Available ÷ average daily units sold over the last 30 days. Median across positions that sold in that time." footnote={<span>median per position</span>} />
      </KpiRow>

      {atRisk.length > 0 && (
        <InlineAlert tone="critical" title={`${atRisk.length} position${atRisk.length === 1 ? "" : "s"} can't cover confirmed orders`}>
          <ul className="mt-1.5 space-y-1">
            {atRisk.map((r) => (
              <li key={`${r.sku}|${r.warehouse.code}`} className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-foreground">
                <EntityLink type="product" id={r.sku} className="font-medium">
                  {r.product.name}
                </EntityLink>
                <span className="text-muted-foreground">at</span>
                <EntityLink type="warehouse" id={r.warehouse.code}>
                  {r.warehouse.name}
                </EntityLink>
                <span className="num text-muted-foreground">
                  · {f.number(r.short)} units short · {f.money0(r.value)} at risk
                </span>
                {r.next ? (
                  <span className="text-muted-foreground">
                    · next inbound <EntityLink type={r.next.type} id={r.next.ref} /> <span className="num">{f.when(r.next.at, now)}</span>
                  </span>
                ) : (
                  <span className="text-warning-fg">· nothing inbound</span>
                )}
              </li>
            ))}
          </ul>
        </InlineAlert>
      )}

      <ReorderSection canPo={canPo} />

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <HealthByCategory />
        <WarehouseCapacity />
      </div>

      <AbcCard />

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,1.6fr)_minmax(300px,1fr)]">
        <MovementCard />
        <ActivityFeed />
      </div>
    </Page>
  )
}

// ── Reorder intelligence ───────────────────────────────────────────────────────────────────────────────────
function ReorderSection({ canPo }: { canPo: boolean }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const rows = useMemo(() => reorderSuggestions(db, now), [db, now])
  const ix = ix_(db, now)
  const poHref = (list: ReorderRow[]) => `/purchase-orders/new?lines=${list.filter((r) => r.suggested > 0).map((r) => `${r.level.sku}:${r.level.warehouse}:${r.suggested}`).join(",")}`

  const views: Array<ViewDef<ReorderRow>> = [
    { id: "all", label: "All" },
    { id: "out", label: "Out of stock", filter: (r) => r.health === "out" },
    { id: "uncovered", label: "Nothing inbound", filter: (r) => r.inbound === 0 },
    { id: "lead", label: "Runs out before lead time", filter: (r) => r.beforeLead },
  ]
  const filters: Array<FilterDef<ReorderRow>> = [
    { id: "wh", label: "Warehouse", options: db.warehouses.map((w) => ({ value: w.code, label: w.name, count: rows.filter((r) => r.level.warehouse === w.code).length })), match: (r, v) => v.includes(r.level.warehouse) },
    { id: "health", label: "Health", options: (["out", "low", "watch", "healthy"] as StockHealth[]).map((h) => ({ value: h, label: STOCK_HEALTH[h].label, count: rows.filter((r) => r.health === h).length })), match: (r, v) => v.includes(r.health) },
    { id: "supplier", label: "Supplier", options: db.suppliers.map((s) => ({ value: s.id, label: s.name })).filter((o) => rows.some((r) => r.product.supplier === o.value)), match: (r, v) => v.includes(r.product.supplier) },
  ]

  const columns = useMemo<Array<ColumnDef<ReorderRow, unknown>>>(
    () => [
      {
        id: "sku",
        accessorFn: (r) => r.product.name,
        header: "Product",
        meta: { sticky: "start", width: 210, label: "Product", csv: (r) => r.level.sku },
        cell: ({ row }) => {
          const p = row.original.product
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <ProductGlyph icon={p.icon} category={p.category} size={32} />
              <div className="min-w-0">
                <Link href={`/products/${p.sku}`} className="block truncate font-medium hover:underline" title={p.name}>
                  {p.name}
                </Link>
                <span className="num text-[12px] text-muted-foreground">{p.sku}</span>
              </div>
            </div>
          )
        },
      },
      {
        id: "wh",
        accessorFn: (r) => r.level.warehouse,
        header: "Warehouse",
        meta: { width: 104, label: "Warehouse" },
        cell: ({ row }) => (
          <EntityLink type="warehouse" id={row.original.level.warehouse} className="font-normal text-foreground">
            {ix.warehouse.get(row.original.level.warehouse)?.short ?? row.original.level.warehouse}
          </EntityLink>
        ),
      },
      { id: "health", accessorFn: (r) => ["out", "low", "watch", "healthy"].indexOf(r.health), header: "Health", meta: { width: 124, label: "Health", csv: (r) => STOCK_HEALTH[r.health].label }, cell: ({ row }) => <StatusBadge vocab="stock" status={row.original.health} /> },
      {
        id: "available",
        accessorFn: (r) => r.available,
        header: "Available",
        meta: { width: 104, align: "end", label: "Available" },
        cell: ({ row }) => (
          <span className="flex flex-col items-end leading-tight">
            <span className={cn("num font-medium", row.original.available <= 0 && "text-critical-fg")}>{f.number(row.original.available)}</span>
            <span className="num text-[11.5px] text-faint-foreground">ROP {f.number(row.original.level.reorderPoint)}</span>
          </span>
        ),
      },
      { id: "rop", accessorFn: (r) => r.level.reorderPoint, header: "Reorder point", meta: { width: 100, align: "end", label: "Reorder point", hidden: true }, cell: ({ row }) => <span className="num text-muted-foreground">{f.number(row.original.level.reorderPoint)}</span> },
      {
        id: "cover",
        accessorFn: (r) => (Number.isFinite(r.daysOfCover) ? r.daysOfCover : 9999),
        header: "Cover",
        meta: { width: 84, align: "end", label: "Days of cover", csv: (r) => (Number.isFinite(r.daysOfCover) ? r.daysOfCover.toFixed(1) : "") },
        cell: ({ row }) => (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={0} className={cn("num", row.original.beforeLead && "font-medium text-warning-fg")}>
                {coverLabel(f, row.original.daysOfCover)}
              </span>
            </TooltipTrigger>
            <TooltipContent>{row.original.beforeLead ? "Runs out before a new order could arrive" : "Covers the lead time"} · supplier lead time {row.original.leadDays} days</TooltipContent>
          </Tooltip>
        ),
      },
      {
        id: "inbound",
        accessorFn: (r) => r.nextInbound?.at ?? Infinity,
        header: "Inbound",
        meta: { width: 184, label: "Inbound", csv: (r) => (r.nextInbound ? `${r.nextInbound.ref} ${r.inbound}` : "") },
        cell: ({ row }) => {
          const n = row.original.nextInbound
          if (!n) return <span className="text-faint-foreground">None</span>
          return (
            <span className="flex flex-col leading-tight">
              <span className="flex items-center gap-1.5">
                <EntityLink type={n.type} id={n.ref} />
                <span className="num text-[12px] text-muted-foreground">+{f.number(row.original.inbound)}</span>
              </span>
              <span className={cn("num text-[11.5px]", n.at < now ? "text-critical-fg" : "text-muted-foreground")}>{n.at < now ? `Late · due ${f.when(n.at, now)}` : `ETA ${f.when(n.at, now)}`}</span>
            </span>
          )
        },
      },
      {
        id: "suggested",
        accessorFn: (r) => r.suggested,
        header: "Suggested",
        meta: { width: 136, align: "end", label: "Suggested qty" },
        cell: ({ row }) =>
          row.original.suggested > 0 ? (
            <span className="flex items-center justify-end gap-2">
              <span className="num font-semibold">{f.number(row.original.suggested)}</span>
              <CanButton size="xs" variant="outline" allowed={canPo} reason="Your role can't create purchase orders" href={poHref([row.original])} aria-label={`Order ${row.original.suggested} ${row.original.product.name}`}>
                Order
              </CanButton>
            </span>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="text-[12px] text-success-fg">
                  Covered
                </span>
              </TooltipTrigger>
              <TooltipContent>Inbound stock already brings it back to the order-up-to level</TooltipContent>
            </Tooltip>
          ),
      },
      { id: "supplier", accessorFn: (r) => ix.supplier.get(r.product.supplier)?.name ?? "", header: "Supplier", meta: { width: 200, label: "Supplier", hidden: true }, cell: ({ row }) => <EntityLink type="supplier" id={row.original.product.supplier} className="font-normal text-foreground">{ix.supplier.get(row.original.product.supplier)?.name}</EntityLink> },
    ],
    [f, now, ix, canPo],
  )

  return (
    <section id="reorder" aria-labelledby="reorder-h" className="scroll-mt-20">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="reorder-h" className="text-[15px] font-semibold">
            Reorder intelligence
          </h2>
          <p className="text-[13px] text-muted-foreground">Positions under their reorder point or set to run dry inside the supplier&apos;s lead time. Select rows to raise purchase orders.</p>
        </div>
      </div>
      <DataTable
        id="reorder"
        data={rows}
        columns={columns}
        getRowId={(r) => r.key}
        rowHref={(r) => `/products/${r.level.sku}`}
        searchPlaceholder="Product or SKU"
        search={(r, q) => r.product.name.toLowerCase().includes(q) || r.level.sku.toLowerCase().includes(q)}
        views={views}
        filters={filters}
        selectable={canPo}
        pageSizes={[10, 25, 50]}
        exportName="reorder-suggestions"
        empty={{ icon: PackageCheck, title: "Nothing to reorder", description: "Every position is above its reorder point and covers the supplier's lead time. New suggestions appear here as stock sells." }}
        mobileCard={(r) => (
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{r.product.name}</span>
              <StatusBadge vocab="stock" status={r.health} />
            </div>
            <p className="num mt-0.5 text-[12px] text-muted-foreground">
              {r.level.sku} · {ix.warehouse.get(r.level.warehouse)?.short} · {f.number(r.available)} avail · order {f.number(r.suggested)}
            </p>
          </div>
        )}
        bulkActions={(sel, clear) => {
          const orderable = sel.filter((r) => r.suggested > 0)
          const groups = new Set(orderable.map((r) => `${r.product.supplier}|${r.level.warehouse}`)).size
          return (
            <Button
              size="sm"
              disabled={!orderable.length}
              onClick={() => {
                router.push(poHref(orderable))
                clear()
              }}
            >
              <FileInput /> Create PO{groups > 1 ? `s (${groups})` : ""}
            </Button>
          )
        }}
      />
    </section>
  )
}

// ── Stock health by category ───────────────────────────────────────────────────────────────────────────────
function HealthByCategory() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const cats = useMemo(() => healthByCategory(db, now).sort((a, b) => a.ratio - b.ratio), [db, now])
  const max = Math.max(3, Math.ceil(Math.max(...cats.map((c) => c.ratio)) + 0.5))
  const p = (v: number) => `${(Math.min(v, max) / max) * 100}%`
  return (
    <Card title="Stock health by category" description="Σ available ÷ Σ reorder point. Below 1 is low, 1–1.5 watch, 1.5 and up healthy.">
      <ul className="space-y-3.5">
        {cats.map((c) => {
          const fam: Family = STOCK_HEALTH[c.health].family
          return (
            <li key={c.category}>
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[13px]">
                <Link href={`/products?f=category:${encodeURIComponent(c.category)}`} className="font-medium hover:underline">
                  {c.category}
                </Link>
                <span className="flex items-center gap-2">
                  {(c.low > 0 || c.out > 0) && (
                    <span className="num text-[12px] text-muted-foreground">
                      {c.out > 0 && <span className="text-critical-fg">{c.out} out</span>}
                      {c.out > 0 && c.low > 0 && " · "}
                      {c.low > 0 && <span className="text-warning-fg">{c.low} low</span>}
                    </span>
                  )}
                  <span className="num font-semibold">{f.number1(c.ratio)}×</span>
                  <StatusBadge vocab="stock" status={c.health} />
                </span>
              </div>
              <div className="relative h-3 overflow-hidden rounded-full bg-surface-sunken" role="img" aria-label={`${c.category}: ${f.number1(c.ratio)} times the reorder point, ${STOCK_HEALTH[c.health].label}`}>
                <div className="absolute inset-y-0 start-0 bg-critical-line/10" style={{ width: p(STOCK_HEALTH_RATIO.watch) }} />
                <div className="absolute inset-y-0 bg-info-line/10" style={{ insetInlineStart: p(STOCK_HEALTH_RATIO.watch), width: `calc(${p(STOCK_HEALTH_RATIO.healthy)} - ${p(STOCK_HEALTH_RATIO.watch)})` }} />
                <div className={cn("absolute inset-y-[3px] start-0 rounded-full transition-[width] duration-500 ease-[var(--ease)]", FAMILY_CLASS[fam].dot)} style={{ width: p(c.ratio) }} />
                <span aria-hidden className="absolute inset-y-0 w-px bg-foreground/45" style={{ insetInlineStart: p(STOCK_HEALTH_RATIO.watch) }} />
                <span aria-hidden className="absolute inset-y-0 w-px bg-foreground/45" style={{ insetInlineStart: p(STOCK_HEALTH_RATIO.healthy) }} />
              </div>
            </li>
          )
        })}
      </ul>
      <div className="num relative mt-2 h-4 text-[11px] text-faint-foreground" aria-hidden>
        {[0, STOCK_HEALTH_RATIO.watch, STOCK_HEALTH_RATIO.healthy, max].map((t, i, a) => (
          <span key={t} className={cn("absolute top-0", i === 0 ? "start-0" : i === a.length - 1 ? "end-0" : "-translate-x-1/2 rtl:translate-x-1/2")} style={i === 0 || i === a.length - 1 ? undefined : { insetInlineStart: p(t) }}>
            {f.number1(t)}×
          </span>
        ))}
      </div>
    </Card>
  )
}

// ── Warehouse capacity ─────────────────────────────────────────────────────────────────────────────────────
function WarehouseCapacity() {
  const db = useDb()
  const f = useFormat()
  return (
    <Card title="Warehouse capacity" description="Occupied pallet positions ÷ total positions. Open a warehouse for its floor plan.">
      <div className="grid gap-3 sm:grid-cols-2">
        {db.warehouses.map((w) => {
          const load = warehouseLoad(db, w)
          const tone = load.utilisation >= CAPACITY_CRITICAL ? "text-critical-fg" : load.utilisation >= CAPACITY_WARNING ? "text-warning-fg" : ""
          return (
            <Link key={w.code} href={`/warehouses/${w.code}`} className="group rounded-[12px] border p-3.5 transition-colors hover:border-border-strong hover:bg-accent/40">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[13.5px] font-semibold">
                    <WarehouseIcon className="size-4 shrink-0 text-muted-foreground" /> <span className="truncate">{w.name}</span>
                  </p>
                  <p className="num text-[11.5px] text-muted-foreground">{w.code}</p>
                </div>
                <span className={cn("num text-[20px] leading-6 font-semibold", tone)}>{f.percent0(load.utilisation)}</span>
              </div>
              <Meter value={load.utilisation} thresholds={[CAPACITY_WARNING, CAPACITY_CRITICAL]} className="mt-2.5" label={`${w.name} utilisation`} />
              <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11.5px]">
                <div>
                  <p className="text-muted-foreground">Pallets</p>
                  <p className="num font-medium">
                    {f.compact(load.occupied)}/{f.compact(load.positions)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground">Our SKUs</p>
                  <p className="num font-medium">{f.number(load.skus)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Value</p>
                  <p className="num font-medium">{f.moneyCompact(inventoryValue(db, w.code))}</p>
                </div>
              </div>
              <p className="mt-2 flex items-center gap-1 text-[12px] font-medium text-signal-ink">
                Floor plan <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5" />
              </p>
            </Link>
          )
        })}
      </div>
    </Card>
  )
}

// ── ABC analysis ───────────────────────────────────────────────────────────────────────────────────────────
function AbcCard() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const abc = useMemo(() => abcAnalysis(db, now, 60), [db, now])
  const top = abc.items.slice(0, 5)
  return (
    <Card title="ABC analysis" description="SKUs ranked by 60-day consumption value (units sold × unit cost). A = first 80% of value, B = next 15%, C = the rest.">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="h-[280px] min-w-0">
          <ParetoChart items={abc.items} />
        </div>
        <div className="flex flex-col gap-3">
          <ul className="grid grid-cols-1 gap-2 min-[520px]:grid-cols-3 lg:grid-cols-1">
            {abc.classes.map((c) => (
              <li key={c.cls} className="rounded-[12px] border p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[13px] font-semibold">
                    <span className="size-2.5 rounded-full" style={{ background: ABC_COLOR[c.cls] }} aria-hidden />
                    Class {c.cls}
                  </span>
                  <span className="num text-[12px] text-muted-foreground">{f.percent0(c.share)} of value</span>
                </div>
                <p className="num mt-1 text-[13px]">
                  <span className="font-semibold">{c.count}</span> <span className="text-muted-foreground">SKUs · {f.moneyCompact(c.value)}</span>
                </p>
              </li>
            ))}
          </ul>
          <div>
            <p className="micro mb-1.5 text-faint-foreground">Top movers by value</p>
            <ol className="space-y-1">
              {top.map((i, n) => (
                <li key={i.sku} className="flex items-center gap-2 text-[12.5px]">
                  <span className="num w-5 text-faint-foreground">{n + 1}</span>
                  <EntityLink type="product" id={i.sku} className="min-w-0 flex-1 truncate font-normal text-foreground">
                    {i.product.name}
                  </EntityLink>
                  <span className="num text-muted-foreground">{f.moneyCompact(i.value)}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </Card>
  )
}

// ── Stock movement waterfall ───────────────────────────────────────────────────────────────────────────────
function MovementCard() {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [mode, setMode] = useState<"value" | "units">("value")
  const [wh, setWh] = useState<string>("all")
  const scope = wh === "all" ? undefined : wh
  const mv = useMemo(() => stockMovement(db, now, 30, scope), [db, now, scope])
  const buckets = mode === "value" ? mv.value : mv.units
  const format = mode === "value" ? (v: number) => f.moneyCompact(v) : (v: number) => f.compact(v)
  const variance = useMemo(() => reconcile(db).filter((r) => r.variance !== 0 && (!scope || r.warehouse === scope)), [db, scope])
  const counted = mode === "value" ? variance.reduce((a, r) => a + r.value, 0) : variance.reduce((a, r) => a + r.variance, 0)
  return (
    <Card
      title="Stock movement"
      description="Last 30 days, from the ledger. Transfers net out across the network except stock still in transit."
    >
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <Select value={wh} onValueChange={setWh}>
          <SelectTrigger size="sm" className="h-8 w-[170px]" aria-label="Warehouse">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            <SelectItem value="all">All warehouses</SelectItem>
            {db.warehouses.map((w) => (
              <SelectItem key={w.code} value={w.code}>
                {w.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Segmented label="Measure" value={mode} onChange={setMode} options={[{ value: "value", label: "Value" }, { value: "units", label: "Units" }]} />
      </div>
      <div className="h-[280px]">
        <WaterfallChart buckets={buckets} format={format} unitLabel={mode === "value" ? "Value at cost" : "Units"} />
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-[12.5px] text-muted-foreground">
        <span>
          Closing balance <span className="num font-medium text-foreground">{mode === "value" ? f.money0(buckets.closing) : f.number(buckets.closing)}</span> per the ledger
        </span>
        {variance.length > 0 ? (
          <Link href="/stock-ledger?tab=reconcile" className="flex items-center gap-1 font-medium text-warning-fg hover:underline">
            <ScanLine className="size-3.5" />
            Counted stock differs by <span className="num">{mode === "value" ? f.money0(counted) : f.number(counted)}</span> · Reconcile
          </Link>
        ) : (
          <span className="text-success-fg">Matches the counted stock</span>
        )}
      </div>
    </Card>
  )
}

// ── Recent inventory activity ──────────────────────────────────────────────────────────────────────────────
function ActivityFeed() {
  const db = useDb()
  const items = useMemo<TimelineItem[]>(
    () =>
      inventoryActivity(db, 9).map((e) => ({
        id: e.id,
        at: e.at,
        title: <Linkify text={e.summary} />,
        family: (e.action === "received" || e.action === "approved" ? "success" : e.action === "dispatched" ? "info" : e.action === "posted" || e.action === "submitted" ? "warning" : e.action === "created" ? "planned" : "neutral") as Family,
        actor: e.actor === "system" ? undefined : e.actor,
      })),
    [db],
  )
  return (
    <Card title="Recent activity" description="Receipts, purchase orders, transfers and adjustments" actions={<Button variant="ghost" size="sm" asChild><Link href="/stock-ledger">Ledger <ArrowRight className="rtl:-scale-x-100" /></Link></Button>}>
      <Timeline items={items} empty="No inventory activity yet. Receipts, transfers and adjustments appear here as they happen." />
    </Card>
  )
}


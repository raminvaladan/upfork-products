"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import type { ColumnDef } from "@tanstack/react-table"
import { parseAsArrayOf, parseAsString, useQueryState, useQueryStates } from "nuqs"
import { ChevronsUpDown, FilterX, LayoutGrid, LayoutList, PackageSearch, Plus, ScanLine, Search, SlidersHorizontal, Star, X } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { DataTable, type FilterDef, type ViewDef } from "@/components/data-table/data-table"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { ProductGlyph } from "@/components/system/product-glyph"
import { EmptyState } from "@/components/system/states"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { useFavorites } from "@/lib/favorites"
import { entityHref } from "@/lib/domain/ids"
import { scopedProductStock } from "@/lib/data/selectors/inventory"
import { inbound as inboundSel } from "@/lib/data/selectors/metrics"
import { stockKey } from "@/lib/data/indexes"
import { STOCK_HEALTH, type StockHealth } from "@/lib/domain/status"
import type { Product } from "@/lib/domain/types"
import { CATEGORIES } from "@/lib/data/seed/catalog"
import { DAY } from "@/lib/data/time"
import { cn } from "@/lib/utils"
import { CanButton, Segmented } from "./shared"
import { ScanDialog } from "./scan-dialog"

export interface ProductRow {
  p: Product
  supplier: string
  onHand: number
  reserved: number
  available: number
  health: StockHealth
  inbound: number
  next: { at: number; ref: string; type: "po" | "transfer" } | null
  value: number
}

const HEALTH_ORDER: StockHealth[] = ["out", "low", "watch", "healthy"]

/** Product rows scoped to the warehouses chosen in the Warehouse filter (all when none). */
function useProductRows(scope: string[]): ProductRow[] {
  const db = useDb()
  const now = useNow(60_000)
  const key = scope.join(",")
  return useMemo(() => {
    const inb = inboundSel(db)
    const sup = new Map(db.suppliers.map((s) => [s.id, s.name]))
    const whs = key ? key.split(",") : []
    return db.products.map((p) => {
      const st = scopedProductStock(db, p.sku, now, whs)
      let next: ProductRow["next"] = null
      for (const w of db.warehouses) {
        if (whs.length && !whs.includes(w.code)) continue
        const n = inb.get(stockKey(p.sku, w.code))?.next
        if (n && (!next || n.at < next.at)) next = n
      }
      return { p, supplier: sup.get(p.supplier) ?? p.supplier, onHand: st.onHand, reserved: st.reserved, available: st.available, health: st.health, inbound: st.inbound, next, value: st.onHand * p.cost }
    })
  }, [db, now, key])
}

export function ProductsView() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Products" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [mode, setMode] = useQueryState("mode", { defaultValue: "table", history: "replace" })
  const [fParam] = useQueryState("f", parseAsArrayOf(parseAsString, ";").withDefault([]))
  const scope = useMemo(() => fParam.find((x) => x.startsWith("wh:"))?.slice(3).split(",").filter(Boolean) ?? [], [fParam])
  const rows = useProductRows(scope)
  const [scanning, setScanning] = useState(false)
  const canCreate = useCan("Products", "create")
  const canAdjust = useCan("Adjustments", "create")
  const favs = useFavorites((s) => s.items)
  const toggleFav = useFavorites((s) => s.toggle)
  const pinned = useMemo(() => new Set(favs.filter((x) => x.type === "product").map((x) => x.id)), [favs])

  const views: Array<ViewDef<ProductRow>> = useMemo(
    () => [
      { id: "all", label: "All" },
      { id: "low", label: "Low & out", filter: (r) => r.health === "low" || r.health === "out" },
      { id: "inbound", label: "Inbound this week", filter: (r) => !!r.next && r.next.at <= now + 7 * DAY },
      { id: "high", label: "High value", filter: (r) => r.p.tags.includes("high-value") },
    ],
    [now],
  )
  const filters: Array<FilterDef<ProductRow>> = useMemo(
    () => [
      { id: "category", label: "Category", options: CATEGORIES.map((c) => ({ value: c, label: c, count: rows.filter((r) => r.p.category === c).length })), match: (r, v) => v.includes(r.p.category) },
      { id: "health", label: "Health", options: HEALTH_ORDER.map((h) => ({ value: h, label: STOCK_HEALTH[h].label, count: rows.filter((r) => r.health === h).length })), match: (r, v) => v.includes(r.health) },
      { id: "supplier", label: "Supplier", options: db.suppliers.map((s) => ({ value: s.id, label: s.name, count: rows.filter((r) => r.p.supplier === s.id).length })), match: (r, v) => v.includes(r.p.supplier) },
      // Warehouse scopes the stock numbers rather than hiding products: every SKU is listed in every warehouse.
      { id: "wh", label: "Warehouse", options: db.warehouses.map((w) => ({ value: w.code, label: w.name })), match: () => true },
    ],
    [rows, db.suppliers, db.warehouses],
  )
  const search = (r: ProductRow, q: string) => r.p.name.toLowerCase().includes(q) || r.p.sku.toLowerCase().includes(q) || r.p.barcode.includes(q) || r.supplier.toLowerCase().includes(q)

  const pin = (p: Product) => toggleFav({ type: "product", id: p.sku, label: p.name, href: entityHref("product", p.sku) })

  const columns = useMemo<Array<ColumnDef<ProductRow, unknown>>>(
    () => [
      {
        id: "product",
        accessorFn: (r) => r.p.name,
        header: "Product",
        meta: { sticky: "start", width: 232, label: "Product", csv: (r) => `${r.p.sku} ${r.p.name}` },
        cell: ({ row }) => {
          const p = row.original.p
          return (
            <div className="flex min-w-0 items-center gap-2.5">
              <ProductGlyph icon={p.icon} category={p.category} size={34} />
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
      { id: "category", accessorFn: (r) => r.p.category, header: "Category", meta: { width: 132, label: "Category" }, cell: ({ row }) => <span className="whitespace-nowrap text-muted-foreground">{row.original.p.category}</span> },
      { id: "onhand", accessorFn: (r) => r.onHand, header: "On hand", meta: { width: 84, align: "end", label: "On hand" }, cell: ({ row }) => <span className="num">{f.number(row.original.onHand)}</span> },
      { id: "reserved", accessorFn: (r) => r.reserved, header: "Reserved", meta: { width: 84, align: "end", label: "Reserved" }, cell: ({ row }) => <span className="num text-muted-foreground">{f.number(row.original.reserved)}</span> },
      { id: "available", accessorFn: (r) => r.available, header: "Available", meta: { width: 88, align: "end", label: "Available" }, cell: ({ row }) => <span className={cn("num font-medium", row.original.available <= 0 && "text-critical-fg")}>{f.number(row.original.available)}</span> },
      { id: "health", accessorFn: (r) => HEALTH_ORDER.indexOf(r.health), header: "Health", meta: { width: 124, label: "Health", csv: (r) => STOCK_HEALTH[r.health].label }, cell: ({ row }) => <StatusBadge vocab="stock" status={row.original.health} /> },
      { id: "price", accessorFn: (r) => r.p.price, header: "Price", meta: { width: 88, align: "end", label: "Price", csv: (r) => r.p.price.toFixed(2) }, cell: ({ row }) => <span className="num">{f.money(row.original.p.price)}</span> },
      {
        id: "inbound",
        accessorFn: (r) => r.next?.at ?? Infinity,
        header: "Inbound",
        meta: { width: 118, label: "Inbound", csv: (r) => r.inbound },
        cell: ({ row }) => {
          const r = row.original
          if (!r.next) return <span className="text-faint-foreground">—</span>
          return (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="flex flex-col leading-tight">
                  <span className="num font-medium">+{f.number(r.inbound)}</span>
                  <span className={cn("num text-[11.5px]", r.next.at < now ? "text-critical-fg" : "text-muted-foreground")}>{r.next.at < now ? "Late" : f.day(r.next.at, now).replace(/, \d{4}$/, "")}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                Next: {r.next.ref} · {f.when(r.next.at, now)}
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      { id: "supplier", accessorFn: (r) => r.supplier, header: "Supplier", meta: { width: 190, label: "Supplier", hidden: true }, cell: ({ row }) => <EntityLink type="supplier" id={row.original.p.supplier} className="font-normal text-foreground">{row.original.supplier}</EntityLink> },
      { id: "value", accessorFn: (r) => r.value, header: "Stock value", meta: { width: 110, align: "end", label: "Stock value", hidden: true, csv: (r) => r.value.toFixed(2) }, cell: ({ row }) => <span className="num">{f.money0(row.original.value)}</span> },
      {
        id: "actions",
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        meta: { sticky: "end", width: 84, label: "Actions", align: "end" },
        cell: ({ row }) => {
          const p = row.original.p
          const on = pinned.has(p.sku)
          return (
            <div className="flex items-center justify-end gap-0.5">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="ghost" size="icon-sm" aria-label={on ? `Unpin ${p.name}` : `Pin ${p.name}`} aria-pressed={on} onClick={() => pin(p)}>
                    <Star className={cn(on && "fill-current text-warning-line")} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{on ? "Unpin" : "Pin to the top"}</TooltipContent>
              </Tooltip>
              <AdjustButton sku={p.sku} name={p.name} allowed={canAdjust} />
            </div>
          )
        },
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [f, now, pinned, canAdjust],
  )

  const scopeLabel = scope.length ? scope.map((c) => db.warehouses.find((w) => w.code === c)?.short ?? c).join(", ") : "all warehouses"

  return (
    <Page>
      <PageHeader
        title="Products"
        description={`${db.products.length} SKUs across ${CATEGORIES.length} categories. Stock shown for ${scopeLabel}.`}
        actions={
          <>
            <Segmented
              label="Layout"
              value={mode as "table" | "grid"}
              onChange={(v) => setMode(v)}
              options={[
                { value: "table", label: "Table", icon: LayoutList },
                { value: "grid", label: "Grid", icon: LayoutGrid },
              ]}
            />
            <Button variant="outline" onClick={() => setScanning(true)}>
              <ScanLine /> Scan
            </Button>
            <CanButton allowed={canCreate} reason="Your role can't create products" href="/products/new">
              <Plus /> New product
            </CanButton>
          </>
        }
      />

      <PinnedStrip rows={rows} pinned={pinned} onUnpin={pin} />

      {mode === "grid" ? (
        <ProductGrid rows={rows} views={views} filters={filters} search={search} pinned={pinned} onPin={pin} canAdjust={canAdjust} />
      ) : (
        <DataTable
          id="products"
          data={rows}
          columns={columns}
          getRowId={(r) => r.p.sku}
          rowHref={(r) => `/products/${r.p.sku}`}
          searchPlaceholder="Name, SKU, barcode or supplier"
          search={search}
          filters={filters}
          views={views}
          initialSort={[{ id: "product", desc: false }]}
          exportName="products"
          empty={{ icon: PackageSearch, title: "No products yet", description: "Products are the SKUs you stock. Add one to start receiving it on purchase orders.", action: canCreate ? <Button asChild><Link href="/products/new"><Plus /> New product</Link></Button> : undefined }}
          mobileCard={(r) => (
            <div className="flex min-w-0 items-center gap-3">
              <ProductGlyph icon={r.p.icon} category={r.p.category} size={36} />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{r.p.name}</span>
                  <StatusBadge vocab="stock" status={r.health} />
                </div>
                <p className="num mt-0.5 text-[12px] text-muted-foreground">
                  {r.p.sku} · {f.number(r.available)} available · {f.money(r.p.price)}
                </p>
              </div>
            </div>
          )}
        />
      )}
      <ScanDialog open={scanning} onOpenChange={setScanning} />
    </Page>
  )
}

function AdjustButton({ sku, name, allowed }: { sku: string; name: string; allowed: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {allowed ? (
          <Button variant="ghost" size="icon-sm" aria-label={`Adjust stock for ${name}`} asChild>
            <Link href={`/stock-adjustments/new?sku=${sku}`}>
              <SlidersHorizontal />
            </Link>
          </Button>
        ) : (
          <span tabIndex={0} className="inline-flex">
            <Button variant="ghost" size="icon-sm" aria-label={`Adjust stock for ${name}`} disabled>
              <SlidersHorizontal />
            </Button>
          </span>
        )}
      </TooltipTrigger>
      <TooltipContent>{allowed ? "Adjust stock" : "Your role can't create adjustments"}</TooltipContent>
    </Tooltip>
  )
}

// ── Pinned products ────────────────────────────────────────────────────────────────────────────────────────
function PinnedStrip({ rows, pinned, onUnpin }: { rows: ProductRow[]; pinned: Set<string>; onUnpin: (p: Product) => void }) {
  const f = useFormat()
  const list = rows.filter((r) => pinned.has(r.p.sku))
  if (!list.length)
    return (
      <p className="-mt-2 flex items-center gap-1.5 text-[12.5px] text-muted-foreground">
        <Star className="size-3.5" /> Pin products with the star to keep them at the top and in the sidebar.
      </p>
    )
  return (
    <section aria-label="Pinned products">
      <p className="micro mb-2 flex items-center gap-1.5 text-faint-foreground">
        <Star className="size-3 fill-current text-warning-line" /> Pinned
      </p>
      <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
        {list.map((r) => (
          <article key={r.p.sku} className="relative flex w-[248px] shrink-0 snap-start items-center gap-3 rounded-[var(--radius)] border bg-surface p-3 shadow-card">
            <ProductGlyph icon={r.p.icon} category={r.p.category} size={40} />
            <div className="min-w-0 flex-1">
              <Link href={`/products/${r.p.sku}`} className="block truncate text-[13px] font-medium after:absolute after:inset-0 hover:underline">
                {r.p.name}
              </Link>
              <p className="num text-[11.5px] text-muted-foreground">
                {r.p.sku} · {f.number(r.available)} avail
              </p>
              <StatusBadge vocab="stock" status={r.health} className="mt-1" />
            </div>
            <Button variant="ghost" size="icon-xs" className="relative z-[2] self-start" aria-label={`Unpin ${r.p.name}`} onClick={() => onUnpin(r.p)}>
              <X />
            </Button>
          </article>
        ))}
      </div>
    </section>
  )
}

// ── Grid ───────────────────────────────────────────────────────────────────────────────────────────────────
/** Card grid that reads and writes the same search, view and filter URL state as the table. */
function ProductGrid({
  rows,
  views,
  filters,
  search,
  pinned,
  onPin,
  canAdjust,
}: {
  rows: ProductRow[]
  views: Array<ViewDef<ProductRow>>
  filters: Array<FilterDef<ProductRow>>
  search: (r: ProductRow, q: string) => boolean
  pinned: Set<string>
  onPin: (p: Product) => void
  canAdjust: boolean
}) {
  const f = useFormat()
  const now = useNow(60_000)
  const [qs, setQs] = useQueryStates(
    { q: parseAsString.withDefault(""), view: parseAsString.withDefault("all"), f: parseAsArrayOf(parseAsString, ";").withDefault([]) },
    { history: "replace", shallow: true, urlKeys: { q: "products_q", view: "view", f: "f" } },
  )
  const active = useMemo(() => {
    const m = new Map<string, string[]>()
    for (const part of qs.f) {
      const [k, v] = part.split(":")
      if (k && v) m.set(k, v.split(",").filter(Boolean))
    }
    return m
  }, [qs.f])
  const setFilter = (id: string, values: string[]) => {
    const next = new Map(active)
    if (values.length) next.set(id, values)
    else next.delete(id)
    setQs({ f: [...next].map(([k, v]) => `${k}:${v.join(",")}`) })
  }
  const view = views.find((v) => v.id === qs.view) ?? views[0]
  const list = useMemo(() => {
    const q = qs.q.trim().toLowerCase()
    return rows
      .filter((r) => (!view.filter || view.filter(r)) && (!q || search(r, q)) && [...active].every(([id, v]) => !v.length || (filters.find((x) => x.id === id)?.match(r, v) ?? true)))
      .sort((a, b) => a.p.name.localeCompare(b.p.name))
  }, [rows, view, qs.q, active, filters, search])
  const activeCount = [...active.values()].reduce((a, v) => a + v.length, 0)

  return (
    <div className="flex flex-col gap-3">
      <div className="-mx-1 flex items-center gap-1 overflow-x-auto px-1 pb-0.5" role="tablist" aria-label="Views">
        {views.map((v) => (
          <button
            key={v.id}
            role="tab"
            type="button"
            aria-selected={view.id === v.id}
            onClick={() => setQs({ view: v.id })}
            className={cn("flex h-8 shrink-0 items-center gap-1.5 rounded-[9px] px-2.5 text-[13px] font-medium text-muted-foreground transition-colors hover:text-foreground", view.id === v.id && "bg-surface text-foreground shadow-card hairline")}
          >
            {v.label}
            <span className="num text-[11.5px] text-faint-foreground">{v.filter ? rows.filter(v.filter).length : rows.length}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full min-w-0 sm:w-auto sm:flex-1 md:max-w-[320px]">
          <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={qs.q} onChange={(e) => setQs({ q: e.target.value || null })} placeholder="Name, SKU, barcode or supplier" className="h-9 ps-8" aria-label="Search products" />
        </div>
        {filters.map((fd) => {
          const values = active.get(fd.id) ?? []
          return (
            <DropdownMenu key={fd.id}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className={cn("h-9 shrink-0", values.length && "border-signal-ink")}>
                  {fd.label}
                  {values.length > 0 && <span className="num rounded-full bg-signal px-1.5 text-[11px] font-bold text-on-signal">{values.length}</span>}
                  <ChevronsUpDown className="size-3.5 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="max-h-80 w-56 overflow-y-auto">
                {fd.options.map((o) => (
                  <DropdownMenuCheckboxItem key={o.value} checked={values.includes(o.value)} onSelect={(e) => e.preventDefault()} onCheckedChange={(c) => setFilter(fd.id, c ? [...values, o.value] : values.filter((x) => x !== o.value))}>
                    <span className="flex-1 truncate">{o.label}</span>
                    {o.count !== undefined && <span className="num text-[11.5px] text-faint-foreground">{o.count}</span>}
                  </DropdownMenuCheckboxItem>
                ))}
                {values.length > 0 && (
                  <>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={() => setFilter(fd.id, [])}>Clear</DropdownMenuItem>
                  </>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        })}
        {activeCount > 0 && (
          <Button variant="ghost" size="sm" className="h-9 text-signal-ink" onClick={() => setQs({ f: null })}>
            Clear filters
          </Button>
        )}
        <span className="num ms-auto text-[12.5px] text-muted-foreground">{list.length} products</span>
      </div>
      {list.length === 0 ? (
        <div className="rounded-[var(--radius)] border bg-surface">
          <EmptyState icon={FilterX} title="No results" description="Nothing matches this search and these filters." action={<Button variant="outline" onClick={() => setQs({ q: null, f: null, view: "all" })}><FilterX /> Clear filters</Button>} />
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {list.map((r) => {
            const on = pinned.has(r.p.sku)
            return (
              <li key={r.p.sku} className="group relative flex flex-col rounded-[var(--radius)] border bg-surface p-3.5 shadow-card transition-colors hover:border-border-strong">
                <div className="flex items-start justify-between gap-2">
                  <ProductGlyph icon={r.p.icon} category={r.p.category} size={56} />
                  <div className="relative z-[2] flex items-center">
                    <Button variant="ghost" size="icon-sm" aria-label={on ? `Unpin ${r.p.name}` : `Pin ${r.p.name}`} aria-pressed={on} onClick={() => onPin(r.p)}>
                      <Star className={cn(on && "fill-current text-warning-line")} />
                    </Button>
                    <AdjustButton sku={r.p.sku} name={r.p.name} allowed={canAdjust} />
                  </div>
                </div>
                <Link href={`/products/${r.p.sku}`} className="mt-3 line-clamp-2 text-[14px] leading-snug font-semibold after:absolute after:inset-0 hover:underline">
                  {r.p.name}
                </Link>
                <p className="num mt-0.5 text-[12px] text-muted-foreground">
                  {r.p.sku} · {r.p.category}
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <StatusBadge vocab="stock" status={r.health} />
                  <span className="num text-[14px] font-semibold">{f.money(r.p.price)}</span>
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 border-t pt-2.5 text-[11.5px]">
                  <div>
                    <dt className="text-muted-foreground">On hand</dt>
                    <dd className="num font-medium">{f.number(r.onHand)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Available</dt>
                    <dd className={cn("num font-medium", r.available <= 0 && "text-critical-fg")}>{f.number(r.available)}</dd>
                  </div>
                  <div>
                    <dt className="text-muted-foreground">Inbound</dt>
                    <dd className="num font-medium">{r.next ? `+${f.number(r.inbound)}` : "—"}</dd>
                  </div>
                </dl>
                {r.next && <p className={cn("num mt-1.5 text-[11.5px]", r.next.at < now ? "text-critical-fg" : "text-muted-foreground")}>{r.next.at < now ? `${r.next.ref} late` : `Next ${f.when(r.next.at, now)}`}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}


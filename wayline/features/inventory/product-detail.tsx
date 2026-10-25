"use client"

import Link from "next/link"
import { useMemo, useRef, useState } from "react"
import { ArrowRight, FileInput, Maximize2, Pencil, Printer, Search, SlidersHorizontal, Tag } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, Overline, useCrumbs } from "@/components/system/page"
import { RecordActions, ActivityCard, neighbours, type TimelineItem } from "@/components/system/detail"
import { StatusBadge, FAMILY_CLASS } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { productStock, revenueAtRisk, supplierStats } from "@/lib/data/selectors/metrics"
import { availabilityProjection, dailyDemand, ledgerBalances, productSales, reorderSuggestions } from "@/lib/data/selectors/inventory"
import { STOCK_HEALTH } from "@/lib/domain/status"
import { canonical, entityHref } from "@/lib/domain/ids"
import { cn } from "@/lib/utils"
import { ProjectionChart, SalesMarginChart } from "./charts"
import { CanButton, MovementType, SignedQty, coverLabel } from "./shared"
import { Ean13, printLabel, useQrDataUrl } from "./barcode"

export function ProductDetail({ sku: raw }: { sku: string }) {
  const sku = canonical(raw)
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const ix = ix_(db, now)
  const p = ix.product.get(sku)
  const canAdjust = useCan("Adjustments", "create")
  const canPo = useCan("Purchase orders", "create")
  const canEdit = useCan("Products", "write")
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Products", href: "/products" }, { label: sku, copy: sku }])
  const ids = useMemo(() => db.products.map((x) => x.sku), [db])
  const [prev, next] = neighbours(ids, sku)

  if (!p)
    return (
      <Page>
        <EmptyState
          icon={Search}
          title={`Product ${sku} doesn't exist`}
          description="It may have been created in another browser, or the SKU has a typo. Search the catalogue by name, SKU or barcode."
          action={
            <Button asChild>
              <Link href={`/products?products_q=${encodeURIComponent(raw)}`}>
                <Search /> Search products
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const stock = productStock(db, p.sku, now)
  const supplier = ix.supplier.get(p.supplier)
  const sStats = supplier ? supplierStats(db, supplier, now) : null
  const demand = dailyDemand(db, now, p.sku)
  const cover = demand > 0 ? Math.max(0, stock.available) / demand : Infinity
  const reorder = reorderSuggestions(db, now).filter((r) => r.level.sku === p.sku && r.suggested > 0)
  const poHref = reorder.length ? `/purchase-orders/new?lines=${reorder.map((r) => `${r.level.sku}:${r.level.warehouse}:${r.suggested}`).join(",")}` : `/purchase-orders/new?lines=${p.sku}:${stock.rows.slice().sort((a, b) => a.available / Math.max(1, a.level.reorderPoint) - b.available / Math.max(1, b.level.reorderPoint))[0]?.level.warehouse ?? "WH-NY-B"}:${Math.max(1, Math.round(p.reorderQty / 4))}`
  const short = revenueAtRisk(db, now).items.filter((i) => i.sku === p.sku)
  const margin = p.price - p.cost
  const openPos = db.pos.filter((x) => (x.status === "confirmed" || x.status === "in_transit" || x.status === "partial") && x.lines.some((l) => l.sku === p.sku))
  const extra: TimelineItem[] = [
    { id: `created-${p.sku}`, at: p.createdAt, title: "Added to the catalogue", detail: `${p.category} · supplied by ${supplier?.name ?? "—"}`, family: "planned" },
    ...db.pos
      .filter((x) => x.lines.some((l) => l.sku === p.sku))
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, 5)
      .map((x) => ({
        id: `po-${x.id}`,
        at: x.createdAt,
        title: (
          <>
            <EntityLink type="po" id={x.id} /> raised for <span className="num">{f.number(x.lines.find((l) => l.sku === p.sku)!.qty)}</span> {p.unit} to {ix.warehouse.get(x.warehouse)?.short}
          </>
        ),
        family: "info" as const,
        actor: x.createdBy,
      })),
  ]

  return (
    <Page>
      <PageHeader
        id={p.sku}
        title={p.name}
        badge={<StatusBadge vocab="stock" status={stock.health} size="md" />}
        meta={
          <>
            <span>{p.category}</span>
            <MetaSep />
            {supplier ? (
              <EntityLink type="supplier" id={supplier.id} className="font-normal">
                {supplier.name}
              </EntityLink>
            ) : (
              <span>No supplier</span>
            )}
            <MetaSep />
            <span>Sold by the {p.unit}</span>
          </>
        }
        actions={
          <>
            <CanButton variant="outline" allowed={canAdjust} reason="Your role can't create adjustments" href={`/stock-adjustments/new?sku=${p.sku}`}>
              <SlidersHorizontal /> Adjust stock
            </CanButton>
            <CanButton variant="outline" allowed={canEdit} reason="Your role can't edit products" href={`/products/${p.sku}/edit`}>
              <Pencil /> Edit
            </CanButton>
            <CanButton allowed={canPo} reason="Your role can't create purchase orders" href={poHref}>
              <FileInput /> Order stock
            </CanButton>
            <RecordActions type="product" id={p.sku} label={p.name} prev={prev} next={next} />
          </>
        }
      />

      {short.map((s) => {
        const row = stock.rows.find((r) => r.level.warehouse === s.warehouse)
        const waiting = db.orders.filter((o) => o.status === "confirmed" && o.warehouse === s.warehouse && o.lines.some((l) => l.sku === p.sku))
        return (
          <InlineAlert key={s.warehouse} tone="critical" title={`Out of stock at ${ix.warehouse.get(s.warehouse)?.name}: ${f.number(s.short)} units short`}>
            {waiting.length} confirmed order{waiting.length === 1 ? "" : "s"} ({waiting.map((o, i) => (
              <span key={o.id}>
                {i > 0 && ", "}
                <EntityLink type="order" id={o.id} />
              </span>
            ))}) can&apos;t be picked · <span className="num">{f.money0(s.value)}</span> revenue at risk.{" "}
            {row?.nextInbound ? (
              <>
                Next inbound <EntityLink type={row.nextInbound.type} id={row.nextInbound.ref} /> arrives <span className="num">{f.when(row.nextInbound.at, now)}</span>.
              </>
            ) : (
              "Nothing is inbound — raise a purchase order or a transfer."
            )}
          </InlineAlert>
        )
      })}

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <Gallery sku={p.sku} />

          <Card title="Stock by warehouse" description="On hand split into reserved (promised to confirmed orders) and available. The tick marks the reorder point.">
            <StockBars sku={p.sku} />
          </Card>

          <ProjectionCard sku={p.sku} />
          <SalesCard sku={p.sku} />
          <LedgerCard sku={p.sku} />
        </div>

        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          <Card title="Stock">
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {(
                [
                  ["On hand", f.number(stock.onHand), p.unit],
                  ["Reserved", f.number(stock.reserved), p.unit],
                  ["Available", f.number(stock.available), p.unit],
                  ["Inbound", f.number(stock.inbound), p.unit],
                  ["Days of cover", coverLabel(f, cover), ""],
                  ["Stock value", f.money0(stock.onHand * p.cost), ""],
                ] as const
              ).map(([k, v, u]) => (
                <div key={k}>
                  <p className="text-[12px] text-muted-foreground">{k}</p>
                  <p className={cn("num text-[17px] font-semibold", k === "Available" && stock.available <= 0 && "text-critical-fg")}>
                    {v}
                    {u && <span className="ms-1 text-[12px] font-normal text-faint-foreground">{u}</span>}
                  </p>
                </div>
              ))}
            </div>
          </Card>
          <Card title="Product info">
            <Facts
              rows={[
                ["Category", <Link key="c" href={`/products?f=category:${encodeURIComponent(p.category)}`} className="hover:underline">{p.category}</Link>],
                ["Supplier", supplier ? <EntityLink key="s" type="supplier" id={supplier.id}>{supplier.name}</EntityLink> : "—"],
                ["Unit", p.unit],
                ["Weight", <span key="w" className="num">{f.weight(p.weightKg)}</span>],
                ["Units per pallet", <span key="u" className="num">{f.number(p.unitsPerPallet)}</span>],
                ["Added", <span key="a" className="num">{f.date(p.createdAt)}</span>],
              ]}
            />
          </Card>
          <Card title="Pricing & procurement">
            <Facts
              rows={[
                ["Unit cost", <span key="c" className="num">{f.money(p.cost)}</span>],
                ["Price", <span key="p" className="num">{f.money(p.price)}</span>],
                [
                  "Gross margin",
                  <span key="m" className="num">
                    {f.money(margin)} <span className="text-muted-foreground">({f.percent0(p.price ? margin / p.price : 0)})</span>
                  </span>,
                ],
                ["Reorder point", <span key="r" className="num">{f.number(stock.rop)} {p.unit}</span>],
                ["Reorder qty", <span key="q" className="num">{f.number(stock.rows.reduce((a, r) => a + r.level.reorderQty, 0))} {p.unit}</span>],
                ["Lead time", <span key="l" className="num">{supplier ? `${supplier.leadTimeDays} d quoted${sStats ? ` · ${f.number1(sStats.leadDays)} d actual` : ""}` : "—"}</span>],
                [
                  "Open POs",
                  openPos.length ? (
                    <span key="o" className="flex flex-wrap justify-end gap-x-2">
                      {openPos.slice(0, 3).map((x) => (
                        <EntityLink key={x.id} type="po" id={x.id} />
                      ))}
                    </span>
                  ) : (
                    "None"
                  ),
                ],
              ]}
            />
          </Card>
          <BarcodeCard sku={p.sku} />
          <Card title="Variants & tags">
            {p.variants.length ? (
              <ul className="divide-y divide-dashed">
                {p.variants.map((v) => (
                  <li key={v.id} className="flex items-center justify-between gap-3 py-2 text-[13px]">
                    <span>{v.label}</span>
                    <span className="num text-muted-foreground">{v.id}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-muted-foreground">One version only — no sizes or colours.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-1.5 border-t pt-3">
              {p.tags.map((t) => (
                <span key={t} className="inline-flex h-6 items-center gap-1 rounded-full border px-2 text-[12px] text-muted-foreground">
                  <Tag className="size-3" /> {t}
                </span>
              ))}
            </div>
          </Card>
        </aside>
      </div>

      <ActivityCard type="product" id={p.sku} extra={extra} />
    </Page>
  )
}

// ── Gallery ────────────────────────────────────────────────────────────────────────────────────────────────
function Gallery({ sku }: { sku: string }) {
  const db = useDb()
  const p = db.products.find((x) => x.sku === sku)!
  const [variant, setVariant] = useState<string | null>(null)
  const [zoom, setZoom] = useState(false)
  const current = p.variants.find((v) => v.id === variant)
  return (
    <Card flush>
      <div className="flex flex-col gap-4 p-[var(--card-p)] sm:flex-row sm:items-stretch">
        <button type="button" onClick={() => setZoom(true)} className="group relative flex shrink-0 items-center justify-center self-center rounded-[16px] focus-visible:outline-2 focus-visible:outline-signal-ink" aria-label={`Enlarge ${p.name}`}>
          <ProductGlyph icon={p.icon} category={p.category} size={176} className="rounded-[16px]" />
          {current && <span className="absolute start-2 top-2 rounded-full bg-surface/90 px-2 py-0.5 text-[11.5px] font-medium shadow-card">{current.label}</span>}
          <span className="absolute end-2 bottom-2 flex size-7 items-center justify-center rounded-full bg-surface/90 text-muted-foreground opacity-0 shadow-card transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <Maximize2 className="size-3.5" />
          </span>
        </button>
        <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
          <div>
            <Overline>{p.category}</Overline>
            <p className="mt-1 text-[18px] leading-6 font-semibold">{p.name}</p>
            <p className="mt-1 max-w-[52ch] text-[13px] text-muted-foreground">{p.description}</p>
          </div>
          {p.variants.length > 0 && (
            <div>
              <p className="mb-1.5 text-[12px] text-muted-foreground">{p.variants.length} variants</p>
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Variant">
                <VariantTile active={!variant} onClick={() => setVariant(null)} label="All" p={p} />
                {p.variants.map((v) => (
                  <VariantTile key={v.id} active={variant === v.id} onClick={() => setVariant(v.id)} label={v.label.replace(/^Size /, "")} title={v.label} p={p} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
      <Dialog open={zoom} onOpenChange={setZoom}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{p.name}</DialogTitle>
            <DialogDescription className="num">
              {p.sku}
              {current ? ` · ${current.label}` : ""}
            </DialogDescription>
          </DialogHeader>
          <div className="flex justify-center py-2">
            <ProductGlyph icon={p.icon} category={p.category} size={360} className="max-w-full rounded-[20px]" />
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

function VariantTile({ active, onClick, label, title, p }: { active: boolean; onClick: () => void; label: string; title?: string; p: { icon: string; category: Parameters<typeof ProductGlyph>[0]["category"] } }) {
  return (
    <button type="button" role="radio" aria-checked={active} title={title ?? label} onClick={onClick} className={cn("flex flex-col items-center gap-1 rounded-[12px] border p-1.5 text-[11.5px] font-medium transition-colors", active ? "border-signal-ink bg-accent" : "hover:border-border-strong")}>
      <ProductGlyph icon={p.icon} category={p.category} size={40} />
      <span className="max-w-[56px] truncate">{label}</span>
    </button>
  )
}

// ── Stock by warehouse ─────────────────────────────────────────────────────────────────────────────────────
function StockBars({ sku }: { sku: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const ix = ix_(db, now)
  const rows = productStock(db, sku, now).rows
  const max = Math.max(1, ...rows.map((r) => Math.max(r.onHand, r.level.reorderPoint * 1.6)))
  const pct = (v: number) => `${(Math.max(0, v) / max) * 100}%`
  return (
    <ul className="space-y-4">
      {rows.map((r) => {
        const w = ix.warehouse.get(r.level.warehouse)!
        const fam = STOCK_HEALTH[r.health].family
        const avail = Math.max(0, r.available)
        const reserved = Math.min(r.onHand, r.reserved)
        return (
          <li key={w.code}>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="flex min-w-0 items-center gap-2">
                <EntityLink type="warehouse" id={w.code} className="truncate text-[13.5px]">
                  {w.name}
                </EntityLink>
                <StatusBadge vocab="stock" status={r.health} />
              </span>
              <span className="num text-[12px] text-muted-foreground">
                <span className="text-foreground">{f.number(r.onHand)}</span> on hand · {f.number(r.reserved)} reserved · <span className={cn("font-medium", r.available <= 0 ? "text-critical-fg" : "text-foreground")}>{f.number(r.available)}</span> available
              </span>
            </div>
            <div className="relative h-3.5 rounded-full bg-surface-sunken" role="img" aria-label={`${w.name}: ${r.onHand} on hand, ${r.reserved} reserved, ${r.available} available, reorder point ${r.level.reorderPoint}`}>
              <div className="absolute inset-y-0 start-0 flex overflow-hidden rounded-full" style={{ width: pct(r.onHand) }}>
                <div className={cn("h-full", FAMILY_CLASS[fam].dot)} style={{ width: r.onHand ? `${(avail / r.onHand) * 100}%` : 0 }} />
                <div className="h-full" style={{ width: r.onHand ? `${(reserved / r.onHand) * 100}%` : 0, background: "repeating-linear-gradient(135deg, var(--planned-line) 0 3px, color-mix(in oklch, var(--planned-line) 35%, transparent) 3px 6px)" }} />
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span tabIndex={0} aria-label={`Reorder point ${r.level.reorderPoint}`} className="absolute -top-1 -bottom-1 w-0.5 rounded-full bg-foreground" style={{ insetInlineStart: pct(r.level.reorderPoint) }} />
                </TooltipTrigger>
                <TooltipContent>Reorder point {f.number(r.level.reorderPoint)}</TooltipContent>
              </Tooltip>
            </div>
            <div className="mt-1 flex flex-wrap justify-between gap-x-3 text-[11.5px] text-faint-foreground">
              <span>Bins {r.level.bins.length ? r.level.bins.map((b) => b.bin).join(", ") : "—"}</span>
              <span className="num">
                {r.nextInbound ? (
                  <>
                    +{f.number(r.inbound)} on <EntityLink type={r.nextInbound.type} id={r.nextInbound.ref} preview={false} className="text-[11.5px]" /> {f.when(r.nextInbound.at, now)}
                  </>
                ) : (
                  "Nothing inbound"
                )}
              </span>
            </div>
          </li>
        )
      })}
      <li className="flex flex-wrap gap-x-4 gap-y-1 border-t pt-3 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-success-line" /> Available
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-sm" style={{ background: "repeating-linear-gradient(135deg, var(--planned-line) 0 2px, transparent 2px 4px)" }} /> Reserved
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-3 w-0.5 rounded-full bg-foreground" /> Reorder point
        </span>
      </li>
    </ul>
  )
}

// ── Availability projection ────────────────────────────────────────────────────────────────────────────────
function ProjectionCard({ sku }: { sku: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [wh, setWh] = useState("all")
  const scope = wh === "all" ? undefined : wh
  const points = useMemo(() => availabilityProjection(db, now, sku, 14, scope), [db, now, sku, scope])
  const rows = productStock(db, sku, now).rows.filter((r) => !scope || r.level.warehouse === scope)
  const rop = rows.reduce((a, r) => a + r.level.reorderPoint, 0)
  const dry = points.find((p) => p.available <= 0)
  const belowRop = points.find((p) => p.available < rop)
  return (
    <Card
      title="Availability, next 14 days"
      description="Available today, minus average daily demand (last 30 days), plus open purchase orders and transfers on the day they're due."
    >
      <Select value={wh} onValueChange={setWh}>
        <SelectTrigger size="sm" className="mb-3 h-8 w-[170px]" aria-label="Warehouse">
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
      <div className="h-[240px]">
        <ProjectionChart points={points} reorderPoint={rop} />
      </div>
      <p className="mt-3 border-t pt-3 text-[12.5px] text-muted-foreground">
        {dry ? (
          <span className="text-critical-fg">
            Runs out <span className="num font-medium">{f.day(dry.day, now)}</span> at the current rate of <span className="num">{f.number1(points[0].demand)}</span> a day.
          </span>
        ) : belowRop ? (
          <span className="text-warning-fg">
            Drops below the reorder point <span className="num font-medium">{f.day(belowRop.day, now)}</span>.
          </span>
        ) : (
          <span className="text-success-fg">Stays above the reorder point for the next two weeks.</span>
        )}{" "}
        {points.some((p) => p.inbound) && (
          <>
            Inbound:{" "}
            {points
              .flatMap((p) => p.arrivals.map((a) => ({ ...a, day: p.day })))
              .map((a, i) => (
                <span key={a.ref + i}>
                  {i > 0 && ", "}
                  <EntityLink type={a.type} id={a.ref} preview={false} /> <span className="num">+{f.number(a.qty)} {f.day(a.day, now).replace(/, \d{4}$/, "")}</span>
                </span>
              ))}
            .
          </>
        )}
      </p>
    </Card>
  )
}

// ── Sales & margin ─────────────────────────────────────────────────────────────────────────────────────────
function SalesCard({ sku }: { sku: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const points = useMemo(() => productSales(db, now, sku, 60), [db, now, sku])
  const units = points.reduce((a, p) => a + p.units, 0)
  const revenue = points.reduce((a, p) => a + p.revenue, 0)
  const marginV = points.reduce((a, p) => a + p.margin, 0)
  return (
    <Card title="Sales & margin" description="Last 60 days, from sale entries in the ledger at today's price and the booked unit cost.">
      <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {(
          [
            ["Units sold", f.number(units)],
            ["Revenue", f.moneyCompact(revenue)],
            ["Gross margin", f.moneyCompact(marginV)],
            ["Margin", f.percent0(revenue ? marginV / revenue : 0)],
          ] as const
        ).map(([k, v]) => (
          <div key={k}>
            <p className="text-[12px] text-muted-foreground">{k}</p>
            <p className="num text-[18px] font-semibold">{v}</p>
          </div>
        ))}
      </div>
      {units === 0 ? (
        <p className="py-10 text-center text-[13px] text-muted-foreground">No sales in the last 60 days.</p>
      ) : (
        <div className="h-[220px]">
          <SalesMarginChart points={points} />
        </div>
      )}
      <div className="mt-2 flex gap-4 text-[12px] text-muted-foreground">
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-neutral-line" /> Cost
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-success-line" /> Gross margin
        </span>
      </div>
    </Card>
  )
}

// ── Recent stock activity ──────────────────────────────────────────────────────────────────────────────────
function LedgerCard({ sku }: { sku: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const ix = ix_(db, now)
  const bal = ledgerBalances(db)
  const rows = (ix.ledgerBySku.get(sku) ?? []).slice().sort((a, b) => b.at - a.at).slice(0, 12)
  return (
    <Card
      title="Recent stock activity"
      description="The latest ledger entries for this SKU, every warehouse"
      flush
      actions={
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/stock-ledger?ledger_q=${sku}`}>
            Full ledger <ArrowRight className="rtl:-scale-x-100" />
          </Link>
        </Button>
      }
    >
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-[13px]">
          <thead>
            <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
              <th className="px-[var(--card-p)] py-2 text-start font-medium">When</th>
              <th className="px-3 py-2 text-start font-medium">Movement</th>
              <th className="px-3 py-2 text-start font-medium">Warehouse</th>
              <th className="px-3 py-2 text-end font-medium">Qty</th>
              <th className="px-3 py-2 text-end font-medium">Balance</th>
              <th className="px-[var(--card-p)] py-2 text-start font-medium">Reference</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => (
              <tr key={e.id} className="border-b last:border-0">
                <td className="num px-[var(--card-p)] py-2 whitespace-nowrap text-muted-foreground">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span tabIndex={0}>{f.when(e.at, now)}</span>
                    </TooltipTrigger>
                    <TooltipContent>{f.dateTime(e.at)}</TooltipContent>
                  </Tooltip>
                </td>
                <td className="px-3 py-2">
                  <MovementType entry={e} />
                </td>
                <td className="px-3 py-2">
                  <EntityLink type="warehouse" id={e.warehouse} className="font-normal text-foreground">
                    {ix.warehouse.get(e.warehouse)?.short}
                  </EntityLink>
                </td>
                <td className="px-3 py-2 text-end">
                  <SignedQty qty={e.qty} />
                </td>
                <td className="num px-3 py-2 text-end">{f.number(bal.get(e.id) ?? 0)}</td>
                <td className="px-[var(--card-p)] py-2">{e.ref.type === "opening" ? <span className="text-muted-foreground">{e.ref.id}</span> : <EntityLink type={e.ref.type} id={e.ref.id} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="py-8 text-center text-[13px] text-muted-foreground">No ledger entries yet. Receive a purchase order to bring this SKU into stock.</p>}
      </div>
    </Card>
  )
}

// ── Barcode & QR ───────────────────────────────────────────────────────────────────────────────────────────
function BarcodeCard({ sku }: { sku: string }) {
  const db = useDb()
  const f = useFormat()
  const p = db.products.find((x) => x.sku === sku)!
  const href = typeof window !== "undefined" ? `${window.location.origin}${entityHref("product", sku)}` : entityHref("product", sku)
  const qr = useQrDataUrl(href, 176)
  const box = useRef<HTMLDivElement>(null)
  return (
    <Card
      title="Barcode & QR"
      description="EAN-13 for scanners, QR opens this page"
      actions={
        <Button variant="outline" size="sm" onClick={() => printLabel({ svg: box.current?.querySelector("svg") ?? null, qr, name: p.name, sku: p.sku, price: f.money(p.price) })}>
          <Printer /> Print label
        </Button>
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border bg-white p-3">
        <div ref={box} className="min-w-0 flex-1">
          <Ean13 value={p.barcode} className="w-full max-w-[220px]" height={56} />
        </div>
        {qr ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={qr} alt={`QR code linking to ${p.sku}`} width={88} height={88} className="size-[88px]" />
        ) : (
          <span className="size-[88px] rounded bg-surface-sunken" aria-hidden />
        )}
      </div>
      <p className="num mt-2 text-[12px] text-muted-foreground">EAN-13 {p.barcode}</p>
    </Card>
  )
}

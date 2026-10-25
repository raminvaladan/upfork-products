"use client"

import Link from "next/link"
import { useMemo, useRef, useState } from "react"
import { ArrowRight, Download, Factory, FileInput, FileSpreadsheet, PackageCheck, Pencil, Plus, Search, Tags, Timer, TrendingUp, Upload } from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { ActivityCard, RecordActions, neighbours } from "@/components/system/detail"
import { KpiRow, KpiTile } from "@/components/system/kpi"
import { Meter } from "@/components/system/charts"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { UserAvatar } from "@/components/shell/user-menu"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { canonical } from "@/lib/domain/ids"
import { ix_ } from "@/lib/data/selectors/ops"
import { poOrdered, poReceived, poValue, productStock } from "@/lib/data/selectors/metrics"
import { documentStatus, supplierDocuments, supplierLeadTimes, supplierScore } from "@/lib/data/selectors/network"
import type { Product, Supplier } from "@/lib/domain/types"
import { applySupplierPrices } from "@/lib/api-network"
import { cn } from "@/lib/utils"
import { LeadTimeChart } from "./charts"
import { ContactsCard, DocumentsCard, HealthBadge, NotesCard } from "./shared"

export function SupplierDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const s = db.suppliers.find((x) => x.id === id)
  const canWrite = useCan("Clients & suppliers", "write")
  const canPo = useCan("Purchase orders", "create")
  useCrumbs([{ label: "Suppliers", href: "/suppliers" }, { label: s?.name ?? id }])
  const ids = useMemo(() => db.suppliers.map((x) => x.id), [db.suppliers])
  const [prev, next] = neighbours(ids, id)

  if (!s)
    return (
      <Page>
        <EmptyState
          icon={Factory}
          title={`Supplier ${id} doesn't exist`}
          description="It may have been added in another browser, or the link has a typo."
          action={
            <Button asChild>
              <Link href={`/suppliers?suppliers_q=${encodeURIComponent(raw)}`}>
                <Search /> Search suppliers
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const score = supplierScore(db, s, now)
  const docs = supplierDocuments(s, now)
  const lapsing = docs.filter((d) => documentStatus(d, now) === "expired" || documentStatus(d, now) === "expiring")

  return (
    <Page>
      <PageHeader
        id={s.id}
        title={
          <span className="flex items-center gap-3">
            <UserAvatar name={s.name} hue={s.hue} size={36} className="rounded-[11px]" />
            {s.name}
          </span>
        }
        badge={<HealthBadge band={score.band} score={score.score} size="md" />}
        meta={
          <>
            <span>{s.category}</span>
            <MetaSep />
            <span>
              {s.city}, {s.state}
            </span>
            <MetaSep />
            <span>{s.terms}</span>
            <MetaSep />
            <span>Supplier since {f.date(s.createdAt)}</span>
          </>
        }
        actions={
          <RecordActions type="supplier" id={s.id} label={s.name} prev={prev} next={next}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button asChild={canPo} disabled={!canPo}>
                    {canPo ? (
                      <Link href={`/purchase-orders/new?supplier=${s.id}`}>
                        <Plus /> New purchase order
                      </Link>
                    ) : (
                      <>
                        <Plus /> New purchase order
                      </>
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              {!canPo && <TooltipContent>Your role can&apos;t create purchase orders</TooltipContent>}
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <span>
                  <Button variant="outline" size="icon" asChild={canWrite} disabled={!canWrite} aria-label="Edit supplier">
                    {canWrite ? (
                      <Link href={`/suppliers/${s.id}/edit`}>
                        <Pencil />
                      </Link>
                    ) : (
                      <Pencil />
                    )}
                  </Button>
                </span>
              </TooltipTrigger>
              <TooltipContent>{canWrite ? "Edit supplier" : "Your role can't edit suppliers"}</TooltipContent>
            </Tooltip>
          </RecordActions>
        }
      />

      {lapsing.length > 0 && (
        <InlineAlert tone={lapsing.some((d) => documentStatus(d, now) === "expired") ? "critical" : "warning"} title={`${lapsing.map((d) => d.name).join(" and ")} ${lapsing.length === 1 ? "needs" : "need"} renewing`}>
          {lapsing.map((d) => `${d.name} ${documentStatus(d, now) === "expired" ? "expired" : "expires"} ${f.date(d.expiresAt!)}`).join(" · ")}. Ask {s.contact.name} for an updated copy before the next delivery.
        </InlineAlert>
      )}

      <KpiRow>
        <KpiTile label="On-time delivery" value={score.onTimeRate} format={(v) => f.percent(v)} icon={Timer} tone={score.onTimeRate >= 0.9 ? "success" : "warning"} footnote={<span className="num">{supplierLeadTimes(db, s, now).length} received POs</span>} definition="POs whose first receipt was by the expected date (+2 h grace) ÷ received POs." />
        <KpiTile label="Fill rate" value={score.fillRate} format={(v) => f.percent(v)} icon={PackageCheck} tone={score.fillRate >= 0.98 ? "success" : "warning"} definition="Received quantity ÷ ordered quantity on received POs." />
        <KpiTile label="Lead time" value={score.leadDays} format={(v) => f.number1(v)} unit="days" icon={TrendingUp} tone={score.leadDays > s.leadTimeDays + 0.5 ? "warning" : "default"} footnote={<span className="num">{s.leadTimeDays} days promised</span>} definition="Mean days from PO created to its first receipt, over received POs (same-day rush orders included)." />
        <KpiTile
          label="Price variance"
          value={score.variance}
          format={(v) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${f.percent(Math.abs(v))}`}
          icon={Tags}
          tone={score.variance > 0.015 ? "warning" : score.variance < 0 ? "success" : "default"}
          footnote={<span>vs catalog, 90 days · sample data</span>}
          definition="Invoiced unit cost vs the catalog price list over the last 90 days. Positive = we paid more than the list. Sample data in this demo."
        />
      </KpiRow>

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <LeadTimeCard supplier={s} />
          <PurchaseOrdersCard supplier={s} />
          <CatalogCard supplier={s} canWrite={canWrite} />
          <NotesCard entity={s.id} seedAuthor="USR-07" />
        </div>
        <aside className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <ScorecardCard supplier={s} />
          <ContactsCard contacts={[s.contact]} title="Contact" />
          <Card title="Terms">
            <Facts
              rows={[
                ["Payment", s.terms],
                ["Promised lead time", <span key="l" className="num">{s.leadTimeDays} days</span>],
                ["Products supplied", <span key="p" className="num">{score.products}</span>],
                ["Spend to date", <span key="s" className="num">{f.money0(score.spend)}</span>],
                ["Open POs", <span key="o" className="num">{score.open} · {f.money0(score.openValue)}</span>],
              ]}
            />
          </Card>
          <DocumentsCard docs={docs} storageKey={s.id} />
        </aside>
      </div>

      <ActivityCard type="supplier" id={s.id} />
    </Page>
  )
}

function LeadTimeCard({ supplier }: { supplier: Supplier }) {
  const db = useDb()
  const now = useNow(60_000)
  const data = useMemo(() => supplierLeadTimes(db, supplier, now), [db, supplier, now])
  return (
    <Card title="Lead time trend" description="Days from order to first receipt, per received PO">
      {data.length < 2 ? (
        <EmptyState icon={TrendingUp} title="Not enough receipts yet" description="The trend draws once two purchase orders from this supplier have been received." className="py-8" />
      ) : (
        <>
          <div className="h-[220px]">
            <LeadTimeChart data={data} promised={supplier.leadTimeDays} />
          </div>
          <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted-foreground" aria-label="Chart legend">
            <li className="flex items-center gap-1.5">
              <span className="h-0.5 w-4 rounded-full bg-info-line" /> Standard POs <span className="num text-foreground">{data.filter((d) => !d.rush).length}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-full border-[1.5px] border-planned-line" /> Rush, same-day courier <span className="num text-foreground">{data.filter((d) => d.rush).length}</span>
            </li>
            <li className="flex items-center gap-1.5">
              <span className="w-4 border-t border-dashed border-foreground/50" /> Promised lead time
            </li>
          </ul>
        </>
      )}
    </Card>
  )
}

function PurchaseOrdersCard({ supplier }: { supplier: Supplier }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const pos = useMemo(() => (ix_(db, now).posBySupplier.get(supplier.id) ?? []).slice().sort((a, b) => b.createdAt - a.createdAt), [db, now, supplier.id])
  const shown = pos.slice(0, 12)
  return (
    <Card
      title="Purchase orders"
      description={`${pos.length} PO${pos.length === 1 ? "" : "s"} · newest first`}
      flush
      actions={
        pos.length > 0 ? (
          <Button variant="ghost" size="sm" asChild>
            <Link href={`/purchase-orders?purchase-orders_q=${encodeURIComponent(supplier.name)}`}>
              All POs <ArrowRight className="rtl:-scale-x-100" />
            </Link>
          </Button>
        ) : undefined
      }
    >
      {shown.length === 0 ? (
        <div className="border-t px-[var(--card-p)] py-8 text-center">
          <FileInput className="mx-auto size-5 text-faint-foreground" />
          <p className="mt-2 font-medium">No purchase orders yet</p>
          <p className="mx-auto mt-1 max-w-[44ch] text-[13px] text-muted-foreground">Raise a PO to restock one of this supplier&apos;s products. Receipts build the scorecard.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-[13px]">
            <thead>
              <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                <th className="px-[var(--card-p)] py-2 text-start font-medium">PO</th>
                <th className="px-3 py-2 text-start font-medium">Status</th>
                <th className="px-3 py-2 text-start font-medium">Warehouse</th>
                <th className="px-3 py-2 text-start font-medium">Expected</th>
                <th className="px-3 py-2 text-end font-medium">Received</th>
                <th className="px-[var(--card-p)] py-2 text-end font-medium">Value</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((p) => {
                const got = poReceived(p)
                const ord = poOrdered(p)
                const late = p.receipts[0] && p.receipts[0].at > p.expectedAt + 2 * 3_600_000
                return (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-accent/60" style={{ height: "calc(var(--row-h) - 6px)" }}>
                    <td className="px-[var(--card-p)]">
                      <EntityLink type="po" id={p.id} className={cn(p.status === "cancelled" && "line-through")} />
                    </td>
                    <td className="px-3">
                      <StatusBadge vocab="po" status={p.status} />
                    </td>
                    <td className="px-3">
                      <EntityLink type="warehouse" id={p.warehouse}>
                        {db.warehouses.find((w) => w.code === p.warehouse)?.short ?? p.warehouse}
                      </EntityLink>
                    </td>
                    <td className="num px-3 whitespace-nowrap">
                      {f.date(p.expectedAt, false)}
                      {late && <span className="ms-1.5 text-[11.5px] text-warning-fg">late</span>}
                    </td>
                    <td className={cn("num px-3 text-end", p.receipts.length && got < ord && "text-warning-fg")}>{p.receipts.length ? `${f.number(got)} / ${f.number(ord)}` : <span className="text-faint-foreground">—</span>}</td>
                    <td className="num px-[var(--card-p)] text-end font-medium">{f.money0(poValue(p))}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}

function CatalogCard({ supplier, canWrite }: { supplier: Supplier; canWrite: boolean }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const [importing, setImporting] = useState(false)
  const products = useMemo(() => db.products.filter((p) => p.supplier === supplier.id).sort((a, b) => a.name.localeCompare(b.name)), [db.products, supplier.id])
  return (
    <Card
      title="Products & price list"
      description={`${products.length} SKU${products.length === 1 ? "" : "s"} supplied · unit costs drive inventory value`}
      flush
      actions={
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <Button variant="outline" size="sm" onClick={() => setImporting(true)} disabled={!canWrite || !products.length}>
                <Upload /> Import CSV
              </Button>
            </span>
          </TooltipTrigger>
          {!canWrite && <TooltipContent>Your role can&apos;t change price lists</TooltipContent>}
        </Tooltip>
      }
    >
      {products.length === 0 ? (
        <div className="border-t px-[var(--card-p)] py-8 text-center">
          <Tags className="mx-auto size-5 text-faint-foreground" />
          <p className="mt-2 font-medium">No products from this supplier yet</p>
          <p className="mx-auto mt-1 max-w-[44ch] text-[13px] text-muted-foreground">Set this supplier on a product to list it here with its price.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-[13px]">
            <thead>
              <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                <th className="px-[var(--card-p)] py-2 text-start font-medium">Product</th>
                <th className="px-3 py-2 text-start font-medium">Stock</th>
                <th className="px-3 py-2 text-end font-medium">Available</th>
                <th className="px-3 py-2 text-end font-medium">Reorder qty</th>
                <th className="px-3 py-2 text-end font-medium">Unit cost</th>
                <th className="px-[var(--card-p)] py-2 text-end font-medium">Margin</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => {
                const st = productStock(db, p.sku, now)
                return (
                  <tr key={p.sku} className="border-b last:border-0">
                    <td className="px-[var(--card-p)] py-2">
                      <div className="flex items-center gap-2.5">
                        <ProductGlyph icon={p.icon} category={p.category} size={30} />
                        <div className="min-w-0">
                          <EntityLink type="product" id={p.sku} className="block max-w-[220px] truncate font-medium text-foreground">
                            {p.name}
                          </EntityLink>
                          <span className="num text-[11.5px] text-muted-foreground">{p.sku}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-3">
                      <StatusBadge vocab="stock" status={st.health} />
                    </td>
                    <td className="num px-3 text-end">{f.number(st.available)}</td>
                    <td className="num px-3 text-end text-muted-foreground">{f.number(p.reorderQty)}</td>
                    <td className="num px-3 text-end font-medium">{f.money(p.cost)}</td>
                    <td className="num px-[var(--card-p)] text-end text-muted-foreground">{f.percent0((p.price - p.cost) / p.price)}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <ImportPricesDialog supplier={supplier} products={products} open={importing} onOpenChange={setImporting} />
    </Card>
  )
}

interface ParsedRow {
  line: number
  sku: string
  product: Product | null
  cost: number | null
  status: "updated" | "unchanged" | "unknown" | "invalid"
}

function parsePriceCsv(text: string, products: Product[]): ParsedRow[] {
  const bySku = new Map(products.map((p) => [p.sku.toUpperCase(), p]))
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  if (!lines.length) return []
  const head = lines[0].toLowerCase().split(/[,;\t]/).map((h) => h.trim().replace(/"/g, ""))
  const hasHeader = head.includes("sku")
  const skuI = hasHeader ? head.indexOf("sku") : 0
  const costI = hasHeader ? Math.max(head.findIndex((h) => h === "unit_cost" || h === "cost" || h === "unit cost" || h === "price"), 1) : 1
  return lines.slice(hasHeader ? 1 : 0).map((l, i) => {
    const cells = l.split(/[,;\t]/).map((c) => c.trim().replace(/^"|"$/g, ""))
    const sku = (cells[skuI] ?? "").toUpperCase()
    const product = bySku.get(sku) ?? null
    const raw = (cells[costI] ?? "").replace(/[^\d.,-]/g, "").replace(",", ".")
    const cost = raw && Number.isFinite(Number(raw)) && Number(raw) > 0 ? Math.round(Number(raw) * 100) / 100 : null
    const status: ParsedRow["status"] = !product ? "unknown" : cost === null ? "invalid" : Math.abs(cost - product.cost) < 0.005 ? "unchanged" : "updated"
    return { line: i + (hasHeader ? 2 : 1), sku: sku || "—", product, cost, status }
  })
}

const ROW_STATUS: Record<ParsedRow["status"], { label: string; cls: string }> = {
  updated: { label: "New cost", cls: "bg-info-bg text-info-fg" },
  unchanged: { label: "Unchanged", cls: "bg-neutral-bg text-neutral-fg" },
  unknown: { label: "Not this supplier's SKU", cls: "bg-warning-bg text-warning-fg" },
  invalid: { label: "Cost missing", cls: "bg-critical-bg text-critical-fg" },
}

function ImportPricesDialog({ supplier, products, open, onOpenChange }: { supplier: Supplier; products: Product[]; open: boolean; onOpenChange: (o: boolean) => void }) {
  const f = useFormat()
  const [text, setText] = useState("")
  const [fileName, setFileName] = useState<string | null>(null)
  const [dragging, setDragging] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const rows = useMemo(() => parsePriceCsv(text, products), [text, products])
  const updates = rows.filter((r) => r.status === "updated")
  const counts = { updated: updates.length, unchanged: rows.filter((r) => r.status === "unchanged").length, issues: rows.filter((r) => r.status === "unknown" || r.status === "invalid").length }
  const reset = () => {
    setText("")
    setFileName(null)
  }
  const read = (file: File) => {
    if (!/\.(csv|txt)$/i.test(file.name)) {
      toast.error("That isn't a CSV file", { description: "Export the price list as .csv and try again." })
      return
    }
    file.text().then((t) => {
      setText(t)
      setFileName(file.name)
    })
  }
  const template = () => {
    const csv = ["sku,name,unit_cost", ...products.map((p) => `${p.sku},"${p.name.replace(/"/g, '""')}",${p.cost.toFixed(2)}`)].join("\n")
    const a = document.createElement("a")
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }))
    a.download = `price-list-${supplier.id}.csv`
    a.click()
    URL.revokeObjectURL(a.href)
    toast.success("Template downloaded", { description: `price-list-${supplier.id}.csv · ${products.length} SKUs with today's costs` })
  }
  return (
    <Dialog open={open} onOpenChange={(o) => (!o && reset(), onOpenChange(o))}>
      <DialogContent className="sm:max-w-[640px]">
        <DialogHeader>
          <DialogTitle>Import {supplier.name}&apos;s price list</DialogTitle>
          <DialogDescription>A CSV with a sku and a unit_cost column. Only this supplier&apos;s SKUs are updated; you can undo right after.</DialogDescription>
        </DialogHeader>
        {!text ? (
          <div className="space-y-3">
            <div
              onDragOver={(e) => (e.preventDefault(), setDragging(true))}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault()
                setDragging(false)
                const file = e.dataTransfer.files?.[0]
                if (file) read(file)
              }}
              className={cn("flex flex-col items-center gap-2 rounded-[14px] border-2 border-dashed px-6 py-8 text-center transition-colors", dragging ? "border-signal-ink bg-[color-mix(in_oklch,var(--signal)_8%,transparent)]" : "border-border-strong")}
            >
              <FileSpreadsheet className="size-6 text-muted-foreground" />
              <p className="font-medium">Drop a CSV here</p>
              <p className="text-[12.5px] text-muted-foreground">or</p>
              <input ref={input} type="file" accept=".csv,text/csv" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => e.target.files?.[0] && read(e.target.files[0])} />
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="outline" size="sm" onClick={() => input.current?.click()}>
                  <Upload /> Choose file
                </Button>
                <Button variant="ghost" size="sm" onClick={template}>
                  <Download /> Download template
                </Button>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="price-paste">Or paste rows</Label>
              <Textarea id="price-paste" placeholder={`sku,unit_cost\n${products[0]?.sku ?? "ELC-1001"},${products[0] ? (products[0].cost * 1.03).toFixed(2) : "64.50"}`} className="num min-h-24 text-[12.5px]" onBlur={(e) => e.target.value.trim() && setText(e.target.value)} />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
              <span className="num rounded-full bg-info-bg px-2 py-0.5 font-medium text-info-fg">{counts.updated} new costs</span>
              <span className="num rounded-full bg-neutral-bg px-2 py-0.5 text-neutral-fg">{counts.unchanged} unchanged</span>
              {counts.issues > 0 && <span className="num rounded-full bg-warning-bg px-2 py-0.5 text-warning-fg">{counts.issues} skipped</span>}
              <span className="ms-auto truncate text-muted-foreground">{fileName ?? "Pasted rows"}</span>
              <Button variant="ghost" size="sm" onClick={reset}>
                Start over
              </Button>
            </div>
            <div className="max-h-[320px] overflow-auto rounded-[12px] border">
              <table className="w-full min-w-[520px] text-[12.5px]">
                <thead className="sticky top-0 bg-surface-sunken">
                  <tr className="text-muted-foreground">
                    <th className="px-3 py-2 text-start font-medium">Line</th>
                    <th className="px-3 py-2 text-start font-medium">SKU</th>
                    <th className="px-3 py-2 text-end font-medium">Now</th>
                    <th className="px-3 py-2 text-end font-medium">New</th>
                    <th className="px-3 py-2 text-end font-medium">Change</th>
                    <th className="px-3 py-2 text-start font-medium">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const change = r.product && r.cost !== null ? (r.cost - r.product.cost) / r.product.cost : null
                    return (
                      <tr key={r.line} className="border-t">
                        <td className="num px-3 py-1.5 text-faint-foreground">{r.line}</td>
                        <td className="px-3 py-1.5">
                          <span className="num">{r.sku}</span>
                          {r.product && <span className="block max-w-[180px] truncate text-[11.5px] text-muted-foreground">{r.product.name}</span>}
                        </td>
                        <td className="num px-3 py-1.5 text-end text-muted-foreground">{r.product ? f.money(r.product.cost) : "—"}</td>
                        <td className="num px-3 py-1.5 text-end">{r.cost !== null ? f.money(r.cost) : "—"}</td>
                        <td className={cn("num px-3 py-1.5 text-end", change !== null && change > 0 ? "text-warning-fg" : change !== null && change < 0 ? "text-success-fg" : "text-faint-foreground")}>{change !== null && r.status === "updated" ? `${change > 0 ? "+" : "−"}${f.percent(Math.abs(change))}` : "—"}</td>
                        <td className="px-3 py-1.5">
                          <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11.5px] font-medium", ROW_STATUS[r.status].cls)}>{ROW_STATUS[r.status].label}</span>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {rows.length === 0 && <p className="text-[13px] text-muted-foreground">No rows found. Check that the file has a sku and a unit_cost column.</p>}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            disabled={!updates.length}
            onClick={() => {
              applySupplierPrices(
                supplier,
                updates.map((r) => ({ product: r.product!, cost: r.cost! })),
              )
              reset()
              onOpenChange(false)
            }}
          >
            <Upload /> Apply {updates.length || ""} new cost{updates.length === 1 ? "" : "s"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ScorecardCard({ supplier }: { supplier: Supplier }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const sc = supplierScore(db, supplier, now)
  const rows = [
    { label: "On-time delivery", weight: "40 %", value: Math.max(0, Math.min(1, (sc.onTimeRate - 0.7) / 0.3)), hint: `${f.percent(sc.onTimeRate)} of received POs on time` },
    { label: "Fill rate", weight: "30 %", value: Math.max(0, Math.min(1, (sc.fillRate - 0.9) / 0.1)), hint: `${f.percent(sc.fillRate)} of ordered units received` },
    { label: "Lead time", weight: "20 %", value: Math.max(0, Math.min(1, 1 - (sc.leadDays - supplier.leadTimeDays) / Math.max(1, supplier.leadTimeDays))), hint: `${f.number1(sc.leadDays)} days vs ${supplier.leadTimeDays} promised` },
    { label: "Price variance", weight: "10 %", value: Math.max(0, Math.min(1, 1 - Math.max(0, sc.variance) / 0.04)), hint: `${sc.variance > 0 ? "+" : sc.variance < 0 ? "−" : ""}${f.percent(Math.abs(sc.variance))} vs the price list (sample)` },
  ]
  return (
    <Card title="Scorecard" description="Weighted from the receipts on file">
      <div className="flex items-center gap-3">
        <p className={cn("num text-[40px] leading-none font-semibold tracking-[-0.03em]", sc.band === "healthy" ? "text-success-fg" : sc.band === "watch" ? "text-warning-fg" : "text-critical-fg")}>{sc.score}</p>
        <div>
          <HealthBadge band={sc.band} size="md" />
          <p className="mt-1 text-[12px] text-muted-foreground">out of 100</p>
        </div>
      </div>
      <ul className="mt-4 space-y-3">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="mb-1 flex items-baseline justify-between gap-2 text-[12.5px]">
              <span className="font-medium">
                {r.label} <span className="font-normal text-faint-foreground">· {r.weight}</span>
              </span>
              <span className="num text-muted-foreground">{Math.round(r.value * 100)}</span>
            </div>
            <Meter value={r.value} invert thresholds={[0.8, 0.6]} size="sm" label={r.label} />
            <p className="mt-1 text-[12px] text-muted-foreground">{r.hint}</p>
          </li>
        ))}
      </ul>
    </Card>
  )
}

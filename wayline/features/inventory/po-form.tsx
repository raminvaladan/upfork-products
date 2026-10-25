"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowRight, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { createPo, me, now as simNow } from "@/lib/api"
import { CARRIERS } from "@/lib/data/seed/catalog"
import { DAY, HOUR, dayStart, zoned } from "@/lib/data/time"
import type { WarehouseCode } from "@/lib/domain/types"
import { parseLinesParam, SkuPicker } from "./shared"

interface Line {
  key: string
  sku: string
  qty: string
  cost: string
}
interface Draft {
  supplier: string
  warehouse: string
  expected: string
  carrier: string
  notes: string
  lines: Line[]
}

let lineSeq = 0
const lineKey = () => `l${++lineSeq}`

/** yyyy-mm-dd in the network's time zone (for <input type="date">). */
function dateInput(ms: number, tz: string) {
  const z = zoned(ms, tz)
  return `${z.year}-${String(z.month).padStart(2, "0")}-${String(z.day).padStart(2, "0")}`
}

export function PoForm() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Purchase orders", href: "/purchase-orders" }, { label: "New purchase order" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const params = useSearchParams()
  const canCreate = useCan("Purchase orders", "create")
  const product = useMemo(() => new Map(db.products.map((p) => [p.sku, p])), [db.products])

  // ?lines=SKU:WH:QTY,… may span several suppliers and warehouses: one PO per supplier × warehouse.
  const groups = useMemo(() => {
    const parsed = parseLinesParam(params.get("lines")).filter((l) => product.has(l.sku))
    const m = new Map<string, { supplier: string; warehouse: string; lines: typeof parsed }>()
    for (const l of parsed) {
      const supplier = product.get(l.sku)!.supplier
      const wh = db.warehouses.some((w) => w.code === l.wh) ? l.wh : db.warehouses[0].code
      const k = `${supplier}|${wh}`
      const g = m.get(k) ?? { supplier, warehouse: wh, lines: [] }
      g.lines.push({ ...l, wh })
      m.set(k, g)
    }
    return [...m.values()]
  }, [params, product, db.warehouses])
  const first = groups[0]
  const fromParams = !!first

  const initial = useMemo<Draft>(() => {
    const supplier = first?.supplier ?? params.get("supplier") ?? ""
    const lead = db.suppliers.find((s) => s.id === supplier)?.leadTimeDays ?? 5
    return {
      supplier,
      warehouse: first?.warehouse ?? params.get("wh") ?? "",
      expected: dateInput(simNow() + lead * DAY, db.tz),
      carrier: CARRIERS[0],
      notes: "",
      lines: first ? first.lines.map((l) => ({ key: lineKey(), sku: l.sku, qty: String(l.qty || product.get(l.sku)!.reorderQty), cost: String(product.get(l.sku)!.cost) })) : [{ key: lineKey(), sku: "", qty: "", cost: "" }],
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [first])

  const [d, setD] = useState<Draft>(initial)
  useEffect(() => setD(initial), [initial])
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const dirty = JSON.stringify(d) !== JSON.stringify(initial)
  const draft = useDraft("po:new", d, dirty && !submitting && !fromParams)
  const [restorable, setRestorable] = useState<Draft | null>(null)
  useEffect(() => {
    if (fromParams) return
    const saved = draft.load()
    if (saved && saved.lines?.some((l) => l.sku)) setRestorable(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const setLine = (key: string, patch: Partial<Line>) => setD((x) => ({ ...x, lines: x.lines.map((l) => (l.key === key ? { ...l, ...patch } : l)) }))
  const supplier = db.suppliers.find((s) => s.id === d.supplier)
  const wh = db.warehouses.find((w) => w.code === d.warehouse)
  const expectedAt = d.expected ? dayStart(new Date(`${d.expected}T12:00:00Z`).getTime(), db.tz) + 10 * HOUR : NaN
  const today = dayStart(now, db.tz)

  const lineState = d.lines.map((l) => {
    const qty = Number(l.qty)
    const cost = Number(l.cost)
    const p = product.get(l.sku)
    const dup = l.sku && d.lines.filter((x) => x.sku === l.sku).length > 1
    return {
      l,
      p,
      qty,
      cost,
      total: (qty > 0 ? qty : 0) * (cost > 0 ? cost : 0),
      err: {
        sku: !l.sku ? "Choose a product." : dup ? "This product is on another line — combine them." : p && supplier && p.supplier !== supplier.id ? `${supplier.name} doesn't supply this product.` : undefined,
        qty: !(qty > 0) || !Number.isInteger(qty) ? "Whole units above 0." : undefined,
        cost: !(cost > 0) ? "Unit cost above 0." : undefined,
      },
    }
  })
  const err = {
    supplier: !supplier ? "Choose the supplier." : undefined,
    warehouse: !wh ? "Choose where it's delivered." : undefined,
    expected: !d.expected || !Number.isFinite(expectedAt) ? "Pick the expected delivery date." : expectedAt < today ? "The expected date is in the past." : undefined,
  }
  const filled = lineState.filter((x) => x.l.sku)
  const errors = [
    ...(err.supplier ? [{ section: "supplier", message: err.supplier }] : []),
    ...(err.warehouse ? [{ section: "delivery", message: err.warehouse }] : []),
    ...(err.expected ? [{ section: "delivery", message: err.expected }] : []),
    ...lineState.flatMap((x, i) => Object.values(x.err).filter(Boolean).map((m) => ({ section: "lines", message: `Line ${i + 1}: ${m}` }))),
  ]
  const units = filled.reduce((a, x) => a + (x.qty > 0 ? x.qty : 0), 0)
  const value = lineState.reduce((a, x) => a + x.total, 0)

  const submit = async (status: "confirmed" | "draft") => {
    setSubmitted(true)
    if (!canCreate) {
      toast.error("Your role can't create purchase orders", { description: "Ask a buyer or an admin." })
      return
    }
    if (errors.length) return
    setSubmitting(true)
    try {
      const id = await createPo({
        supplier: d.supplier,
        warehouse: d.warehouse as WarehouseCode,
        createdAt: simNow(),
        expectedAt,
        status,
        lines: lineState.map((x) => ({ sku: x.l.sku, qty: x.qty, unitCost: Math.round(x.cost * 100) / 100 })),
        receipts: [],
        carrier: d.carrier,
        createdBy: me(),
        notes: d.notes.trim(),
        invoiced: false,
      })
      draft.clear()
      router.push(`/purchase-orders/${id}`)
    } catch {
      setSubmitting(false)
    }
  }

  const sections: FormSection[] = [
    {
      id: "supplier",
      title: "Supplier",
      description: "Who we're buying from",
      complete: !err.supplier,
      children: (
        <Field id="po-sup" label="Supplier" required error={submitted ? err.supplier : undefined} description={supplier ? `${supplier.category} · ${supplier.terms} · quoted lead time ${supplier.leadTimeDays} days · contact ${supplier.contact.name}` : undefined}>
          <Select
            value={d.supplier}
            onValueChange={(v) => {
              const lead = db.suppliers.find((s) => s.id === v)?.leadTimeDays ?? 5
              setD((x) => ({ ...x, supplier: v, expected: dateInput(simNow() + lead * DAY, db.tz), lines: x.lines.filter((l) => !l.sku || product.get(l.sku)?.supplier === v).length ? x.lines.filter((l) => !l.sku || product.get(l.sku)?.supplier === v) : [{ key: lineKey(), sku: "", qty: "", cost: "" }] }))
            }}
          >
            <SelectTrigger id="po-sup" className="w-full" aria-invalid={(submitted && !!err.supplier) || undefined}>
              <SelectValue placeholder="Choose a supplier" />
            </SelectTrigger>
            <SelectContent>
              {db.suppliers.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      ),
    },
    {
      id: "delivery",
      title: "Delivery",
      description: "Where and when it arrives",
      complete: !err.warehouse && !err.expected,
      children: (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="po-wh" label="Ship to" required error={submitted ? err.warehouse : undefined}>
            <Select value={d.warehouse} onValueChange={(v) => set("warehouse", v)}>
              <SelectTrigger id="po-wh" className="w-full" aria-invalid={(submitted && !!err.warehouse) || undefined}>
                <SelectValue placeholder="Choose a warehouse" />
              </SelectTrigger>
              <SelectContent>
                {db.warehouses.map((w) => (
                  <SelectItem key={w.code} value={w.code}>
                    {w.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field id="po-exp" label="Expected" required error={submitted ? err.expected : undefined} description={supplier ? `Lead time puts it ${f.day(simNow() + supplier.leadTimeDays * DAY, now)}` : undefined}>
            <Input id="po-exp" type="date" className="num" value={d.expected} min={dateInput(now, db.tz)} onChange={(e) => set("expected", e.target.value)} aria-invalid={(submitted && !!err.expected) || undefined} />
          </Field>
          <Field id="po-car" label="Carrier">
            <Select value={d.carrier} onValueChange={(v) => set("carrier", v)}>
              <SelectTrigger id="po-car" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CARRIERS.map((c) => (
                  <SelectItem key={c} value={c}>
                    {c}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      ),
    },
    {
      id: "lines",
      title: "Lines",
      description: supplier ? `Products ${supplier.name} supplies. The picker shows available stock in each warehouse.` : "Choose a supplier to see the products it supplies.",
      complete: filled.length > 0 && lineState.every((x) => !x.err.sku && !x.err.qty && !x.err.cost),
      children: (
        <>
          <ul className="space-y-3">
            {lineState.map((x, i) => (
              <li key={x.l.key} className="rounded-[12px] border p-3">
                <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_110px_120px_auto] md:items-start">
                  <Field id={`sku-${x.l.key}`} label={`Line ${i + 1}`} error={submitted ? x.err.sku : undefined}>
                    <SkuPicker
                      id={`sku-${x.l.key}`}
                      value={x.l.sku}
                      onChange={(sku) => setLine(x.l.key, { sku, cost: String(product.get(sku)?.cost ?? ""), qty: x.l.qty || String(Math.max(1, Math.round((product.get(sku)?.reorderQty ?? 4) / 4))) })}
                      warehouse={d.warehouse || undefined}
                      exclude={d.lines.filter((l) => l.key !== x.l.key).map((l) => l.sku)}
                      filter={supplier ? (sku) => product.get(sku)?.supplier === supplier.id : undefined}
                      invalid={submitted && !!x.err.sku}
                    />
                  </Field>
                  <Field id={`qty-${x.l.key}`} label={x.p ? `Qty (${x.p.unit})` : "Qty"} error={submitted ? x.err.qty : undefined}>
                    <Input id={`qty-${x.l.key}`} inputMode="numeric" className="num" value={x.l.qty} onChange={(e) => setLine(x.l.key, { qty: e.target.value.replace(/[^\d]/g, "") })} aria-invalid={(submitted && !!x.err.qty) || undefined} />
                  </Field>
                  <Field id={`cost-${x.l.key}`} label="Unit cost" error={submitted ? x.err.cost : undefined}>
                    <Input id={`cost-${x.l.key}`} inputMode="decimal" className="num" value={x.l.cost} onChange={(e) => setLine(x.l.key, { cost: e.target.value })} aria-invalid={(submitted && !!x.err.cost) || undefined} />
                  </Field>
                  <div className="flex items-end justify-between gap-2 md:flex-col md:items-end md:pt-6">
                    <span className="num text-[13px] font-medium">{f.money(x.total)}</span>
                    <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove line ${i + 1}`} disabled={d.lines.length === 1} onClick={() => set("lines", d.lines.filter((l) => l.key !== x.l.key))}>
                      <Trash2 />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Button type="button" variant="outline" size="sm" onClick={() => set("lines", [...d.lines, { key: lineKey(), sku: "", qty: "", cost: "" }])} disabled={!supplier}>
            <Plus /> Add line
          </Button>
        </>
      ),
    },
    {
      id: "notes",
      title: "Notes",
      description: "Printed on the PO the supplier receives",
      complete: true,
      children: <Textarea value={d.notes} onChange={(e) => set("notes", e.target.value)} rows={3} placeholder="e.g. Deliver to dock 3 before noon; palletise by SKU" aria-label="Notes for the supplier" />,
    },
  ]

  return (
    <Page>
      <PageHeader title="New purchase order" description="Order stock from one supplier into one warehouse. Confirming sends it to the supplier; drafts stay internal." />
      {groups.length > 1 && (
        <InlineAlert tone="info" title={`These suggestions need ${groups.length} purchase orders`}>
          A purchase order covers one supplier and one warehouse. This one is for {db.suppliers.find((s) => s.id === first.supplier)?.name} → {db.warehouses.find((w) => w.code === first.warehouse)?.name}. The others:
          <ul className="mt-1.5 flex flex-wrap gap-2">
            {groups.slice(1).map((g) => (
              <li key={`${g.supplier}|${g.warehouse}`}>
                <Link
                  href={`/purchase-orders/new?lines=${g.lines.map((l) => `${l.sku}:${l.wh}:${l.qty}`).join(",")}`}
                  target="_blank"
                  className="inline-flex h-7 items-center gap-1 rounded-full border bg-surface px-2.5 text-[12px] font-medium text-signal-ink hover:border-border-strong"
                >
                  {db.suppliers.find((s) => s.id === g.supplier)?.name} → {db.warehouses.find((w) => w.code === g.warehouse)?.short} · {g.lines.length} line{g.lines.length === 1 ? "" : "s"}
                  <ArrowRight className="size-3 rtl:-scale-x-100" />
                </Link>
              </li>
            ))}
          </ul>
        </InlineAlert>
      )}
      {!canCreate && <InlineAlert tone="warning" title="Your role can't create purchase orders">You can prepare one, but saving is disabled. Ask a buyer or an admin.</InlineAlert>}
      {restorable && (
        <InlineAlert
          tone="info"
          title="You have an unsaved purchase order draft"
          action={
            <div className="flex gap-1.5">
              <Button size="sm" variant="outline" onClick={() => (setD(restorable), setRestorable(null))}>
                Restore
              </Button>
              <Button size="sm" variant="ghost" onClick={() => (draft.clear(), setRestorable(null))}>
                Discard
              </Button>
            </div>
          }
        >
          {restorable.lines.filter((l) => l.sku).length} lines for {db.suppliers.find((s) => s.id === restorable.supplier)?.name ?? "a supplier"}.
        </InlineAlert>
      )}
      <FormPage
        sections={sections}
        errors={submitted ? errors : []}
        readiness={[
          { ok: !err.supplier, label: "Supplier chosen", hint: supplier?.name ?? "Who we're buying from" },
          { ok: !err.warehouse && !err.expected, label: "Delivery planned", hint: wh && Number.isFinite(expectedAt) ? `${wh.short} · ${f.day(expectedAt, now)}` : "Warehouse and date" },
          { ok: filled.length > 0 && lineState.every((x) => !x.err.sku && !x.err.qty && !x.err.cost), label: "Lines complete", hint: `${filled.length} line${filled.length === 1 ? "" : "s"} · ${f.number(units)} units` },
        ]}
        submitLabel="Confirm and send"
        onSubmit={() => submit("confirmed")}
        submitting={submitting}
        draftSavedAt={draft.savedAt}
        secondary={
          <>
            <Button variant="outline" className="w-full" disabled={submitting} onClick={() => submit("draft")}>
              Save as draft
            </Button>
            <Button variant="ghost" className="w-full" asChild>
              <Link href="/purchase-orders">Cancel</Link>
            </Button>
          </>
        }
        summary={
          <div className="space-y-3">
            <div>
              <p className="font-semibold">{supplier?.name ?? "No supplier yet"}</p>
              <p className="text-[12.5px] text-muted-foreground">{wh ? `Ship to ${wh.name}` : "Ship-to not chosen"}</p>
            </div>
            {filled.length > 0 && (
              <ul className="space-y-1.5">
                {filled.map((x) => (
                  <li key={x.l.key} className="flex items-center gap-2 text-[12.5px]">
                    {x.p && <ProductGlyph icon={x.p.icon} category={x.p.category} size={24} />}
                    <span className="min-w-0 flex-1 truncate">{x.p?.name}</span>
                    <span className="num text-muted-foreground">×{x.qty > 0 ? f.number(x.qty) : "—"}</span>
                  </li>
                ))}
              </ul>
            )}
            <dl className="space-y-1 border-t pt-2 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Units</dt>
                <dd className="num">{f.number(units)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Expected</dt>
                <dd className="num">{Number.isFinite(expectedAt) ? f.day(expectedAt, now) : "—"}</dd>
              </div>
              <div className="flex justify-between font-semibold">
                <dt>Total</dt>
                <dd className="num">{f.money(value)}</dd>
              </div>
            </dl>
          </div>
        }
      />
    </Page>
  )
}

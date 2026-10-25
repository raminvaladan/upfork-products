"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useState } from "react"
import { ArrowLeft, ArrowRight, Dices, Plus, Search, Trash2, X } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { nextId, now } from "@/lib/api"
import { saveProduct } from "@/lib/api-inventory"
import { canonical } from "@/lib/domain/ids"
import type { Category, Product } from "@/lib/domain/types"
import { CATEGORIES, PRODUCT_CATALOG } from "@/lib/data/seed/catalog"
import { cn } from "@/lib/utils"
import { toast } from "sonner"
import { Ean13 } from "./barcode"

const UNITS = ["each", "pack", "pair", "set", "case", "bag", "bottle", "box", "kg"]
const KG_PER_LB = 0.45359237

interface Draft {
  name: string
  category: Category
  icon: string
  unit: string
  description: string
  cost: string
  price: string
  supplier: string
  reorderPoint: string
  reorderQty: string
  unitsPerPallet: string
  weight: string
  variants: Array<{ id: string; label: string }>
  barcode: string
  tags: string[]
}

/** EAN-13 check digit for the first 12 digits. */
export function eanCheck(d12: string) {
  const sum = d12.split("").reduce((a, c, k) => a + Number(c) * (k % 2 ? 3 : 1), 0)
  return (10 - (sum % 10)) % 10
}
export const validEan13 = (s: string) => /^\d{13}$/.test(s) && eanCheck(s.slice(0, 12)) === Number(s[12])

function newBarcode(taken: Set<string>) {
  for (;;) {
    const d12 = `0869${String(Math.floor(Math.random() * 1e8)).padStart(8, "0")}`
    const code = d12 + eanCheck(d12)
    if (!taken.has(code)) return code
  }
}

const num = (s: string) => (s.trim() === "" ? NaN : Number(s))

export function ProductForm({ sku: rawSku }: { sku?: string }) {
  const db = useDb()
  const f = useFormat()
  const router = useRouter()
  const editing = rawSku ? db.products.find((p) => p.sku === canonical(rawSku)) : undefined
  const isNew = !rawSku
  const canCreate = useCan("Products", "create")
  const canWrite = useCan("Products", "write")
  const allowed = isNew ? canCreate : canWrite
  const wUnit = f.settings.weightUnit
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Products", href: "/products" }, ...(editing ? [{ label: editing.sku, href: `/products/${editing.sku}` }, { label: "Edit" }] : [{ label: "New product" }])])

  const initial = useMemo<Draft>(() => {
    if (editing) {
      const levels = db.stock.filter((s) => s.sku === editing.sku)
      return {
        name: editing.name,
        category: editing.category,
        icon: editing.icon,
        unit: editing.unit,
        description: editing.description,
        cost: String(editing.cost),
        price: String(editing.price),
        supplier: editing.supplier,
        reorderPoint: String(levels.reduce((a, s) => a + s.reorderPoint, 0)),
        reorderQty: String(levels.reduce((a, s) => a + s.reorderQty, 0)),
        unitsPerPallet: String(editing.unitsPerPallet),
        weight: String(Math.round((wUnit === "lb" ? editing.weightKg / KG_PER_LB : editing.weightKg) * 100) / 100),
        variants: editing.variants,
        barcode: editing.barcode,
        tags: editing.tags,
      }
    }
    const cat: Category = "Electronics"
    return { name: "", category: cat, icon: PRODUCT_CATALOG[cat].rows[0][1], unit: "each", description: "", cost: "", price: "", supplier: PRODUCT_CATALOG[cat].suppliers[0], reorderPoint: "40", reorderQty: "120", unitsPerPallet: "", weight: "", variants: [], barcode: "", tags: [] }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.sku])

  const [d, setD] = useState<Draft>(initial)
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<Set<string>>(new Set())
  const [submitting, setSubmitting] = useState(false)
  const [guided, setGuided] = useState(false)
  const [step, setStep] = useState(0)
  const [tagInput, setTagInput] = useState("")
  const dirty = JSON.stringify(d) !== JSON.stringify(initial)
  const draft = useDraft(`product:${editing?.sku ?? "new"}`, d, dirty && !submitting)
  const [restorable, setRestorable] = useState<Draft | null>(null)
  useEffect(() => {
    const saved = draft.load()
    if (saved && JSON.stringify(saved) !== JSON.stringify(initial)) setRestorable(saved)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  const touch = (k: string) => setTouched((t) => (t.has(k) ? t : new Set(t).add(k)))
  const prefix = PRODUCT_CATALOG[d.category].prefix
  const sku = editing?.sku ?? nextId(`${prefix}-`, db.products.map((p) => p.sku), 1001)
  const takenBarcodes = useMemo(() => new Set(db.products.filter((p) => p.sku !== editing?.sku).map((p) => p.barcode)), [db.products, editing?.sku])
  const icons = useMemo(() => [...new Set([...PRODUCT_CATALOG[d.category].rows.map((r) => r[1]), d.icon])], [d.category, d.icon])

  // ── Validation ──
  const cost = num(d.cost)
  const price = num(d.price)
  const rop = num(d.reorderPoint)
  const rq = num(d.reorderQty)
  const upp = num(d.unitsPerPallet)
  const weight = num(d.weight)
  const err: Record<string, string | undefined> = {
    name: d.name.trim().length < 3 ? "Give the product a name of at least 3 characters." : undefined,
    cost: !(cost > 0) ? "Enter the unit cost you pay the supplier." : undefined,
    price: !(price > 0) ? "Enter the selling price." : undefined,
    supplier: !d.supplier ? "Choose who supplies it." : undefined,
    reorderPoint: !(rop >= 0) || !Number.isInteger(rop) ? "Use a whole number of units (0 or more)." : undefined,
    reorderQty: !(rq > 0) || !Number.isInteger(rq) ? "Use a whole number of units above 0." : undefined,
    unitsPerPallet: !(upp > 0) || !Number.isInteger(upp) ? "How many units fit on one pallet?" : undefined,
    weight: !(weight > 0) ? `Enter the weight of one ${d.unit} in ${wUnit}.` : undefined,
    barcode: !d.barcode ? "Add the EAN-13 barcode or generate one." : !validEan13(d.barcode) ? "An EAN-13 has 13 digits and a valid check digit." : takenBarcodes.has(d.barcode) ? `${db.products.find((p) => p.barcode === d.barcode)?.sku} already uses this barcode.` : undefined,
    variants: d.variants.some((v) => !v.label.trim()) ? "Name every variant or remove the empty ones." : new Set(d.variants.map((v) => v.label.trim().toLowerCase())).size !== d.variants.length ? "Variant names must be different." : undefined,
  }
  const show = (k: string) => (submitted || touched.has(k) ? err[k] : undefined)
  const sectionOf: Record<string, string> = { name: "basics", cost: "pricing", price: "pricing", supplier: "inventory", reorderPoint: "inventory", reorderQty: "inventory", unitsPerPallet: "inventory", weight: "inventory", barcode: "identifiers", variants: "variants" }
  const errors = Object.entries(err)
    .filter(([, v]) => v)
    .map(([k, v]) => ({ section: sectionOf[k], message: v! }))
  const marginPct = price > 0 && cost > 0 ? (price - cost) / price : null

  const readiness = [
    { ok: !err.name, label: "Named and categorised", hint: `${d.category} · SKU ${sku}` },
    { ok: !err.cost && !err.price, label: "Priced", hint: marginPct !== null ? `${f.percent0(marginPct)} gross margin` : "Cost and selling price" },
    { ok: !err.supplier && !err.reorderPoint && !err.reorderQty && !err.unitsPerPallet && !err.weight, label: "Inventory rules set", hint: "Supplier, reorder point and quantity, pallet and weight" },
    { ok: !err.barcode, label: "Scannable", hint: "A unique, valid EAN-13 barcode" },
    { ok: !err.variants, label: "Variants named", hint: d.variants.length ? `${d.variants.length} variants` : "Optional — none added" },
  ]

  const submit = async () => {
    setSubmitted(true)
    if (!allowed) {
      toast.error(`Your role can't ${isNew ? "create" : "edit"} products`, { description: "Ask an admin for access." })
      return
    }
    if (errors.length) return
    setSubmitting(true)
    const product: Product = {
      sku,
      name: d.name.trim(),
      category: d.category,
      icon: d.icon,
      unit: d.unit,
      cost: Math.round(cost * 100) / 100,
      price: Math.round(price * 100) / 100,
      weightKg: Math.round((wUnit === "lb" ? weight * KG_PER_LB : weight) * 1000) / 1000,
      unitsPerPallet: upp,
      barcode: d.barcode,
      supplier: d.supplier,
      reorderPoint: editing ? editing.reorderPoint : rop,
      reorderQty: editing ? editing.reorderQty : rq,
      tags: d.tags,
      variants: d.variants.map((v) => ({ id: v.id || `${sku}-${v.label.trim().replace(/^Size\s+/i, "").slice(0, 3).toUpperCase()}`, label: v.label.trim() })),
      createdAt: editing?.createdAt ?? now(),
      description: d.description.trim() || `${d.name.trim()} — ${d.category.toLowerCase()} stocked across the network. Sold by the ${d.unit}.`,
    }
    const diff = editing
      ? (
          [
            ["Name", editing.name, product.name],
            ["Price", f.money(editing.price), f.money(product.price)],
            ["Unit cost", f.money(editing.cost), f.money(product.cost)],
            ["Supplier", db.suppliers.find((s) => s.id === editing.supplier)?.name ?? "", db.suppliers.find((s) => s.id === product.supplier)?.name ?? ""],
            ["Barcode", editing.barcode, product.barcode],
          ] as Array<[string, string, string]>
        )
          .filter(([, a, b]) => a !== b)
          .map(([field, from, to]) => ({ field, from, to }))
      : undefined
    try {
      await saveProduct(product, isNew, diff)
      draft.clear()
      router.push(`/products/${sku}`)
    } catch {
      setSubmitting(false)
    }
  }

  if (rawSku && !editing)
    return (
      <Page>
        <EmptyState icon={Search} title={`Product ${canonical(rawSku)} doesn't exist`} description="There's nothing to edit. Search the catalogue by name, SKU or barcode." action={<Button asChild><Link href="/products"><Search /> Products</Link></Button>} />
      </Page>
    )

  const sections: FormSection[] = [
    {
      id: "basics",
      title: "Basics",
      description: "What it is and how it's sold",
      complete: !err.name,
      children: (
        <>
          <Field id="p-name" label="Name" required error={show("name")}>
            <Input id="p-name" value={d.name} onChange={(e) => set("name", e.target.value)} onBlur={() => touch("name")} placeholder="e.g. Insulated Lunch Box" aria-invalid={!!show("name") || undefined} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="p-cat" label="Category" required description={isNew ? `SKUs in this category start with ${prefix}-` : "The SKU keeps its prefix"}>
              <Select
                value={d.category}
                onValueChange={(v) => {
                  const c = v as Category
                  setD((x) => ({ ...x, category: c, icon: PRODUCT_CATALOG[c].rows[0][1], supplier: PRODUCT_CATALOG[c].suppliers.includes(x.supplier) ? x.supplier : PRODUCT_CATALOG[c].suppliers[0] }))
                }}
                disabled={!isNew}
              >
                <SelectTrigger id="p-cat" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="p-unit" label="Sold by the" required>
              <Select value={d.unit} onValueChange={(v) => set("unit", v)}>
                <SelectTrigger id="p-unit" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {UNITS.map((u) => (
                    <SelectItem key={u} value={u}>
                      {u}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          <Field id="p-icon" label="Image" description="Each product gets a studio tile with its own glyph, tinted by category.">
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Product image">
              {icons.map((ic) => (
                <button key={ic} type="button" role="radio" aria-checked={d.icon === ic} aria-label={ic.replace(/-/g, " ")} onClick={() => set("icon", ic)} className={cn("rounded-[12px] border-2 p-0.5 transition-colors", d.icon === ic ? "border-signal-ink" : "border-transparent hover:border-border-strong")}>
                  <ProductGlyph icon={ic} category={d.category} size={44} />
                </button>
              ))}
            </div>
          </Field>
          <Field id="p-desc" label="Description" description="Shown on the product page and picking lists. Leave empty for a standard line.">
            <Textarea id="p-desc" value={d.description} onChange={(e) => set("description", e.target.value)} rows={3} />
          </Field>
        </>
      ),
    },
    {
      id: "pricing",
      title: "Pricing",
      description: "What we pay and what we charge, per unit",
      complete: !err.cost && !err.price,
      children: (
        <div className="grid gap-4 sm:grid-cols-3">
          <Field id="p-cost" label={`Unit cost (${f.settings.currency})`} required error={show("cost")}>
            <Input id="p-cost" inputMode="decimal" className="num" value={d.cost} onChange={(e) => set("cost", e.target.value)} onBlur={() => touch("cost")} placeholder="0.00" aria-invalid={!!show("cost") || undefined} />
          </Field>
          <Field id="p-price" label={`Price (${f.settings.currency})`} required error={show("price")} description={price > 0 && cost > 0 && price < cost ? "Below cost: every sale loses money." : undefined}>
            <Input id="p-price" inputMode="decimal" className="num" value={d.price} onChange={(e) => set("price", e.target.value)} onBlur={() => touch("price")} placeholder="0.00" aria-invalid={!!show("price") || undefined} />
          </Field>
          <div className="space-y-1.5">
            <p className="text-[13px] font-medium">Gross margin</p>
            <p className={cn("num flex h-9 items-center text-[15px] font-semibold", marginPct !== null && marginPct < 0 ? "text-critical-fg" : "")}>{marginPct !== null ? `${f.money(price - cost)} · ${f.percent0(marginPct)}` : "—"}</p>
          </div>
        </div>
      ),
    },
    {
      id: "inventory",
      title: "Inventory rules",
      description: "Who supplies it, when to reorder, and how it's stored",
      complete: !err.supplier && !err.reorderPoint && !err.reorderQty && !err.unitsPerPallet && !err.weight,
      children: (
        <>
          <Field id="p-sup" label="Supplier" required error={show("supplier")} description={db.suppliers.find((s) => s.id === d.supplier) ? `Quoted lead time ${db.suppliers.find((s) => s.id === d.supplier)!.leadTimeDays} days` : undefined}>
            <Select value={d.supplier} onValueChange={(v) => set("supplier", v)}>
              <SelectTrigger id="p-sup" className="w-full">
                <SelectValue placeholder="Choose a supplier" />
              </SelectTrigger>
              <SelectContent>
                {db.suppliers.map((s) => (
                  <SelectItem key={s.id} value={s.id}>
                    {s.name} <span className="text-muted-foreground">· {s.category}</span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="p-rop" label="Reorder point (network)" required error={show("reorderPoint")} description={isNew ? "Split evenly across the 4 warehouses." : "Σ of the warehouses' reorder points, which planners tune per warehouse."}>
              <Input id="p-rop" inputMode="numeric" className="num" value={d.reorderPoint} onChange={(e) => set("reorderPoint", e.target.value)} onBlur={() => touch("reorderPoint")} disabled={!isNew} aria-invalid={!!show("reorderPoint") || undefined} />
            </Field>
            <Field id="p-rq" label="Reorder quantity (network)" required error={show("reorderQty")} description={isNew ? "What a purchase order brings in, split across warehouses." : "Σ of the warehouses' order quantities."}>
              <Input id="p-rq" inputMode="numeric" className="num" value={d.reorderQty} onChange={(e) => set("reorderQty", e.target.value)} onBlur={() => touch("reorderQty")} disabled={!isNew} aria-invalid={!!show("reorderQty") || undefined} />
            </Field>
            <Field id="p-upp" label="Units per pallet" required error={show("unitsPerPallet")} description="Drives pallet positions and warehouse utilisation.">
              <Input id="p-upp" inputMode="numeric" className="num" value={d.unitsPerPallet} onChange={(e) => set("unitsPerPallet", e.target.value)} onBlur={() => touch("unitsPerPallet")} aria-invalid={!!show("unitsPerPallet") || undefined} />
            </Field>
            <Field id="p-wt" label={`Weight per ${d.unit} (${wUnit})`} required error={show("weight")}>
              <Input id="p-wt" inputMode="decimal" className="num" value={d.weight} onChange={(e) => set("weight", e.target.value)} onBlur={() => touch("weight")} aria-invalid={!!show("weight") || undefined} />
            </Field>
          </div>
        </>
      ),
    },
    {
      id: "variants",
      title: "Variants",
      description: "Sizes or colours stocked under this SKU",
      complete: !err.variants,
      children: (
        <>
          {d.variants.length === 0 ? (
            <p className="rounded-[10px] bg-surface-sunken px-3 py-2.5 text-[13px] text-muted-foreground">One version only. Add variants for sizes or colours picked from the same bin.</p>
          ) : (
            <ul className="space-y-2">
              {d.variants.map((v, i) => (
                <li key={i} className="flex items-center gap-2">
                  <Input
                    value={v.label}
                    onChange={(e) => set("variants", d.variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)))}
                    onBlur={() => touch("variants")}
                    placeholder={d.category === "Apparel" ? "e.g. Size M" : "e.g. Graphite"}
                    aria-label={`Variant ${i + 1}`}
                  />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Remove variant ${i + 1}`} onClick={() => set("variants", d.variants.filter((_, j) => j !== i))}>
                    <Trash2 />
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {show("variants") && <p className="text-[12px] font-medium text-critical-fg">{show("variants")}</p>}
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => set("variants", [...d.variants, { id: "", label: "" }])}>
              <Plus /> Add variant
            </Button>
            {d.variants.length === 0 && d.category === "Apparel" && (
              <Button type="button" variant="ghost" size="sm" onClick={() => set("variants", ["S", "M", "L", "XL"].map((s) => ({ id: "", label: `Size ${s}` })))}>
                Add sizes S–XL
              </Button>
            )}
          </div>
        </>
      ),
    },
    {
      id: "identifiers",
      title: "Identifiers",
      description: "How scanners and people find it",
      complete: !err.barcode,
      children: (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="p-sku" label="SKU" description={isNew ? "Assigned from the category when you save." : "SKUs never change."}>
              <Input id="p-sku" value={sku} readOnly className="num bg-surface-sunken" />
            </Field>
            <Field id="p-ean" label="Barcode (EAN-13)" required error={show("barcode")}>
              <div className="flex gap-2">
                <Input id="p-ean" inputMode="numeric" maxLength={13} className="num" value={d.barcode} onChange={(e) => set("barcode", e.target.value.replace(/\D/g, ""))} onBlur={() => touch("barcode")} placeholder="13 digits" aria-invalid={!!show("barcode") || undefined} />
                <Button type="button" variant="outline" onClick={() => set("barcode", newBarcode(takenBarcodes))} aria-label="Generate a barcode">
                  <Dices /> Generate
                </Button>
              </div>
            </Field>
          </div>
          <Field id="p-tags" label="Tags" description="Press Enter to add. Tags drive saved views and reports.">
            <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-[10px] border border-input px-2 py-1.5">
              {d.tags.map((t) => (
                <span key={t} className="inline-flex h-6 items-center gap-1 rounded-full bg-accent ps-2 pe-1 text-[12px]">
                  {t}
                  <button type="button" aria-label={`Remove tag ${t}`} onClick={() => set("tags", d.tags.filter((x) => x !== t))} className="rounded-full p-0.5 hover:bg-background">
                    <X className="size-3" />
                  </button>
                </span>
              ))}
              <input
                id="p-tags"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.key === "Enter" || e.key === ",") && tagInput.trim()) {
                    e.preventDefault()
                    const t = tagInput.trim().toLowerCase()
                    if (!d.tags.includes(t)) set("tags", [...d.tags, t])
                    setTagInput("")
                  } else if (e.key === "Backspace" && !tagInput && d.tags.length) set("tags", d.tags.slice(0, -1))
                }}
                className="min-w-24 flex-1 bg-transparent text-[13px] outline-none"
                placeholder={d.tags.length ? "" : "e.g. fragile, seasonal"}
              />
            </div>
          </Field>
        </>
      ),
    },
  ]

  const guidedSections: FormSection[] = guided
    ? [
        {
          ...sections[step],
          title: `${sections[step].title} · step ${step + 1} of ${sections.length}`,
          children: (
            <>
              {sections[step].children}
              <div className="flex items-center justify-between border-t pt-4">
                <Button type="button" variant="ghost" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
                  <ArrowLeft className="rtl:-scale-x-100" /> Back
                </Button>
                {step < sections.length - 1 ? (
                  <Button type="button" onClick={() => setStep((s) => s + 1)}>
                    Next: {sections[step + 1].title} <ArrowRight className="rtl:-scale-x-100" />
                  </Button>
                ) : (
                  <Button type="button" onClick={submit} disabled={submitting}>
                    {isNew ? "Create product" : "Save changes"}
                  </Button>
                )}
              </div>
            </>
          ),
        },
      ]
    : sections

  const supplierName = db.suppliers.find((s) => s.id === d.supplier)?.name
  return (
    <Page>
      <PageHeader
        title={isNew ? "New product" : `Edit ${editing!.name}`}
        id={editing?.sku}
        description={isNew ? "Add a SKU to the catalogue. It starts with zero stock in every warehouse; receive a purchase order to bring it in." : "Changes apply everywhere the product appears."}
        actions={
          <div className="flex items-center gap-2 rounded-[10px] border bg-surface px-3 py-1.5">
            <Switch id="guided" checked={guided} onCheckedChange={(v) => (setGuided(v), setStep(0))} />
            <Label htmlFor="guided" className="text-[13px]">
              Guided mode
            </Label>
          </div>
        }
      />
      {!allowed && <InlineAlert tone="warning" title={`Your role can't ${isNew ? "create" : "edit"} products`}>You can look around, but saving is disabled. Ask an admin for access.</InlineAlert>}
      {restorable && (
        <InlineAlert
          tone="info"
          title="You have an unsaved draft from earlier"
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
          {restorable.name ? `“${restorable.name}”` : "An untitled product"} — restore it to pick up where you left off.
        </InlineAlert>
      )}
      <FormPage
        sections={guidedSections}
        errors={submitted ? errors : []}
        readiness={readiness}
        submitLabel={isNew ? "Create product" : "Save changes"}
        onSubmit={submit}
        submitting={submitting}
        draftSavedAt={draft.savedAt}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={editing ? `/products/${editing.sku}` : "/products"}>Cancel</Link>
          </Button>
        }
        summary={
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <ProductGlyph icon={d.icon} category={d.category} size={52} />
              <div className="min-w-0">
                <p className="truncate font-semibold">{d.name.trim() || "Untitled product"}</p>
                <p className="num text-[12px] text-muted-foreground">
                  {sku} · {d.category}
                </p>
              </div>
            </div>
            <dl className="divide-y divide-dashed text-[13px]">
              {(
                [
                  ["Price", price > 0 ? f.money(price) : "—"],
                  ["Margin", marginPct !== null ? f.percent0(marginPct) : "—"],
                  ["Supplier", supplierName ?? "—"],
                  ["Reorder at", rop >= 0 ? `${f.number(rop)} ${d.unit}` : "—"],
                  ["Variants", d.variants.length ? String(d.variants.length) : "None"],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="flex justify-between gap-3 py-1.5">
                  <dt className="text-muted-foreground">{k}</dt>
                  <dd className="num truncate text-end">{v}</dd>
                </div>
              ))}
            </dl>
            {validEan13(d.barcode) && (
              <div className="rounded-[10px] border bg-white p-2">
                <Ean13 value={d.barcode} height={40} className="w-full" />
              </div>
            )}
          </div>
        }
      />
    </Page>
  )
}

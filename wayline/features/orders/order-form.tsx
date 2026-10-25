"use client"

import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"
import { z } from "zod"
import { Minus, Plus, Trash2 } from "lucide-react"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { ProductGlyph } from "@/components/system/product-glyph"
import { TimeSelect } from "@/components/system/time-select"
import { RouteMap } from "@/components/map/route-map"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { ix_, orderStatus } from "@/lib/data/selectors/ops"
import { stockRow } from "@/lib/data/selectors/metrics"
import { stockKey } from "@/lib/data/indexes"
import { SITE_BY_ID, WAREHOUSE_BY_CODE, WAREHOUSE_SITES, type WarehouseCode } from "@/lib/data/network"
import { pairPath, tollEstimate, useGeometry } from "@/lib/map/use-geometry"
import { createOrder, write, activity, now as apiNow } from "@/lib/api"
import { canonical } from "@/lib/domain/ids"
import { atLocal, dayStart, localMinutes, DAY, HOUR, MINUTE } from "@/lib/data/time"
import { SERVICE_LABEL } from "./orders-view"
import type { Order, OrderLine, ServiceLevel } from "@/lib/domain/types"
import type { OrderStatus } from "@/lib/domain/status"
import { cn } from "@/lib/utils"

const SERVICE_FEE: Record<ServiceLevel, number> = { same_day: 85, next_day: 45, standard: 28, scheduled: 55 }

const schema = z.object({
  client: z.string().min(1, "Choose a client"),
  site: z.string().min(1, "Choose a delivery address"),
  windowFrom: z.number(),
  windowTo: z.number(),
  lines: z.array(z.object({ sku: z.string().min(1), qty: z.number().int().positive() })).min(1, "Add at least one product"),
})

interface FormState {
  client: string
  site: string
  warehouse: WarehouseCode
  service: ServiceLevel
  day: "today" | "tomorrow" | "later"
  from: string
  to: string
  lines: Array<{ sku: string; qty: number }>
  reference: string
  notes: string
  dangerous: boolean
  status: OrderStatus
}

export function OrderForm({ id: editId }: { id?: string }) {
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const params = useSearchParams()
  const geo = useGeometry()
  const ix = ix_(db, now)
  const existing = editId ? ix.order.get(canonical(editId)) : undefined
  const source = existing ?? (params.get("from") ? ix.order.get(canonical(params.get("from")!)) : undefined)
  useCrumbs([{ label: "Orders", href: "/orders" }, { label: existing ? `Edit ${existing.id}` : "New order" }])
  const today = dayStart(now, db.tz)
  const late = localMinutes(now, db.tz) > 15 * 60

  const initial: FormState = source
    ? {
        client: source.client,
        site: source.site,
        warehouse: source.warehouse,
        service: source.service,
        day: existing ? (source.windowFrom < today + DAY ? "today" : source.windowFrom < today + 2 * DAY ? "tomorrow" : "later") : "tomorrow",
        from: hhmm(localMinutes(source.windowFrom, db.tz)),
        to: hhmm(localMinutes(source.windowTo, db.tz)),
        lines: source.lines.map((l) => ({ sku: l.sku, qty: l.qty })),
        reference: existing ? source.reference : "",
        notes: source.notes,
        dangerous: false,
        status: existing ? existing.status : "confirmed",
      }
    : { client: "", site: "", warehouse: "WH-NY-K", service: "next_day", day: late ? "tomorrow" : "today", from: late ? "09:00" : hhmm(Math.ceil((localMinutes(now, db.tz) + 180) / 60) * 60), to: late ? "13:00" : hhmm(Math.ceil((localMinutes(now, db.tz) + 180) / 60) * 60 + 240), lines: [{ sku: "", qty: 1 }], reference: "", notes: "", dangerous: false, status: "confirmed" }
  const [form, setForm] = useState<FormState>(initial)
  const [touched, setTouched] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [saving, setSaving] = useState(false)
  const draft = useDraft(existing ? `order-${existing.id}` : "order-new", form, touched)
  useEffect(() => {
    if (existing || source) return
    const d = draft.load()
    if (d) setForm(d)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const set = (patch: Partial<FormState>) => {
    setTouched(true)
    setForm((s) => ({ ...s, ...patch }))
  }

  const client = ix.client.get(form.client)
  const site = SITE_BY_ID.get(form.site)
  const dayBase = form.day === "today" ? today : form.day === "tomorrow" ? today + DAY : today + 3 * DAY
  const ds = dayStart(dayBase + 12 * HOUR, db.tz)
  const toMin = (s: string) => Number(s.split(":")[0]) * 60 + Number(s.split(":")[1])
  const windowFrom = atLocal(ds, toMin(form.from), db.tz)
  const windowTo = atLocal(ds, toMin(form.to), db.tz)
  const lines: OrderLine[] = form.lines.filter((l) => l.sku).map((l) => ({ sku: l.sku, qty: l.qty, price: ix.product.get(l.sku)?.price ?? 0 }))
  const kg = lines.reduce((a, l) => a + l.qty * (ix.product.get(l.sku)?.weightKg ?? 0), 0)
  const path = site ? pairPath(geo, form.warehouse, site.id) : null
  const fee = path ? Math.round((SERVICE_FEE[form.service] + (path.meters / 1000) * 1.6 + kg * 0.06) * 100) / 100 : SERVICE_FEE[form.service]
  const goods = lines.reduce((a, l) => a + l.qty * l.price, 0)
  const tolls = path ? tollEstimate(path.roads) : 0

  const parsed = schema.safeParse({ client: form.client, site: form.site, windowFrom, windowTo, lines: form.lines.filter((l) => l.sku) })
  const errors: Array<{ section: string; message: string }> = []
  if (!parsed.success) for (const i of parsed.error.issues) errors.push({ section: i.path[0] === "lines" ? "goods" : i.path[0] === "site" ? "delivery" : "client", message: i.message })
  if (windowTo <= windowFrom) errors.push({ section: "delivery", message: "The window must end after it starts" })
  if (windowFrom < now - 10 * MINUTE && !existing) errors.push({ section: "delivery", message: "The window has already started — pick a later time" })
  if (form.service === "same_day" && form.day !== "today") errors.push({ section: "delivery", message: "Same-day orders deliver today" })
  if (form.dangerous && form.service === "same_day") errors.push({ section: "goods", message: "Dangerous goods can't ship same-day" })
  const short = lines.filter((l) => {
    const st = ix.stock.get(stockKey(l.sku, form.warehouse))
    return st && stockRow(db, st, now).available < l.qty
  })

  const readiness = [
    { ok: !!client, label: "Client chosen", hint: client ? `${client.name} · ${client.terms}` : "Pick who the order is for" },
    { ok: !!site, label: "Delivery address", hint: site ? `${site.street}, ${site.area}` : "One of the client's sites" },
    { ok: windowTo > windowFrom && windowFrom > now - 10 * MINUTE, label: "Window in the future", hint: `${f.day(windowFrom, now)} · ${f.window(windowFrom, windowTo)}` },
    { ok: lines.length > 0, label: "Goods added", hint: lines.length ? `${lines.length} line${lines.length > 1 ? "s" : ""} · ${f.weight(kg)}` : "At least one product" },
    { ok: short.length === 0 && lines.length > 0, label: "Stock available", hint: short.length ? `${short.length} line${short.length > 1 ? "s" : ""} short at ${WAREHOUSE_BY_CODE.get(form.warehouse)!.short}` : `Picked from ${WAREHOUSE_BY_CODE.get(form.warehouse)!.name}` },
  ]

  const submit = async () => {
    setSubmitted(true)
    if (errors.length) return
    setSaving(true)
    const packages: Order["packages"] = kg > 260 ? [{ kind: "pallet", count: Math.ceil(kg / 380), weightKg: Math.round(kg * 10) / 10 }] : kg < 1.2 ? [{ kind: "envelope", count: 1, weightKg: Math.round(kg * 10) / 10 }] : [{ kind: "carton", count: Math.max(1, Math.ceil(kg / 18)), weightKg: Math.round(kg * 10) / 10 }]
    if (existing) {
      await write([{ t: "order.update", at: apiNow(), id: existing.id, patch: { client: form.client, site: form.site, warehouse: form.warehouse, service: form.service, windowFrom, windowTo, lines, packages, fee, reference: form.reference, notes: form.notes } }, activity("orders", "updated", { type: "order", id: existing.id }, `Edited ${existing.id}`)], { success: `${existing.id} saved`, undo: true })
      draft.clear()
      router.push(`/orders/${existing.id}`)
      return
    }
    const id = await createOrder({ client: form.client, site: form.site, warehouse: form.warehouse, createdAt: apiNow(), windowFrom, windowTo, service: form.service, source: "manual", status: form.status, lines, packages, fee, reference: form.reference, notes: form.notes, cancel: null, hold: null, createdBy: "USR-01", confirmedAt: form.status === "confirmed" ? apiNow() : null })
    draft.clear()
    setSaving(false)
    router.push(`/orders/${id}`)
  }

  if (existing && ["completed", "cancelled", "in_fulfilment"].includes(orderStatus(db, existing, now)))
    return (
      <Page>
        <PageHeader title={`${existing.id} can't be edited`} description="Orders lock once they're in fulfilment, completed or cancelled. Duplicate it to start a new one." />
      </Page>
    )

  const sections: FormSection[] = [
    {
      id: "client",
      title: "Client",
      description: "Who the order is for. Contacts and billing come from the client record.",
      complete: !!client,
      children: (
        <>
          <Field id="client" label="Client" required error={submitted && !client ? "Choose a client" : undefined}>
            <Select value={form.client} onValueChange={(v) => set({ client: v, site: ix.client.get(v)?.sites[0] ?? "", warehouse: (SITE_BY_ID.get(ix.client.get(v)?.sites[0] ?? "")?.wh ?? form.warehouse) as WarehouseCode, service: ix.client.get(v)?.defaultService ?? form.service })}>
              <SelectTrigger id="client" className="w-full">
                <SelectValue placeholder="Choose a client" />
              </SelectTrigger>
              <SelectContent>
                {db.clients
                  .filter((c) => c.sites.length)
                  .map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name} <span className="num text-muted-foreground">{c.id}</span>
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </Field>
          {client && (
            <div className="grid gap-3 rounded-[12px] bg-surface-sunken p-3 text-[13px] sm:grid-cols-3">
              <div>
                <p className="text-[12px] text-muted-foreground">Contact</p>
                <p className="font-medium">{client.contacts[0].name}</p>
              </div>
              <div>
                <p className="text-[12px] text-muted-foreground">Phone</p>
                <p className="num">{client.contacts[0].phone}</p>
              </div>
              <div>
                <p className="text-[12px] text-muted-foreground">Terms</p>
                <p>{client.terms}</p>
              </div>
            </div>
          )}
          <Field id="ref" label="Client reference" description="Their PO or ticket number, printed on the label.">
            <Input id="ref" value={form.reference} onChange={(e) => set({ reference: e.target.value })} placeholder="e.g. their purchase order number" className="num" />
          </Field>
        </>
      ),
    },
    {
      id: "delivery",
      title: "Route & schedule",
      description: "Where it goes and when it's promised.",
      complete: !!site && windowTo > windowFrom,
      children: (
        <>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="site" label="Deliver to" required error={submitted && !site ? "Choose an address" : undefined}>
              <Select value={form.site} onValueChange={(v) => set({ site: v, warehouse: (SITE_BY_ID.get(v)?.wh ?? form.warehouse) as WarehouseCode })} disabled={!client}>
                <SelectTrigger id="site" className="w-full">
                  <SelectValue placeholder={client ? "Choose an address" : "Choose a client first"} />
                </SelectTrigger>
                <SelectContent>
                  {client?.sites.map((s) => (
                    <SelectItem key={s} value={s}>
                      {SITE_BY_ID.get(s)?.street} <span className="text-muted-foreground">· {SITE_BY_ID.get(s)?.area}</span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="wh" label="Ships from" description="Defaults to the warehouse that serves this address.">
              <Select value={form.warehouse} onValueChange={(v) => set({ warehouse: v as WarehouseCode })}>
                <SelectTrigger id="wh" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {WAREHOUSE_SITES.map((w) => (
                    <SelectItem key={w.code} value={w.code}>
                      {w.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>
          {site && path && (
            <RouteMap className="h-[200px] rounded-[12px] border" lines={[{ id: "p", coords: path.coords, color: "#0093eb", dashed: path.estimated }]} points={[{ id: "wh", lngLat: WAREHOUSE_BY_CODE.get(form.warehouse)!.lngLat, kind: "warehouse", label: WAREHOUSE_BY_CODE.get(form.warehouse)!.short }, { id: "s", lngLat: site.lngLat, kind: "pin", label: "B" }]} label="Pickup and delivery" />
          )}
          <div className="grid gap-4 sm:grid-cols-4">
            <Field id="service" label="Service" className="sm:col-span-1">
              <Select value={form.service} onValueChange={(v) => set({ service: v as ServiceLevel })}>
                <SelectTrigger id="service" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(Object.keys(SERVICE_LABEL) as ServiceLevel[]).map((s) => (
                    <SelectItem key={s} value={s}>
                      {SERVICE_LABEL[s]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field id="day" label="Day">
              <Select value={form.day} onValueChange={(v) => set({ day: v as FormState["day"] })}>
                <SelectTrigger id="day" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="tomorrow">Tomorrow</SelectItem>
                  <SelectItem value="later">In 3 days</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field id="from" label="From">
              <TimeSelect id="from" value={form.from} onChange={(v) => set({ from: v })} from={6 * 60} to={21 * 60 + 1} step={30} />
            </Field>
            <Field id="to" label="To" error={submitted && windowTo <= windowFrom ? "Ends before it starts" : undefined}>
              <TimeSelect id="to" value={form.to} onChange={(v) => set({ to: v })} from={6 * 60} to={21 * 60 + 1} step={30} />
            </Field>
          </div>
          <Field id="notes" label="Delivery instructions">
            <Textarea id="notes" value={form.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="Dock, gate code, who to ask for" />
          </Field>
        </>
      ),
    },
    {
      id: "goods",
      title: "Goods & packages",
      description: "Lines are picked from the warehouse above. Packages are worked out from weight.",
      complete: lines.length > 0,
      children: (
        <>
          <ul className="space-y-2">
            {form.lines.map((l, i) => {
              const p = ix.product.get(l.sku)
              const st = p ? ix.stock.get(stockKey(p.sku, form.warehouse)) : undefined
              const avail = st ? stockRow(db, st, now).available : 0
              return (
                <li key={i} className="flex flex-wrap items-center gap-2 rounded-[12px] border p-2">
                  {p ? <ProductGlyph icon={p.icon} category={p.category} size={36} /> : <span className="size-9 rounded-[10px] border border-dashed" />}
                  <div className="min-w-[200px] flex-1">
                    <Select value={l.sku} onValueChange={(v) => set({ lines: form.lines.map((x, j) => (j === i ? { ...x, sku: v } : x)) })}>
                      <SelectTrigger className="w-full" aria-label={`Product for line ${i + 1}`}>
                        <SelectValue placeholder="Choose a product" />
                      </SelectTrigger>
                      <SelectContent className="max-h-80">
                        {db.products.map((x) => (
                          <SelectItem key={x.sku} value={x.sku}>
                            {x.name} <span className="num text-muted-foreground">{x.sku}</span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {p && (
                      <p className={cn("num mt-1 text-[11.5px]", avail < l.qty ? "text-critical-fg" : "text-muted-foreground")}>
                        {f.number(Math.max(0, avail))} available at {WAREHOUSE_BY_CODE.get(form.warehouse)!.short} · {f.money(p.price)} / {p.unit}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center rounded-[10px] border">
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Decrease" onClick={() => set({ lines: form.lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, x.qty - 1) } : x)) })}>
                      <Minus />
                    </Button>
                    <Input value={l.qty} onChange={(e) => set({ lines: form.lines.map((x, j) => (j === i ? { ...x, qty: Math.max(1, Number(e.target.value.replace(/\D/g, "")) || 1) } : x)) })} className="num h-8 w-14 border-0 text-center shadow-none" aria-label={`Quantity for line ${i + 1}`} />
                    <Button type="button" variant="ghost" size="icon-sm" aria-label="Increase" onClick={() => set({ lines: form.lines.map((x, j) => (j === i ? { ...x, qty: x.qty + 1 } : x)) })}>
                      <Plus />
                    </Button>
                  </div>
                  <span className="num w-24 text-end text-[13px] font-medium">{p ? f.money(p.price * l.qty) : "—"}</span>
                  <Button type="button" variant="ghost" size="icon-sm" aria-label={`Remove line ${i + 1}`} onClick={() => set({ lines: form.lines.filter((_, j) => j !== i) })} disabled={form.lines.length === 1}>
                    <Trash2 />
                  </Button>
                </li>
              )
            })}
          </ul>
          <Button type="button" variant="outline" size="sm" onClick={() => set({ lines: [...form.lines, { sku: "", qty: 1 }] })}>
            <Plus /> Add line
          </Button>
          <label className="flex items-center justify-between rounded-[12px] border p-3 text-[13px]">
            <span>
              <span className="block font-medium">Dangerous goods</span>
              <span className="text-[12px] text-muted-foreground">Lithium batteries, aerosols, flammables. Needs a hazmat-permitted vehicle.</span>
            </span>
            <Switch checked={form.dangerous} onCheckedChange={(v) => set({ dangerous: v })} />
          </label>
        </>
      ),
    },
  ]
  if (!existing)
    sections.push({
      id: "status",
      title: "Status",
      description: "Confirmed orders reserve stock straight away.",
      complete: true,
      children: (
        <div className="grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Status after saving">
          {(
            [
              ["draft", "Draft", "Keep it to finish later"],
              ["pending_review", "Pending review", "Someone else confirms it"],
              ["confirmed", "Confirmed", "Reserve stock now"],
            ] as Array<[OrderStatus, string, string]>
          ).map(([v, label, hint]) => (
            <button key={v} type="button" role="radio" aria-checked={form.status === v} onClick={() => set({ status: v })} className={cn("rounded-[12px] border p-3 text-start", form.status === v && "border-signal-ink bg-accent")}>
              <span className="block text-[13px] font-semibold">{label}</span>
              <span className="text-[12px] text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
      ),
    })

  return (
    <Page>
      <PageHeader title={existing ? `Edit ${existing.id}` : source ? `Duplicate ${source.id}` : "New order"} description="A client's request to move goods. You can split it into shipments later." />
      <FormPage
        sections={sections}
        readiness={readiness}
        errors={submitted ? errors : []}
        submitLabel={existing ? "Save changes" : form.status === "draft" ? "Save draft" : "Create order"}
        onSubmit={submit}
        submitting={saving}
        draftSavedAt={draft.savedAt}
        secondary={
          <Button variant="ghost" className="w-full" onClick={() => router.back()}>
            Cancel
          </Button>
        }
        summary={
          <div className="space-y-3 text-[13px]">
            <div>
              <p className="font-semibold">{client?.name ?? "No client yet"}</p>
              <p className="text-muted-foreground">{site ? `${site.street}, ${site.area}` : "No address yet"}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <p className="text-[12px] text-muted-foreground">Window</p>
                <p className="num">{f.day(windowFrom, now)}</p>
                <p className="num">{f.window(windowFrom, windowTo)}</p>
              </div>
              <div>
                <p className="text-[12px] text-muted-foreground">Service</p>
                <p>{SERVICE_LABEL[form.service]}</p>
              </div>
              <div>
                <p className="text-[12px] text-muted-foreground">Distance</p>
                <p className="num">{path ? f.distance(path.meters) : "—"}</p>
              </div>
              <div>
                <p className="text-[12px] text-muted-foreground">Drive time</p>
                <p className="num">{path ? f.duration(path.seconds / 60) : "—"}</p>
              </div>
            </div>
            <div className="space-y-1 border-t pt-3">
              <Row k="Goods" v={f.money(goods)} />
              <Row k={`Delivery (${SERVICE_LABEL[form.service]})`} v={f.money(fee)} />
              {tolls > 0 && <Row k="Tolls (estimate)" v={f.money(tolls)} />}
              <div className="flex justify-between border-t pt-2 text-[15px] font-semibold">
                <span>Total</span>
                <span className="num">{f.money(goods + fee + tolls)}</span>
              </div>
            </div>
          </div>
        }
      />
    </Page>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{k}</span>
      <span className="num">{v}</span>
    </div>
  )
}

function hhmm(min: number) {
  const m = Math.max(0, Math.min(23 * 60 + 45, Math.round(min)))
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
}

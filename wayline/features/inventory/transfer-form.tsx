"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import { ArrowLeftRight, ArrowRight, Plus, Trash2 } from "lucide-react"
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
import { createTransfer, me, now as simNow } from "@/lib/api"
import { allStockRows } from "@/lib/data/selectors/metrics"
import { stockKey } from "@/lib/data/indexes"
import { useGeometry } from "@/lib/map/use-geometry"
import type { WarehouseCode } from "@/lib/domain/types"
import { lanePath } from "./lane"
import { SkuPicker } from "./shared"

interface Line {
  key: string
  sku: string
  qty: string
}
let seq = 0
const k = () => `t${++seq}`

export function TransferForm() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Transfers", href: "/stock-transfers" }, { label: "New transfer" }])
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const params = useSearchParams()
  const geo = useGeometry()
  const canCreate = useCan("Transfers", "create")
  const valid = (c: string | null) => (c && db.warehouses.some((w) => w.code === c.toUpperCase()) ? c.toUpperCase() : "")
  const presetSku = params.get("sku")?.toUpperCase() ?? ""
  const [from, setFrom] = useState(valid(params.get("from")))
  const [to, setTo] = useState(valid(params.get("to")))
  const [note, setNote] = useState("")
  const [lines, setLines] = useState<Line[]>(() => [{ key: k(), sku: db.products.some((p) => p.sku === presetSku) ? presetSku : "", qty: params.get("qty") ?? "" }])
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const draftValue = { from, to, note, lines }
  const draft = useDraft("transfer:new", draftValue, !submitting && (lines.some((l) => l.sku) || !!note))
  const rows = allStockRows(db, now)
  const byKey = useMemo(() => new Map(rows.map((r) => [stockKey(r.level.sku, r.level.warehouse), r])), [rows])
  const product = useMemo(() => new Map(db.products.map((p) => [p.sku, p])), [db.products])
  const fromW = db.warehouses.find((w) => w.code === from)
  const toW = db.warehouses.find((w) => w.code === to)

  const setLine = (key: string, patch: Partial<Line>) => setLines((x) => x.map((l) => (l.key === key ? { ...l, ...patch } : l)))
  const state = lines.map((l) => {
    const qty = Number(l.qty)
    const r = from ? byKey.get(stockKey(l.sku, from)) : undefined
    const available = r?.available ?? 0
    return {
      l,
      p: product.get(l.sku),
      qty,
      available,
      err: {
        sku: !l.sku ? "Choose a product." : lines.filter((x) => x.sku === l.sku).length > 1 ? "This product is on another line." : undefined,
        qty: !(qty > 0) || !Number.isInteger(qty) ? "Whole units above 0." : from && qty > available ? `Only ${f.number(Math.max(0, available))} available at ${fromW?.short}.` : undefined,
      },
    }
  })
  const err = {
    from: !fromW ? "Choose where the stock leaves from." : undefined,
    to: !toW ? "Choose where it goes." : from === to ? "Origin and destination must differ." : undefined,
  }
  const errors = [
    ...(err.from ? [{ section: "lane", message: err.from }] : []),
    ...(err.to ? [{ section: "lane", message: err.to }] : []),
    ...state.flatMap((x, i) => Object.values(x.err).filter(Boolean).map((m) => ({ section: "lines", message: `Line ${i + 1}: ${m}` }))),
  ]
  const units = state.reduce((a, x) => a + (x.qty > 0 ? x.qty : 0), 0)
  const value = state.reduce((a, x) => a + (x.qty > 0 ? x.qty : 0) * (x.p?.cost ?? 0), 0)
  const path = fromW && toW && from !== to ? lanePath(geo, from as WarehouseCode, to as WarehouseCode) : null

  const submit = async (dispatch: boolean) => {
    setSubmitted(true)
    if (!canCreate) {
      toast.error("Your role can't create transfers", { description: "Ask a warehouse lead or an admin." })
      return
    }
    if (errors.length) return
    setSubmitting(true)
    try {
      const id = await createTransfer(
        { from: from as WarehouseCode, to: to as WarehouseCode, createdAt: simNow(), dispatchedAt: null, receivedAt: null, status: "draft", lines: state.map((x) => ({ sku: x.l.sku, qty: x.qty, received: 0 })), createdBy: me(), note: note.trim() },
        dispatch,
      )
      draft.clear()
      router.push(`/stock-transfers/${id}`)
    } catch {
      setSubmitting(false)
    }
  }

  const whSelect = (id: string, value: string, onChange: (v: string) => void, invalid: boolean, exclude?: string) => (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger id={id} className="w-full" aria-invalid={invalid || undefined}>
        <SelectValue placeholder="Choose a warehouse" />
      </SelectTrigger>
      <SelectContent>
        {db.warehouses.map((w) => (
          <SelectItem key={w.code} value={w.code} disabled={w.code === exclude}>
            {w.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  const sections: FormSection[] = [
    {
      id: "lane",
      title: "Lane",
      description: "Where the stock leaves from and where it goes",
      complete: !err.from && !err.to,
      children: (
        <div className="grid items-start gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
          <Field id="t-from" label="From" required error={submitted ? err.from : undefined}>
            {whSelect("t-from", from, setFrom, submitted && !!err.from, to)}
          </Field>
          <Button type="button" variant="ghost" size="icon" className="mx-auto sm:mt-6" aria-label="Swap origin and destination" onClick={() => (setFrom(to), setTo(from))}>
            <ArrowLeftRight />
          </Button>
          <Field id="t-to" label="To" required error={submitted ? err.to : undefined}>
            {whSelect("t-to", to, setTo, submitted && !!err.to, from)}
          </Field>
        </div>
      ),
    },
    {
      id: "lines",
      title: "Lines",
      description: fromW ? `Quantities can't exceed what's available at ${fromW.name} (on hand − reserved).` : "Choose the origin first to see what's available.",
      complete: state.every((x) => !x.err.sku && !x.err.qty),
      children: (
        <>
          <ul className="space-y-3">
            {state.map((x, i) => {
              const dest = to ? byKey.get(stockKey(x.l.sku, to)) : undefined
              return (
                <li key={x.l.key} className="rounded-[12px] border p-3">
                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_120px_auto] md:items-start">
                    <Field id={`ts-${x.l.key}`} label={`Line ${i + 1}`} error={submitted ? x.err.sku : undefined}>
                      <SkuPicker id={`ts-${x.l.key}`} value={x.l.sku} onChange={(sku) => setLine(x.l.key, { sku })} warehouse={from || undefined} exclude={lines.filter((l) => l.key !== x.l.key).map((l) => l.sku)} invalid={submitted && !!x.err.sku} />
                    </Field>
                    <Field id={`tq-${x.l.key}`} label={x.p ? `Qty (${x.p.unit})` : "Qty"} error={submitted || (x.l.qty && x.qty > x.available) ? x.err.qty : undefined}>
                      <Input id={`tq-${x.l.key}`} inputMode="numeric" className="num" value={x.l.qty} onChange={(e) => setLine(x.l.key, { qty: e.target.value.replace(/[^\d]/g, "") })} aria-invalid={(submitted && !!x.err.qty) || undefined} />
                    </Field>
                    <Button type="button" variant="ghost" size="icon" className="md:mt-6" aria-label={`Remove line ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((l) => l.key !== x.l.key))}>
                      <Trash2 />
                    </Button>
                  </div>
                  {x.l.sku && from && (
                    <p className="num mt-2 text-[12px] text-muted-foreground">
                      {fromW?.short}: {f.number(x.available)} available{x.qty > 0 ? ` → ${f.number(x.available - x.qty)} after` : ""}
                      {dest ? ` · ${toW?.short}: ${f.number(dest.available)} → ${f.number(dest.available + (x.qty > 0 ? x.qty : 0))}` : ""}
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          <Button type="button" variant="outline" size="sm" onClick={() => setLines((ls) => [...ls, { key: k(), sku: "", qty: "" }])}>
            <Plus /> Add line
          </Button>
        </>
      ),
    },
    {
      id: "note",
      title: "Note",
      description: "Why it's moving — shown on the transfer and the activity log",
      complete: true,
      children: <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="e.g. Rebalancing for the Queens weekend promotion" aria-label="Transfer note" />,
    },
  ]

  return (
    <Page>
      <PageHeader title="New transfer" description="Move stock between warehouses. Dispatching takes it off the origin's shelves at once; it lands at the destination when received." />
      {!canCreate && <InlineAlert tone="warning" title="Your role can't create transfers">You can plan one, but saving is disabled.</InlineAlert>}
      <FormPage
        sections={sections}
        errors={submitted ? errors : []}
        readiness={[
          { ok: !err.from && !err.to, label: "Lane chosen", hint: fromW && toW ? `${fromW.short} → ${toW.short}` : "Origin and destination" },
          { ok: state.every((x) => !x.err.sku), label: "Products chosen", hint: `${state.filter((x) => x.l.sku).length} line${state.length === 1 ? "" : "s"}` },
          { ok: state.every((x) => !x.err.qty), label: "Stock available at origin", hint: "Every quantity fits what's available" },
        ]}
        submitLabel="Dispatch now"
        onSubmit={() => submit(true)}
        submitting={submitting}
        draftSavedAt={draft.savedAt}
        secondary={
          <>
            <Button variant="outline" className="w-full" disabled={submitting} onClick={() => submit(false)}>
              Save as draft
            </Button>
            <Button variant="ghost" className="w-full" asChild>
              <Link href="/stock-transfers">Cancel</Link>
            </Button>
          </>
        }
        summary={
          <div className="space-y-3">
            <p className="flex items-center gap-2 font-semibold">
              {fromW?.short ?? "Origin"} <ArrowRight className="size-4 text-muted-foreground rtl:-scale-x-100" /> {toW?.short ?? "Destination"}
            </p>
            {state.filter((x) => x.p).length > 0 && (
              <ul className="space-y-1.5">
                {state
                  .filter((x) => x.p)
                  .map((x) => (
                    <li key={x.l.key} className="flex items-center gap-2 text-[12.5px]">
                      <ProductGlyph icon={x.p!.icon} category={x.p!.category} size={24} />
                      <span className="min-w-0 flex-1 truncate">{x.p!.name}</span>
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
                <dt className="text-muted-foreground">Value at cost</dt>
                <dd className="num">{f.money(value)}</dd>
              </div>
              {path && (
                <div className="flex justify-between">
                  <dt className="text-muted-foreground">Drive</dt>
                  <dd className="num">
                    {f.distance(path.meters)} · {f.duration(path.seconds / 60)}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        }
      />
    </Page>
  )
}

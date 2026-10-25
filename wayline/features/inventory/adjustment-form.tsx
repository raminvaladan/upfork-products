"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useMemo, useState } from "react"
import { Minus, Paperclip, Plus, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, useCrumbs } from "@/components/system/page"
import { FormPage, Field, useDraft, type FormSection } from "@/components/system/form-page"
import { InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useDb } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan, useSettings } from "@/lib/settings"
import { createAdjustment, me, now as simNow } from "@/lib/api"
import { createCountAdjustment } from "@/lib/api-inventory"
import { needsApproval, reconcile } from "@/lib/data/selectors/inventory"
import { ADJUSTMENT_APPROVAL_VALUE } from "@/lib/domain/thresholds"
import type { AdjustmentReason, StockAdjustment, WarehouseCode } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { REASONS, REASON_META, SkuPicker, signedMoney } from "./shared"

interface Line {
  key: string
  sku: string
  /** Magnitude typed by the user. */
  qty: string
  /** Direction for cycle counts (other reasons fix it). */
  sign: 1 | -1
}
let seq = 0
const k = () => `a${++seq}`

export function AdjustmentForm() {
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Adjustments", href: "/stock-adjustments" }, { label: "New adjustment" }])
  const db = useDb()
  const f = useFormat()
  const router = useRouter()
  const params = useSearchParams()
  const canCreate = useCan("Adjustments", "create")
  const requireEvidence = useSettings((s) => s.requireAdjustmentEvidence)
  const fromReconcile = params.get("source") === "reconcile"

  const preset = useMemo(() => {
    const sku = params.get("sku")?.toUpperCase() ?? ""
    const wh = params.get("wh")?.toUpperCase() ?? ""
    const qty = Math.round(Number(params.get("qty") ?? 0)) || 0
    const r = params.get("reason") as AdjustmentReason | null
    return {
      sku: db.products.some((p) => p.sku === sku) ? sku : "",
      wh: db.warehouses.some((w) => w.code === wh) ? wh : "",
      qty,
      reason: r && REASONS.includes(r) ? r : null,
    }
  }, [params, db.products, db.warehouses])

  const [warehouse, setWarehouse] = useState(preset.wh)
  const [reason, setReason] = useState<AdjustmentReason | "">(preset.reason ?? (preset.qty > 0 ? "found" : preset.qty < 0 ? "damaged" : ""))
  const [lines, setLines] = useState<Line[]>(() => [{ key: k(), sku: preset.sku, qty: preset.qty ? String(Math.abs(preset.qty)) : "", sign: preset.qty > 0 ? 1 : -1 }])
  const recon = fromReconcile ? reconcile(db).find((r) => r.sku === preset.sku && r.warehouse === preset.wh) : undefined
  const [note, setNote] = useState(recon ? `Reconcile: ledger ${recon.ledger}, counted ${recon.onHand} in the bins.` : "")
  const [evidence, setEvidence] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const draft = useDraft("adjustment:new", { warehouse, reason, lines, note }, !submitting && !fromReconcile && lines.some((l) => l.sku))

  const product = useMemo(() => new Map(db.products.map((p) => [p.sku, p])), [db.products])
  const signOf = (l: Line): 1 | -1 => (reason && REASON_META[reason].sign !== 0 ? (REASON_META[reason].sign as 1 | -1) : l.sign)
  const state = lines.map((l) => {
    const mag = Number(l.qty)
    const qty = signOf(l) * mag
    const p = product.get(l.sku)
    const onHand = warehouse ? db.stock.find((s) => s.sku === l.sku && s.warehouse === warehouse)?.onHand ?? 0 : 0
    return {
      l,
      p,
      qty,
      onHand,
      value: (Number.isFinite(qty) ? qty : 0) * (p?.cost ?? 0),
      err: {
        sku: !l.sku ? "Choose a product." : lines.filter((x) => x.sku === l.sku).length > 1 ? "This product is on another line." : undefined,
        qty: !(mag > 0) || !Number.isInteger(mag) ? "Whole units above 0." : qty < 0 && -qty > onHand && !fromReconcile ? `Only ${f.number(onHand)} on hand at this warehouse.` : undefined,
      },
    }
  })
  const units = state.reduce((a, x) => a + (Number.isFinite(x.qty) ? x.qty : 0), 0)
  const value = state.reduce((a, x) => a + x.value, 0)
  const abs = state.reduce((a, x) => a + Math.abs(x.value), 0)
  const big = needsApproval(abs)
  const evidenceNeeded = big && requireEvidence
  const err = {
    warehouse: !warehouse ? "Choose the warehouse." : undefined,
    reason: !reason ? "Pick a reason code." : undefined,
    evidence: evidenceNeeded && !evidence ? `Attach a photo or count sheet — required above ${f.money0(ADJUSTMENT_APPROVAL_VALUE)}.` : undefined,
    note: big && !note.trim() ? "Explain what happened for the approver." : undefined,
  }
  const errors = [
    ...(err.warehouse ? [{ section: "where", message: err.warehouse }] : []),
    ...(err.reason ? [{ section: "where", message: err.reason }] : []),
    ...state.flatMap((x, i) => Object.values(x.err).filter(Boolean).map((m) => ({ section: "lines", message: `Line ${i + 1}: ${m}` }))),
    ...(err.evidence ? [{ section: "evidence", message: err.evidence }] : []),
    ...(err.note ? [{ section: "evidence", message: err.note }] : []),
  ]
  const wh = db.warehouses.find((w) => w.code === warehouse)

  const submit = async (mode: "post" | "draft") => {
    setSubmitted(true)
    if (!canCreate) {
      toast.error("Your role can't create adjustments", { description: "Ask a warehouse lead or an admin." })
      return
    }
    if (errors.length || !reason) return
    setSubmitting(true)
    const status: StockAdjustment["status"] = mode === "draft" ? "draft" : big ? "pending_approval" : "posted"
    const adj: Omit<StockAdjustment, "id"> = {
      warehouse: warehouse as WarehouseCode,
      createdAt: simNow(),
      postedAt: null,
      status: status === "posted" ? "draft" : status,
      reason,
      lines: state.map((x) => ({ sku: x.l.sku, qty: x.qty })),
      createdBy: me(),
      approvedBy: null,
      note: note.trim(),
      evidence,
    }
    const post = status === "posted"
    try {
      const id = fromReconcile ? await createCountAdjustment(adj, post) : await createAdjustment(adj, post)
      draft.clear()
      router.push(`/stock-adjustments/${id}`)
    } catch {
      setSubmitting(false)
    }
  }

  const sections: FormSection[] = [
    {
      id: "where",
      title: "Where and why",
      description: "The reason code decides the direction and how it's reported",
      complete: !err.warehouse && !err.reason,
      children: (
        <>
          <Field id="a-wh" label="Warehouse" required error={submitted ? err.warehouse : undefined}>
            <Select value={warehouse} onValueChange={setWarehouse} disabled={fromReconcile}>
              <SelectTrigger id="a-wh" className="w-full sm:w-72" aria-invalid={(submitted && !!err.warehouse) || undefined}>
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
          <fieldset>
            <legend className="mb-1.5 text-[13px] font-medium">
              Reason <span className="font-normal text-muted-foreground">(required)</span>
            </legend>
            <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3" role="radiogroup" aria-label="Reason">
              {REASONS.map((r) => {
                const m = REASON_META[r]
                const on = reason === r
                return (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    disabled={fromReconcile && r !== "cycle_count"}
                    onClick={() => setReason(r)}
                    className={cn("flex flex-col items-start gap-0.5 rounded-[12px] border p-3 text-start transition-colors disabled:opacity-45", on ? "border-signal-ink bg-accent" : "hover:border-border-strong")}
                  >
                    <span className="flex w-full items-center justify-between gap-2 text-[13px] font-medium">
                      {m.label}
                      <span className={cn("num text-[11.5px]", m.sign < 0 ? "text-critical-fg" : m.sign > 0 ? "text-success-fg" : "text-muted-foreground")}>{m.sign < 0 ? "− removes" : m.sign > 0 ? "+ adds" : "± either"}</span>
                    </span>
                    <span className="text-[12px] text-muted-foreground">{m.hint}</span>
                  </button>
                )
              })}
            </div>
            {submitted && err.reason && <p className="mt-1.5 text-[12px] font-medium text-critical-fg">{err.reason}</p>}
          </fieldset>
        </>
      ),
    },
    {
      id: "lines",
      title: "Lines",
      description: wh ? `Units to change at ${wh.name}. The picker shows available stock per warehouse.` : "Choose the warehouse first.",
      complete: state.every((x) => !x.err.sku && !x.err.qty),
      children: (
        <>
          <ul className="space-y-3">
            {state.map((x, i) => {
              const fixed = reason ? REASON_META[reason].sign : 0
              const sign = signOf(x.l)
              return (
                <li key={x.l.key} className="rounded-[12px] border p-3">
                  <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_200px_auto] md:items-start">
                    <Field id={`as-${x.l.key}`} label={`Line ${i + 1}`} error={submitted ? x.err.sku : undefined}>
                      <SkuPicker id={`as-${x.l.key}`} value={x.l.sku} onChange={(sku) => setLines((ls) => ls.map((l) => (l.key === x.l.key ? { ...l, sku } : l)))} warehouse={warehouse || undefined} exclude={lines.filter((l) => l.key !== x.l.key).map((l) => l.sku)} invalid={submitted && !!x.err.sku} />
                    </Field>
                    <Field id={`aq-${x.l.key}`} label={x.p ? `Change (${x.p.unit})` : "Change"} error={submitted ? x.err.qty : undefined}>
                      <div className="flex gap-1.5">
                        <div className="inline-flex shrink-0 rounded-[10px] border p-0.5" role="radiogroup" aria-label="Direction">
                          {([-1, 1] as const).map((s) => (
                            <button
                              key={s}
                              type="button"
                              role="radio"
                              aria-checked={sign === s}
                              aria-label={s < 0 ? "Remove units" : "Add units"}
                              disabled={fixed !== 0 && fixed !== s}
                              onClick={() => setLines((ls) => ls.map((l) => (l.key === x.l.key ? { ...l, sign: s } : l)))}
                              className={cn("flex size-8 items-center justify-center rounded-[8px] text-muted-foreground disabled:opacity-30", sign === s && (s < 0 ? "bg-critical-bg text-critical-fg" : "bg-success-bg text-success-fg"))}
                            >
                              {s < 0 ? <Minus className="size-4" /> : <Plus className="size-4" />}
                            </button>
                          ))}
                        </div>
                        <Input id={`aq-${x.l.key}`} inputMode="numeric" className="num h-9" value={x.l.qty} onChange={(e) => setLines((ls) => ls.map((l) => (l.key === x.l.key ? { ...l, qty: e.target.value.replace(/[^\d]/g, "") } : l)))} aria-invalid={(submitted && !!x.err.qty) || undefined} />
                      </div>
                    </Field>
                    <Button type="button" variant="ghost" size="icon" className="md:mt-6" aria-label={`Remove line ${i + 1}`} disabled={lines.length === 1} onClick={() => setLines((ls) => ls.filter((l) => l.key !== x.l.key))}>
                      <Trash2 />
                    </Button>
                  </div>
                  {x.p && warehouse && (
                    <p className="num mt-2 text-[12px] text-muted-foreground">
                      On hand {f.number(x.onHand)}
                      {Number.isFinite(x.qty) && x.qty !== 0 ? ` → ${f.number(fromReconcile ? x.onHand : x.onHand + x.qty)}` : ""} · {signedMoney(f, x.value)} at {f.money(x.p.cost)} each
                    </p>
                  )}
                </li>
              )
            })}
          </ul>
          {!fromReconcile && (
            <Button type="button" variant="outline" size="sm" onClick={() => setLines((ls) => [...ls, { key: k(), sku: "", qty: "", sign: -1 }])}>
              <Plus /> Add line
            </Button>
          )}
        </>
      ),
    },
    {
      id: "evidence",
      title: "Evidence and note",
      description: big ? `Above ${f.money0(ADJUSTMENT_APPROVAL_VALUE)}: ${requireEvidence ? "evidence and " : ""}a note are required, and an approver posts it.` : "Optional at this value. Photos of damage or the count sheet help later audits.",
      complete: !err.evidence && !err.note,
      children: (
        <>
          <Field id="a-file" label="Attachment" required={evidenceNeeded} error={submitted ? err.evidence : undefined} description="A photo of the damage or the signed count sheet (JPG, PNG or PDF).">
            {evidence ? (
              <p className="flex items-center gap-2 rounded-[10px] border bg-surface-sunken px-3 py-2 text-[13px]">
                <Paperclip className="size-4 text-muted-foreground" />
                <span className="num min-w-0 flex-1 truncate">{evidence}</span>
                <Button type="button" variant="ghost" size="icon-xs" aria-label="Remove attachment" onClick={() => setEvidence(null)}>
                  <X />
                </Button>
              </p>
            ) : (
              <Input id="a-file" type="file" accept="image/*,application/pdf" className="h-10 py-1.5" onChange={(e) => setEvidence(e.target.files?.[0]?.name ?? null)} aria-invalid={(submitted && !!err.evidence) || undefined} />
            )}
          </Field>
          <Field id="a-note" label="Note" required={big} error={submitted ? err.note : undefined}>
            <Textarea id="a-note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="e.g. Forklift punctured a pallet in aisle B-07" />
          </Field>
        </>
      ),
    },
  ]

  return (
    <Page>
      <PageHeader title="New adjustment" description="Correct on-hand stock with a reason code. Posting writes a signed ledger row and moves the bins with it." />
      {fromReconcile && recon && (
        <InlineAlert tone="info" title="From the Reconcile view">
          The bins at {wh?.name} hold {f.number(recon.onHand)} units of {recon.product.name}; the ledger says {f.number(recon.ledger)}. This cycle-count adjustment corrects the ledger to match the count — the bins themselves don&apos;t change.
        </InlineAlert>
      )}
      {!canCreate && <InlineAlert tone="warning" title="Your role can't create adjustments">You can prepare one, but saving is disabled.</InlineAlert>}
      <FormPage
        sections={sections}
        errors={submitted ? errors : []}
        readiness={[
          { ok: !err.warehouse && !err.reason, label: "Warehouse and reason", hint: wh && reason ? `${REASON_META[reason].label} at ${wh.short}` : "Where it happened and why" },
          { ok: state.every((x) => !x.err.sku && !x.err.qty), label: "Lines complete", hint: `${state.filter((x) => x.l.sku).length} line${state.length === 1 ? "" : "s"} · ${units > 0 ? "+" : units < 0 ? "−" : ""}${f.number(Math.abs(units))} units` },
          { ok: !err.evidence && !err.note, label: big ? "Evidence for the approver" : "Evidence (optional)", hint: big ? "Required above the threshold" : "Not needed at this value" },
        ]}
        submitLabel={big ? "Submit for approval" : "Post adjustment"}
        onSubmit={() => submit("post")}
        submitting={submitting}
        draftSavedAt={draft.savedAt}
        secondary={
          <>
            {!big && (
              <Button variant="outline" className="w-full" disabled={submitting} onClick={() => submit("draft")}>
                Save as draft
              </Button>
            )}
            <Button variant="ghost" className="w-full" asChild>
              <Link href={fromReconcile ? "/stock-ledger?tab=reconcile" : "/stock-adjustments"}>Cancel</Link>
            </Button>
          </>
        }
        summary={
          <div className="space-y-3">
            <p className="font-semibold">{reason ? REASON_META[reason].label : "No reason yet"}</p>
            <p className="-mt-2 text-[12.5px] text-muted-foreground">{wh?.name ?? "No warehouse yet"}</p>
            {state.filter((x) => x.p).length > 0 && (
              <ul className="space-y-1.5">
                {state
                  .filter((x) => x.p)
                  .map((x) => (
                    <li key={x.l.key} className="flex items-center gap-2 text-[12.5px]">
                      <ProductGlyph icon={x.p!.icon} category={x.p!.category} size={24} />
                      <span className="min-w-0 flex-1 truncate">{x.p!.name}</span>
                      <span className={cn("num", x.qty < 0 ? "text-critical-fg" : "text-success-fg")}>{Number.isFinite(x.qty) && x.qty ? `${x.qty > 0 ? "+" : "−"}${f.number(Math.abs(x.qty))}` : "—"}</span>
                    </li>
                  ))}
              </ul>
            )}
            <dl className="space-y-1 border-t pt-2 text-[13px]">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Value</dt>
                <dd className={cn("num font-semibold", value < 0 ? "text-critical-fg" : value > 0 ? "text-success-fg" : "")}>{signedMoney(f, value)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Approval</dt>
                <dd>{big ? <span className="text-warning-fg">Needed</span> : "Not needed"}</dd>
              </div>
            </dl>
            {big && <p className="rounded-[10px] bg-warning-bg px-3 py-2 text-[12px] text-warning-fg">{f.money(abs)} is above the {f.money0(ADJUSTMENT_APPROVAL_VALUE)} threshold. Finance, an operations manager or an admin approves it before it posts.</p>}
          </div>
        }
      />
    </Page>
  )
}

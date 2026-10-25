"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useRef, useState } from "react"
import { ArrowLeft, FileSearch, ListChecks, MapPin, PackageCheck, ScanLine } from "lucide-react"
import { toast } from "sonner"
import { Page, PageHeader, MetaSep, useCrumbs } from "@/components/system/page"
import { FormPage, Field, type FormSection } from "@/components/system/form-page"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { PO_OPEN, poProgress, putawaySuggestion } from "@/lib/data/selectors/inventory"
import { canonical } from "@/lib/domain/ids"
import { receivePo } from "@/lib/api"
import type { Category } from "@/lib/domain/types"
import { cn } from "@/lib/utils"
import { findProduct } from "./scan-dialog"

/** Categories received with a lot number and an expiry date. */
const LOT_TRACKED = new Set<Category>(["Grocery", "Health & Beauty"])

interface LineInput {
  qty: string
  damaged: string
  lot: string
  expiry: string
  bin: string
}

const int = (s: string) => (s.trim() === "" ? 0 : Number(s))

export function PoReceive({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(60_000)
  const f = useFormat()
  const router = useRouter()
  const ix = ix_(db, now)
  const po = ix.po.get(id)
  const canWrite = useCan("Purchase orders", "write")
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Purchase orders", href: "/purchase-orders" }, { label: id, href: `/purchase-orders/${id}` }, { label: "Receive" }])

  const pr = po ? poProgress(po) : null
  const open = pr ? pr.lines.filter((l) => l.remaining > 0) : []
  const [inputs, setInputs] = useState<Record<string, LineInput>>(() =>
    Object.fromEntries(open.map((l) => [l.sku, { qty: "", damaged: "", lot: "", expiry: "", bin: po ? putawaySuggestion(db, l.sku, po.warehouse).bin : "" }])),
  )
  const [note, setNote] = useState("")
  const [scan, setScan] = useState("")
  const [scanMsg, setScanMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const scanRef = useRef<HTMLInputElement>(null)

  const model = useMemo(() => {
    if (!po) return null
    return open.map((l) => {
      const p = ix.product.get(l.sku)!
      const inp = inputs[l.sku] ?? { qty: "", damaged: "", lot: "", expiry: "", bin: "" }
      const qty = int(inp.qty)
      const damaged = int(inp.damaged)
      const lotTracked = LOT_TRACKED.has(p.category)
      const err: Record<string, string | undefined> = {
        qty: !Number.isInteger(qty) || qty < 0 ? "Whole units, 0 or more." : qty + (Number.isInteger(damaged) ? damaged : 0) > l.remaining ? `Only ${l.remaining} outstanding on this line.` : undefined,
        damaged: !Number.isInteger(damaged) || damaged < 0 ? "Whole units, 0 or more." : undefined,
        lot: lotTracked && qty > 0 && !inp.lot.trim() ? "Lot number from the carton." : undefined,
        expiry: lotTracked && qty > 0 ? (!inp.expiry ? "Best-before date." : new Date(inp.expiry).getTime() < now ? "This date has passed — receive it as damaged instead." : undefined) : undefined,
        bin: qty > 0 && !inp.bin.trim() ? "Where it's put away." : undefined,
      }
      return { l, p, inp, qty, damaged, lotTracked, err, suggestion: putawaySuggestion(db, l.sku, po.warehouse) }
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [po, inputs, db, now])

  if (!po || !pr || !model)
    return (
      <Page>
        <EmptyState icon={FileSearch} title={`Purchase order ${id} doesn't exist`} description="Check the PO number on the delivery note, or find it in the list." action={<Button asChild><Link href="/purchase-orders">Purchase orders</Link></Button>} />
      </Page>
    )

  if (!PO_OPEN.has(po.status) || !open.length)
    return (
      <Page>
        <EmptyState
          icon={PackageCheck}
          title={po.status === "received" ? `${po.id} is fully received` : po.status === "draft" ? `${po.id} hasn't been sent yet` : po.status === "cancelled" ? `${po.id} was cancelled` : `Nothing left to receive on ${po.id}`}
          description={po.status === "draft" ? "Send it to the supplier first; receiving opens once it's confirmed." : "There are no outstanding units to book in. Its receipts are on the purchase order."}
          action={
            <Button asChild>
              <Link href={`/purchase-orders/${po.id}`}>
                <ArrowLeft className="rtl:-scale-x-100" /> Back to {po.id}
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const wh = ix.warehouse.get(po.warehouse)!
  const setLine = (sku: string, patch: Partial<LineInput>) => setInputs((x) => ({ ...x, [sku]: { ...x[sku], ...patch } }))
  const touchedAny = model.some((m) => m.qty > 0 || m.damaged > 0)
  const totalQty = model.reduce((a, m) => a + (Number.isFinite(m.qty) ? m.qty : 0), 0)
  const totalDamaged = model.reduce((a, m) => a + (Number.isFinite(m.damaged) ? m.damaged : 0), 0)
  const outstandingAfter = model.reduce((a, m) => a + Math.max(0, m.l.remaining - (Number.isFinite(m.qty) ? m.qty : 0)), 0)
  const valueNow = model.reduce((a, m) => a + (Number.isFinite(m.qty) ? m.qty : 0) * m.l.unitCost, 0)
  const lineErrors = model.flatMap((m) => Object.values(m.err).filter(Boolean).map((e) => ({ section: "lines", message: `${m.l.sku}: ${e}` })))
  const errors = [...(touchedAny ? [] : [{ section: "lines", message: "Count at least one unit, or record damaged units." }]), ...lineErrors]

  const doScan = () => {
    const p = findProduct(db.products, scan)
    const m = p && model.find((x) => x.l.sku === p.sku)
    if (!p || !m) {
      setScanMsg({ ok: false, text: p ? `${p.sku} isn't on ${po.id}.` : `No product has the code “${scan.trim()}”.` })
    } else if (m.qty + m.damaged >= m.l.remaining) {
      setScanMsg({ ok: false, text: `${p.name}: all ${m.l.remaining} outstanding units are already counted.` })
    } else {
      setLine(p.sku, { qty: String(m.qty + 1) })
      setScanMsg({ ok: true, text: `${p.name}: ${m.qty + 1} of ${m.l.remaining}` })
    }
    setScan("")
    scanRef.current?.focus()
  }

  const submit = async () => {
    setSubmitted(true)
    if (!canWrite) {
      toast.error("Your role can't receive purchase orders", { description: "Ask a warehouse lead or an admin." })
      return
    }
    if (errors.length) return
    setSubmitting(true)
    const lines = model.filter((m) => m.qty > 0 || m.damaged > 0).map((m) => ({ sku: m.l.sku, qty: m.qty, damaged: m.damaged }))
    const short = outstandingAfter
    const lots = model.filter((m) => m.lotTracked && m.qty > 0).map((m) => `${m.l.sku} lot ${m.inp.lot.trim()} exp ${f.date(new Date(m.inp.expiry).getTime())}`)
    const put = model.filter((m) => m.qty > 0).map((m) => `${m.l.sku} → ${m.inp.bin.trim().toUpperCase()}`)
    const text = [note.trim(), short > 0 ? `Short ${short} units — balance to follow.` : "", totalDamaged > 0 ? `${totalDamaged} damaged units refused.` : "", lots.length ? `Lots: ${lots.join("; ")}.` : "", put.length ? `Put away: ${put.join(", ")}.` : ""].filter(Boolean).join(" ")
    try {
      await receivePo(po, { lines, note: text })
      router.push(`/purchase-orders/${po.id}`)
    } catch {
      setSubmitting(false)
    }
  }

  const show = (m: (typeof model)[number], k: string) => (submitted || m.qty > 0 || m.damaged > 0 ? m.err[k] : undefined)

  const sections: FormSection[] = [
    {
      id: "scan",
      title: "Scan",
      description: "Scan each carton's barcode to count it, or type the quantities below",
      complete: touchedAny,
      children: (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <div className="relative min-w-0 flex-1">
              <ScanLine className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                ref={scanRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return
                  e.preventDefault()
                  if (scan.trim()) doScan()
                }}
                placeholder="Scan or type a code" className="num h-10 ps-8" aria-label="Scan or type a barcode" autoComplete="off" />
            </div>
            <Button type="button" variant="outline" className="h-10" disabled={!scan.trim()} onClick={doScan}>
              Count one
            </Button>
            <Button type="button" variant="secondary" className="h-10" onClick={() => setInputs((x) => Object.fromEntries(model.map((m) => [m.l.sku, { ...x[m.l.sku], qty: String(m.l.remaining - (Number.isFinite(m.damaged) ? m.damaged : 0)) }])))}>
              <ListChecks /> Everything arrived
            </Button>
          </div>
          {scanMsg && (
            <p role="status" className={cn("text-[12.5px] font-medium", scanMsg.ok ? "text-success-fg" : "text-critical-fg")}>
              {scanMsg.text}
            </p>
          )}
        </div>
      ),
    },
    {
      id: "lines",
      title: "Lines",
      description: `${model.length} line${model.length === 1 ? "" : "s"} outstanding. Damaged units are refused and stay outstanding on the PO.`,
      complete: touchedAny && !lineErrors.length,
      children: (
        <ul className="divide-y">
          {model.map((m) => (
            <li key={m.l.sku} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-center gap-3">
                <ProductGlyph icon={m.p.icon} category={m.p.category} size={40} />
                <div className="min-w-0 flex-1">
                  <EntityLink type="product" id={m.p.sku} className="block truncate font-medium text-foreground">
                    {m.p.name}
                  </EntityLink>
                  <p className="num text-[12px] text-muted-foreground">
                    {m.p.sku} · ordered {f.number(m.l.ordered)} · received {f.number(m.l.received)} · <span className="font-medium text-foreground">{f.number(m.l.remaining)} outstanding</span>
                  </p>
                </div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setLine(m.l.sku, { qty: String(m.l.remaining - (Number.isFinite(m.damaged) ? m.damaged : 0)) })}>
                  All {m.l.remaining}
                </Button>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Field id={`q-${m.l.sku}`} label={`Received (${m.p.unit})`} error={show(m, "qty")}>
                  <Input id={`q-${m.l.sku}`} inputMode="numeric" className="num" value={m.inp.qty} onChange={(e) => setLine(m.l.sku, { qty: e.target.value.replace(/[^\d]/g, "") })} placeholder="0" aria-invalid={!!show(m, "qty") || undefined} />
                </Field>
                <Field id={`d-${m.l.sku}`} label="Damaged" error={show(m, "damaged")}>
                  <Input id={`d-${m.l.sku}`} inputMode="numeric" className="num" value={m.inp.damaged} onChange={(e) => setLine(m.l.sku, { damaged: e.target.value.replace(/[^\d]/g, "") })} placeholder="0" aria-invalid={!!show(m, "damaged") || undefined} />
                </Field>
                {m.lotTracked ? (
                  <>
                    <Field id={`l-${m.l.sku}`} label="Lot" error={show(m, "lot")}>
                      <Input id={`l-${m.l.sku}`} className="num uppercase" value={m.inp.lot} onChange={(e) => setLine(m.l.sku, { lot: e.target.value })} placeholder="e.g. L2611-04" aria-invalid={!!show(m, "lot") || undefined} />
                    </Field>
                    <Field id={`e-${m.l.sku}`} label="Best before" error={show(m, "expiry")}>
                      <Input id={`e-${m.l.sku}`} type="date" className="num" value={m.inp.expiry} onChange={(e) => setLine(m.l.sku, { expiry: e.target.value })} aria-invalid={!!show(m, "expiry") || undefined} />
                    </Field>
                  </>
                ) : (
                  <p className="self-end pb-2 text-[12px] text-faint-foreground sm:col-span-2">No lot or expiry tracking for {m.p.category.toLowerCase()}.</p>
                )}
              </div>
              <div className="mt-3 flex flex-wrap items-end gap-3 rounded-[10px] bg-surface-sunken p-3">
                <Field id={`b-${m.l.sku}`} label="Put away to" error={show(m, "bin")} className="w-40">
                  <Input id={`b-${m.l.sku}`} className="num h-9 bg-surface uppercase" value={m.inp.bin} onChange={(e) => setLine(m.l.sku, { bin: e.target.value })} aria-invalid={!!show(m, "bin") || undefined} />
                </Field>
                <p className="flex items-center gap-1.5 pb-2 text-[12px] text-muted-foreground">
                  <MapPin className="size-3.5" /> Suggested <span className="num font-medium text-foreground">{m.suggestion.bin}</span> · {m.suggestion.reason}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ),
    },
    {
      id: "notes",
      title: "Notes",
      description: "Anything the buyer should know: seal number, condition, driver remarks",
      complete: true,
      children: <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} placeholder="e.g. Seal intact, 2 pallets wrapped, driver waited 15 min" aria-label="Receipt notes" />,
    },
  ]

  return (
    <Page>
      <PageHeader
        id={po.id}
        title="Receive items"
        badge={<StatusBadge vocab="po" status={po.status} size="md" />}
        meta={
          <>
            <EntityLink type="supplier" id={po.supplier} className="font-normal">
              {ix.supplier.get(po.supplier)?.name}
            </EntityLink>
            <MetaSep />
            <span>
              into{" "}
              <EntityLink type="warehouse" id={wh.code} className="font-normal">
                {wh.name}
              </EntityLink>
            </span>
            <MetaSep />
            <span>{po.carrier}</span>
            <MetaSep />
            <span className="num">Expected {f.when(po.expectedAt, now)}</span>
          </>
        }
      />
      {!canWrite && <InlineAlert tone="warning" title="Your role can't receive purchase orders">You can see what&apos;s outstanding, but posting is disabled.</InlineAlert>}
      <FormPage
        sections={sections}
        errors={submitted ? errors : []}
        readiness={[
          { ok: touchedAny, label: "Units counted", hint: touchedAny ? `${f.number(totalQty)} good, ${f.number(totalDamaged)} damaged` : "Scan or type what came off the truck" },
          { ok: !model.some((m) => m.err.qty || m.err.damaged), label: "Within what's outstanding", hint: `${f.number(pr.remaining)} units outstanding on ${po.id}` },
          { ok: !model.some((m) => m.err.lot || m.err.expiry), label: "Lots and expiry recorded", hint: model.some((m) => m.lotTracked) ? "Required for grocery and health lines" : "Not needed on this PO" },
          { ok: !model.some((m) => m.err.bin), label: "Put-away bins set", hint: "Suggestions follow the zone that suits each SKU" },
        ]}
        submitLabel="Post receipt"
        onSubmit={submit}
        submitting={submitting}
        secondary={
          <Button variant="ghost" className="w-full" asChild>
            <Link href={`/purchase-orders/${po.id}`}>Cancel</Link>
          </Button>
        }
        summary={
          <dl className="space-y-2 text-[13px]">
            {(
              [
                ["Receiving now", `${f.number(totalQty)} units`],
                ["Damaged", `${f.number(totalDamaged)} units`],
                ["Outstanding after", `${f.number(outstandingAfter)} units`],
                ["Value booked", f.money(valueNow)],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className={cn("num font-medium", k === "Outstanding after" && outstandingAfter > 0 && touchedAny && "text-warning-fg", k === "Damaged" && totalDamaged > 0 && "text-critical-fg")}>{v}</dd>
              </div>
            ))}
            <p className="border-t pt-2 text-[12px] text-muted-foreground">{outstandingAfter > 0 && touchedAny ? `The PO stays open as partially received for the ${f.number(outstandingAfter)} missing units.` : "Posting writes receipt rows to the stock ledger and updates on-hand at once."}</p>
          </dl>
        }
      />
    </Page>
  )
}

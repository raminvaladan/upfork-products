"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Ban, Check, CircleDashed, FileCheck, FileSearch, MoreHorizontal, PackageCheck, Printer, Receipt, Search, Send, Truck, TriangleAlert } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, StatusStepper, ActivityCard, Timeline, neighbours, type TimelineItem } from "@/components/system/detail"
import { DelayedBadge, FAMILY_CLASS, StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { supplierStats } from "@/lib/data/selectors/metrics"
import { PO_OPEN, poOverdue, poProgress, threeWayMatch, type MatchState } from "@/lib/data/selectors/inventory"
import { PO_FLOW, type Family } from "@/lib/domain/status"
import { ON_TIME_TARGET } from "@/lib/domain/thresholds"
import { canonical } from "@/lib/domain/ids"
import { markPoInvoiced, setPoStatus } from "@/lib/api-inventory"
import type { PurchaseOrder } from "@/lib/domain/types"
import { USERS } from "@/lib/data/seed/catalog"
import { cn } from "@/lib/utils"
import { CanButton, ReceivedRing } from "./shared"

const USER_NAME = new Map(USERS.map((u) => [u[0], u[1]]))

export function PoDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const router = useRouter()
  const ix = ix_(db, now)
  const po = ix.po.get(id)
  const canWrite = useCan("Purchase orders", "write")
  const [cancelOpen, setCancelOpen] = useState(false)
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Purchase orders", href: "/purchase-orders" }, { label: id, copy: id }])
  const ids = useMemo(() => db.pos.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)

  if (!po)
    return (
      <Page>
        <EmptyState
          icon={FileSearch}
          title={`Purchase order ${id} doesn't exist`}
          description="It may have been created in another browser, or the link has a typo."
          action={
            <Button asChild>
              <Link href={`/purchase-orders?pos_q=${encodeURIComponent(raw)}&view=all`}>
                <Search /> Search purchase orders
              </Link>
            </Button>
          }
        />
      </Page>
    )

  const supplier = ix.supplier.get(po.supplier)
  const stats = supplier ? supplierStats(db, supplier, now) : null
  const wh = ix.warehouse.get(po.warehouse)!
  const pr = poProgress(po)
  const match = threeWayMatch(po)
  const overdue = poOverdue(po, now)
  const open = PO_OPEN.has(po.status)
  const receivable = open
  const cancellable = (po.status === "draft" || po.status === "confirmed" || po.status === "in_transit") && po.receipts.length === 0
  const lastReceipt = po.receipts.at(-1)

  const timeline: TimelineItem[] = [
    { id: "created", at: po.createdAt, title: `Raised for ${f.number(pr.ordered)} units`, detail: `${po.lines.length} line${po.lines.length === 1 ? "" : "s"} · ${f.money(pr.value)}`, family: "planned" as Family, actor: po.createdBy, icon: FileCheck },
    ...po.receipts.map((r): TimelineItem => {
      const units = r.lines.reduce((a, l) => a + l.qty, 0)
      const damaged = r.lines.reduce((a, l) => a + l.damaged, 0)
      return {
        id: r.id,
        at: r.at,
        title: (
          <>
            <span className="num">{r.id}</span> · {f.number(units)} units received{damaged ? `, ${f.number(damaged)} damaged` : ""}
          </>
        ),
        detail: r.note || `Booked into ${wh.name}; receipt rows are in the stock ledger.`,
        family: (r.note.startsWith("Short") || damaged ? "warning" : "success") as Family,
        actor: r.user,
        icon: PackageCheck,
      }
    }),
    ...(open ? [{ id: "expected" as string, at: po.expectedAt, title: overdue ? `Overdue at ${wh.name}` : `Expected at ${wh.name}`, detail: `${overdue ? "Was due" : "Due"} ${f.when(po.expectedAt, now)} · ${po.carrier} · ${f.number(pr.remaining)} units outstanding`, family: (overdue ? "critical" : "info") as Family, future: !overdue }] : []),
  ].sort((a, b) => a.at - b.at)

  const primary = canWrite && receivable ? (
    <Button asChild>
      <Link href={`/purchase-orders/${po.id}/receive`}>
        <PackageCheck /> Receive items
      </Link>
    </Button>
  ) : po.status === "draft" ? (
    <CanButton allowed={canWrite} reason="Your role can't change purchase orders" onClick={() => setPoStatus(po, "confirmed", "Sent to the supplier")}>
      <Send /> Send to supplier
    </CanButton>
  ) : receivable ? (
    <CanButton allowed={false} reason="Your role can't receive purchase orders">
      <PackageCheck /> Receive items
    </CanButton>
  ) : null

  return (
    <Page>
      <PageHeader
        id={po.id}
        strike={po.status === "cancelled"}
        title={supplier?.name ?? po.supplier}
        badge={
          <>
            <StatusBadge vocab="po" status={po.status} size="md" />
            {overdue && <DelayedBadge size="md" />}
          </>
        }
        meta={
          <>
            <span>
              Ship to{" "}
              <EntityLink type="warehouse" id={wh.code} className="font-normal">
                {wh.name}
              </EntityLink>
            </span>
            <MetaSep />
            <span>Raised {f.when(po.createdAt, now)} by {USER_NAME.get(po.createdBy) ?? po.createdBy}</span>
            <MetaSep />
            <span className="num">{f.money(pr.value)}</span>
          </>
        }
        actions={
          <>
            {primary}
            <Button variant="outline" asChild>
              <Link href={`/print/po/${po.id}`}>
                <Printer /> Print PO
              </Link>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label="More actions">
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem disabled={!canWrite || po.status !== "draft"} onSelect={() => setPoStatus(po, "confirmed", "Sent to the supplier")}>
                  <Send /> Send to supplier
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!canWrite || po.status !== "confirmed"} onSelect={() => setPoStatus(po, "in_transit", "Supplier shipped")}>
                  <Truck /> Mark in transit
                </DropdownMenuItem>
                <DropdownMenuItem disabled={!canWrite || po.invoiced || po.status === "draft" || po.status === "cancelled"} onSelect={() => markPoInvoiced(po)}>
                  <Receipt /> Record supplier invoice
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => router.push(`/purchase-orders/new?lines=${po.lines.map((l) => `${l.sku}:${po.warehouse}:${l.qty}`).join(",")}`)}>
                  <FileCheck /> Reorder the same lines
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={!canWrite || !cancellable} className="text-critical-fg" onSelect={() => setCancelOpen(true)}>
                  <Ban /> Cancel purchase order
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <RecordActions type="po" id={po.id} label={po.id} prev={prev} next={next} />
          </>
        }
      />

      {po.status === "partial" && (
        <InlineAlert tone="warning" title={`Received ${f.number(pr.remaining)} units short`}>
          {lastReceipt?.note ? `${lastReceipt.note} ` : ""}
          {po.notes}
        </InlineAlert>
      )}
      {overdue && (
        <InlineAlert tone="critical" title={`Late: expected ${f.when(po.expectedAt, now)}, nothing received yet`}>
          {po.notes || `Ask ${po.carrier} for a new delivery slot and tell the warehouse.`}
        </InlineAlert>
      )}
      {po.status === "cancelled" && (
        <InlineAlert tone="info" title="Cancelled">
          {po.notes || "This purchase order was cancelled; nothing will be received on it."}
        </InlineAlert>
      )}

      {po.status !== "cancelled" && (
        <StatusStepper
          vocab="po"
          flow={po.status === "partial" ? ["draft", "confirmed", "in_transit", "partial"] : PO_FLOW}
          current={po.status}
          times={{ draft: po.createdAt, partial: po.receipts[0]?.at, received: lastReceipt?.at }}
        />
      )}

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <Card title="Receiving" description={po.receipts.length ? `${po.receipts.length} receipt${po.receipts.length === 1 ? "" : "s"} booked` : "Nothing received yet"}>
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-center">
              <ReceivedRing received={pr.received} ordered={pr.ordered} />
              <dl className="grid w-full flex-1 grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
                {(
                  [
                    ["Ordered", f.number(pr.ordered), ""],
                    ["Received", f.number(pr.received), pr.received > 0 ? "text-success-fg" : ""],
                    ["Remaining", f.number(pr.remaining), pr.remaining > 0 && po.status === "partial" ? "text-warning-fg" : ""],
                    ["Damaged", f.number(pr.damaged), pr.damaged > 0 ? "text-critical-fg" : ""],
                  ] as const
                ).map(([k, v, tone]) => (
                  <div key={k}>
                    <dt className="text-[12px] text-muted-foreground">{k}</dt>
                    <dd className={cn("num text-[20px] leading-7 font-semibold", tone)}>{v}</dd>
                  </div>
                ))}
                <div className="col-span-2 sm:col-span-4">
                  <p className="text-[12.5px] text-muted-foreground">
                    <span className="num font-medium text-foreground">{f.money(pr.receivedValue)}</span> of <span className="num">{f.money(pr.value)}</span> received at cost
                  </p>
                </div>
              </dl>
            </div>
          </Card>

          <Card title="Lines" description={`${po.lines.length} SKU${po.lines.length === 1 ? "" : "s"} · ordered, received and outstanding`} flush>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-[13px]">
                <thead>
                  <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                    <th className="px-[var(--card-p)] py-2 text-start font-medium">Product</th>
                    <th className="px-3 py-2 text-end font-medium">Ordered</th>
                    <th className="px-3 py-2 text-end font-medium">Received</th>
                    <th className="px-3 py-2 text-end font-medium">Remaining</th>
                    <th className="px-3 py-2 text-end font-medium">Unit cost</th>
                    <th className="px-[var(--card-p)] py-2 text-end font-medium">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {pr.lines.map((l) => {
                    const p = ix.product.get(l.sku)
                    return (
                      <tr key={l.sku} className="border-b">
                        <td className="px-[var(--card-p)] py-2.5">
                          <div className="flex items-center gap-3">
                            {p && <ProductGlyph icon={p.icon} category={p.category} size={36} />}
                            <div className="min-w-0">
                              <EntityLink type="product" id={l.sku} className="block truncate font-medium text-foreground">
                                {p?.name ?? l.sku}
                              </EntityLink>
                              <span className="num text-[12px] text-muted-foreground">{l.sku}</span>
                            </div>
                          </div>
                        </td>
                        <td className="num px-3 text-end">
                          {f.number(l.ordered)} <span className="text-faint-foreground">{p?.unit}</span>
                        </td>
                        <td className={cn("num px-3 text-end", l.received >= l.ordered ? "text-success-fg" : l.received > 0 ? "text-warning-fg" : "")}>
                          {f.number(l.received)}
                          {l.damaged > 0 && <span className="block text-[11.5px] text-critical-fg">{f.number(l.damaged)} damaged</span>}
                        </td>
                        <td className={cn("num px-3 text-end", l.remaining > 0 ? "font-medium" : "text-faint-foreground")}>{l.remaining > 0 ? f.number(l.remaining) : "—"}</td>
                        <td className="num px-3 text-end">{f.money(l.unitCost)}</td>
                        <td className="num px-[var(--card-p)] text-end font-medium">{f.money(l.ordered * l.unitCost)}</td>
                      </tr>
                    )
                  })}
                </tbody>
                <tfoot>
                  <tr>
                    <td className="px-[var(--card-p)] pt-3 pb-4 font-semibold">Total</td>
                    <td className="num px-3 pt-3 pb-4 text-end font-semibold">{f.number(pr.ordered)}</td>
                    <td className="num px-3 pt-3 pb-4 text-end font-semibold">{f.number(pr.received)}</td>
                    <td className="num px-3 pt-3 pb-4 text-end font-semibold">{f.number(pr.remaining)}</td>
                    <td />
                    <td className="num px-[var(--card-p)] pt-3 pb-4 text-end text-[15px] font-semibold">{f.money(pr.value)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </Card>

          <Card title="Receipts" description="Raised, received and still expected">
            <Timeline items={timeline} />
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          {supplier && stats && (
            <Card title="Supplier">
              <EntityLink type="supplier" id={supplier.id} className="text-[15px]">
                {supplier.name}
              </EntityLink>
              <p className="text-[12.5px] text-muted-foreground">
                {supplier.category} · {supplier.city}, {supplier.state}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Chip label="On-time" value={f.percent0(stats.onTimeRate)} good={stats.onTimeRate >= ON_TIME_TARGET} />
                <Chip label="Fill rate" value={f.percent(stats.fillRate)} good={stats.fillRate >= 0.98} />
                <Chip label="Lead time" value={`${f.number1(stats.leadDays)} d`} good={stats.leadDays <= supplier.leadTimeDays + 0.5} />
              </div>
              <Facts
                className="mt-3"
                rows={[
                  ["Contact", supplier.contact.name],
                  ["Email", <a key="e" href={`mailto:${supplier.contact.email}`} className="break-all text-signal-ink hover:underline">{supplier.contact.email}</a>],
                  ["Terms", supplier.terms],
                  ["Open POs", <span key="o" className="num">{stats.open} · {f.money0(stats.openValue)}</span>],
                ]}
              />
            </Card>
          )}
          <MatchCard po={po} match={match} canWrite={canWrite} />
          <Card title="Details">
            <Facts
              rows={[
                ["Ship to", <EntityLink key="w" type="warehouse" id={wh.code}>{wh.name}</EntityLink>],
                ["Carrier", po.carrier],
                ["Expected", <span key="x" className={cn("num", overdue && "text-critical-fg")}>{f.when(po.expectedAt, now)}</span>],
                ["Raised by", USER_NAME.get(po.createdBy) ?? po.createdBy],
                ["Raised", <span key="c" className="num">{f.dateTime(po.createdAt)}</span>],
              ]}
            />
          </Card>
          <Card title="Notes">
            <p className={cn("text-[13px]", !po.notes && "text-muted-foreground")}>{po.notes || "No notes on this purchase order."}</p>
          </Card>
        </aside>
      </div>

      <ActivityCard type="po" id={po.id} />
      <CancelDialog po={po} open={cancelOpen} onOpenChange={setCancelOpen} />
    </Page>
  )
}

function Chip({ label, value, good }: { label: string; value: string; good: boolean }) {
  return (
    <span className={cn("inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-[12px]", good ? "bg-success-bg text-success-fg" : "bg-warning-bg text-warning-fg")}>
      {good ? <Check className="size-3.5" /> : <TriangleAlert className="size-3.5" />}
      {label} <span className="num font-semibold">{value}</span>
    </span>
  )
}

const MATCH_META: Record<MatchState, { family: Family; icon: typeof Check; label: string }> = {
  ok: { family: "success", icon: Check, label: "Matches" },
  partial: { family: "warning", icon: TriangleAlert, label: "Partial" },
  mismatch: { family: "critical", icon: TriangleAlert, label: "Mismatch" },
  missing: { family: "neutral", icon: CircleDashed, label: "Waiting" },
}

/** PO ↔ receipt ↔ invoice, as three linked nodes with the state written out. */
function MatchCard({ po, match, canWrite }: { po: PurchaseOrder; match: ReturnType<typeof threeWayMatch>; canWrite: boolean }) {
  const f = useFormat()
  const nodes: Array<{ key: string; title: string; state: MatchState; detail: string }> = [
    { key: "po", title: "PO", state: match.po, detail: po.status === "draft" ? "Draft" : `${f.number(match.orderedUnits)} ordered` },
    { key: "receipt", title: "Receipt", state: match.receipt, detail: po.receipts.length ? `${f.number(match.receivedUnits)} received` : "Not received" },
    { key: "invoice", title: "Invoice", state: match.invoice, detail: po.invoiced ? `${f.number(match.invoicedUnits)} billed` : "Not received" },
  ]
  const verdict = match.matched
    ? { tone: "text-success-fg", text: "Matched — cleared for payment." }
    : match.invoice === "mismatch"
      ? { tone: "text-critical-fg", text: `Invoice bills ${f.number(match.invoicedUnits)} units but only ${f.number(match.receivedUnits)} arrived. Hold payment for the difference.` }
      : match.receipt === "missing"
        ? { tone: "text-muted-foreground", text: "Waiting for the goods to arrive." }
        : match.invoice === "missing"
          ? { tone: "text-muted-foreground", text: "Waiting for the supplier's invoice." }
          : { tone: "text-warning-fg", text: "Waiting for the rest of the goods." }
  return (
    <Card title="Three-way match" description="Purchase order, goods receipt and supplier invoice">
      <ol className="flex items-start justify-between gap-1">
        {nodes.map((n, i) => {
          const m = MATCH_META[n.state]
          return (
            <li key={n.key} className="relative flex flex-1 flex-col items-center gap-1 text-center">
              {i > 0 && <span aria-hidden className={cn("absolute top-4 h-0.5", n.state === "missing" ? "border-t-2 border-dashed border-border-strong" : "bg-border-strong")} style={{ insetInlineStart: "calc(-50% + 18px)", insetInlineEnd: "calc(50% + 18px)" }} />}
              <span className={cn("relative z-[1] flex size-8 items-center justify-center rounded-full", n.state === "missing" ? "border-2 border-dashed border-border-strong text-faint-foreground" : FAMILY_CLASS[m.family].badge)}>
                <m.icon className="size-4" />
              </span>
              <span className="text-[12.5px] font-semibold">{n.title}</span>
              <span className="text-[11.5px] text-muted-foreground">
                {m.label} · <span className="num">{n.detail}</span>
              </span>
            </li>
          )
        })}
      </ol>
      <p className={cn("mt-3 border-t pt-3 text-[12.5px]", verdict.tone)}>{verdict.text}</p>
      {!po.invoiced && po.receipts.length > 0 && (
        <CanButton variant="outline" size="sm" className="mt-2" allowed={canWrite} reason="Your role can't change purchase orders" onClick={() => markPoInvoiced(po)}>
          <Receipt /> Record supplier invoice
        </CanButton>
      )}
    </Card>
  )
}

function CancelDialog({ po, open, onOpenChange }: { po: PurchaseOrder; open: boolean; onOpenChange: (o: boolean) => void }) {
  const [reason, setReason] = useState("")
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cancel {po.id}?</DialogTitle>
          <DialogDescription>The supplier is told not to ship. The inbound quantity leaves the reorder plan, so suggestions may come back.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="po-cancel">Reason</Label>
          <Textarea id="po-cancel" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Duplicate of PO-2026-00012" />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Keep it
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              setPoStatus(po, "cancelled", reason.trim() ? `Cancelled: ${reason.trim()}` : "Cancelled by operator.")
              onOpenChange(false)
            }}
          >
            <Ban /> Cancel purchase order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

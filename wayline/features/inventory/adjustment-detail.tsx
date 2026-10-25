"use client"

import Link from "next/link"
import { useMemo, useState } from "react"
import { Ban, BookCheck, FileWarning, Paperclip, Search, Send, Stamp } from "lucide-react"
import { Page, PageHeader, Card, Facts, MetaSep, useCrumbs } from "@/components/system/page"
import { RecordActions, StatusStepper, ActivityCard, neighbours } from "@/components/system/detail"
import { StatusBadge } from "@/components/system/status-badge"
import { EntityLink } from "@/components/system/entity"
import { EmptyState, InlineAlert } from "@/components/system/states"
import { ProductGlyph } from "@/components/system/product-glyph"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useDb, useNow } from "@/lib/data/store"
import { useFormat } from "@/lib/format"
import { useCan, useSettings } from "@/lib/settings"
import { ix_ } from "@/lib/data/selectors/ops"
import { adjustmentValue, needsApproval } from "@/lib/data/selectors/inventory"
import { ADJUSTMENT_APPROVAL_VALUE } from "@/lib/domain/thresholds"
import { canonical } from "@/lib/domain/ids"
import { approveAdjustment, rejectAdjustment, submitAdjustment } from "@/lib/api"
import { APPROVER_ROLES, postAdjustment } from "@/lib/api-inventory"
import { ROLES, USERS } from "@/lib/data/seed/catalog"
import { stockKey } from "@/lib/data/indexes"
import { cn } from "@/lib/utils"
import { CanButton, REASON_META, SignedQty, signedMoney } from "./shared"

const USER_NAME = new Map(USERS.map((u) => [u[0], u[1]]))

export function AdjustmentDetail({ id: raw }: { id: string }) {
  const id = canonical(raw)
  const db = useDb()
  const now = useNow(30_000)
  const f = useFormat()
  const ix = ix_(db, now)
  const a = ix.adjustment.get(id)
  const canWrite = useCan("Adjustments", "write")
  const role = useSettings((s) => s.role)
  const canApprove = canWrite && APPROVER_ROLES.has(role)
  const [rejecting, setRejecting] = useState(false)
  useCrumbs([{ label: "Inventory", href: "/inventory-overview" }, { label: "Adjustments", href: "/stock-adjustments" }, { label: id, copy: id }])
  const ids = useMemo(() => db.adjustments.map((x) => x.id), [db])
  const [prev, next] = neighbours(ids, id)

  if (!a)
    return (
      <Page>
        <EmptyState icon={Search} title={`Adjustment ${id} doesn't exist`} description="It may have been created in another browser, or the link has a typo." action={<Button asChild><Link href={`/stock-adjustments?adjustments_q=${encodeURIComponent(raw)}`}><Search /> Search adjustments</Link></Button>} />
      </Page>
    )

  const wh = ix.warehouse.get(a.warehouse)!
  const v = adjustmentValue(db, a)
  const big = needsApproval(v.abs)
  const reason = REASON_META[a.reason]
  const approverText = `Only ${["admin", "ops_manager", "finance"].map((r) => ROLES[r as keyof typeof ROLES].label).join(", ")} roles approve adjustments above ${f.money0(ADJUSTMENT_APPROVAL_VALUE)}. You're signed in as ${ROLES[role].label}.`
  const entries = db.ledger.filter((e) => e.ref.type === "adjustment" && e.ref.id === a.id)
  const flow = big ? ["draft", "pending_approval", "posted"] : ["draft", "posted"]

  const primary =
    a.status === "pending_approval" ? (
      <>
        <CanButton variant="outline" allowed={canApprove} reason={canWrite ? approverText : "Your role can't change adjustments"} onClick={() => setRejecting(true)}>
          <Ban /> Reject
        </CanButton>
        <CanButton allowed={canApprove} reason={canWrite ? approverText : "Your role can't change adjustments"} onClick={() => approveAdjustment(a)}>
          <Stamp /> Approve and post
        </CanButton>
      </>
    ) : a.status === "draft" ? (
      big ? (
        canApprove ? (
          <Button onClick={() => approveAdjustment(a)}>
            <Stamp /> Approve and post
          </Button>
        ) : (
          <CanButton allowed={canWrite} reason="Your role can't change adjustments" onClick={() => submitAdjustment(a)}>
            <Send /> Send for approval
          </CanButton>
        )
      ) : (
        <CanButton allowed={canWrite} reason="Your role can't post adjustments" onClick={() => postAdjustment(a)}>
          <BookCheck /> Post to ledger
        </CanButton>
      )
    ) : null

  return (
    <Page>
      <PageHeader
        id={a.id}
        title={`${reason.label} at ${wh.short}`}
        badge={<StatusBadge vocab="adjustment" status={a.status} size="md" />}
        meta={
          <>
            <SignedQty qty={v.value} format={(x) => f.money(x)} />
            <MetaSep />
            <span>
              Raised {f.when(a.createdAt, now)} by {USER_NAME.get(a.createdBy) ?? a.createdBy}
            </span>
          </>
        }
        actions={
          <>
            {primary}
            <RecordActions type="adjustment" id={a.id} label={a.id} prev={prev} next={next} />
          </>
        }
      />

      {a.status === "pending_approval" && (
        <InlineAlert tone="warning" title={`Needs approval: ${f.money(v.abs)} is above the ${f.money0(ADJUSTMENT_APPROVAL_VALUE)} threshold`}>
          Review the evidence and the note, then approve to post it to the ledger. {canApprove ? "You can approve it." : approverText}
        </InlineAlert>
      )}
      {a.status !== "posted" &&
        a.lines
          .filter((l) => l.qty < 0 && -l.qty > (ix.stock.get(stockKey(l.sku, a.warehouse))?.onHand ?? 0))
          .map((l) => {
            const onHand = ix.stock.get(stockKey(l.sku, a.warehouse))?.onHand ?? 0
            return (
              <InlineAlert key={l.sku} tone="critical" title={`Only ${f.number(onHand)} ${ix.product.get(l.sku)?.unit ?? "units"} of ${l.sku} on hand at ${wh.short}`}>
                Posting −{f.number(-l.qty)} would take the ledger below zero. Recount the bin and correct the quantity before approving.
              </InlineAlert>
            )
          })}
      {a.status === "rejected" && a.rejection && (
        <InlineAlert tone="critical" title={`Rejected by ${USER_NAME.get(a.rejection.by) ?? a.rejection.by} ${f.when(a.rejection.at, now).toLowerCase()}`}>
          {a.rejection.reason} Nothing was written to the ledger; raise a new adjustment once the count is right.
        </InlineAlert>
      )}
      {a.status === "draft" && (
        <InlineAlert tone="info" title="Draft — nothing has changed yet">
          {big ? "It's above the approval threshold, so an approver posts it." : "Post it to write the adjustment rows to the ledger and update on-hand."}
        </InlineAlert>
      )}

      {a.status !== "rejected" && <StatusStepper vocab="adjustment" flow={flow} current={a.status} times={{ draft: a.createdAt, posted: a.postedAt ?? undefined }} />}
      <RejectDialog open={rejecting} onOpenChange={setRejecting} id={a.id} onConfirm={(reason) => rejectAdjustment(a, reason)} />

      <div className="grid gap-[var(--gutter)] lg:grid-cols-[minmax(0,2fr)_minmax(300px,1fr)]">
        <div className="flex min-w-0 flex-col gap-[var(--gutter)]">
          <Card title="Lines" description={`${reason.label}: ${reason.hint.toLowerCase()}`} flush>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-[13px]">
                <thead>
                  <tr className="border-y bg-surface-sunken text-[12px] text-muted-foreground">
                    <th className="px-[var(--card-p)] py-2 text-start font-medium">Product</th>
                    <th className="px-3 py-2 text-end font-medium">On hand now</th>
                    <th className="px-3 py-2 text-end font-medium">Change</th>
                    <th className="px-3 py-2 text-end font-medium">Unit cost</th>
                    <th className="px-[var(--card-p)] py-2 text-end font-medium">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {a.lines.map((l) => {
                    const p = ix.product.get(l.sku)
                    const lvl = ix.stock.get(stockKey(l.sku, a.warehouse))
                    return (
                      <tr key={l.sku} className="border-b last:border-0">
                        <td className="px-[var(--card-p)] py-2.5">
                          <div className="flex items-center gap-3">
                            {p && <ProductGlyph icon={p.icon} category={p.category} size={34} />}
                            <div className="min-w-0">
                              <EntityLink type="product" id={l.sku} className="block truncate font-medium text-foreground">
                                {p?.name ?? l.sku}
                              </EntityLink>
                              <span className="num text-[12px] text-muted-foreground">{l.sku}</span>
                            </div>
                          </div>
                        </td>
                        <td className="num px-3 text-end">{f.number(lvl?.onHand ?? 0)}</td>
                        <td className="px-3 text-end">
                          <SignedQty qty={l.qty} unit={p?.unit} />
                        </td>
                        <td className="num px-3 text-end">{f.money(p?.cost ?? 0)}</td>
                        <td className="px-[var(--card-p)] text-end">
                          <SignedQty qty={l.qty * (p?.cost ?? 0)} format={(x) => f.money(x)} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="Ledger rows" description={a.status === "posted" ? "Written when the adjustment posted" : "Written when it posts"}>
            {entries.length ? (
              <ul className="divide-y">
                {entries.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center justify-between gap-3 py-2 text-[13px] first:pt-0 last:pb-0">
                    <span className="num text-muted-foreground">{e.id}</span>
                    <EntityLink type="product" id={e.sku} />
                    <span>{ix.warehouse.get(e.warehouse)?.short}</span>
                    <SignedQty qty={e.qty} />
                    <span className="num text-[12px] text-faint-foreground">{f.when(e.at, now)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-[13px] text-muted-foreground">Nothing in the ledger yet. On-hand at {wh.name} is unchanged until this posts.</p>
            )}
          </Card>
        </div>

        <aside className="flex min-w-0 flex-col gap-[var(--gutter)] lg:sticky lg:top-4 lg:self-start">
          <Card title="Approval">
            <Facts
              rows={[
                ["Value", <span key="v" className="num">{signedMoney(f, v.value)}</span>],
                ["Threshold", <span key="t" className="num">{f.money0(ADJUSTMENT_APPROVAL_VALUE)}</span>],
                ["Needs approval", big ? "Yes" : "No"],
                ["Raised by", USER_NAME.get(a.createdBy) ?? a.createdBy],
                ["Approved by", a.approvedBy ? USER_NAME.get(a.approvedBy) ?? a.approvedBy : big ? (a.status === "posted" ? "—" : "Waiting") : "Not needed"],
                ["Posted", a.postedAt ? <span key="p" className="num">{f.dateTime(a.postedAt)}</span> : "Not yet"],
              ]}
            />
          </Card>
          <Card title="Evidence">
            {a.evidence ? (
              <p className="flex items-center gap-2 rounded-[10px] border bg-surface-sunken px-3 py-2.5 text-[13px]">
                <Paperclip className="size-4 shrink-0 text-muted-foreground" />
                <span className="num min-w-0 flex-1 truncate">{a.evidence}</span>
              </p>
            ) : (
              <p className={cn("flex items-start gap-2 text-[13px]", big ? "text-warning-fg" : "text-muted-foreground")}>
                {big && <FileWarning className="mt-0.5 size-4 shrink-0" />}
                {big ? "No evidence attached — required above the threshold." : "None attached. Not required at this value."}
              </p>
            )}
          </Card>
          <Card title="Details">
            <Facts
              rows={[
                ["Warehouse", <EntityLink key="w" type="warehouse" id={wh.code}>{wh.name}</EntityLink>],
                ["Reason", reason.label],
                ["Units", <SignedQty key="u" qty={v.units} />],
              ]}
            />
            <p className={cn("mt-3 border-t pt-3 text-[13px]", !a.note && "text-muted-foreground")}>{a.note || "No note."}</p>
          </Card>
        </aside>
      </div>
      <ActivityCard type="adjustment" id={a.id} />
    </Page>
  )
}

function RejectDialog({ open, onOpenChange, id, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; id: string; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState("")
  const ok = reason.trim().length >= 4
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Reject {id}?</DialogTitle>
          <DialogDescription>Nothing is written to the ledger. The person who raised it sees your reason.</DialogDescription>
        </DialogHeader>
        <div className="space-y-1.5">
          <Label htmlFor="reject-reason">Reason</Label>
          <Textarea id="reject-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What should be checked before it's raised again" rows={3} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="destructive"
            disabled={!ok}
            onClick={() => {
              onConfirm(reason.trim().replace(/([^.!?])$/, "$1."))
              setReason("")
              onOpenChange(false)
            }}
          >
            <Ban /> Reject
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

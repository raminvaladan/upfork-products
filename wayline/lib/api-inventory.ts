"use client"

/**
 * Inventory writes that `lib/api.ts` doesn't cover yet: products, PO status changes, posting drafts and
 * reconciliation counts. Same contract as the rest of the mock API: optimistic, latency, Undo, activity log.
 */
import type { Mutation } from "@/lib/data/mutations"
import type { Product, PurchaseOrder, StockAdjustment } from "@/lib/domain/types"
import { PO_STATUS, type POStatus } from "@/lib/domain/status"
import { activity, createAdjustment, me, now, write } from "@/lib/api"

// ── Products ───────────────────────────────────────────────────────────────────────────────────────────────
export async function saveProduct(product: Product, isNew: boolean, diff?: Array<{ field: string; from: string; to: string }>) {
  await write(
    [
      { t: "product.upsert", at: now(), product },
      activity("inventory", isNew ? "created" : "updated", { type: "product", id: product.sku }, `${isNew ? "Created" : "Updated"} ${product.sku} · ${product.name}`, diff?.length ? diff : undefined),
    ],
    {
      success: isNew ? `${product.sku} created` : `${product.sku} saved`,
      description: isNew ? "It's stocked at every warehouse with zero on hand. Raise a PO to bring it in." : undefined,
      undo: !isNew,
    },
  )
  return product.sku
}

// ── Purchase orders ────────────────────────────────────────────────────────────────────────────────────────
const PO_VERB: Partial<Record<POStatus, string>> = {
  confirmed: "Confirmed",
  in_transit: "Marked in transit",
  cancelled: "Cancelled",
}

export function setPoStatus(po: PurchaseOrder, to: POStatus, reason?: string) {
  const list: Mutation[] = [
    { t: "po.update", at: now(), id: po.id, patch: { status: to, notes: reason ? [po.notes, reason].filter(Boolean).join(" ") : po.notes } },
    activity("inventory", PO_STATUS[to].label.toLowerCase(), { type: "po", id: po.id }, `${PO_VERB[to] ?? PO_STATUS[to].label} ${po.id}${reason ? ` — ${reason}` : ""}`, [{ field: "Status", from: PO_STATUS[po.status].label, to: PO_STATUS[to].label }]),
  ]
  return write(list, { success: `${po.id} → ${PO_STATUS[to].label}`, undo: true })
}

export function markPoInvoiced(po: PurchaseOrder) {
  return write(
    [
      { t: "po.update", at: now(), id: po.id, patch: { invoiced: true } },
      activity("inventory", "invoiced", { type: "po", id: po.id }, `Recorded the supplier invoice for ${po.id}`, [{ field: "Invoice", from: "Not received", to: "Received" }]),
    ],
    { success: "Invoice recorded", description: "The three-way match was updated.", undo: true },
  )
}

// ── Adjustments ────────────────────────────────────────────────────────────────────────────────────────────
/** Posts a draft adjustment (at or under the approval threshold) to the ledger. */
export function postAdjustment(a: StockAdjustment) {
  return write(
    [
      { t: "adjustment.post", at: now(), id: a.id, by: me(), approvedBy: null },
      activity("inventory", "posted", { type: "adjustment", id: a.id }, `Posted ${a.id} · ${a.reason.replace(/_/g, " ")}`, [{ field: "Status", from: "Draft", to: "Posted" }]),
    ],
    { success: `${a.id} posted`, description: "Adjustment rows are in the stock ledger.", undo: true },
  )
}

/**
 * A count adjustment raised from the Reconcile view. The bins were counted, so only the ledger should move to
 * meet the count: `ledgerOnly` travels with the adjustment so posting (now, or after approval) writes the
 * ledger row without moving the bins a second time.
 */
export function createCountAdjustment(a: Omit<StockAdjustment, "id">, post: boolean) {
  const adj: Omit<StockAdjustment, "id"> & { ledgerOnly: true } = { ...a, ledgerOnly: true }
  return createAdjustment(adj, post)
}

/** Who may approve adjustments above the threshold (on top of write permission on Adjustments). */
export const APPROVER_ROLES = new Set(["admin", "ops_manager", "finance"])

"use client"

/**
 * The mock API's write path. Every change goes through here: applied optimistically, confirmed after the
 * configured latency (NEXT_PUBLIC_MOCK_LATENCY_MS, default 250 ms), rolled back with an error toast when
 * `?fail=1` is in the URL, and offered back as "Undo". Swap these functions for real fetches to go live
 * (see docs/BACKEND.md); the screens don't change.
 */
import { toast } from "sonner"
import { useData, useClock } from "@/lib/data/store"
import { useSettings } from "@/lib/settings"
import type { Mutation } from "@/lib/data/mutations"
import type { ActivityEvent, EntityType, Order, ProofOfDelivery, Receipt, Route, Shipment, StockAdjustment, StockTransfer, PurchaseOrder } from "@/lib/domain/types"
import type { OrderStatus } from "@/lib/domain/status"
import { ORDER_STATUS } from "@/lib/domain/status"
import { trackingCode } from "@/lib/domain/ids"
import { createRng } from "@/lib/data/seed/rng"
import { MINUTE, HOUR } from "@/lib/data/time"

const LATENCY = Number(process.env.NEXT_PUBLIC_MOCK_LATENCY_MS ?? 250)
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const shouldFail = () => typeof location !== "undefined" && new URLSearchParams(location.search).has("fail")

export const now = () => useClock.getState().now || Date.now()
export const me = () => useSettings.getState().userId

let seq = 0
const activity = (module: ActivityEvent["module"], action: string, entity: { type: EntityType; id: string }, summary: string, diff?: ActivityEvent["diff"]): Mutation => ({
  t: "activity",
  at: now(),
  event: { id: `EVT-U${Date.now().toString(36)}${seq++}`, at: now(), actor: me(), module, action, entity, summary, diff },
})

interface WriteOpts {
  success?: string
  description?: string
  undo?: boolean
  silent?: boolean
}

async function write(list: Mutation[], opts: WriteOpts = {}) {
  const store = useData.getState()
  store.commit(list)
  await sleep(LATENCY)
  if (shouldFail()) {
    useData.getState().revert(list)
    toast.error("Couldn't save the change", { description: "The server didn't respond (demo failure mode: remove ?fail from the URL)." })
    throw new Error("mock failure")
  }
  if (!opts.silent && opts.success)
    toast.success(opts.success, {
      description: opts.description,
      action: opts.undo ? { label: "Undo", onClick: () => useData.getState().revert(list) } : undefined,
    })
}

// ── Exceptions ─────────────────────────────────────────────────────────────────────────────────────────────
export function acknowledgeException(id: string) {
  return write([{ t: "exception.state", at: now(), id, override: { state: "acknowledged", by: me(), at: now() } }], { success: "Acknowledged", description: "You're now the owner.", undo: true })
}
export function assignException(id: string, owner: string, name: string) {
  return write([{ t: "exception.state", at: now(), id, override: { state: "acknowledged", by: me(), at: now(), owner } }], { success: `Assigned to ${name}`, undo: true })
}
export function snoozeException(id: string, hours: number) {
  return write([{ t: "exception.state", at: now(), id, override: { state: "snoozed", by: me(), at: now(), until: now() + hours * HOUR } }], { success: `Snoozed for ${hours} h`, undo: true })
}
export function resolveException(id: string, note: string) {
  return write([{ t: "exception.state", at: now(), id, override: { state: "resolved", by: me(), at: now(), note } }], { success: "Resolved", description: note || undefined, undo: true })
}

// ── Orders & shipments ─────────────────────────────────────────────────────────────────────────────────────
export function transitionOrder(o: Order, to: OrderStatus, reason?: string, opts: WriteOpts = {}) {
  return write(
    [
      { t: "order.status", at: now(), id: o.id, to, reason, by: me() },
      activity("orders", ORDER_STATUS[to].label.toLowerCase(), { type: "order", id: o.id }, `${ORDER_STATUS[to].label}: ${o.id}${reason ? ` — ${reason}` : ""}`, [{ field: "Status", from: ORDER_STATUS[o.status].label, to: ORDER_STATUS[to].label }]),
    ],
    { success: opts.success ?? `${o.id} → ${ORDER_STATUS[to].label}`, undo: true, ...opts },
  )
}

export function bulkTransition(orders: Order[], to: OrderStatus) {
  const list: Mutation[] = orders.flatMap((o) => [
    { t: "order.status", at: now(), id: o.id, to, by: me() } as Mutation,
    activity("orders", ORDER_STATUS[to].label.toLowerCase(), { type: "order", id: o.id }, `${ORDER_STATUS[to].label}: ${o.id}`, [{ field: "Status", from: ORDER_STATUS[o.status].label, to: ORDER_STATUS[to].label }]),
  ])
  return write(list, { success: `${orders.length} order${orders.length === 1 ? "" : "s"} → ${ORDER_STATUS[to].label}`, undo: true })
}

export function nextId(prefix: string, existing: string[], start: number) {
  let max = start - 1
  for (const id of existing) {
    const m = id.match(/(\d+)$/)
    if (m && id.startsWith(prefix) && +m[1] >= start) max = Math.max(max, +m[1])
  }
  return `${prefix}${max + 1}`
}

export async function createOrder(order: Omit<Order, "id">) {
  const db = useData.getState().db!
  const prefix = useSettings.getState().numbering.order
  const id = nextId(`${prefix}-`, db.orders.map((o) => o.id), 90001)
  const o: Order = { ...order, id }
  await write([{ t: "order.create", at: now(), order: o }, activity("orders", "created", { type: "order", id }, `Created ${id} (manual)`)], { success: `${id} created`, description: "It's in Orders with the status you chose." })
  return id
}

export async function createShipments(o: Order, parts: Array<{ packages: Order["packages"] }>) {
  const db = useData.getState().db!
  const prefix = useSettings.getState().numbering.shipment
  const rng = createRng(Date.now() & 0xffff)
  const ids: string[] = []
  const list: Mutation[] = []
  let all = db.shipments.map((s) => s.id)
  for (const p of parts) {
    const id = nextId(`${prefix}-`, all, 90001)
    all = [...all, id]
    ids.push(id)
    const s: Shipment = {
      id,
      order: o.id,
      tracking: trackingCode(rng.next),
      route: null,
      stop: null,
      status: "scheduled",
      events: [{ at: now(), type: "created", label: "Shipment created", actor: me() }],
      pod: null,
      failReason: null,
      attempts: 0,
      packages: p.packages,
      weightKg: p.packages.reduce((a, x) => a + x.weightKg, 0),
      createdAt: now(),
    }
    list.push({ t: "shipment.create", at: now(), shipment: s })
  }
  if (o.status !== "ready") list.push({ t: "order.status", at: now(), id: o.id, to: "ready", by: me() })
  list.push(activity("shipments", "created", { type: "order", id: o.id }, `Created ${ids.join(", ")} from ${o.id}`))
  await write(list, { success: `${ids.length} shipment${ids.length === 1 ? "" : "s"} created`, description: "Add them to a route in the planner to dispatch." })
  return ids
}

export function markDelivered(s: Shipment, pod: Omit<ProofOfDelivery, "at">) {
  const at = now()
  return write(
    [
      { t: "shipment.deliver", at, id: s.id, pod: { ...pod, at }, by: me() },
      { t: "shipment.event", at, id: s.id, event: { at, type: "delivered", label: `Delivered — signed by ${pod.recipient}`, lngLat: pod.lngLat, actor: me() } },
      activity("shipments", "delivered", { type: "shipment", id: s.id }, `Marked ${s.id} delivered`),
    ],
    { success: `${s.id} delivered`, description: `Proof of delivery recorded for ${pod.recipient}.`, undo: true },
  )
}

export function failAttempt(s: Shipment, reason: string) {
  return write(
    [
      { t: "shipment.fail", at: now(), id: s.id, reason, by: me() },
      { t: "shipment.event", at: now() + 1, id: s.id, event: { at: now() + 1, type: "rescheduled", label: "Re-attempt scheduled for tomorrow, 10:00–14:00", actor: me() } },
      activity("shipments", "failed attempt", { type: "shipment", id: s.id }, `Failed attempt on ${s.id} — ${reason}`),
    ],
    { success: "Failed attempt recorded", description: "The customer was notified and a re-attempt is booked for tomorrow.", undo: true },
  )
}

export function notifyCustomers(vehicle: string, count: number) {
  return write([activity("shipments", "notified", { type: "vehicle", id: vehicle }, `Sent delay notices to ${count} customers on ${vehicle}`)], {
    success: `${count} customers notified`,
    description: "SMS and email with the new ETA window (demo — nothing is sent).",
  })
}

export function shipmentNote(s: Shipment, label: string, type: Shipment["events"][number]["type"] = "note") {
  return write([{ t: "shipment.event", at: now(), id: s.id, event: { at: now(), type, label, actor: me() } }], { success: "Added to the timeline" })
}

// ── Routes ─────────────────────────────────────────────────────────────────────────────────────────────────
export async function saveRoute(route: Route, isNew: boolean, dispatch: boolean) {
  const list: Mutation[] = [isNew ? { t: "route.create", at: now(), route } : { t: "route.update", at: now(), id: route.id, patch: route }]
  // Shipments ride on the route: link (or create) one per stop.
  const db = useData.getState().db!
  const rng = createRng(Date.now() & 0xffff)
  let all = db.shipments.map((s) => s.id)
  const stops = route.stops.map((st, i) => {
    if (st.shipment) return st
    const existing = db.shipments.find((s) => s.order === st.order && !s.route)
    if (existing) return { ...st, shipment: existing.id }
    const id = nextId(`${useSettings.getState().numbering.shipment}-`, all, 90001)
    all = [...all, id]
    const o = db.orders.find((x) => x.id === st.order)!
    list.push({
      t: "shipment.create",
      at: now(),
      shipment: { id, order: o.id, tracking: trackingCode(rng.next), route: route.id, stop: i, status: "scheduled", events: [], pod: null, failReason: null, attempts: 0, packages: o.packages, weightKg: o.packages.reduce((a, p) => a + p.weightKg, 0), createdAt: now() },
    })
    return { ...st, shipment: id }
  })
  list[0] = isNew ? { t: "route.create", at: now(), route: { ...route, stops } } : { t: "route.update", at: now(), id: route.id, patch: { ...route, stops } }
  for (const st of stops) {
    const o = db.orders.find((x) => x.id === st.order)
    if (o && (o.status === "confirmed" || o.status === "pending_review")) list.push({ t: "order.status", at: now(), id: o.id, to: "ready", by: me() })
  }
  list.push(activity("routes", dispatch ? "dispatched" : isNew ? "planned" : "updated", { type: "route", id: route.id }, `${dispatch ? "Dispatched" : isNew ? "Planned" : "Updated"} ${route.id} · ${route.stops.length} stops on ${route.vehicle}`))
  await write(list, { success: dispatch ? `${route.id} dispatched` : `${route.id} saved`, description: dispatch ? `${route.vehicle} is live on the map.` : undefined })
}

export function resequence(route: Route, order: number[]) {
  const stops = order.map((i) => route.stops[i])
  // Re-plan arrivals keeping the same leg durations in the new order (estimated).
  let t = Math.max(now(), route.departAt)
  const done = route.stops.filter((s) => s.outcome).length
  const planned = stops.map((s, i) => {
    if (i < done) return s
    t += 14 * MINUTE
    const at = t
    t += s.serviceMin * MINUTE
    return { ...s, plannedAt: at }
  })
  return write([{ t: "route.update", at: now(), id: route.id, patch: { stops: planned, geometry: null } }, activity("routes", "re-sequenced", { type: "route", id: route.id }, `Re-sequenced remaining stops on ${route.id}`)], {
    success: "Remaining stops re-sequenced",
    description: "New ETAs sent to the driver app. Road paths for changed legs are estimated.",
    undo: true,
  })
}

export function reassignStop(from: Route, to: Route, stopIndex: number) {
  const stop = from.stops[stopIndex]
  const last = to.stops[to.stops.length - 1]
  const plannedAt = Math.max(now() + 25 * MINUTE, (last?.plannedAt ?? to.departAt) + 20 * MINUTE)
  return write(
    [
      { t: "route.update", at: now(), id: from.id, patch: { stops: from.stops.filter((_, i) => i !== stopIndex) } },
      { t: "route.update", at: now(), id: to.id, patch: { stops: [...to.stops, { ...stop, plannedAt }], endAt: Math.max(to.endAt, plannedAt + 45 * MINUTE) } },
      activity("routes", "reassigned", { type: "order", id: stop.order }, `Moved ${stop.order} from ${from.vehicle} to ${to.vehicle}`),
    ],
    { success: `${stop.order} moved to ${to.vehicle}`, description: "Both drivers' apps were updated.", undo: true },
  )
}

// ── Inventory ──────────────────────────────────────────────────────────────────────────────────────────────
export function receivePo(po: PurchaseOrder, receipt: Omit<Receipt, "id" | "at" | "user">) {
  const r: Receipt = { ...receipt, id: `RCV-${po.id.slice(3)}-${po.receipts.length + 1}`, at: now(), user: me() }
  const units = r.lines.reduce((a, l) => a + l.qty, 0)
  return write([{ t: "po.receive", at: now(), id: po.id, receipt: r }, activity("inventory", "received", { type: "po", id: po.id }, `Received ${units} units on ${po.id}`)], {
    success: `${units} units received`,
    description: "Receipt rows are in the stock ledger; on-hand updated.",
  })
}

export async function createPo(po: Omit<PurchaseOrder, "id">) {
  const db = useData.getState().db!
  const y = new Date(now()).getFullYear()
  const prefix = `${useSettings.getState().numbering.po}-${y}-`
  const id = nextId(prefix, db.pos.map((p) => p.id), 90001)
  await write([{ t: "po.create", at: now(), po: { ...po, id } }, activity("inventory", "created", { type: "po", id }, `Created ${id} for ${po.lines.length} lines`)], { success: `${id} created` })
  return id
}

export async function createTransfer(t: Omit<StockTransfer, "id">, dispatch: boolean) {
  const db = useData.getState().db!
  const y = new Date(now()).getFullYear()
  const id = nextId(`${useSettings.getState().numbering.transfer}-${y}-`, db.transfers.map((x) => x.id), 90001)
  const list: Mutation[] = [{ t: "transfer.create", at: now(), transfer: { ...t, id } }]
  if (dispatch) list.push({ t: "transfer.dispatch", at: now(), id, by: me() })
  list.push(activity("inventory", dispatch ? "dispatched" : "created", { type: "transfer", id }, `${dispatch ? "Dispatched" : "Created"} ${id} ${t.from} → ${t.to}`))
  await write(list, { success: `${id} ${dispatch ? "dispatched" : "saved as draft"}` })
  return id
}
export function dispatchTransfer(t: StockTransfer) {
  return write([{ t: "transfer.dispatch", at: now(), id: t.id, by: me() }, activity("inventory", "dispatched", { type: "transfer", id: t.id }, `Dispatched ${t.id}`)], { success: `${t.id} dispatched`, description: "Transfer-out rows written to the ledger." })
}
export function receiveTransfer(t: StockTransfer) {
  return write([{ t: "transfer.receive", at: now(), id: t.id, by: me() }, activity("inventory", "received", { type: "transfer", id: t.id }, `Received ${t.id}`)], { success: `${t.id} received`, description: "Transfer-in rows written to the ledger." })
}

export async function createAdjustment(a: Omit<StockAdjustment, "id">, post: boolean) {
  const db = useData.getState().db!
  const y = new Date(now()).getFullYear()
  const id = nextId(`${useSettings.getState().numbering.adjustment}-${y}-`, db.adjustments.map((x) => x.id), 90001)
  const list: Mutation[] = [{ t: "adjustment.create", at: now(), adjustment: { ...a, id } }]
  if (post) list.push({ t: "adjustment.post", at: now(), id, by: me(), approvedBy: null })
  list.push(activity("inventory", post ? "posted" : a.status === "pending_approval" ? "submitted" : "drafted", { type: "adjustment", id }, `${post ? "Posted" : "Saved"} ${id}`))
  await write(list, { success: post ? `${id} posted` : a.status === "pending_approval" ? `${id} sent for approval` : `${id} saved` })
  return id
}
export function submitAdjustment(a: StockAdjustment) {
  return write([{ t: "adjustment.update", at: now(), id: a.id, patch: { status: "pending_approval" } }, activity("inventory", "submitted", { type: "adjustment", id: a.id }, `Sent ${a.id} for approval`)], { success: `${a.id} sent for approval` })
}
export function rejectAdjustment(a: StockAdjustment, reason: string) {
  return write([{ t: "adjustment.update", at: now(), id: a.id, patch: { status: "rejected", rejection: { at: now(), by: me(), reason } } }, activity("inventory", "rejected", { type: "adjustment", id: a.id }, `Rejected ${a.id}: ${reason}`)], { success: `${a.id} rejected`, description: "Nothing was written to the ledger." })
}
export function approveAdjustment(a: StockAdjustment) {
  return write([{ t: "adjustment.post", at: now(), id: a.id, by: me(), approvedBy: me() }, activity("inventory", "approved", { type: "adjustment", id: a.id }, `Approved and posted ${a.id}`)], { success: `${a.id} approved and posted` })
}

export { write, activity }

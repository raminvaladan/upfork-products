/**
 * The exceptions engine: rules over live data that produce typed, prioritised "needs attention" items with a
 * suggested resolution. Counts feed the sidebar badge, Operations' needs-attention strip, the Live Map alerts
 * rail and the notifications center.
 */
import type { DB } from "@/lib/data/db-types"
import type { EntityType, LngLat } from "@/lib/domain/types"
import type { ExceptionState, Severity } from "@/lib/domain/status"
import { CAPACITY_CRITICAL, DELAY_MINUTES, EXCURSION_MINUTES } from "@/lib/domain/thresholds"
import { SITE_BY_ID, WAREHOUSE_BY_CODE } from "@/lib/data/network"
import { distance } from "@/lib/geo/geo"
import { DAY, HOUR, MINUTE } from "@/lib/data/time"
import { DOC_LABEL, docsState, ix_, routeLive, vehicleLive } from "./ops"
import { allStockRows, inbound, poOrdered, poReceived, warehouseLoad } from "./metrics"
import { reservations } from "./metrics"

export type ExceptionType =
  | "sla_risk"
  | "delay"
  | "failed_attempt"
  | "compliance_expired"
  | "compliance_expiring"
  | "temperature"
  | "stock_out"
  | "po_short"
  | "po_late"
  | "capacity"
  | "approval"
  | "review_backlog"

export const EXCEPTION_TYPE_LABEL: Record<ExceptionType, string> = {
  sla_risk: "SLA risk",
  delay: "Delay",
  failed_attempt: "Failed attempt",
  compliance_expired: "Compliance expired",
  compliance_expiring: "Compliance expiring",
  temperature: "Temperature excursion",
  stock_out: "Stock-out",
  po_short: "PO received short",
  po_late: "Inbound late",
  capacity: "Capacity",
  approval: "Approval needed",
  review_backlog: "Orders waiting",
}

export interface Ref {
  type: EntityType
  id: string
}

export interface Suggestion {
  text: string
  action: "reassign" | "reattempt" | "transfer" | "notify" | "renew" | "call_driver" | "rebalance" | "approve" | "review" | "chase"
  label: string
}

export interface OpsException {
  id: string
  type: ExceptionType
  severity: Severity
  title: string
  detail: string
  entity: Ref
  related: Ref[]
  /** When the condition started. */
  at: number
  /** Resolve-by time for SLA-bound exceptions. */
  dueAt: number | null
  owner: string
  suggestion: Suggestion | null
  lngLat: LngLat | null
  module: "fleet" | "orders" | "inventory" | "warehouses"
}

export interface ExceptionOverride {
  state: ExceptionState
  by: string
  at: number
  note?: string
  until?: number
  owner?: string
}

export function rawExceptions(db: DB, now: number): OpsException[] {
  const ix = ix_(db, now)
  const out: OpsException[] = []

  // Routes: delays and SLA risk.
  for (const r of ix.todayRoutes) {
    const rl = routeLive(db, r, now)
    if (rl.status !== "dispatched" || !rl.departed) continue
    const vehicle = ix.vehicle.get(r.vehicle)!
    const driver = ix.driver.get(r.driver)
    const where = rl.next ? SITE_BY_ID.get(rl.next.site) : null
    const lastDone = [...rl.stops].reverse().find((s) => s.state === "done" || s.state === "failed")
    const pos = lastDone ? SITE_BY_ID.get(lastDone.site)!.lngLat : WAREHOUSE_BY_CODE.get(r.warehouse)!.lngLat
    if (rl.delayMin >= DELAY_MINUTES) {
      const ev = r.delays.find((d) => d.at <= now)
      out.push({
        id: `EX-DLY-${r.vehicle}`,
        type: "delay",
        severity: rl.delayMin >= 30 ? "critical" : "warning",
        title: `${r.vehicle} running ${rl.delayMin} min late`,
        detail: `${ev?.cause ?? "Traffic"} on ${ev?.road ?? "the route"}. ${driver?.name ?? "Driver"} is ${rl.done} of ${rl.total} stops in.`,
        entity: { type: "vehicle", id: r.vehicle },
        related: [{ type: "route", id: r.id }, ...(driver ? [{ type: "driver" as const, id: driver.id }] : [])],
        at: ev?.at ?? now - 20 * MINUTE,
        dueAt: null,
        owner: r.warehouse === "WH-NJ-N" ? "USR-04" : "USR-03",
        suggestion: { text: `Send delay notices to the ${rl.total - rl.done} customers still waiting, with the new ETAs.`, action: "notify", label: "Notify customers" },
        lngLat: pos,
        module: "fleet",
      })
    }
    if (rl.atRisk > 0) {
      const risky = rl.stops.filter((s) => s.atRisk)
      // Suggest the nearest other vehicle from any warehouse that is moving with spare capacity.
      const target = SITE_BY_ID.get(risky[0].site)!
      let best: { id: string; km: number; spare: number } | null = null
      for (const other of ix.todayRoutes) {
        if (other.id === r.id) continue
        const ol = routeLive(db, other, now)
        if (ol.status !== "dispatched" || !ol.departed || ol.atRisk > 0 || ol.delayMin >= 10) continue
        const ov = ix.vehicle.get(other.vehicle)!
        // Same class of vehicle: no bikes for pallets, no reefers for dry freight.
        if ((ov.type === "bike") !== (vehicle.type === "bike") || (ov.type === "reefer") !== (vehicle.type === "reefer")) continue
        const od = [...ol.stops].reverse().find((s) => s.state === "done")
        const at = od ? SITE_BY_ID.get(od.site)!.lngLat : WAREHOUSE_BY_CODE.get(other.warehouse)!.lngLat
        const km = distance(at, target.lngLat) / 1000
        const load = ol.stops.filter((s) => s.state !== "done" && s.state !== "failed").reduce((a, s) => a + (ix.order.get(s.order)?.packages.reduce((b, p) => b + p.weightKg, 0) ?? 0), 0)
        const spare = ov.capacityKg - load
        if (spare < 150) continue
        if (!best || km < best.km) best = { id: ov.id, km, spare }
      }
      const saves = Math.max(8, Math.round(rl.projectedMin * 0.7))
      out.push({
        id: `EX-SLA-${r.id}`,
        type: "sla_risk",
        severity: "critical",
        title: `${risky.length} deliver${risky.length === 1 ? "y" : "ies"} at risk on ${r.vehicle}`,
        detail: `ETAs pass the promised window at ${risky.map((s) => SITE_BY_ID.get(s.site)!.area).join(", ")}.`,
        entity: { type: "route", id: r.id },
        related: [{ type: "vehicle", id: r.vehicle }, ...risky.map((s) => ({ type: "order" as const, id: s.order }))],
        at: r.delays.find((d) => d.at <= now)?.at ?? now - 10 * MINUTE,
        dueAt: Math.min(...risky.map((s) => s.windowTo)),
        owner: r.warehouse === "WH-NJ-N" ? "USR-04" : "USR-03",
        suggestion: best
          ? { text: `Reassign ${risky[0].order} to ${best.id} — ${best.km.toFixed(1)} km away with ${Math.round(best.spare)} kg spare; saves about ${saves} min.`, action: "reassign", label: `Reassign to ${best.id}` }
          : { text: `Notify the customers and offer a later window.`, action: "notify", label: "Notify customers" },
        lngLat: where?.lngLat ?? pos,
        module: "orders",
      })
    }
    // Failed attempts today.
    for (const s of rl.stops) {
      if (s.state !== "failed") continue
      const sh = ix.shipment.get(s.shipment)
      out.push({
        id: `EX-FAIL-${s.shipment}`,
        type: "failed_attempt",
        severity: "warning",
        title: `Failed delivery — ${(sh?.failReason ?? "customer not available").toLowerCase()}`,
        detail: `${s.shipment} for ${ix.client.get(ix.order.get(s.order)?.client ?? "")?.name ?? "client"} at ${SITE_BY_ID.get(s.site)!.street}.`,
        entity: { type: "shipment", id: s.shipment },
        related: [{ type: "order", id: s.order }, { type: "route", id: r.id }],
        at: s.leaveAt,
        dueAt: s.leaveAt + 4 * HOUR,
        owner: "USR-08",
        suggestion: { text: `Re-attempt tomorrow 10:00–14:00 on ${r.vehicle}, which runs the same corridor.`, action: "reattempt", label: "Schedule re-attempt" },
        lngLat: SITE_BY_ID.get(s.site)!.lngLat,
        module: "orders",
      })
    }
  }

  // Compliance: vehicles and drivers.
  for (const v of db.vehicles) {
    const docs = docsState(v.docs, now)
    for (const d of docs.expired)
      out.push({
        id: `EX-CMP-${d.id}`,
        type: "compliance_expired",
        severity: "critical",
        title: `${v.id} blocked — ${DOC_LABEL[d.kind].toLowerCase()} expired`,
        detail: `Expired ${Math.max(1, Math.round((now - d.expiresAt) / DAY))} days ago. The vehicle can't be assigned until it's renewed.`,
        entity: { type: "vehicle", id: v.id },
        related: [],
        at: d.expiresAt,
        dueAt: null,
        owner: "USR-02",
        suggestion: { text: `Book the ${DOC_LABEL[d.kind].toLowerCase()} and upload the new certificate; the block lifts automatically.`, action: "renew", label: "Schedule renewal" },
        lngLat: WAREHOUSE_BY_CODE.get(v.home)!.lngLat,
        module: "fleet",
      })
    for (const d of docs.expiring) {
      const days = Math.ceil((d.expiresAt - now) / DAY)
      if (days > 10) continue
      out.push({
        id: `EX-EXP-${d.id}`,
        type: "compliance_expiring",
        severity: "warning",
        title: `${v.id} ${DOC_LABEL[d.kind].toLowerCase()} expires in ${days} day${days === 1 ? "" : "s"}`,
        detail: `After expiry the vehicle is blocked from dispatch.`,
        entity: { type: "vehicle", id: v.id },
        related: [],
        at: d.expiresAt - 30 * DAY,
        dueAt: d.expiresAt,
        owner: "USR-02",
        suggestion: { text: `Renew the ${DOC_LABEL[d.kind].toLowerCase()} before ${new Date(d.expiresAt).toDateString().slice(4, 10)}.`, action: "renew", label: "Start renewal" },
        lngLat: null,
        module: "fleet",
      })
    }
  }
  for (const d of db.drivers) {
    const docs = docsState(d.docs, now)
    for (const doc of docs.expired)
      out.push({
        id: `EX-CMP-${doc.id}`,
        type: "compliance_expired",
        severity: "critical",
        title: `${d.name} blocked — ${DOC_LABEL[doc.kind].toLowerCase()} expired`,
        detail: `Expired ${Math.max(1, Math.round((now - doc.expiresAt) / DAY))} days ago. Can't be dispatched until renewed.`,
        entity: { type: "driver", id: d.id },
        related: [],
        at: doc.expiresAt,
        dueAt: null,
        owner: "USR-02",
        suggestion: { text: `Book a DOT medical exam; the nearest clinic has slots tomorrow morning.`, action: "renew", label: "Book exam" },
        lngLat: null,
        module: "fleet",
      })
  }

  // Reefer temperature excursions (current).
  for (const t of db.temps) {
    const v = ix.vehicle.get(t.vehicle)!
    if (!v.tempRange) continue
    const i = Math.floor((now - t.start) / (5 * MINUTE))
    if (i < 0 || i >= t.readings.length) continue
    const [lo, hi] = v.tempRange
    let run = 0
    let peak = t.readings[i]
    for (let k = i; k >= 0 && (t.readings[k] > hi || t.readings[k] < lo); k--) {
      run++
      peak = Math.max(peak, t.readings[k])
    }
    if (run * 5 < EXCURSION_MINUTES) continue
    const live = vehicleLive(db, v, now)
    out.push({
      id: `EX-TMP-${v.id}`,
      type: "temperature",
      severity: "critical",
      title: `${v.id} at ${t.readings[i].toFixed(1)} °C — above ${hi} °C for ${run * 5} min`,
      detail: `Chilled load (range ${lo}–${hi} °C), peak ${peak.toFixed(1)} °C. ${live.driver?.name ?? "Driver"} is on the route.`,
      entity: { type: "vehicle", id: v.id },
      related: live.route ? [{ type: "route", id: live.route.route.id }] : [],
      at: t.start + (i - run + 1) * 5 * MINUTE,
      dueAt: t.start + (i - run + 1) * 5 * MINUTE + 45 * MINUTE,
      owner: "USR-03",
      suggestion: { text: `Call ${live.driver?.name.split(" ")[0] ?? "the driver"} to check the door seal and compressor; Bronx DC cold storage is the nearest fallback.`, action: "call_driver", label: "Call driver" },
      lngLat: null,
      module: "fleet",
    })
  }

  // Stock-outs with open orders.
  const res = reservations(db)
  const inb = inbound(db)
  for (const r of allStockRows(db, now)) {
    // A stock-out: orders are waiting and the shelf can't cover them (or it's empty).
    if ((res.get(`${r.level.sku}|${r.level.warehouse}`) ?? 0) === 0 || (r.available >= 0 && r.onHand > 0)) continue
    const waiting = db.orders.filter((o) => o.status === "confirmed" && o.warehouse === r.level.warehouse && o.lines.some((l) => l.sku === r.level.sku))
    const next = inb.get(`${r.level.sku}|${r.level.warehouse}`)?.next
    const w = WAREHOUSE_BY_CODE.get(r.level.warehouse)!
    // Is there spare stock elsewhere for a transfer?
    const donors = (ix_(db, now).stockBySku.get(r.level.sku) ?? [])
      .filter((s) => s.warehouse !== r.level.warehouse)
      .map((s) => ({ s, avail: s.onHand - (res.get(`${s.sku}|${s.warehouse}`) ?? 0) - s.reorderPoint }))
      .sort((a, b) => b.avail - a.avail)[0]
    const short = -r.available
    const lastSale = (ix_(db, now).ledgerByKey.get(`${r.level.sku}|${r.level.warehouse}`) ?? []).at(-1)?.at ?? now - DAY
    out.push({
      id: `EX-OOS-${r.level.sku}-${r.level.warehouse}`,
      type: "stock_out",
      severity: "critical",
      title: `${r.product.name} out of stock at ${w.name}`,
      detail: `${waiting.length} order${waiting.length === 1 ? "" : "s"} waiting for ${short} units.${next ? ` Next inbound ${next.ref}.` : ""}`,
      entity: { type: "product", id: r.level.sku },
      related: [...waiting.map((o) => ({ type: "order" as const, id: o.id })), ...(next ? [{ type: next.type === "po" ? ("po" as const) : ("transfer" as const), id: next.ref }] : [])],
      at: lastSale,
      dueAt: waiting.length ? Math.min(...waiting.map((o) => o.windowFrom)) : null,
      owner: r.level.warehouse === "WH-NY-B" ? "USR-05" : "USR-06",
      suggestion:
        donors && donors.avail >= short
          ? { text: `Transfer ${short} units from ${WAREHOUSE_BY_CODE.get(donors.s.warehouse)!.name} today (${Math.floor(donors.avail)} spare above its reorder point).`, action: "transfer", label: "Create transfer" }
          : { text: next ? `Hold the orders until ${next.ref} arrives and confirm the new date with the client.` : "Raise a purchase order.", action: "chase", label: "Chase supplier" },
      lngLat: w.lngLat,
      module: "inventory",
    })
  }

  // Purchasing: short receipts and late trucks.
  for (const p of db.pos) {
    if (p.status === "partial" && p.receipts.length && p.receipts[0].at > now - 7 * DAY) {
      const short = poOrdered(p) - poReceived(p)
      out.push({
        id: `EX-SHORT-${p.id}`,
        type: "po_short",
        severity: "warning",
        title: `${p.id} received ${short} units short`,
        detail: `${ix.supplier.get(p.supplier)?.name} delivered ${poReceived(p)} of ${poOrdered(p)} units to ${WAREHOUSE_BY_CODE.get(p.warehouse)!.name}.`,
        entity: { type: "po", id: p.id },
        related: [{ type: "supplier", id: p.supplier }],
        at: p.receipts[0].at,
        dueAt: null,
        owner: "USR-07",
        suggestion: { text: `Ask the supplier for a delivery date for the balance, or close the line and reorder elsewhere.`, action: "chase", label: "Chase supplier" },
        lngLat: WAREHOUSE_BY_CODE.get(p.warehouse)!.lngLat,
        module: "inventory",
      })
    }
    if (p.status === "in_transit" && p.expectedAt < now && p.expectedAt > now - 2 * DAY) {
      const late = Math.round((now - p.expectedAt) / MINUTE)
      out.push({
        id: `EX-LATE-${p.id}`,
        type: "po_late",
        severity: late > 120 ? "critical" : "warning",
        title: `Inbound ${p.id} ${late} min late at ${WAREHOUSE_BY_CODE.get(p.warehouse)!.short}`,
        detail: `${p.carrier} hasn't arrived for its dock slot. ${p.notes}`,
        entity: { type: "po", id: p.id },
        related: [{ type: "supplier", id: p.supplier }, { type: "warehouse", id: p.warehouse }],
        at: p.expectedAt,
        dueAt: p.expectedAt + 2 * HOUR,
        owner: p.warehouse === "WH-NY-B" ? "USR-05" : "USR-06",
        suggestion: { text: `Release the dock to the next booking and ask ${p.carrier} for a new slot.`, action: "chase", label: "Contact carrier" },
        lngLat: WAREHOUSE_BY_CODE.get(p.warehouse)!.lngLat,
        module: "warehouses",
      })
    }
  }

  // Capacity.
  for (const w of db.warehouses) {
    const load = warehouseLoad(db, w)
    if (load.utilisation < CAPACITY_CRITICAL) continue
    const others = db.warehouses.filter((x) => x.code !== w.code).map((x) => ({ x, u: warehouseLoad(db, x).utilisation })).sort((a, b) => a.u - b.u)[0]
    out.push({
      id: `EX-CAP-${w.code}`,
      type: "capacity",
      severity: "warning",
      title: `${w.name} at ${Math.round(load.utilisation * 100)}% capacity`,
      detail: `${load.occupied.toLocaleString("en-US")} of ${load.positions.toLocaleString("en-US")} pallet positions occupied.`,
      entity: { type: "warehouse", id: w.code },
      related: [],
      at: now - 3 * HOUR,
      dueAt: null,
      owner: "USR-06",
      suggestion: { text: `Move ${Math.round(load.occupied - load.positions * 0.82)} pallets of slow movers to ${others.x.name} (${Math.round(others.u * 100)}% full).`, action: "rebalance", label: "Plan transfer" },
      lngLat: w.lngLat,
      module: "warehouses",
    })
  }

  // Approvals and review backlog.
  for (const a of db.adjustments) {
    if (a.status !== "pending_approval") continue
    const value = a.lines.reduce((s, l) => s + Math.abs(l.qty) * (ix.product.get(l.sku)?.cost ?? 0), 0)
    out.push({
      id: `EX-APR-${a.id}`,
      type: "approval",
      severity: "info",
      title: `${a.id} needs approval — ${formatUsd(value)} write-off`,
      detail: a.note,
      entity: { type: "adjustment", id: a.id },
      related: [{ type: "warehouse", id: a.warehouse }],
      at: a.createdAt,
      dueAt: null,
      owner: "USR-07",
      suggestion: { text: `Review the photo evidence and approve or reject.`, action: "approve", label: "Review" },
      lngLat: null,
      module: "inventory",
    })
  }
  const waiting = db.orders.filter((o) => o.status === "pending_review")
  if (waiting.length) {
    const oldest = Math.min(...waiting.map((o) => o.createdAt))
    out.push({
      id: `EX-REV-orders`,
      type: "review_backlog",
      severity: now - oldest > 3 * HOUR ? "warning" : "info",
      title: `${waiting.length} orders waiting for review`,
      detail: `Oldest came in ${Math.round((now - oldest) / MINUTE)} min ago from the client portal and CSV imports.`,
      entity: { type: "order", id: waiting[0].id },
      related: waiting.map((o) => ({ type: "order" as const, id: o.id })),
      at: oldest,
      dueAt: oldest + 4 * HOUR,
      owner: "USR-08",
      suggestion: { text: `Open the Needs review view and confirm them in bulk.`, action: "review", label: "Review orders" },
      lngLat: null,
      module: "orders",
    })
  }

  const rank: Record<Severity, number> = { critical: 0, warning: 1, info: 2 }
  return out.sort((a, b) => rank[a.severity] - rank[b.severity] || b.at - a.at)
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 })
const formatUsd = (v: number) => usd.format(v)

/** Applies acknowledged / snoozed / resolved states and new owners from the user's actions. */
export function withState(list: OpsException[], overrides: Record<string, ExceptionOverride>, now: number) {
  return list.map((x) => {
    const o = overrides[x.id]
    let state: ExceptionState = "open"
    if (o) state = o.state === "snoozed" && o.until && o.until <= now ? "open" : o.state
    return { ...x, state, owner: o?.owner ?? x.owner, override: o ?? null }
  })
}

export type LiveException = ReturnType<typeof withState>[number]

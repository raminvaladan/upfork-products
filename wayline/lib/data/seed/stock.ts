/**
 * Inventory as a simulation over the history window: orders pick stock (sale entries), each supplier reviews
 * its SKUs once a week and raises a purchase order per warehouse for whatever won't last until the next review,
 * receipts land after the lead time, transfers rebalance warehouses, adjustments correct counts.
 * On-hand is the ledger sum, so every screen agrees.
 */
import type {
  AdjustmentReason,
  LedgerEntry,
  Order,
  Product,
  PurchaseOrder,
  Route,
  StockAdjustment,
  StockLevel,
  StockTransfer,
  Supplier,
  User,
  Warehouse,
} from "@/lib/domain/types"
import { adjustmentId, poId, transferId } from "@/lib/domain/ids"
import type { WarehouseCode } from "@/lib/data/network"
import { DAY, HOUR, MINUTE, zoned } from "@/lib/data/time"
import type { Rng } from "./rng"
import { CARRIERS } from "./catalog"

interface Input {
  rng: Rng
  now: number
  today: number
  tz: string
  dayAt: (d: number) => number
  products: Product[]
  suppliers: Supplier[]
  warehouses: Warehouse[]
  orders: Order[]
  routes: Route[]
  users: User[]
  story: {
    outOfStock: Array<{ sku: string; warehouse: WarehouseCode }>
    shortPoSupplier: string
    discrepancy: { sku: string; warehouse: WarehouseCode; missing: number }
  }
}

const HISTORY_DAYS = 75
const key = (sku: string, wh: string) => `${sku}|${wh}`

export function simulateStock(input: Input) {
  const { rng, now, today, products, suppliers, warehouses, orders, routes, story, dayAt, tz } = input
  const whs = warehouses.map((w) => w.code)
  const productBySku = new Map(products.map((p) => [p.sku, p]))
  const supplierById = new Map(suppliers.map((s) => [s.id, s]))
  const productsBySupplier = new Map<string, Product[]>()
  for (const p of products) productsBySupplier.set(p.supplier, [...(productsBySupplier.get(p.supplier) ?? []), p])
  const dayIndex = (t: number) => Math.floor((t - today) / DAY)

  // 1. Picks: when each order's goods left the shelves.
  const orderRoute = new Map<string, Route>()
  for (const r of routes) for (const s of r.stops) if (!orderRoute.has(s.order)) orderRoute.set(s.order, r)
  const picks: Array<{ at: number; order: Order }> = []
  for (const o of orders) {
    if (o.status === "cancelled" || o.status === "draft" || o.status === "pending_review" || o.status === "on_hold" || o.status === "confirmed") continue
    const rt = orderRoute.get(o.id)
    let at: number
    if (o.status === "ready" && (!rt || rt.date > today)) at = Math.min(now - 10 * MINUTE, o.createdAt + 70 * MINUTE)
    else if (rt) at = Math.min(rt.departAt - 60 * MINUTE, now - 5 * MINUTE)
    else continue
    if (at <= now) picks.push({ at, order: o })
  }
  picks.sort((a, b) => a.at - b.at)

  const demand = new Map<string, number>()
  for (const p of picks)
    for (const l of p.order.lines) {
      if (dayIndex(p.at) < -HISTORY_DAYS) continue
      const k = key(l.sku, p.order.warehouse)
      demand.set(k, (demand.get(k) ?? 0) + l.qty)
    }

  // 2. Reorder parameters: reorder point covers lead time + 2 days; order size ~4 weeks of demand.
  const params = new Map<string, { rop: number; qty: number; avg: number }>()
  for (const p of products)
    for (const wh of whs) {
      const avg = (demand.get(key(p.sku, wh)) ?? 0) / HISTORY_DAYS
      const lead = supplierById.get(p.supplier)!.leadTimeDays
      const pack = p.price > 150 ? 2 : 6
      params.set(key(p.sku, wh), {
        rop: Math.max(4, Math.ceil(avg * (lead + 2))),
        qty: Math.max(pack * 2, Math.ceil((avg * 35) / pack) * pack),
        avg,
      })
    }

  // 3. Day-by-day simulation.
  const ledger: Array<Omit<LedgerEntry, "id">> = []
  const pos: PurchaseOrder[] = []
  const arrivals = new Map<number, PurchaseOrder[]>()
  const transfers: StockTransfer[] = []
  const adjustments: StockAdjustment[] = []
  const balance = new Map<string, number>()
  const inbound = new Map<string, number>()
  const outOfStock = new Set(story.outOfStock.map((x) => key(x.sku, x.warehouse)))
  const reviewDay = new Map(suppliers.map((s, i) => [s.id, (i % 5) + 1]))

  for (const p of products)
    for (const wh of whs) {
      const k = key(p.sku, wh)
      const pr = params.get(k)!
      balance.set(k, outOfStock.has(k) ? demand.get(k) ?? 0 : pr.rop + Math.round(pr.qty * rng.float(0.45, 1)))
      inbound.set(k, 0)
    }
  const openingAt = dayAt(-HISTORY_DAYS) + 5 * HOUR
  for (const [k, qty] of balance) {
    const [sku, wh] = k.split("|")
    if (qty > 0) ledger.push({ at: openingAt, sku, warehouse: wh as WarehouseCode, qty, type: "opening", ref: { type: "opening", id: "Stock take" }, user: "USR-05", unitCost: productBySku.get(sku)!.cost })
  }

  let pickIdx = 0
  let poSeq = 0
  let trfSeq = 0
  let adjSeq = 0
  let shortDone = false
  const adjReasons: AdjustmentReason[] = ["damaged", "cycle_count", "expired", "found", "shrinkage", "return_to_stock"]
  const receivers: Record<WarehouseCode, string> = { "WH-NY-B": "USR-05", "WH-NJ-N": "USR-04", "WH-NY-K": "USR-03", "WH-NY-Q": "USR-06" }

  // A rush replenishment from the supplier, booked just before the movement that needed it.
  const rush = (k: string, qty: number, at: number) => {
    const [sku, wh] = k.split("|")
    const p = productBySku.get(sku)!
    const po: PurchaseOrder = {
      id: `tmp-p-${poSeq++}`,
      supplier: p.supplier,
      warehouse: wh as WarehouseCode,
      createdAt: at - 3 * HOUR,
      expectedAt: at - 20 * MINUTE,
      status: "received",
      lines: [{ sku, qty, unitCost: p.cost }],
      receipts: [{ id: "", at, user: receivers[wh as WarehouseCode], lines: [{ sku, qty, damaged: 0 }], note: "Rush order" }],
      carrier: "Metro Courier",
      createdBy: "USR-02",
      notes: "Rush replenishment — same-day courier from the supplier.",
      invoiced: true,
    }
    pos.push(po)
    balance.set(k, balance.get(k)! + qty)
    ledger.push({ at, sku, warehouse: wh as WarehouseCode, qty, type: "receipt", ref: { type: "po", id: po.id }, user: receivers[wh as WarehouseCode], unitCost: p.cost })
  }
  const pendingIn: Array<{ at: number; sku: string; wh: WarehouseCode; qty: number; id: string }> = []

  for (let d = -HISTORY_DAYS; d <= 0; d++) {
    const ds = dayAt(d)
    const dayEnd = ds + DAY
    // Everything that physically happens today, applied in time order.
    type Ev = { at: number; kind: "receipt"; po: PurchaseOrder } | { at: number; kind: "pick"; p: (typeof picks)[number] } | { at: number; kind: "in"; t: (typeof pendingIn)[number] }
    const events: Ev[] = []
    for (const po of arrivals.get(d) ?? []) {
      const at = ds + rng.int(10 * 60, 15 * 60) * MINUTE
      if (at <= now) events.push({ at, kind: "receipt", po })
    }
    while (pickIdx < picks.length && picks[pickIdx].at < dayEnd) {
      const p = picks[pickIdx++]
      events.push({ at: p.at, kind: "pick", p })
    }
    for (const t of pendingIn) if (t.at >= ds && t.at < dayEnd && t.at <= now) events.push({ at: t.at, kind: "in", t })
    events.sort((a, b) => a.at - b.at)
    for (const ev of events) {
      if (ev.kind === "receipt") {
        const { po, at } = ev
        const short = !shortDone && po.supplier === story.shortPoSupplier && d >= -3 && d <= -1
        const lines = po.lines.map((l, i) => {
          const missing = short && i === 0 ? Math.min(l.qty - 6, Math.max(12, Math.round(l.qty * 0.35))) : 0
          return { sku: l.sku, qty: l.qty - missing, damaged: 0 }
        })
        po.receipts.push({ id: "", at, user: receivers[po.warehouse], lines, note: short ? `Short ${po.lines[0].qty - lines[0].qty} units — supplier backorder, balance to follow.` : "" })
        po.status = short ? "partial" : "received"
        po.invoiced = rng.chance(0.85)
        if (short) {
          po.notes = "Supplier confirmed the balance ships next week."
          shortDone = true
        }
        // Arrival on the expected day: the slot was booked shortly before the truck pulled in.
        if (dayIndex(po.expectedAt) === d) po.expectedAt = at - rng.int(-15, 40) * MINUTE
        for (const l of lines) {
          const k = key(l.sku, po.warehouse)
          balance.set(k, balance.get(k)! + l.qty)
          inbound.set(k, inbound.get(k)! - (po.lines.find((x) => x.sku === l.sku)?.qty ?? l.qty))
          ledger.push({ at, sku: l.sku, warehouse: po.warehouse, qty: l.qty, type: "receipt", ref: { type: "po", id: po.id }, user: receivers[po.warehouse], unitCost: productBySku.get(l.sku)!.cost })
        }
      } else if (ev.kind === "pick") {
        const p = ev.p
        for (const l of p.order.lines) {
          const k = key(l.sku, p.order.warehouse)
          if (balance.get(k)! < l.qty && !outOfStock.has(k)) rush(k, l.qty - balance.get(k)! + params.get(k)!.rop, p.at - 45 * MINUTE)
          balance.set(k, balance.get(k)! - l.qty)
          ledger.push({ at: p.at, sku: l.sku, warehouse: p.order.warehouse, qty: -l.qty, type: "sale", ref: { type: "order", id: p.order.id }, user: "system", unitCost: productBySku.get(l.sku)!.cost })
        }
      } else {
        const t = ev.t
        balance.set(key(t.sku, t.wh), balance.get(key(t.sku, t.wh))! + t.qty)
        ledger.push({ at: t.at, sku: t.sku, warehouse: t.wh, qty: t.qty, type: "transfer_in", ref: { type: "transfer", id: t.id }, user: receivers[t.wh], unitCost: productBySku.get(t.sku)!.cost })
      }
    }
    if (d === 0) break
    const wd = zoned(ds, tz).weekday

    // Transfers at the end of the day: move surplus to the warehouse running lowest; it lands before tomorrow's picks.
    if (wd >= 1 && wd <= 5 && rng.chance(0.4)) {
      const sku = rng.pick(products).sku
      const ranked = whs
        .map((wh) => ({ wh, b: balance.get(key(sku, wh))!, rop: params.get(key(sku, wh))!.rop }))
        .sort((a, b) => b.b / Math.max(1, b.rop) - a.b / Math.max(1, a.rop))
      const from = ranked[0]
      const to = ranked[ranked.length - 1]
      const qty = Math.floor(Math.min(from.b - from.rop * 1.5, to.rop * 1.2))
      if (qty >= 6 && !outOfStock.has(key(sku, to.wh)) && !outOfStock.has(key(sku, from.wh))) {
        const dispatchedAt = ds + rng.int(18 * 60, 19 * 60) * MINUTE
        const receivedAt = dayAt(d + 1) + rng.int(4 * 60, 5 * 60) * MINUTE
        const id = `tmp-t-${trfSeq++}`
        transfers.push({ id, from: from.wh, to: to.wh, createdAt: dispatchedAt - rng.int(2, 8) * HOUR, dispatchedAt, receivedAt, status: "completed", lines: [{ sku, qty, received: qty }], createdBy: rng.pick(["USR-05", "USR-06", "USR-02"]), note: "" })
        balance.set(key(sku, from.wh), balance.get(key(sku, from.wh))! - qty)
        ledger.push({ at: dispatchedAt, sku, warehouse: from.wh, qty: -qty, type: "transfer_out", ref: { type: "transfer", id }, user: receivers[from.wh], unitCost: productBySku.get(sku)!.cost })
        pendingIn.push({ at: receivedAt, sku, wh: to.wh, qty, id })
      }
    }

    // Adjustments, a few a week, posted after the day's picking.
    if (rng.chance(0.4)) {
      const p = rng.pick(products)
      const wh = rng.pick(whs)
      const k = key(p.sku, wh)
      if (!outOfStock.has(k)) {
        const reason = p.category === "Grocery" && rng.chance(0.5) ? "expired" : rng.pick(adjReasons)
        const sign = reason === "found" || reason === "return_to_stock" ? 1 : reason === "cycle_count" ? (rng.chance(0.5) ? 1 : -1) : -1
        const qty = sign * Math.min(Math.max(1, balance.get(k)! - 1), rng.int(1, reason === "expired" ? 10 : 5))
        if (balance.get(k)! + qty >= 0 && qty !== 0) {
          const at = ds + rng.int(19 * 60 + 15, 20 * 60 + 30) * MINUTE
          const id = `tmp-a-${adjSeq++}`
          const by = rng.pick(["USR-05", "USR-06", "USR-04"])
          adjustments.push({ id, warehouse: wh, createdAt: at - rng.int(10, 90) * MINUTE, postedAt: at, status: "posted", reason, lines: [{ sku: p.sku, qty }], createdBy: by, approvedBy: null, note: reasonNote(reason), evidence: reason === "damaged" ? "damaged-carton.jpg" : null })
          balance.set(k, balance.get(k)! + qty)
          ledger.push({ at, sku: p.sku, warehouse: wh, qty, type: "adjustment", ref: { type: "adjustment", id }, user: by, unitCost: p.cost })
        }
      }
    }

    // Weekly supplier review: one PO per warehouse for SKUs that won't last until the next review.
    for (const s of suppliers) {
      // Every other week per supplier, alternating, so purchasing stays at a realistic cadence.
      if (reviewDay.get(s.id) !== wd || Math.floor((d + HISTORY_DAYS) / 7) % 2 !== suppliers.indexOf(s) % 2) continue
      for (const wh of whs) {
        const lines: PurchaseOrder["lines"] = []
        for (const p of productsBySupplier.get(s.id) ?? []) {
          const k = key(p.sku, wh)
          if (outOfStock.has(k)) continue
          const pr = params.get(k)!
          const cover = pr.rop + pr.avg * 14
          if (balance.get(k)! + inbound.get(k)! >= cover) continue
          lines.push({ sku: p.sku, qty: pr.qty, unitCost: p.cost })
          inbound.set(k, inbound.get(k)! + pr.qty)
        }
        if (!lines.length) continue
        const late = rng.chance(0.1) ? rng.int(1, 2) : 0
        const expectedDay = d + s.leadTimeDays + rng.int(-1, 1)
        const po: PurchaseOrder = {
          id: `tmp-p-${poSeq++}`,
          supplier: s.id,
          warehouse: wh,
          createdAt: ds + rng.int(15 * 60, 18 * 60) * MINUTE,
          expectedAt: dayAt(Math.max(d + 1, expectedDay)) + rng.int(9, 14) * HOUR,
          status: d >= -1 ? "confirmed" : "in_transit",
          lines,
          receipts: [],
          carrier: rng.pick(CARRIERS),
          createdBy: rng.pick(["USR-02", "USR-07", "USR-05"]),
          notes: "",
          invoiced: false,
        }
        pos.push(po)
        const arriveDay = Math.max(d + 1, expectedDay) + late
        arrivals.set(arriveDay, [...(arrivals.get(arriveDay) ?? []), po])
      }
    }

  }

  // Story: a recent receipt came in short. Prefer the apparel mill; fall back to the latest receipt.
  if (!shortDone) {
    const recent = pos
      .filter((p) => p.receipts.length && p.receipts[0].at > now - 5 * DAY && p.lines[0].qty >= 18)
      .sort((a, b) => Number(b.supplier === story.shortPoSupplier) - Number(a.supplier === story.shortPoSupplier) || b.receipts[0].at - a.receipts[0].at)[0]
    if (recent) {
      const line = recent.lines[0]
      const missing = Math.min(line.qty - 6, Math.max(12, Math.round(line.qty * 0.35)))
      recent.receipts[0].lines[0].qty = line.qty - missing
      recent.receipts[0].note = `Short ${missing} units — supplier backorder, balance to follow.`
      recent.status = "partial"
      recent.notes = "Supplier confirmed the balance ships next week."
      const e = ledger.find((x) => x.type === "receipt" && x.ref.id === recent.id && x.sku === line.sku)
      if (e) e.qty -= missing
    }
  }
  // Story: one inbound truck is running late at the dock right now.
  {
    const late = pos.filter((p) => p.status === "in_transit" && p.expectedAt > dayAt(-1) && p.expectedAt < dayAt(3)).sort((a, b) => a.expectedAt - b.expectedAt)[0]
    if (late) {
      late.expectedAt = now - 50 * MINUTE
      late.notes = "Carrier reported a breakdown on I-95; new ETA pending."
    }
  }
  // Story: the out-of-stock SKUs have a late PO in transit, now due tomorrow morning.
  for (const { sku, warehouse } of story.outOfStock) {
    const p = productBySku.get(sku)!
    const pr = params.get(key(sku, warehouse))!
    const extra = sku.startsWith("ELC") ? [{ sku: "ELC-1004", qty: 60, unitCost: productBySku.get("ELC-1004")!.cost }] : []
    pos.push({
      id: `tmp-p-${poSeq++}`,
      supplier: p.supplier,
      warehouse,
      createdAt: dayAt(-8) + 16 * HOUR,
      expectedAt: dayAt(1) + 9 * HOUR + 30 * MINUTE,
      status: "in_transit",
      lines: [{ sku, qty: Math.max(pr.qty, 48), unitCost: p.cost }, ...extra],
      receipts: [],
      carrier: "Northline Freight",
      createdBy: "USR-07",
      notes: "Originally due yesterday — supplier pushed the truck to tomorrow 09:30.",
      invoiced: false,
    })
  }
  pos.push({
    id: `tmp-p-${poSeq++}`,
    supplier: "SUP-1011",
    warehouse: "WH-NY-B",
    createdAt: now - 95 * MINUTE,
    expectedAt: dayAt(4) + 10 * HOUR,
    status: "draft",
    lines: [{ sku: "OFF-1001", qty: 40, unitCost: 28 }, { sku: "OFF-1011", qty: 60, unitCost: 14 }],
    receipts: [],
    carrier: "Parcelway",
    createdBy: "USR-05",
    notes: "Packing supplies for the holiday peak.",
    invoiced: false,
  })

  // Today's transfers (one in transit, one draft), an adjustment awaiting approval and a draft count.
  {
    const id = `tmp-t-${trfSeq++}`
    const dispatchedAt = Math.min(now - 40 * MINUTE, dayAt(0) + 9 * HOUR + 30 * MINUTE)
    const lines = [
      { sku: "SPT-1004", qty: 36, received: 0 },
      { sku: "SPT-1002", qty: 24, received: 0 },
    ].map((l) => ({ ...l, qty: Math.max(0, Math.min(l.qty, balance.get(key(l.sku, "WH-NJ-N"))! - 2)) })).filter((l) => l.qty > 0)
    for (const l of lines) {
      balance.set(key(l.sku, "WH-NJ-N"), balance.get(key(l.sku, "WH-NJ-N"))! - l.qty)
      ledger.push({ at: dispatchedAt, sku: l.sku, warehouse: "WH-NJ-N", qty: -l.qty, type: "transfer_out", ref: { type: "transfer", id }, user: "USR-04", unitCost: productBySku.get(l.sku)!.cost })
    }
    transfers.push({ id, from: "WH-NJ-N", to: "WH-NY-Q", createdAt: dispatchedAt - 3 * HOUR, dispatchedAt, receivedAt: null, status: "in_transit", lines, createdBy: "USR-02", note: "Rebalancing for the Queens weekend promotion." })
    transfers.push({ id: `tmp-t-${trfSeq++}`, from: "WH-NY-B", to: "WH-NY-K", createdAt: now - 25 * MINUTE, dispatchedAt: null, receivedAt: null, status: "draft", lines: [{ sku: "HLT-1004", qty: 48, received: 0 }], createdBy: "USR-05", note: "" })
    // Damaged stock above the approval threshold: a high-value SKU that really has the units on the shelf.
    {
      const pick = [...productBySku.values()]
        .filter((p) => p.cost >= 90)
        .map((p) => ({ p, have: balance.get(key(p.sku, "WH-NJ-N")) ?? 0 }))
        .sort((x, y) => y.have - x.have)[0]
      const qty = Math.max(1, Math.min(14, pick.have - 2, Math.ceil(1400 / pick.p.cost)))
      adjustments.push({ id: `tmp-a-${adjSeq++}`, warehouse: "WH-NJ-N", createdAt: now - 70 * MINUTE, postedAt: null, status: "pending_approval", reason: "damaged", lines: [{ sku: pick.p.sku, qty: -qty }], createdBy: "USR-04", approvedBy: null, note: `Forklift punctured a pallet in aisle B-07; the ${pick.p.name} cartons are crushed.`, evidence: "pallet-b07.jpg" })
    }
    adjustments.push({ id: `tmp-a-${adjSeq++}`, warehouse: "WH-NY-Q", createdAt: now - 20 * MINUTE, postedAt: null, status: "draft", reason: "cycle_count", lines: [{ sku: "GRC-1007", qty: 4 }], createdBy: "USR-06", approvedBy: null, note: "", evidence: null })
  }

  // 4. Final numbering, in creation order.
  const seqByYear = (map: Map<number, number>, t: number) => {
    const y = zoned(t, tz).year
    const n = (map.get(y) ?? 0) + 1
    map.set(y, n)
    return [y, n] as const
  }
  const renumber = <T extends { id: string; createdAt: number }>(list: T[], make: (y: number, n: number) => string) => {
    list.sort((a, b) => a.createdAt - b.createdAt)
    const map = new Map<string, string>()
    const years = new Map<number, number>()
    for (const x of list) {
      const [y, n] = seqByYear(years, x.createdAt)
      const id = make(y, n)
      map.set(x.id, id)
      x.id = id
    }
    return map
  }
  const poMap = renumber(pos, poId)
  for (const p of pos) p.receipts.forEach((r, i) => (r.id = `RCV-${p.id.slice(3)}-${i + 1}`))
  const tMap = renumber(transfers, transferId)
  const aMap = renumber(adjustments, adjustmentId)
  for (const e of ledger) {
    if (e.ref.type === "po") e.ref.id = poMap.get(e.ref.id) ?? e.ref.id
    else if (e.ref.type === "transfer") e.ref.id = tMap.get(e.ref.id) ?? e.ref.id
    else if (e.ref.type === "adjustment") e.ref.id = aMap.get(e.ref.id) ?? e.ref.id
  }
  const finalLedger: LedgerEntry[] = ledger
    .filter((e) => e.at <= now)
    .sort((a, b) => a.at - b.at)
    .map((e, i) => ({ ...e, id: `LED-${String(i + 1).padStart(6, "0")}` }))

  // 5. Stock levels = ledger sums, laid into bins. One deliberate count discrepancy for the Reconcile view.
  const sums = new Map<string, number>()
  for (const e of finalLedger) sums.set(key(e.sku, e.warehouse), (sums.get(key(e.sku, e.warehouse)) ?? 0) + e.qty)
  const stock: StockLevel[] = []
  const zonesBy = new Map(warehouses.map((w) => [w.code, w.zones]))
  for (const p of products) {
    let rop = 0
    let rq = 0
    for (const wh of whs) {
      const k = key(p.sku, wh)
      let onHand = Math.max(0, sums.get(k) ?? 0)
      if (p.sku === story.discrepancy.sku && wh === story.discrepancy.warehouse) onHand = Math.max(0, onHand - story.discrepancy.missing)
      const chilled = p.category === "Grocery" && /Salmon|Yogurt|Berry/.test(p.name)
      const zones = zonesBy.get(wh)!.filter((z) => (chilled ? z.kind === "chilled" : z.kind === "ambient" || z.kind === "pick" || z.kind === "bulk"))
      const r = rng.fork(hashKey(k))
      const nBins = onHand === 0 ? 0 : onHand > p.unitsPerPallet ? 2 + (onHand > p.unitsPerPallet * 3 ? 1 : 0) : 1
      const bins: StockLevel["bins"] = []
      let left = onHand
      for (let i = 0; i < nBins; i++) {
        const z = zones.length ? r.pick(zones) : zonesBy.get(wh)![0]
        const qty = i === nBins - 1 ? left : Math.round(left * r.float(0.35, 0.6))
        left -= qty
        bins.push({ bin: `${z.id}-${String(r.int(1, z.aisles)).padStart(2, "0")}-${String(r.int(1, z.bays)).padStart(2, "0")}-${r.int(1, z.levels)}`, qty })
      }
      const pr = params.get(k)!
      rop += pr.rop
      rq += pr.qty
      stock.push({ sku: p.sku, warehouse: wh, onHand, reorderPoint: pr.rop, reorderQty: pr.qty, bins })
    }
    p.reorderPoint = rop
    p.reorderQty = rq
  }

  return { ledger: finalLedger, pos, transfers, adjustments, stock }
}

function reasonNote(reason: AdjustmentReason) {
  switch (reason) {
    case "damaged":
      return "Crushed cartons found during put-away."
    case "cycle_count":
      return "Weekly cycle count variance."
    case "expired":
      return "Past best-before date, written off."
    case "found":
      return "Units found in the wrong bin."
    case "shrinkage":
      return "Unexplained loss after count."
    case "return_to_stock":
      return "Customer return inspected and restocked."
  }
}

function hashKey(s: string) {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619)
  return h >>> 0
}

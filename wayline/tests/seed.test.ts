import { describe, expect, it } from "vitest"
import { db, NOW } from "./fixture"
import { generateDb } from "@/lib/data/seed/generate"
import { stockKey } from "@/lib/data/indexes"
import { SITE_BY_ID } from "@/lib/data/network"
import { DORMANT_CLIENT } from "@/lib/data/seed/catalog"

describe("seed: relational integrity", () => {
  const ids = (list: Array<{ id: string }>) => new Set(list.map((x) => x.id))
  const orders = ids(db.orders)
  const shipments = ids(db.shipments)
  const clients = ids(db.clients)

  it("is deterministic for the same now", () => {
    const again = generateDb(NOW)
    expect(again.orders.length).toBe(db.orders.length)
    expect(again.orders.at(-1)?.id).toBe(db.orders.at(-1)?.id)
    expect(again.ledger.length).toBe(db.ledger.length)
  })

  it("orders point at real clients and their own sites", () => {
    for (const o of db.orders) {
      expect(clients.has(o.client)).toBe(true)
      expect(SITE_BY_ID.has(o.site)).toBe(true)
      expect(db.clients.find((c) => c.id === o.client)!.sites).toContain(o.site)
    }
  })

  it("shipments and route stops reference existing orders and shipments", () => {
    for (const s of db.shipments) expect(orders.has(s.order)).toBe(true)
    for (const r of db.routes)
      for (const st of r.stops) {
        expect(orders.has(st.order)).toBe(true)
        if (st.shipment) expect(shipments.has(st.shipment)).toBe(true)
      }
  })

  it("routes use real vehicles and drivers", () => {
    const v = new Set(db.vehicles.map((x) => x.id))
    const d = new Set(db.drivers.map((x) => x.id))
    for (const r of db.routes) {
      expect(v.has(r.vehicle)).toBe(true)
      expect(d.has(r.driver)).toBe(true)
    }
  })

  it("ledger references resolve", () => {
    const pos = ids(db.pos)
    const trf = ids(db.transfers)
    const adj = ids(db.adjustments)
    for (const e of db.ledger) {
      if (e.ref.type === "po") expect(pos.has(e.ref.id)).toBe(true)
      if (e.ref.type === "order") expect(orders.has(e.ref.id)).toBe(true)
      if (e.ref.type === "transfer") expect(trf.has(e.ref.id)).toBe(true)
      if (e.ref.type === "adjustment") expect(adj.has(e.ref.id)).toBe(true)
    }
  })

  it("on-hand equals the ledger sum everywhere but the one deliberate discrepancy", () => {
    const sums = new Map<string, number>()
    for (const e of db.ledger) sums.set(stockKey(e.sku, e.warehouse), (sums.get(stockKey(e.sku, e.warehouse)) ?? 0) + e.qty)
    const off = db.stock.filter((s) => (sums.get(stockKey(s.sku, s.warehouse)) ?? 0) !== s.onHand)
    expect(off.map((s) => `${s.sku}@${s.warehouse}`)).toEqual(["HOM-1007@WH-NJ-N"])
    for (const s of db.stock) expect(s.bins.reduce((a, b) => a + b.qty, 0)).toBe(s.onHand)
  })

  it("no stock balance ever goes negative", () => {
    const run = new Map<string, number>()
    for (const e of db.ledger) {
      const k = stockKey(e.sku, e.warehouse)
      run.set(k, (run.get(k) ?? 0) + e.qty)
      expect(run.get(k)!).toBeGreaterThanOrEqual(0)
    }
  })

  it("nothing in the ledger happens in the future", () => {
    for (const e of db.ledger) expect(e.at).toBeLessThanOrEqual(NOW)
  })

  it("the dormant client has no orders in the last 60 days", () => {
    const recent = db.orders.filter((o) => o.client === DORMANT_CLIENT && o.createdAt > NOW - 60 * 86_400_000)
    expect(recent).toHaveLength(0)
    expect(db.orders.some((o) => o.client === DORMANT_CLIENT)).toBe(true)
  })

  it("IDs follow the canonical formats", () => {
    for (const o of db.orders) expect(o.id).toMatch(/^ORD-\d+$/)
    for (const s of db.shipments) {
      expect(s.id).toMatch(/^SHP-\d+$/)
      expect(s.tracking).toMatch(/^WYL-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/)
    }
    for (const r of db.routes) expect(r.id).toMatch(/^RT-\d{4}-\d{4}$/)
    for (const p of db.pos) expect(p.id).toMatch(/^PO-\d{4}-\d{5}$/)
  })
})

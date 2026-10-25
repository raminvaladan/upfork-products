import { describe, expect, it } from "vitest"
import { db, NOW } from "./fixture"
import { clientStats, periodStats, reservations, stockRow, supplierStats, turnover, inventoryValue } from "@/lib/data/selectors/metrics"
import { orderStatus, orderTotal, fleetKpis, vehicleLive } from "@/lib/data/selectors/ops"
import { stockHealth, STOCK_HEALTH_RATIO } from "@/lib/domain/thresholds"
import { stockKey } from "@/lib/data/indexes"

/** Appendix A: each metric is defined once and behaves as specified. */
describe("metrics", () => {
  it("available = on hand − reserved", () => {
    const res = reservations(db)
    for (const s of db.stock.slice(0, 80)) {
      const row = stockRow(db, s, NOW)
      expect(row.available).toBe(s.onHand - (res.get(stockKey(s.sku, s.warehouse)) ?? 0))
    }
  })

  it("stock health thresholds: ≥1.5 healthy, 1–1.5 watch, below 1 low, 0 out", () => {
    expect(stockHealth(15, 10)).toBe("healthy")
    expect(stockHealth(12, 10)).toBe("watch")
    expect(stockHealth(9, 10)).toBe("low")
    expect(stockHealth(0, 10)).toBe("out")
    expect(STOCK_HEALTH_RATIO.healthy).toBe(1.5)
  })

  it("client lifetime value = Σ completed order totals", () => {
    const c = db.clients[0]
    const ltv = db.orders.filter((o) => o.client === c.id && orderStatus(db, o, NOW) === "completed").reduce((a, o) => a + orderTotal(o), 0)
    expect(clientStats(db, c, NOW).ltv).toBeCloseTo(ltv, 2)
  })

  it("supplier spend = Σ received quantity × unit cost", () => {
    const s = db.suppliers[0]
    let spend = 0
    for (const p of db.pos.filter((x) => x.supplier === s.id)) for (const r of p.receipts) for (const l of r.lines) spend += l.qty * p.lines.find((x) => x.sku === l.sku)!.unitCost
    expect(supplierStats(db, s, NOW).spend).toBeCloseTo(spend, 2)
  })

  it("on-time rate is between 85% and 99% over 30 days (realistic)", () => {
    const p = periodStats(db, NOW, 30)
    expect(p.onTimeRate).toBeGreaterThan(0.85)
    expect(p.onTimeRate).toBeLessThan(0.99)
    expect(p.deliveries).toBeGreaterThan(1000)
  })

  it("utilisation = vehicles with a dispatched route today ÷ vehicles not out of service", () => {
    const k = fleetKpis(db, NOW)
    const available = db.vehicles.filter((v) => vehicleLive(db, v, NOW).status !== "out_of_service").length
    const dispatched = db.vehicles.filter((v) => {
      const l = vehicleLive(db, v, NOW)
      return l.route && l.route.departed && l.status !== "out_of_service"
    }).length
    expect(k.utilisation).toBeCloseTo(dispatched / available, 5)
  })

  it("turnover is positive and inventory value matches the stock table", () => {
    const t = turnover(db, 30, NOW)
    expect(t.turnover).toBeGreaterThan(0)
    expect(t.annualised).toBeCloseTo((t.turnover * 365) / 30, 5)
    const products = new Map(db.products.map((p) => [p.sku, p]))
    expect(inventoryValue(db)).toBeCloseTo(db.stock.reduce((a, s) => a + s.onHand * products.get(s.sku)!.cost, 0), 2)
  })
})

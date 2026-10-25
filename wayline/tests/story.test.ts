import { describe, expect, it } from "vitest"
import { db, NOW } from "./fixture"
import { vehicleLive, driverLive, routeLive, ix_, docsState } from "@/lib/data/selectors/ops"
import { rawExceptions } from "@/lib/data/selectors/exceptions"
import { warehouseLoad, stockRow, inbound } from "@/lib/data/selectors/metrics"
import { stockKey } from "@/lib/data/indexes"
import { adjustmentValue } from "@/lib/data/selectors/inventory"
import { ADJUSTMENT_APPROVAL_VALUE } from "@/lib/domain/thresholds"

/** Appendix D: every story beat is present and consistent. */
describe("story", () => {
  const ix = ix_(db, NOW)
  const ex = rawExceptions(db, NOW)

  it("TRK-208 is about 25 minutes late on the BQE, with three stops at risk", () => {
    const v = db.vehicles.find((x) => x.id === "TRK-208")!
    const l = vehicleLive(db, v, NOW)
    expect(l.status).toBe("delayed")
    expect(l.route!.delayMin).toBeGreaterThanOrEqual(24)
    expect(l.route!.delayMin).toBeLessThanOrEqual(26)
    expect(l.route!.atRisk).toBe(3)
    expect(ex.some((x) => x.id === "EX-DLY-TRK-208")).toBe(true)
  })

  it("a vehicle's insurance expires in 6 days and one is blocked by an expired inspection", () => {
    const van = db.vehicles.find((x) => x.id === "VAN-017")!
    const ins = van.docs.find((d) => d.kind === "insurance")!
    expect(Math.ceil((ins.expiresAt - NOW) / 86_400_000)).toBe(6)
    expect(vehicleLive(db, db.vehicles.find((x) => x.id === "TRK-211")!, NOW).status).toBe("blocked")
  })

  it("a driver is blocked by an expired medical card", () => {
    const d = db.drivers.find((x) => x.id === "DRV-019")!
    expect(driverLive(db, d, NOW).status).toBe("blocked")
    expect(docsState(d.docs, NOW).expired[0].kind).toBe("medical")
  })

  it("RFR-301 is in a temperature excursion", () => {
    expect(ex.some((x) => x.type === "temperature" && x.entity.id === "RFR-301")).toBe(true)
  })

  it("two SKUs are out of stock with open orders and a PO due tomorrow", () => {
    for (const [sku, wh] of [["ELC-1001", "WH-NY-K"], ["GRC-1001", "WH-NY-B"]] as const) {
      const row = stockRow(db, ix.stock.get(stockKey(sku, wh))!, NOW)
      expect(row.onHand).toBe(0)
      expect(row.reserved).toBeGreaterThan(0)
      const next = inbound(db).get(stockKey(sku, wh))?.next
      expect(next?.type).toBe("po")
      expect(next!.at - NOW).toBeLessThan(2 * 86_400_000)
    }
  })

  it("one PO was received short", () => {
    expect(db.pos.filter((p) => p.status === "partial")).toHaveLength(1)
    expect(ex.some((x) => x.type === "po_short")).toBe(true)
  })

  it("one failed delivery today with a re-attempt", () => {
    const r = ix.todayRouteByVehicle.get("VAN-016")!
    expect(routeLive(db, r, NOW).stops.some((s) => s.state === "failed")).toBe(true)
  })

  it("Queens Cross-dock runs at 91%", () => {
    const q = db.warehouses.find((w) => w.code === "WH-NY-Q")!
    expect(Math.round(warehouseLoad(db, q).utilisation * 100)).toBe(91)
    expect(ex.some((x) => x.type === "capacity" && x.entity.id === "WH-NY-Q")).toBe(true)
  })

  it("the adjustment awaiting approval is above the threshold and its stock is on the shelf", () => {
    const pending = db.adjustments.filter((a) => a.status === "pending_approval")
    expect(pending.length).toBeGreaterThan(0)
    for (const a of pending) {
      expect(adjustmentValue(db, a).abs).toBeGreaterThan(ADJUSTMENT_APPROVAL_VALUE)
      for (const l of a.lines) if (l.qty < 0) expect(-l.qty).toBeLessThanOrEqual(ix.stock.get(stockKey(l.sku, a.warehouse))!.onHand)
    }
  })
})

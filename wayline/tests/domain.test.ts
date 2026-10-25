import { describe, expect, it } from "vitest"
import { orderTransitionError, ORDER_STATUS, ORDER_TRANSITIONS, ALL_VOCABS } from "@/lib/domain/status"
import { canonical, orderId, poId, routeId, typeOfId, trackingCode } from "@/lib/domain/ids"
import { makeFormatter } from "@/lib/format"
import { PRESETS } from "@/lib/theme"
import { contrast } from "@/lib/color"
import { optimize, schedule, type OptInput } from "@/lib/optimize/optimize"
import { createRng } from "@/lib/data/seed/rng"

describe("status vocabularies", () => {
  it("every status has a label, family and icon", () => {
    for (const vocab of Object.values(ALL_VOCABS)) for (const def of Object.values(vocab)) {
      expect(def.label.length).toBeGreaterThan(1)
      expect(["info", "warning", "critical", "success", "planned", "neutral"]).toContain(def.family)
      expect(def.icon).toBeTruthy()
    }
  })
  it("order transitions are enforced with an explanation", () => {
    expect(orderTransitionError("pending_review", "confirmed")).toBeNull()
    expect(orderTransitionError("confirmed", "completed")).toMatch(/every shipment is delivered/)
    expect(orderTransitionError("cancelled", "confirmed")).toMatch(/locked/)
    for (const tos of Object.values(ORDER_TRANSITIONS)) for (const to of tos) expect(ORDER_STATUS[to as keyof typeof ORDER_STATUS]).toBeTruthy()
  })
})

describe("ids", () => {
  it("formats and recognises canonical IDs", () => {
    expect(orderId(2040)).toBe("ORD-2040")
    expect(routeId(2026, 183)).toBe("RT-2026-0183")
    expect(poId(2026, 6)).toBe("PO-2026-00006")
    expect(canonical("ord-2040")).toBe("ORD-2040")
    expect(typeOfId("TRK-208")).toBe("vehicle")
    expect(typeOfId("RT-2026-0183")).toBe("route")
    expect(typeOfId("ELC-1001")).toBe("product")
    expect(trackingCode(createRng(1).next)).toMatch(/^WYL-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/)
  })
})

describe("formatting follows Settings", () => {
  const at = Date.UTC(2026, 9, 21, 18, 30) // 2:30 PM in New York
  it("en-US · miles · pounds · 12 h", () => {
    const f = makeFormatter({ timeZone: "America/New_York", locale: "en-US", currency: "USD", dateStyle: "MMM d, yyyy", hour12: true, distanceUnit: "mi", weightUnit: "lb" })
    expect(f.time(at)).toBe("2:30 PM")
    expect(f.date(at)).toBe("Oct 21, 2026")
    expect(f.distance(16093.44)).toBe("10 mi")
    expect(f.weight(10)).toBe("22 lb")
    expect(f.money(1234.5)).toBe("$1,234.50")
  })
  it("en-GB · kilometres · kilograms · 24 h", () => {
    const f = makeFormatter({ timeZone: "America/New_York", locale: "en-GB", currency: "GBP", dateStyle: "d MMM yyyy", hour12: false, distanceUnit: "km", weightUnit: "kg" })
    expect(f.time(at)).toBe("14:30")
    expect(f.date(at)).toBe("21 Oct 2026")
    expect(f.distance(16093.44)).toBe("16 km")
    expect(f.weight(10)).toBe("10 kg")
    expect(f.money(1234.5)).toBe("£1,234.50")
  })
})

describe("theme presets meet contrast rules", () => {
  const white = "oklch(1 0 0)"
  const darkSurface = "oklch(0.205 0.01 150)"
  for (const p of PRESETS) {
    it(`${p.label}: text on signal ≥ 4.5, links ≥ 4.5 on both themes`, () => {
      expect(contrast(p.light.signal, p.light.onSignal)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(p.dark.signal, p.dark.onSignal)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(p.light.ink, white)).toBeGreaterThanOrEqual(4.5)
      expect(contrast(p.dark.ink, darkSurface)).toBeGreaterThanOrEqual(4.5)
    })
  }
  it("status text colours ≥ 4.5 on white", () => {
    for (const c of ["oklch(0.52 0.16 250)", "oklch(0.53 0.12 65)", "oklch(0.55 0.2 27)", "oklch(0.52 0.13 150)", "oklch(0.52 0.18 290)", "oklch(0.52 0.02 250)"]) expect(contrast(c, white)).toBeGreaterThanOrEqual(4.5)
  })
})

describe("route optimiser", () => {
  const rng = createRng(7)
  const base = Date.UTC(2026, 9, 21, 13)
  const input: OptInput = {
    depot: [-74.009, 40.656],
    departAt: base,
    capacityKg: 900,
    returnToBase: true,
    stops: Array.from({ length: 9 }, (_, i) => ({ id: `S${i}`, lngLat: [-74.05 + rng.float(0, 0.15), 40.6 + rng.float(0, 0.15)] as [number, number], windowFrom: base, windowTo: base + 8 * 3_600_000, serviceMin: 10, kg: rng.int(50, 160) })),
  }
  const shuffled = rng.shuffle(input.stops.map((s) => s.id))
  it("never exceeds capacity and never makes the route longer", () => {
    const res = optimize(input, shuffled)
    const kept = res.after.order.map((id) => input.stops.find((s) => s.id === id)!)
    expect(kept.reduce((a, s) => a + s.kg, 0)).toBeLessThanOrEqual(input.capacityKg)
    if (!res.dropped.length) expect(res.after.meters).toBeLessThanOrEqual(res.before.meters + 1)
    expect(new Set([...res.after.order, ...res.dropped]).size).toBe(input.stops.length)
  })
  it("improves a shuffled sequence when everything fits", () => {
    const roomy = { ...input, capacityKg: 10_000 }
    const res = optimize(roomy, shuffled)
    expect(res.dropped).toHaveLength(0)
    expect(res.after.meters).toBeLessThan(schedule(roomy, shuffled).meters)
  })
})

import { describe, expect, it } from "vitest";
import {
  allocate,
  balanceDue,
  bestPromotions,
  changeDue,
  computeTotals,
  discountAmount,
  inSchedule,
  lineGross,
  percentOf,
  promotionValue,
  quickCash,
  roundHalf,
  roundToStep,
  splitByItem,
  splitBySeat,
  splitCustom,
  splitEqual,
  unitTotal,
  validatePromotion,
  type PricedLine,
  type PromoContext,
  type PromoLike,
} from "@/lib/pricing";

const rates = [
  { id: "std", rate: 10 },
  { id: "red", rate: 5 },
];
const line = (id: string, unitPrice: number, qty = 1, extra: Partial<PricedLine> = {}): PricedLine => ({
  id,
  unitPrice,
  qty,
  modifiers: [],
  taxClassId: "std",
  ...extra,
});

describe("rounding helpers", () => {
  it("rounds half away from zero", () => {
    expect(roundHalf(2.5)).toBe(3);
    expect(roundHalf(-2.5)).toBe(-3);
    expect(roundHalf(2.4)).toBe(2);
  });
  it("rounds to a step", () => {
    expect(roundToStep(129_499, 1000)).toBe(129_000);
    expect(roundToStep(129_500, 1000)).toBe(130_000);
    expect(roundToStep(1234.6)).toBe(1235);
    expect(roundToStep(1234.6, 0)).toBe(1235);
  });
  it("takes a percentage", () => expect(percentOf(1999, 10)).toBe(200));
});

describe("line maths", () => {
  it("adds modifier deltas times their quantity", () => {
    const l = line("a", 1450, 2, { modifiers: [{ priceDelta: 500, qty: 2 }, { priceDelta: 100 }] });
    expect(unitTotal(l)).toBe(2550);
    expect(lineGross(l)).toBe(5100);
  });
  it("voided lines are worth nothing", () => expect(lineGross(line("a", 1000, 1, { voided: true }))).toBe(0));
});

describe("discountAmount", () => {
  it("percent with and without a cap", () => {
    expect(discountAmount({ kind: "percent", value: 10 }, 5000)).toBe(500);
    expect(discountAmount({ kind: "percent", value: 50, cap: 1000 }, 5000)).toBe(1000);
  });
  it("amount never exceeds the base and never goes negative", () => {
    expect(discountAmount({ kind: "amount", value: 9000 }, 5000)).toBe(5000);
    expect(discountAmount({ kind: "amount", value: -50 }, 5000)).toBe(0);
    expect(discountAmount({ kind: "amount", value: 100 }, 0)).toBe(0);
  });
});

describe("allocate", () => {
  it("always sums to the total", () => {
    const parts = allocate(1000, [1, 1, 1]);
    expect(parts.reduce((s, p) => s + p, 0)).toBe(1000);
    expect(parts).toEqual([334, 333, 333]);
  });
  it("works in steps and gives sub-step leftovers to the first part", () => {
    expect(allocate(10_500, [1, 1], 1000)).toEqual([5500, 5000]);
  });
  it("splits equally when all weights are zero; empty input gives no parts", () => {
    expect(allocate(10, [0, 0])).toEqual([5, 5]);
    expect(allocate(10, [])).toEqual([]);
  });
});

describe("computeTotals", () => {
  it("exclusive tax, service charge and a post-tax percent tip", () => {
    const t = computeTotals({
      lines: [line("a", 1000, 2), line("b", 500, 1, { taxClassId: "red" })],
      serviceChargePct: 10,
      taxRates: rates,
      taxInclusive: false,
      tip: { kind: "percent", value: 10, base: "post_tax" },
      paid: 1000,
    });
    expect(t.subtotal).toBe(2500);
    expect(t.serviceCharge).toBe(250);
    expect(t.taxes).toEqual([
      { taxClassId: "std", rate: 10, base: 2000, amount: 200 },
      { taxClassId: "red", rate: 5, base: 500, amount: 25 },
    ]);
    expect(t.tax).toBe(225);
    expect(t.tip).toBe(273);
    expect(t.total).toBe(2500 + 250 + 225 + 273);
    expect(t.balance).toBe(t.total - 1000);
  });
  it("inclusive tax is carved out of the price and a pre-tax tip uses the net of tax", () => {
    const t = computeTotals({ lines: [line("a", 1100)], taxRates: rates, taxInclusive: true, tip: { kind: "percent", value: 10, base: "pre_tax" } });
    expect(t.tax).toBe(100);
    expect(t.tip).toBe(100);
    expect(t.total).toBe(1200);
  });
  it("inclusive tax with a post-tax tip", () => {
    const t = computeTotals({ lines: [line("a", 1100)], taxRates: rates, taxInclusive: true, tip: { kind: "percent", value: 10, base: "post_tax" } });
    expect(t.tip).toBe(110);
  });
  it("exclusive tax with a pre-tax tip and an amount tip", () => {
    const opts = { lines: [line("a", 1000)], taxRates: rates, taxInclusive: false };
    expect(computeTotals({ ...opts, tip: { kind: "percent", value: 10, base: "pre_tax" } }).tip).toBe(100);
    expect(computeTotals({ ...opts, tip: { kind: "amount", value: 150 } }).tip).toBe(150);
    expect(computeTotals({ ...opts, tip: { kind: "amount", value: -5 } }).tip).toBe(0);
  });
  it("applies line discounts before order discounts and spreads order discounts over lines", () => {
    const t = computeTotals({
      lines: [line("a", 2000, 1, { discount: { kind: "percent", value: 50 } }), line("b", 1000), line("v", 999, 1, { voided: true })],
      orderDiscounts: [
        { kind: "amount", value: 500 },
        { kind: "percent", value: 10 },
        { kind: "amount", value: 0 },
      ],
      taxRates: rates,
      taxInclusive: false,
    });
    expect(t.lineDiscounts).toBe(1000);
    expect(t.orderDiscountAmounts).toEqual([500, 150, 0]);
    expect(t.orderDiscounts).toBe(650);
    expect(t.net).toBe(1350);
    expect(t.lineNets.a + t.lineNets.b).toBe(1350);
    expect(t.lineNets.v).toBeUndefined();
  });
  it("unknown tax classes are untaxed, and totals round to the currency step", () => {
    const t = computeTotals({ lines: [line("a", 129_400, 1, { taxClassId: "none" })], taxRates: rates, taxInclusive: false, roundTo: 1000 });
    expect(t.tax).toBe(0);
    expect(t.total).toBe(129_000);
    expect(t.rounding).toBe(-400);
    expect(t.paid).toBe(0);
  });
});

describe("splits always sum exactly", () => {
  it("equal", () => {
    expect(splitEqual(1001, 3)).toEqual([334, 334, 333]);
    expect(splitEqual(100, 0)).toEqual([100]);
  });
  it("by seat, with shared lines", () => {
    const parts = splitBySeat(
      3300,
      { a: 1000, b: 1000, c: 1000 },
      [{ id: "a", seat: 1 }, { id: "b", seat: 2 }, { id: "c" }, { id: "x", seat: 9 }],
      [1, 2],
    );
    expect(parts[1] + parts[2]).toBe(3300);
    expect(parts[1]).toBe(1650);
  });
  it("by item", () => {
    const parts = splitByItem(3000, { a: 1000, b: 2000, c: 0 }, { a: [0], b: [0, 1], c: [] }, 2);
    expect(parts.reduce((s, p) => s + p, 0)).toBe(3000);
    expect(parts).toEqual([2000, 1000]);
  });
  it("custom amounts: the last part absorbs the rest", () => {
    expect(splitCustom(1000, [300, -5, 0])).toEqual({ parts: [300, 0, 700], valid: true });
    expect(splitCustom(1000, [800, 400, 0])).toEqual({ parts: [800, 400, -200], valid: false });
    expect(splitCustom(1000, [])).toEqual({ parts: [1000], valid: true });
  });
});

describe("payments", () => {
  it("change and balance", () => {
    expect(changeDue(1850, 2000)).toBe(150);
    expect(changeDue(1850, 1000)).toBe(0);
    expect(balanceDue(1000, [300, 300])).toBe(400);
    expect(balanceDue(1000, [800, 300])).toBe(0);
  });
  it("quick cash suggestions", () => {
    expect(quickCash(1850, [10000, 5000, 2000, 1000, 500, 100])).toEqual([1850, 1900, 2000, 5000]);
    expect(quickCash(2000, [1000], 2)).toEqual([2000]);
  });
});

describe("schedules and promotions", () => {
  it("handles plain and overnight ranges", () => {
    expect(inSchedule(undefined, 1, "10:00")).toBe(true);
    expect(inSchedule([], 1, "10:00")).toBe(true);
    const happy = [{ days: [1, 2, 3], from: "15:00", to: "17:00" }];
    expect(inSchedule(happy, 2, "16:00")).toBe(true);
    expect(inSchedule(happy, 2, "17:00")).toBe(false);
    expect(inSchedule(happy, 5, "16:00")).toBe(false);
    const late = [{ days: [5], from: "22:00", to: "02:00" }];
    expect(inSchedule(late, 5, "23:00")).toBe(true);
    expect(inSchedule(late, 6, "01:00")).toBe(true);
    expect(inSchedule(late, 6, "03:00")).toBe(false);
  });

  const ctx: PromoContext = { channel: "dine_in", at: "2026-10-15T16:00:00Z", weekday: 2, time: "16:00", subtotal: 3000 };
  const base: PromoLike = { id: "p", kind: "coupon", code: "X", discount: { type: "percent", value: 10 }, channels: ["dine_in"], used: 0, active: true };

  it("validates every rule", () => {
    expect(validatePromotion(base, ctx)).toEqual({ ok: true });
    expect(validatePromotion({ ...base, active: false }, ctx)).toEqual({ ok: false, reason: "inactive" });
    expect(validatePromotion({ ...base, startsAt: "2027-01-01" }, ctx)).toEqual({ ok: false, reason: "not_started" });
    expect(validatePromotion({ ...base, endsAt: "2026-01-01" }, ctx)).toEqual({ ok: false, reason: "expired" });
    expect(validatePromotion({ ...base, channels: ["qr"] }, ctx)).toEqual({ ok: false, reason: "channel" });
    expect(validatePromotion({ ...base, schedule: [{ days: [0], from: "00:00", to: "01:00" }] }, ctx)).toEqual({ ok: false, reason: "schedule" });
    expect(validatePromotion({ ...base, minOrder: 5000 }, ctx)).toEqual({ ok: false, reason: "min_order" });
    expect(validatePromotion({ ...base, usageLimit: 3, used: 3 }, ctx)).toEqual({ ok: false, reason: "usage_limit" });
    expect(validatePromotion({ ...base, perCustomerLimit: 1 }, { ...ctx, customerUses: 1 })).toEqual({ ok: false, reason: "customer_limit" });
    expect(validatePromotion({ ...base, perCustomerLimit: 1 }, ctx)).toEqual({ ok: true });
  });

  const cart = [
    line("burger", 1200, 1, { categoryId: "burgers", itemId: "b1" }),
    line("pizza1", 1300, 1, { categoryId: "pizza", itemId: "p1" }),
    line("pizza2", 1100, 2, { categoryId: "pizza", itemId: "p2" }),
    line("drink", 300, 2, { categoryId: "drinks", itemId: "d1" }),
    line("gone", 999, 1, { categoryId: "pizza", voided: true }),
  ];

  it("values BOGO as the cheapest units free, and scoped percentages", () => {
    expect(promotionValue({ ...base, id: "bogo", kind: "bogo", scope: { categoryIds: ["pizza"] } }, cart)).toBe(1100);
    const drinks: PromoLike = { ...base, id: "hh", kind: "happy_hour", discount: { type: "percent", value: 20 }, scope: { itemIds: ["d1"] } };
    expect(promotionValue(drinks, cart)).toBe(120);
    expect(promotionValue({ ...base, id: "all", kind: "item_discount", discount: { type: "amount", value: 100 } }, cart)).toBe(100);
    expect(promotionValue({ ...base, id: "none", kind: "item_discount", scope: { categoryIds: ["desserts"] } }, cart)).toBe(0);
    expect(promotionValue({ ...base, id: "e", kind: "item_discount", scope: {} }, cart)).toBe(530);
    expect(promotionValue({ ...base, id: "i", kind: "item_discount", scope: { itemIds: ["zzz"] } }, [line("n", 100)])).toBe(0);
  });

  it("picks the best non-stacking promotion plus stackables, skipping coupons and combo prices", () => {
    const promos: PromoLike[] = [
      { ...base, id: "coupon" },
      { ...base, id: "combo", kind: "combo_price" },
      { ...base, id: "bogo", kind: "bogo", scope: { categoryIds: ["pizza"] } },
      { ...base, id: "hh", kind: "happy_hour", discount: { type: "percent", value: 20 }, scope: { categoryIds: ["drinks"] } },
      { ...base, id: "stack", kind: "item_discount", discount: { type: "amount", value: 50 }, stackable: true },
      { ...base, id: "off", kind: "item_discount", active: false },
      { ...base, id: "zero", kind: "item_discount", scope: { categoryIds: ["desserts"] } },
    ];
    expect(bestPromotions(promos, cart, ctx).map((p) => p.promotion.id)).toEqual(["bogo", "stack"]);
    expect(bestPromotions([{ ...base, id: "s", kind: "item_discount", stackable: true }], cart, ctx).map((p) => p.promotion.id)).toEqual(["s"]);
    const tie = bestPromotions(
      [
        { ...base, id: "b", kind: "item_discount", discount: { type: "amount", value: 100 } },
        { ...base, id: "a", kind: "item_discount", discount: { type: "amount", value: 100 } },
      ],
      cart,
      ctx,
    );
    expect(tie[0].promotion.id).toBe("a");
  });
});

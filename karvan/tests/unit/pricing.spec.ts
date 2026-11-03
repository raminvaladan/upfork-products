import { expect, test } from "@playwright/test"

import { CURRENCIES, chargedAmount, formatMoney, RATES, shareForDisplay } from "../../src/lib/currency"
import {
  DEPOSIT_PCT,
  couponDiscount,
  couponProblem,
  freeCancellationUntil,
  partyProblem,
  paymentSchedule,
  priceBooking,
  refundPct,
  refundTiers,
  roomRange,
  singleRoomsFor,
  sumLines,
  type BookingDraft,
  type QuoteExtra,
} from "../../src/lib/pricing"

/** Real cases, worked by hand: the checkout (P5a) calls the same function, so a number here is what a traveler pays. */
const NAME = { en: "x", fa: "x" }
const insurance: QuoteExtra = { id: "ext-a", name: NAME, priceCents: 9_000, unit: "per_person" }
const transfer: QuoteExtra = { id: "ext-b", name: NAME, priceCents: 6_500, unit: "per_booking" }
const FAR = { startDate: "2027-06-01", priceCents: 200_000, salePriceCents: null }
const base: BookingDraft = {
  departure: FAR,
  today: "2026-11-03",
  singleSupplementCents: 45_000,
  adults: 2,
  children: 0,
  infants: 0,
  singleRooms: 0,
  extras: [],
}

test.describe("priceBooking", () => {
  test("two adults, no deal: base, tax, 25% deposit, the balance 60 days before", () => {
    const price = priceBooking(base)
    expect(price.subtotalCents).toBe(400_000)
    expect(price.taxCents).toBe(32_000)
    expect(price.totalCents).toBe(432_000)
    expect(price.dueTodayCents).toBe(108_000)
    expect(price.balanceCents).toBe(324_000)
    expect(price.balanceDueDate).toBe("2027-04-02")
    expect(price.dueTodayCents + price.balanceCents).toBe(price.totalCents)
    expect(price.dealSavingCents).toBe(0)
  })

  test("children at 75%, infants at 10%, each rounded to a tidy $10", () => {
    const price = priceBooking({ ...base, departure: { ...FAR, priceCents: 199_000 }, children: 1, infants: 1 })
    const of = (kind: string) => price.lines.find((line) => line.kind === kind)
    expect(of("adult")?.amountCents).toBe(398_000)
    expect(of("child")?.unitCents).toBe(149_000) // 149,250 to the nearest $10
    expect(of("infant")?.unitCents).toBe(20_000) // 19,900 to the nearest $10
    expect(price.subtotalCents).toBe(567_000)
  })

  test("a single supplement per room with one adult", () => {
    expect(singleRoomsFor(1, 1)).toBe(1)
    expect(singleRoomsFor(2, 1)).toBe(0)
    expect(singleRoomsFor(2, 2)).toBe(2)
    expect(singleRoomsFor(3, 2)).toBe(1)
    expect(roomRange(3)).toEqual({ min: 2, max: 3 })
    expect(roomRange(1)).toEqual({ min: 1, max: 1 })
    const price = priceBooking({ ...base, adults: 1, singleRooms: 1 })
    expect(price.lines.find((line) => line.kind === "single_supplement")?.amountCents).toBe(45_000)
    expect(price.subtotalCents).toBe(245_000)
  })

  test("extras: per person counts every seat, per booking counts once", () => {
    const price = priceBooking({ ...base, children: 1, extras: [insurance, transfer] })
    const lines = price.lines.filter((line) => line.kind === "extra")
    expect(lines.map((line) => [line.quantity, line.amountCents])).toEqual([
      [3, 27_000],
      [1, 6_500],
    ])
  })

  test("a deal lowers the seat, says how much, and isn't a discount line", () => {
    const price = priceBooking({ ...base, departure: { ...FAR, salePriceCents: 170_000 }, children: 1 })
    expect(price.unitPriceCents).toBe(170_000)
    expect(price.regularUnitCents).toBe(200_000)
    // Two adults at 2,000 and a child at 1,500, against two at 1,700 and a child at 1,280 (1,275 to the nearest $10): 820 dollars.
    expect(price.dealSavingCents).toBe(82_000)
    expect(price.discountCents).toBe(0)
    expect(price.lines.some((line) => line.kind === "discount")).toBe(false)
  })

  test("a percent coupon comes off before tax, and off the deal price", () => {
    const code = { code: "TEN", kind: "percent", value: 10, minSpendCents: 0 } as const
    const price = priceBooking({ ...base, departure: { ...FAR, salePriceCents: 170_000 }, coupon: code })
    expect(price.subtotalCents).toBe(340_000)
    expect(price.discountCents).toBe(34_000)
    expect(price.taxCents).toBe(24_480)
    expect(price.totalCents).toBe(330_480)
    expect(sumLines(price.lines)).toBe(price.totalCents)
    expect(price.lines.find((line) => line.kind === "discount")?.amountCents).toBe(-34_000)
  })

  test("a fixed coupon never takes more than the subtotal, and below its minimum it does nothing", () => {
    expect(couponDiscount({ code: "BIG", kind: "fixed", value: 9_000_000, minSpendCents: 0 }, 400_000)).toBe(400_000)
    expect(
      priceBooking({ ...base, coupon: { code: "MIN", kind: "fixed", value: 15_000, minSpendCents: 500_000 } })
        .discountCents,
    ).toBe(0)
  })

  test("a departure inside 60 days is paid in full today", () => {
    const price = priceBooking({ ...base, departure: { ...FAR, startDate: "2026-12-20" } })
    expect(price.schedule.map((item) => item.kind)).toEqual(["full"])
    expect(price.dueTodayCents).toBe(price.totalCents)
    expect(price.balanceCents).toBe(0)
    expect(price.balanceDueDate).toBeNull()
  })

  test("agrees with the rules the book was seeded with", () => {
    const price = priceBooking(base)
    expect(paymentSchedule(price.totalCents, base.today, FAR.startDate)).toEqual(price.schedule)
    expect(price.dueTodayCents).toBe(Math.round((price.totalCents * DEPOSIT_PCT) / 100))
  })
})

test.describe("a coupon's and a party's problems", () => {
  const coupon = {
    code: "A",
    kind: "percent",
    value: 10,
    minSpendCents: 100_000,
    startsAt: "2026-10-01",
    endsAt: "2026-11-30",
  } as const
  test("expired, scheduled, used up, below the minimum, fine", () => {
    expect(couponProblem(coupon, 200_000, "2026-12-01")).toBe("expired")
    expect(couponProblem(coupon, 200_000, "2026-09-30")).toBe("scheduled")
    expect(couponProblem({ ...coupon, status: "exhausted" }, 200_000, "2026-11-03")).toBe("exhausted")
    expect(couponProblem(coupon, 99_999, "2026-11-03")).toBe("min_spend")
    expect(couponProblem(coupon, 100_000, "2026-11-03")).toBeNull()
    // The last day still counts.
    expect(couponProblem(coupon, 100_000, "2026-11-30")).toBeNull()
  })
  test("a party: seats, adults, an age limit", () => {
    const party = { adults: 2, children: 1, infants: 1 }
    expect(partyProblem(party, 4, 0)).toBeNull()
    expect(partyProblem(party, 3, 0)).toBe("not_enough_seats")
    expect(partyProblem({ ...party, adults: 0 }, 9, 0)).toBe("no_adult")
    expect(partyProblem({ adults: 1, children: 0, infants: 2 }, 9, 0)).toBe("too_many_infants")
    expect(partyProblem({ adults: 2, children: 0, infants: 1 }, 9, 8)).toBe("infants_not_allowed")
    expect(partyProblem({ adults: 2, children: 1, infants: 0 }, 9, 16)).toBe("children_not_allowed")
  })
})

test.describe("cancellation", () => {
  test("the timeline is the rule", () => {
    expect(refundTiers(true)).toEqual([
      { fromDays: 7, toDays: null, refundPct: 100 },
      { fromDays: 0, toDays: 6, refundPct: 0 },
    ])
    expect(refundTiers(false)).toEqual([
      { fromDays: 60, toDays: null, refundPct: 90 },
      { fromDays: 30, toDays: 59, refundPct: 50 },
      { fromDays: 0, toDays: 29, refundPct: 0 },
    ])
    for (const free of [true, false]) {
      for (const tier of refundTiers(free)) {
        expect(refundPct(tier.fromDays, free)).toBe(tier.refundPct)
        if (tier.toDays !== null) expect(refundPct(tier.toDays, free)).toBe(tier.refundPct)
      }
    }
  })
  test("free cancellation ends a week before, and says nothing once it's gone", () => {
    expect(freeCancellationUntil(true, "2026-12-20", "2026-11-03")).toBe("2026-12-13")
    expect(freeCancellationUntil(true, "2026-11-08", "2026-11-03")).toBeNull()
    expect(freeCancellationUntil(false, "2026-12-20", "2026-11-03")).toBeNull()
  })
})

test.describe("every currency", () => {
  const cases: BookingDraft[] = [
    {
      ...base,
      children: 1,
      infants: 1,
      extras: [insurance, transfer],
      departure: { ...FAR, priceCents: 187_000, salePriceCents: 163_000 },
      coupon: { code: "T", kind: "percent", value: 7, minSpendCents: 0 },
    },
    { ...base, adults: 1, singleRooms: 1, departure: { ...FAR, priceCents: 91_000 } },
    {
      ...base,
      adults: 3,
      singleRooms: 1,
      extras: [transfer],
      departure: { startDate: "2026-12-20", priceCents: 333_000, salePriceCents: null },
    },
  ]
  for (const currency of CURRENCIES) {
    test(`${currency}: the lines shown add up to the total shown, and the deposit and balance too`, () => {
      for (const draft of cases) {
        const price = priceBooking(draft)
        const shown = shareForDisplay(
          price.lines.map((line) => line.amountCents),
          currency,
        )
        const units = (cents: number) => Math.round((cents / 100) * RATES[currency])
        const step = currency === "IRT" ? 1000 : 1
        const total = Math.round(((price.totalCents / 100) * RATES[currency]) / step) * step
        expect(shown.reduce((sum, cents) => sum + units(cents), 0)).toBe(total)
        const [today, later] = shareForDisplay([price.dueTodayCents, price.balanceCents], currency)
        expect(units(today as number) + units(later as number)).toBe(total)
        // What a line says is that same whole number, whatever the rate does to it on the way back.
        for (const cents of shown)
          expect(formatMoney("en", cents, { currency })).toContain(
            new Intl.NumberFormat("en").format(Math.abs(units(cents))),
          )
      }
    })
    test(`${currency}: a charge is the total at the table's rate`, () => {
      expect(chargedAmount(432_000, currency)).toBe(Math.round(4_320 * RATES[currency]))
    })
  }
  test("dollars are exact: nothing moves but the cents hidden from view", () => {
    expect(shareForDisplay([108_000, 324_000], "USD")).toEqual([108_000, 324_000])
  })
})

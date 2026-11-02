import { expect, test } from "@playwright/test"

import { addDays, addMonths, dayOfInstant, diffDays, instantOn, monthOf, OPERATOR_TIME_ZONE, operatorDayOf, weekdayOf } from "../../src/lib/clock"
import { convertCents, currencySymbol, defaultCurrency, formatMoney, moneyParts } from "../../src/lib/currency"
import { formatCompact, formatDay, formatDayRange, formatDays, formatInstant, formatNights, formatPercent, formatRating, formatRelativeDay, monthName } from "../../src/lib/format"
import { localize } from "../../src/lib/i18n/localize"
import { couponDiscount, paymentSchedule, quote, refundPct, sumLines } from "../../src/lib/pricing"
import { buildDb } from "../../src/lib/mock/db"
import { seasonDates } from "../../src/lib/mock/gen/relations"
import { safeStorage } from "../../src/lib/safe-storage"
import { filterTours, tourFacets, type TourCard } from "../../src/lib/tour-cards"

// The small utilities every page will lean on. Written against what a reader should see, Persian digits and all.

test.describe("dates", () => {
  test("whole-day arithmetic crosses months, years and leap days", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01")
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29")
    expect(diffDays("2026-11-02", "2026-11-25")).toBe(23)
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28")
    expect(monthOf("2026-11-02")).toBe(11)
    expect(weekdayOf("2026-11-02")).toBe(1)
    expect(operatorDayOf(new Date("2026-11-02T20:59:59Z"))).toBe("2026-11-02")
    // The arithmetic in clock.ts has to agree with the real zone, all year.
    for (const moment of ["2026-01-15T20:59:59Z", "2026-01-15T21:00:00Z", "2026-07-15T20:59:59Z", "2026-07-15T21:00:00Z", "2027-03-28T12:00:00Z"]) {
      const real = new Intl.DateTimeFormat("en-CA", { timeZone: OPERATOR_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(moment))
      expect(operatorDayOf(new Date(moment)), moment).toBe(real)
    }
    // A moment made for a day stays on that day, at any hour.
    for (const hour of [0, 5, 12, 20, 21, 22, 23]) expect(dayOfInstant(instantOn("2026-11-02", hour, 59)), String(hour)).toBe("2026-11-02")
  })

  test("a calendar day prints the same, in the locale's own calendar", () => {
    expect(formatDay("en", "2026-11-02", "long")).toBe("November 2, 2026")
    expect(formatDay("fa", "2026-11-02", "long")).toContain("آبان")
    expect(formatDay("fa", "2026-11-02", "long")).toContain("۱۴۰۵")
    expect(formatDay("fa", "2026-11-02", "long")).not.toMatch(/[0-9]/)
    expect(formatDayRange("en", "2026-11-12", "2026-11-18")).toContain("12")
    expect(formatDayRange("fa", "2026-11-12", "2026-11-18")).not.toMatch(/[0-9]/)
  })

  test("a moment prints in the operator's zone, whatever the machine's", () => {
    // 21:30 UTC is 00:30 the next day in Istanbul.
    expect(formatInstant("en", "2026-11-02T21:30:00.000Z", { dateStyle: "short" })).toBe("11/3/26")
  })

  test("relative days read naturally", () => {
    expect(formatRelativeDay("en", "2026-11-03", "2026-11-02")).toBe("tomorrow")
    expect(formatRelativeDay("en", "2026-11-25", "2026-11-02")).toBe("in 23 days")
    expect(formatRelativeDay("fa", "2026-11-25", "2026-11-02")).toContain("۲۳")
  })

  test("durations and months", () => {
    expect(formatDays("en", 7)).toBe("7 days")
    expect(formatDays("en", 1)).toBe("1 day")
    expect(formatDays("fa", 7)).toBe("۷ روز")
    expect(formatNights("en", 1)).toBe("1 night")
    expect(formatNights("fa", 6)).toBe("۶ شب")
    expect(monthName("en", 10)).toBe("October")
    expect(monthName("fa", 10)).toBe("اکتبر")
  })

  test("numbers in the locale's digits", () => {
    expect(formatPercent("fa", 0.25)).not.toMatch(/[0-9]/)
    expect(formatRating("en", 4.8)).toBe("4.8")
    expect(formatRating("fa", 4.8)).toContain("۴")
    expect(formatCompact("en", 1250)).toBe("1.3K")
  })
})

test.describe("money", () => {
  test("dollars for English, tomans in Persian digits for Persian", () => {
    expect(defaultCurrency("en")).toBe("USD")
    expect(defaultCurrency("fa")).toBe("IRT")
    expect(formatMoney("en", 248_000, { currency: "USD" })).toBe("$2,480")
    expect(formatMoney("en", 248_050, { currency: "USD", precise: true })).toBe("$2,480.50")
    const toman = formatMoney("fa", 248_000, { currency: "IRT" })
    expect(toman).toBe("۲۸۵٬۲۰۰٬۰۰۰ تومان")
    expect(formatMoney("en", 248_000, { currency: "IRT" })).toBe("285,200,000 Toman")
  })

  test("tomans round to the nearest thousand, not to a fake precision", () => {
    expect(moneyParts("en", 248_049, { currency: "IRT" }).value % 1000).toBe(0)
    expect(moneyParts("en", 248_049, { currency: "IRT", precise: true }).value % 1000).not.toBe(0)
  })

  test("the symbol comes apart from the digits, for the price ticker", () => {
    const dollars = moneyParts("en", 248_000, { currency: "USD" })
    expect([dollars.prefix, dollars.value, dollars.suffix]).toEqual(["$", 2480, ""])
    const tomans = moneyParts("fa", 248_000, { currency: "IRT" })
    expect(tomans.prefix).toBe("")
    expect(tomans.suffix).toBe(" تومان")
    expect(moneyParts("en", 100_000, { currency: "EUR" }).text).toBe("€920")
  })

  test("compact for charts", () => {
    expect(formatMoney("en", 1_250_000, { currency: "USD", compact: true })).toBe("$12.5K")
    expect(formatMoney("fa", 248_000, { currency: "IRT", compact: true })).toContain("میلیون")
    expect(formatMoney("fa", 248_000, { currency: "IRT", compact: true })).toContain("تومان")
  })

  test("the rates are the table's", () => {
    expect(convertCents(100, "USD")).toBe(1)
    expect(convertCents(10_000, "GBP")).toBe(78)
    expect(currencySymbol("en", "EUR")).toBe("€")
    expect(currencySymbol("fa", "IRT")).toBe("تومان")
  })
})

test.describe("pricing", () => {
  const base = { unitPriceCents: 200_000, singleSupplementCents: 40_000, adults: 2, children: 1, infants: 0, singleRooms: 0, extras: [] }

  test("a total is always its lines", () => {
    const priced = quote({ ...base, extras: [{ id: "ext-a", name: { en: "A", fa: "الف" }, priceCents: 5000, unit: "per_person" }, { id: "ext-b", name: { en: "B", fa: "ب" }, priceCents: 7000, unit: "per_booking" }] })
    expect(priced.totalCents).toBe(sumLines(priced.lines))
    expect(priced.lines.find((line) => line.kind === "child")?.unitCents).toBe(150_000)
    expect(priced.lines.find((line) => line.extraId === "ext-a")?.amountCents).toBe(15_000)
    expect(priced.lines.find((line) => line.extraId === "ext-b")?.amountCents).toBe(7_000)
  })

  test("a coupon comes off before tax, and only if it applies", () => {
    const coupon = { code: "TEST10", kind: "percent" as const, value: 10, minSpendCents: 100_000 }
    const priced = quote({ ...base, coupon })
    expect(priced.discountCents).toBe(55_000)
    expect(priced.taxCents).toBe(Math.round((550_000 - 55_000) * 0.08))
    expect(couponDiscount({ ...coupon, minSpendCents: 9_999_999 }, 550_000)).toBe(0)
    expect(couponDiscount({ code: "X", kind: "fixed", value: 99_999_999, minSpendCents: 0 }, 10_000)).toBe(10_000)
  })

  test("deposit and balance add up, and a late booking pays at once", () => {
    const far = paymentSchedule(100_001, "2026-11-02", "2027-03-01")
    expect(far.map((item) => item.kind)).toEqual(["deposit", "balance"])
    expect(far.reduce((sum, item) => sum + item.amountCents, 0)).toBe(100_001)
    expect(far[1]?.dueDate).toBe("2026-12-31")
    expect(paymentSchedule(100_000, "2026-11-02", "2026-12-01").map((item) => item.kind)).toEqual(["full"])
  })

  test("the cancellation tiers of the policy", () => {
    expect([refundPct(90, false), refundPct(60, false), refundPct(45, false), refundPct(29, false)]).toEqual([90, 90, 50, 0])
    expect([refundPct(7, true), refundPct(6, true)]).toEqual([100, 0])
  })
})

test("localize reduces every text to one language and leaves the rest alone", () => {
  const value = { id: "x", title: { en: "Kyoto", fa: "کیوتو" }, days: [{ day: 1, title: { en: "One", fa: "یک" } }], price: 10, note: null, plain: { en: "only one key" } }
  expect(localize(value, "fa")).toEqual({ id: "x", title: "کیوتو", days: [{ day: 1, title: "یک" }], price: 10, note: null, plain: { en: "only one key" } })
})

test.describe("tour cards", () => {
  const card = (override: Partial<TourCard>): TourCard =>
    ({
      id: "a",
      slug: "a",
      code: 1,
      kind: "generated",
      title: { en: "Slow days in Kyoto", fa: "روزهای آرام کیوتو" },
      summary: { en: "", fa: "" },
      destinationIds: ["dst-kyoto"],
      destinationNames: [{ en: "Kyoto", fa: "کیوتو" }],
      regions: ["asia"],
      styles: ["cultural"],
      durationDays: 7,
      groupType: "small_group",
      activityLevel: 2,
      accommodation: "superior",
      guideLanguages: ["en"],
      includesFlights: false,
      includesGuide: true,
      mealsIncluded: 10,
      instantConfirmation: true,
      freeCancellation: false,
      signature: false,
      rating: 4.5,
      reviewCount: 10,
      fromPriceCents: 100_000,
      wasPriceCents: null,
      nextDeparture: "2027-01-01",
      seasonMonths: [1, 2],
      bookingCount: 1,
      ...override,
    }) as TourCard

  test("filters, and searches in either language", () => {
    const cards = [card({ id: "a" }), card({ id: "b", code: 2, durationDays: 2, styles: ["beach"], wasPriceCents: 120_000 })]
    expect(filterTours(cards, { styles: ["beach"] }).map((item) => item.id)).toEqual(["b"])
    expect(filterTours(cards, { maxDays: 3 }).map((item) => item.id)).toEqual(["b"])
    expect(filterTours(cards, { dealsOnly: true }).map((item) => item.id)).toEqual(["b"])
    expect(filterTours(cards, { q: "کیوتو" }).length).toBe(2)
    expect(filterTours(cards, { q: "kyoto" }).length).toBe(2)
    expect(filterTours(cards, { q: "paris" }).length).toBe(0)
    expect(filterTours(cards, { month: 7 }).length).toBe(0)
  })

  test("works on localized cards too", () => {
    const localized = [localize(card({ id: "a" }), "fa")] as unknown as TourCard<string>[]
    expect(filterTours(localized, { q: "کیوتو" }).length).toBe(1)
  })

  test("facets count what's there, and the histogram holds every tour", () => {
    const cards = [card({ id: "a", fromPriceCents: 100_000 }), card({ id: "b", fromPriceCents: 200_000 }), card({ id: "c", fromPriceCents: 300_000, styles: ["beach", "luxury"] })]
    const facets = tourFacets(cards)
    expect(facets.styles).toEqual({ cultural: 2, beach: 1, luxury: 1 })
    expect(facets.price.histogram.reduce((sum, bucket) => sum + bucket.count, 0)).toBe(3)
    expect(facets.price.min).toBe(100_000)
    expect(facets.price.max).toBe(300_000)
    expect(facets.durations.week).toBe(3)
  })
})

test.describe("seasons", () => {
  const nowruz = { from: [3, 5], to: [4, 3] } as const
  const winter = { from: [12, 1], to: [2, 28] } as const

  test("a season's dates are real: on in season, ended or coming otherwise", () => {
    expect(seasonDates("2027-03-20", nowruz)).toEqual({ startsAt: "2027-03-05", endsAt: "2027-04-03" })
    // Soon: announced. Long past and far off: the last one, as ended.
    expect(seasonDates("2027-01-10", nowruz)).toEqual({ startsAt: "2027-03-05", endsAt: "2027-04-03" })
    expect(seasonDates("2027-08-01", nowruz)).toEqual({ startsAt: "2027-03-05", endsAt: "2027-04-03" })
  })

  test("a season can cross New Year", () => {
    expect(seasonDates("2027-01-15", winter)).toEqual({ startsAt: "2026-12-01", endsAt: "2027-02-28" })
    expect(seasonDates("2027-12-15", winter)).toEqual({ startsAt: "2027-12-01", endsAt: "2028-02-28" })
    expect(seasonDates("2027-06-01", winter)).toEqual({ startsAt: "2026-12-01", endsAt: "2027-02-28" })
  })

  test("the book's seasonal codes follow the calendar, whatever the day", () => {
    for (const month of ["01", "03", "05", "07", "09", "11"]) {
      const db = buildDb(`2027-${month}-15`)
      const banner = db.banners.find((item) => item.active && item.startsAt <= db.today && item.endsAt >= db.today)
      expect(banner, month).toBeTruthy()
      if (banner?.id === "bnr-autumn-kyoto") expect(["09", "10", "11"]).toContain(month)
      if (banner?.id === "bnr-spring-on-sale") expect(["02", "03", "04", "05"]).toContain(month)
    }
    const autumn = buildDb("2026-11-02")
    expect(autumn.banners[0]?.id).toBe("bnr-autumn-kyoto")
  })
})

test.describe("safe storage", () => {
  test("carries on in memory when the browser's storage is blocked", () => {
    Object.assign(globalThis, {
      window: {
        get localStorage() {
          throw new DOMException("blocked", "SecurityError")
        },
      },
    })
    try {
      safeStorage.setItem("k", "v")
      expect(safeStorage.getItem("k")).toBe("v")
      safeStorage.removeItem("k")
      expect(safeStorage.getItem("k")).toBeNull()
    } finally {
      delete (globalThis as { window?: unknown }).window
    }
  })
})

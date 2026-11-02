import { expect, test } from "@playwright/test"

import { interpret, isEmptyAsk, normalize } from "../../src/lib/ai/interpret"
import { dateOf, dayOf, EMPTY_TRIP, parseTripQuery, tripHref, tripQuery, type TripSearch } from "../../src/lib/site/trip-search"

const PLACES = [
  { slug: "kyoto", words: ["Kyoto", "کیوتو", "Japan", "ژاپن"] },
  { slug: "tokyo", words: ["Tokyo", "توکیو", "Japan", "ژاپن"] },
  { slug: "isfahan", words: ["Isfahan", "اصفهان", "Iran", "ایران"] },
  { slug: "cape-town", words: ["Cape Town", "کیپ‌تاون", "South Africa", "آفریقای جنوبی"] },
]

test.describe("the concierge reads a sentence", () => {
  test("English: place, length, month, budget", () => {
    const ask = interpret("10 days in Japan in April under $3k", PLACES)
    expect(ask.places).toEqual(["kyoto", "tokyo"])
    expect(ask.months).toEqual([4])
    expect([ask.minDays, ask.maxDays]).toEqual([8, 12])
    expect(ask.budgetCents).toBe(300_000)
  })

  test("Persian: the same sentence, with Persian digits and a Jalali month", () => {
    const ask = interpret("۱۰ روز ژاپن در فروردین زیر ۳ هزار دلار", PLACES)
    expect(ask.places).toEqual(["kyoto", "tokyo"])
    expect(ask.months).toEqual([3, 4])
    expect([ask.minDays, ask.maxDays]).toEqual([8, 12])
    expect(ask.budgetCents).toBe(300_000)
  })

  test("Persian: tomans become dollars at the mock rate, and a bare million means tomans", () => {
    expect(interpret("سفر زیر ۱۱۵ میلیون تومان", PLACES).budgetCents).toBe(100_000)
    expect(interpret("بودجه ۲۳۰ میلیون", PLACES).budgetCents).toBe(200_000)
  })

  test("Styles and weeks, in both languages", () => {
    expect(interpret("Honeymoon with beaches and culture", PLACES).styles.sort()).toEqual(["beach", "cultural", "honeymoon"])
    expect(interpret("ماه عسل با ساحل و فرهنگ", PLACES).styles.sort()).toEqual(["beach", "cultural", "honeymoon"])
    const week = interpret("دو هفته اصفهان", PLACES)
    expect(week.places).toEqual(["isfahan"])
    expect([week.minDays, week.maxDays]).toEqual([12, 16])
    expect(interpret("a weekend away", PLACES).maxDays).toBe(2)
    expect(interpret("یک سفر آخر هفته", PLACES).maxDays).toBe(2)
  })

  test("A number of days is never read as money, and «دی» inside a word isn't a month", () => {
    expect(interpret("10 days in Kyoto", PLACES).budgetCents).toBeUndefined()
    expect(interpret("سفر با دوستان عزیزم", PLACES).months).toEqual([])
    expect(interpret("خبر خوبی دیدم", PLACES).months).toEqual([])
    expect(interpret("سفر در دی ماه", PLACES).months).toEqual([12, 1])
  })

  test("Follow-ups and nonsense", () => {
    expect(interpret("Draft a day-by-day plan", PLACES).wantsPlan).toBe(true)
    expect(interpret("برنامهٔ روزبه‌روز بنویس", PLACES).wantsPlan).toBe(true)
    expect(interpret("این‌ها را مقایسه کن", PLACES).wantsCompare).toBe(true)
    expect(isEmptyAsk(interpret("what is the meaning of life", PLACES))).toBe(true)
    expect(isEmptyAsk(interpret("معنی زندگی چیست", PLACES))).toBe(true)
  })

  test("normalize: Arabic letters, Persian digits and half-spaces come to one spelling", () => {
    expect(normalize("كيوتو ۱۲")).toBe("کیوتو 12")
    expect(normalize("روز‌به‌روز")).toBe("روز به روز")
  })
})

test.describe("the console's URL", () => {
  test("a plain search is a plain link", () => {
    expect(tripHref(EMPTY_TRIP)).toBe("/tours")
  })

  test("everything chosen reaches the URL and comes back the same", () => {
    const trip: TripSearch = {
      ...EMPTY_TRIP,
      where: { kind: "destination", slug: "kyoto", label: "Kyoto" },
      dateMode: "exact",
      from: "2026-12-01",
      to: "2026-12-10",
      flex: 2,
      adults: 3,
      children: [7, 9],
      infants: 1,
      rooms: 2,
      pets: true,
      access: true,
      styles: ["cultural", "luxury"],
      minPrice: 1500,
      maxPrice: 3000,
    }
    const query = tripQuery(trip)
    expect(tripHref(trip)).toContain("/tours?dest=kyoto&from=2026-12-01&to=2026-12-10&flex=2")
    const back = parseTripQuery(new URLSearchParams(query.toString()), { destination: (slug) => (slug === "kyoto" ? "Kyoto" : null), region: () => null })
    expect(back).toEqual(trip)
  })

  test("a custom trip goes to the planner, an experience stays on /tours", () => {
    expect(tripHref({ ...EMPTY_TRIP, tab: "custom", adults: 4 })).toBe("/plan-a-trip?adults=4")
    expect(tripHref({ ...EMPTY_TRIP, tab: "experiences" })).toBe("/tours?kind=experiences")
  })

  test("a hand-typed URL falls back instead of crashing", () => {
    const back = parseTripQuery(new URLSearchParams("dest=atlantis&from=2026-13&to=soon&adults=99&ages=x,5,300&rooms=-1"), { destination: () => null, region: () => null })
    expect(back.where).toEqual({ kind: "anywhere" })
    expect(back.dateMode).toBe("any")
    expect(back.adults).toBe(EMPTY_TRIP.adults)
    expect(back.children).toEqual([5])
    expect(back.rooms).toBe(1)
  })

  test("a date is the day picked, in any time zone (UpFork L-VHAN): no toISOString anywhere", () => {
    // The picker's Date is local midnight: the local parts are the day, whatever UTC thinks.
    expect(dayOf(new Date(2026, 9, 1))).toBe("2026-10-01")
    expect(dayOf(dateOf("2026-03-21"))).toBe("2026-03-21")
    expect(dayOf(dateOf("2027-01-01"))).toBe("2027-01-01")
  })
})

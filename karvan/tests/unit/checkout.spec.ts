import { createHash } from "node:crypto"
import { readFileSync } from "node:fs"

import { expect, test } from "@playwright/test"
import ICAL from "ical.js"

import { siteConfig } from "../../src/config/site"
import { CURRENCIES, chargedUnits, exactMoney, exactParts, exactPartsText, exactShares, formatMoney, shareForDisplay } from "../../src/lib/currency"
import { legalDocs, storageKeys } from "../../src/lib/content/legal"
import { addDays } from "../../src/lib/clock"
import { BANK_HOLD_WORKING_DAYS, BALANCE_DUE_DAYS, CHILD_AGE_LIMIT, CHILD_PRICE_PCT, DEPOSIT_PCT, HOLD_MINUTES, INFANT_AGE_LIMIT, INFANT_PRICE_PCT, INSTALLMENT_COUNT, INSTALLMENT_MIN_DAYS, TAX_RATE, paymentSchedule, planProblem, priceBooking, refundTiers } from "../../src/lib/pricing"
import { buildIcs, icsEscape, icsFold } from "../../src/lib/site/booking-docs"
import { bankHoldUntil, isBookingRef, isGiftRef, nextSteps } from "../../src/lib/site/checkout-success"
import { ageOn, billingProblems, cleanPassport, clearHold, contactProblems, emptyTraveler, firstIncomplete, holdFor, isPersianTyping, kindForAge, moveTraveler, newDraft, partyOf, passportWarning, reconcileTravelers, travelerProblems, type TravelerDraft, type TripFacts } from "../../src/lib/site/checkout"
import { brandInfo, cardBrand, cardDigits, cardProblems, cardVerdict, DEMO_CARDS, expiryProblem, formatExpiry, groupCardNumber, luhn, previewCardNumber, readExpiry } from "../../src/lib/site/card"
import { countryName, countryOptions, COUNTRY_CODES, searchCountries } from "../../src/lib/site/countries"
import { bookingTimeline } from "../../src/lib/site/track"
import { normalizeRef } from "../../src/lib/site/track"
import { buyGiftCard, createCheckoutBooking, findGiftCard, paysNow, recordPayment, type CheckoutInput } from "../../src/lib/mock/mutations"
import { buildDb, type Db } from "../../src/lib/mock/db"
import { applyOverlay } from "../../src/lib/mock/overlay"
import { bookingMoney, departureById, offeredExtraIds } from "../../src/lib/mock/selectors/core"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"

const TODAY = process.env.NEXT_PUBLIC_DEMO_TODAY ?? new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10)

/** A real, checked TRON address, built here so that no real one is in the repo: the validator below must pass a good one, or its "fails" means nothing. */
const BASE58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
const sha256 = (data: Uint8Array) => createHash("sha256").update(data).digest()
function base58Decode(text: string) {
  let value = 0n
  for (const character of text) {
    const index = BASE58.indexOf(character)
    if (index < 0) return null
    value = value * 58n + BigInt(index)
  }
  const bytes: number[] = []
  while (value > 0n) {
    bytes.unshift(Number(value % 256n))
    value /= 256n
  }
  for (const character of text) {
    if (character !== "1") break
    bytes.unshift(0)
  }
  return Uint8Array.from(bytes)
}
function base58Encode(bytes: Uint8Array) {
  let value = 0n
  for (const byte of bytes) value = value * 256n + BigInt(byte)
  let out = ""
  while (value > 0n) {
    out = BASE58[Number(value % 58n)] + out
    value /= 58n
  }
  return out
}
function isValidTron(address: string) {
  const bytes = base58Decode(address)
  if (!bytes || bytes.length !== 25 || bytes[0] !== 0x41) return false
  const body = bytes.slice(0, 21)
  const check = sha256(sha256(body)).subarray(0, 4)
  return check.every((byte, index) => byte === bytes[21 + index])
}
function isValidIban(text: string) {
  const iban = text.replace(/\s/g, "").toUpperCase()
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{10,30}$/.test(iban)) return false
  const moved = iban.slice(4) + iban.slice(0, 4)
  let remainder = 0
  for (const character of moved) {
    const digits = /\d/.test(character) ? character : String(character.charCodeAt(0) - 55)
    for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97
  }
  return remainder === 1
}

test.describe("no real payment details anywhere", () => {
  test("the sample USDT address looks like a TRON address and fails its own checksum", () => {
    const address = siteConfig.payment.usdtTrc20
    expect(address).toHaveLength(34)
    expect(address.startsWith("T")).toBe(true)
    expect([...address].every((character) => BASE58.includes(character)), "every letter is one a real address could use").toBe(true)
    expect(isValidTron(address)).toBe(false)
    // The check itself works: a well-formed address built here passes it.
    const body = Uint8Array.from([0x41, ...Array.from({ length: 20 }, (_, index) => index + 1)])
    const good = base58Encode(Uint8Array.from([...body, ...sha256(sha256(body)).subarray(0, 4)]))
    expect(isValidTron(good)).toBe(true)
    expect(address).not.toBe(good)
  })

  test("the sample IBAN fails mod 97, and its check digits are ones no bank issues", () => {
    const iban = siteConfig.payment.bank.iban
    expect(iban.replace(/\s/g, "").slice(0, 4)).toBe("TR00")
    expect(iban).toContain("SAMP")
    expect(isValidIban(iban)).toBe(false)
    // The IBAN registry's own documentation example passes, so "fails" means something.
    expect(isValidIban("GB82 WEST 1234 5698 7654 32")).toBe(true)
  })

  test("the source holds no other address or IBAN, and no third-party payment script", () => {
    const text = [readFileSync("src/components/site/checkout/transfer-panels.tsx", "utf8"), readFileSync("src/components/site/checkout/wallet-step.tsx", "utf8"), readFileSync("src/components/site/checkout/payment-parts.tsx", "utf8")].join("\n")
    expect(text).not.toMatch(/\bT[1-9A-HJ-NP-Za-km-z]{33}\b/)
    expect(text).not.toMatch(/\b[A-Z]{2}\d{2}\s?[A-Z0-9]{4}\s?\d{4}/)
    expect(text).not.toMatch(/paypalobjects|js\.stripe|pay\.google\.com|applepay\.cdn/i)
  })
})

test.describe("the card", () => {
  test("brands by their first digits, with Persian digits read as digits", () => {
    expect(cardBrand(cardDigits("۴۲۴۲"))).toBe("visa")
    expect(cardBrand("5555")).toBe("mastercard")
    expect(cardBrand("2221")).toBe("mastercard")
    expect(cardBrand("3782")).toBe("amex")
    expect(cardBrand("6011")).toBe("discover")
    expect(cardBrand("3530")).toBe("jcb")
    expect(cardBrand("6200")).toBe("unionpay")
    expect(cardBrand("9999")).toBe("unknown")
    expect(cardDigits("۴۲۴۲ ٤٢٤٢-4242 4242")).toBe("4242424242424242")
  })

  test("Luhn, and every documented demo number passes it", () => {
    for (const number of Object.values(DEMO_CARDS)) expect(luhn(cardDigits(number)), number).toBe(true)
    expect(luhn("4242424242424241")).toBe(false)
    expect(cardVerdict(cardDigits(DEMO_CARDS.pays))).toBeNull()
    expect(cardVerdict(cardDigits(DEMO_CARDS.declines))).toBe("declined")
    expect(cardVerdict(cardDigits(DEMO_CARDS.noFunds))).toBe("funds")
  })

  test("groups follow the brand, and the code's side is where that brand prints it", () => {
    expect(groupCardNumber("378282246310005")).toBe("3782 822463 10005")
    expect(groupCardNumber("4242424242424242")).toBe("4242 4242 4242 4242")
    expect(brandInfo("amex")).toMatchObject({ cvc: 4, cvcSide: "front" })
    expect(brandInfo("visa")).toMatchObject({ cvc: 3, cvcSide: "back" })
    expect(previewCardNumber("42", "visa")).toBe("42•• •••• •••• ••••")
    expect(previewCardNumber("37", "amex")).toBe("37•• •••••• •••••")
  })

  test("expiry: the slash arrives by itself, Persian digits read, and a card is good through its printed month", () => {
    expect(formatExpiry("۰۸۲۹")).toBe("08/29")
    expect(formatExpiry("5")).toBe("05")
    expect(readExpiry("08/29")).toEqual({ month: 8, year: 2029 })
    expect(readExpiry("13/29")).toBeNull()
    expect(expiryProblem("11/26", "2026-11-30")).toBeNull()
    expect(expiryProblem("10/26", "2026-11-01")).toBe("expired")
    expect(expiryProblem("1/2", "2026-11-01")).toBe("invalid")
  })

  test("each field's own problem", () => {
    const card = { number: "4242424242424242", name: "ALEX MORGAN", expiry: "08/29", cvc: "123" }
    expect(cardProblems(card, TODAY)).toEqual({})
    expect(cardProblems({ ...card, number: "4242424242424241" }, TODAY).number).toBe("luhn")
    expect(cardProblems({ ...card, number: "4242" }, TODAY).number).toBe("short")
    expect(cardProblems({ ...card, name: "الکس" }, TODAY).name).toBe("latin")
    expect(cardProblems({ ...card, cvc: "12" }, TODAY).cvc).toBe("cvc")
    expect(cardProblems({ ...card, number: "378282246310005", cvc: "123" }, TODAY).cvc, "an Amex code has 4").toBe("cvc")
  })
})

test.describe("the schedule adds up, with the rounding in one place", () => {
  const start = addDays(TODAY, 200)
  test("deposit and balance, three parts, all at once: exact, and on the demo's clock", () => {
    for (const total of [100_001, 348_840, 999_999, 1_234_567, 3, 100]) {
      for (const plan of ["deposit", "installments", "full"] as const) {
        const schedule = paymentSchedule(total, TODAY, start, plan)
        expect(schedule.reduce((sum, item) => sum + item.amountCents, 0), `${plan} ${total}`).toBe(total)
        expect(schedule[0]?.dueDate).toBe(TODAY)
      }
    }
    const parts = paymentSchedule(100_000, TODAY, start, "installments")
    expect(parts).toHaveLength(INSTALLMENT_COUNT)
    expect(parts[0]?.amountCents).toBe(33_334)
    expect(parts[1]?.amountCents).toBe(33_333)
    expect(parts.at(-1)?.dueDate).toBe(addDays(start, -BALANCE_DUE_DAYS))
    expect((parts[1]?.dueDate ?? "") > TODAY && (parts[1]?.dueDate ?? "") < (parts[2]?.dueDate ?? "")).toBe(true)
    const deposit = paymentSchedule(100_000, TODAY, start, "deposit")
    expect(deposit.map((item) => item.kind)).toEqual(["deposit", "balance"])
    expect(deposit[0]?.amountCents).toBe((100_000 * DEPOSIT_PCT) / 100)
  })

  test("inside 60 days the whole price is due, and the other plans say why", () => {
    const near = addDays(TODAY, BALANCE_DUE_DAYS)
    expect(planProblem("deposit", TODAY, near)).toBe("inside_balance_days")
    expect(planProblem("installments", TODAY, near)).toBe("inside_balance_days")
    expect(planProblem("full", TODAY, near)).toBeNull()
    expect(paymentSchedule(50_000, TODAY, near, "deposit")).toEqual([{ kind: "full", dueDate: TODAY, amountCents: 50_000 }])
    const soon = addDays(TODAY, INSTALLMENT_MIN_DAYS - 1)
    expect(planProblem("deposit", TODAY, soon)).toBeNull()
    expect(planProblem("installments", TODAY, soon)).toBe("too_close_for_installments")
    expect(planProblem("installments", TODAY, addDays(TODAY, INSTALLMENT_MIN_DAYS))).toBeNull()
  })

  test("what's shown adds up in every currency, whichever parts are shown together", () => {
    for (const currency of CURRENCIES) {
      for (const total of [348_841, 100_003, 999_999, 1_234_567]) {
        for (const plan of ["deposit", "installments", "full"] as const) {
          const schedule = paymentSchedule(total, TODAY, start, plan).map((item) => item.amountCents)
          const parts = exactParts(schedule, currency)
          const shownTotal = chargedUnits(total, currency)
          const sum = parts.reduce((acc, cents) => acc + chargedUnits(cents, currency), 0)
          expect(Math.round(sum * 100) / 100, `${currency} ${plan} ${total}`).toBe(shownTotal)
          // What's due today reads the same whether it's beside two later parts, or beside "what's left" on the tracking page.
          const paired = exactParts([schedule[0] as number, total - (schedule[0] as number)], currency)
          expect(chargedUnits(paired[0] as number, currency)).toBe(chargedUnits(parts[0] as number, currency))
        }
        const lines = [total - 1000, 1000]
        const shares = shareForDisplay(lines, currency, { exact: true })
        expect(Math.round(shares.reduce((acc, cents) => acc + chargedUnits(cents, currency), 0) * 100) / 100, currency).toBe(chargedUnits(total, currency))
      }
    }
  })

  test("dollars keep their cents, and tomans go by the thousand", () => {
    expect(exactMoney("en", 348_840, "USD")).toBe("$3,488.40")
    expect(exactMoney("en", 348_840, "IRT")).toBe("401,166,000 Toman")
    expect(exactMoney("fa", 348_840, "IRT")).toContain("تومان")
    expect(exactPartsText("en", [87_210, 261_630], "USD")).toEqual(["$872.10", "$2,616.30"])
    expect(formatMoney("en", 348_840, { currency: "USD" }), "the widget's rounded form is untouched").toBe("$3,488")
    expect(exactShares("en", [100_000, 8000], "USD")).toEqual(["$1,000.00", "$80.00"])
  })
})

test.describe("the rules a traveler is checked against", () => {
  const trip: TripFacts = { startDate: "2027-03-10", endDate: "2027-03-17", ageMin: 6, today: "2026-11-05" }
  const adult = (patch: Partial<TravelerDraft> = {}): TravelerDraft => ({ ...emptyTraveler("adult", "a"), title: "ms", givenName: "Alex", familyName: "Morgan", gender: "female", dateOfBirth: "1990-05-01", nationality: "gb", passportNumber: "X1234567", passportExpiry: "2031-01-01", ...patch })

  test("age counts on the day the tour leaves, to the day", () => {
    expect(ageOn("2015-03-10", "2027-03-10")).toBe(12)
    expect(ageOn("2015-03-11", "2027-03-10")).toBe(11)
    expect(kindForAge(1)).toBe("infant")
    expect(kindForAge(INFANT_AGE_LIMIT + 1)).toBe("child")
    expect(kindForAge(CHILD_AGE_LIMIT)).toBe("child")
    expect(kindForAge(CHILD_AGE_LIMIT + 1)).toBe("adult")
    // Twelve today, or eleven today and twelve on the day: the fare goes by the day of travel.
    const list = [adult(), { ...adult({ key: "c", kind: "child" as const, dateOfBirth: "2015-03-01" }) }]
    expect(travelerProblems(list[1] as TravelerDraft, 1, list, trip).dateOfBirth).toMatchObject({ code: "fare", values: { age: 12, fare: "adult" } })
  })

  test("a complete adult has no problems, and each missing thing has its own", () => {
    expect(travelerProblems(adult(), 0, [adult()], trip)).toEqual({})
    const empty = emptyTraveler("adult", "x")
    expect(Object.keys(travelerProblems(empty, 0, [empty], trip)).sort()).toEqual(["dateOfBirth", "familyName", "gender", "givenName", "nationality", "passportExpiry", "passportNumber", "title"])
  })

  test("a Persian typist gets a sentence, not a rule about characters", () => {
    expect(isPersianTyping("سارا")).toBe(true)
    expect(isPersianTyping("Sara")).toBe(false)
    expect(travelerProblems(adult({ givenName: "سارا" }), 0, [adult()], trip).givenName?.code).toBe("latinName")
    expect(travelerProblems(adult({ givenName: "Şule", familyName: "O'Neil-Núñez" }), 0, [adult()], trip).givenName).toBeUndefined()
    expect(travelerProblems(adult({ passportNumber: "۱۲۳۴۵۶۷" }), 0, [adult()], trip).passportNumber).toBeUndefined()
    expect(cleanPassport("x۱۲ ۳۴-۵۶")).toBe("X123456")
  })

  test("the tour's minimum age, the lead's age, and the party's limit on infants", () => {
    const young = adult({ key: "c", kind: "child", dateOfBirth: "2022-01-01" })
    expect(travelerProblems(young, 1, [adult(), young], trip).dateOfBirth).toMatchObject({ code: "tooYoung", values: { age: 5, min: 6 } })
    expect(travelerProblems(adult({ dateOfBirth: "2012-01-01" }), 0, [adult()], trip).dateOfBirth).toMatchObject({ code: "leadAge" })
    const open = { ...trip, ageMin: 0 }
    const second = adult({ key: "b", dateOfBirth: "2026-01-01" })
    expect(travelerProblems(second, 1, [adult(), second], open).dateOfBirth).toMatchObject({ code: "fare", values: { fare: "infant" } })
    const oneAdult = [adult(), adult({ key: "i1", kind: "infant", dateOfBirth: "2026-01-01" }), adult({ key: "c2", kind: "child", dateOfBirth: "2026-02-01" })]
    expect(travelerProblems(oneAdult[2] as TravelerDraft, 2, oneAdult, open).dateOfBirth, "two infants, one adult").toMatchObject({ code: "fareStuck" })
    expect(travelerProblems(adult({ dateOfBirth: "2027-01-01" }), 0, [adult()], trip).dateOfBirth?.code).toBe("birthFuture")
  })

  test("a passport: a warning doesn't block, and an expired one does", () => {
    expect(passportWarning("2027-08-01", trip.today, trip.endDate)).toEqual({ until: "2027-09-17" })
    expect(passportWarning("2027-10-01", trip.today, trip.endDate)).toBeNull()
    expect(travelerProblems(adult({ passportExpiry: "2027-08-01" }), 0, [adult()], trip).passportExpiry).toBeUndefined()
    expect(travelerProblems(adult({ passportExpiry: "2026-11-05" }), 0, [adult()], trip).passportExpiry?.code).toBe("expired")
  })

  test("a draft matches the party, and moving someone keeps what's typed for them", () => {
    const list = reconcileTravelers([], { adults: 2, children: 1, infants: 1 })
    expect(list.map((person) => person.kind)).toEqual(["adult", "adult", "child", "infant"])
    const filled = list.map((person, index) => (index === 1 ? { ...person, givenName: "Kept" } : person))
    const fewer = reconcileTravelers(filled, { adults: 1, children: 1, infants: 0 })
    expect(fewer[0]?.givenName, "the empty card goes first").toBe("Kept")
    const moved = moveTraveler(filled, (filled[1] as TravelerDraft).key, "child")
    expect(partyOf(moved)).toEqual({ adults: 1, children: 2, infants: 1 })
    expect(moved.find((person) => person.givenName === "Kept")?.kind).toBe("child")
  })

  test("a later step can't be reached with travelers unfinished", () => {
    const draft = newDraft({ adults: 1, children: 0, infants: 0 }, "gb", "")
    expect(firstIncomplete(draft, trip)).toBe("travelers")
    const done = { ...draft, travelers: [adult()], contact: { email: "a@example.com", phone: "+44 7700 900123", phoneCountry: "gb" } }
    expect(firstIncomplete(done, trip)).toBeNull()
    expect(contactProblems({ ...done.contact, email: "nope" }).email?.code).toBe("emailShape")
    expect(contactProblems({ ...done.contact, phone: "۰۹۱۲ ۳۴۵ ۶۷۸۹" }).phone).toBeUndefined()
    expect(billingProblems({ address: "", city: "", postal: "", country: null, name: "", email: "" }, false)).toMatchObject({ country: { code: "billCountry" }, city: { code: "billCity" }, address: { code: "billAddress" } })
  })
})

test.describe("the hold's clock", () => {
  // The same arithmetic as HoldClock in order-summary.tsx, on the same moment to the second as useSecondNow.
  const shown = (end: number, now: number) => Math.max(0, Math.ceil((end - Math.floor(now / 1000) * 1000) / 1000))

  test("a hold started at .400 of a second reads 15:00, never 15:01, and 0 just as it's over (P5a.27)", () => {
    const real = Date.now
    const start = Date.UTC(2026, 10, 5, 12, 0, 0) + 400
    try {
      Date.now = () => start
      clearHold("dep-clock")
      const end = holdFor("dep-clock")
      expect(end % 1000, "on a whole second").toBe(0)
      expect(shown(end, start)).toBe(HOLD_MINUTES * 60)
      Date.now = () => start + 500
      expect(holdFor("dep-clock"), "the same start, a moment later").toBe(end)
      expect(shown(end, start + 500)).toBe(HOLD_MINUTES * 60)
      expect(shown(end, start + 600), "the next second").toBe(HOLD_MINUTES * 60 - 1)
      expect(shown(end, end - 1)).toBe(1)
      expect(shown(end, end)).toBe(0)
    } finally {
      Date.now = real
      clearHold("dep-clock")
    }
  })
})

test.describe("the country list", () => {
  test("Arabic and Persian spellings find the same country, in either language", () => {
    const fa = countryOptions("fa")
    const en = countryOptions("en")
    expect(fa).toHaveLength(COUNTRY_CODES.length)
    expect(new Set(COUNTRY_CODES).size).toBe(COUNTRY_CODES.length)
    expect(searchCountries(fa, "ایران")[0]?.code).toBe("ir")
    expect(searchCountries(fa, "ايران")[0]?.code).toBe("ir")
    expect(searchCountries(fa, "ترکیه")[0]?.code).toBe("tr")
    expect(searchCountries(fa, "تركيه")[0]?.code).toBe("tr")
    expect(searchCountries(en, "iran")[0]?.code).toBe("ir")
    expect(searchCountries(en, "ایران")[0]?.code).toBe("ir")
    // What people still type, and what a keyboard can't: the browser's name for it is Türkiye.
    expect(searchCountries(en, "turkey")[0]?.code).toBe("tr")
    expect(searchCountries(en, "turkiye")[0]?.code).toBe("tr")
    expect(searchCountries(en, "Türkiye")[0]?.code).toBe("tr")
    expect(searchCountries(fa, "المان")[0]?.code).toBe("de")
    expect(searchCountries(en, "uk")[0]?.code).toBe("gb")
    expect(searchCountries(fa, "۱۲۳")).toHaveLength(0)
    expect(countryName("en", "ir")).toBe("Iran")
  })
})

test.describe("the calendar file", () => {
  const event = { ref: "TRV-A2B3C4", title: "ایران، از شیراز تا اصفهان; با طعم, زعفران و گلاب و یک عنوان خیلی بلند که از هفتاد و پنج بایت می‌گذرد", description: "Line one, with a comma; and a semicolon.\nLine two \\ with a backslash", location: "شیراز", start: "2027-03-10", end: "2027-03-19", url: "https://example.test/fa/track-booking?ref=TRV-A2B3C4", stamp: "2026-11-05T09:30:12.000Z" }
  const text = buildIcs(event)

  test("CRLF line endings, and no line over 75 octets, in Persian too", () => {
    expect(text.endsWith("\r\n")).toBe(true)
    expect(text.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/)
    for (const line of text.split("\r\n")) {
      expect(new TextEncoder().encode(line).length, line).toBeLessThanOrEqual(75)
      // A multi-byte character cut in half would show here as the replacement character.
      expect(line).not.toContain("�")
    }
    expect(icsFold("a".repeat(76)).split("\r\n").map((line) => line.length)).toEqual([75, 2])
  })

  test("escapes commas, semicolons, backslashes and line breaks", () => {
    expect(icsEscape("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne")
  })

  test("a real parser reads back exactly what went in: whole days, an exclusive end, a stable UID", () => {
    const jcal = ICAL.parse(text)
    const calendar = new ICAL.Component(jcal)
    expect(calendar.getFirstPropertyValue("prodid")).toContain("Karvan")
    expect(calendar.getFirstPropertyValue("version")).toBe("2.0")
    const vevent = calendar.getFirstSubcomponent("vevent") as ICAL.Component
    const parsed = new ICAL.Event(vevent)
    expect(parsed.uid).toBe("TRV-A2B3C4@karvan.example")
    expect(parsed.summary).toBe(event.title)
    expect(parsed.description).toBe(event.description)
    expect(parsed.location).toBe("شیراز")
    expect(parsed.startDate.isDate).toBe(true)
    expect(parsed.endDate.isDate).toBe(true)
    expect(parsed.startDate.toString()).toBe("2027-03-10")
    expect(parsed.endDate.toString(), "the day after the trip ends").toBe("2027-03-20")
    // 10 to 19 March is ten days, and that's what a calendar draws.
    expect(parsed.duration.toSeconds() / 86_400).toBe(10)
    expect(buildIcs(event).includes("UID:TRV-A2B3C4@karvan.example")).toBe(true)
  })
})

test.describe("what the legal pages promise, the code does", () => {
  const conditions = JSON.stringify(legalDocs["booking-conditions"])

  test("the hold, the transfer, the tax, the deposit, the balance, children and infants", () => {
    expect(conditions).toContain(`held for ${HOLD_MINUTES} minutes at checkout`)
    expect(conditions).toContain(`${BANK_HOLD_WORKING_DAYS} working days`)
    expect(conditions).toContain(`${Math.round(TAX_RATE * 100)}% of everything in the booking`)
    expect(conditions).toContain(`deposit of ${DEPOSIT_PCT}% of the total`)
    expect(conditions).toContain(`due ${BALANCE_DUE_DAYS} days before departure`)
    expect(conditions).toContain(`Children up to ${CHILD_AGE_LIMIT} pay ${CHILD_PRICE_PCT}%`)
    expect(conditions).toContain(`infants under ${INFANT_AGE_LIMIT + 1} pay ${INFANT_PRICE_PCT}%`)
    expect(conditions).toContain("no more infants than adults")
  })

  test("the summary's refund lines come from the same function as the table", () => {
    const summary = readFileSync("src/components/site/checkout/order-summary.tsx", "utf8")
    expect(summary).toContain("refundTiers(tour.freeCancellation)")
    expect(refundTiers(false).map((tier) => tier.refundPct)).toEqual([90, 50, 0])
    expect(refundTiers(true).map((tier) => tier.refundPct)).toEqual([100, 0])
  })

  test("the booking draft is listed for what it really holds, and never a card", () => {
    const draft = storageKeys.find((row) => row.key === "karvan-booking-draft")
    expect(draft?.where).toBe("session")
    expect(draft?.personal).toBe(true)
    expect(draft?.holds.en).toMatch(/passport/i)
    expect(draft?.holds.en).toMatch(/Never a card/i)
    expect(storageKeys.find((row) => row.key === "karvan-checkout-hold")?.personal).toBe(false)
  })

  test("a card can't reach any storage: the draft type has no field for one", () => {
    const code = readFileSync("src/lib/site/checkout.ts", "utf8")
    const type = code.slice(code.indexOf("export type CheckoutDraft = {"), code.indexOf("const newKey"))
    const fields = type.replace(/\/\*\*.*?\*\//gs, "")
    expect(fields).toContain("gift:")
    expect(fields).not.toMatch(/card|cvc|expiry:/i)
    const store = readFileSync("src/components/site/checkout/checkout-context.tsx", "utf8")
    expect(store).toMatch(/useState<CardFields>/)
    expect(store).not.toMatch(/writeDraft\([^)]*card/)
  })
})

test.describe("a confirmed checkout, in the book", () => {
  let db: Db
  const refresh = () => {
    db = applyOverlay(buildDb(TODAY), readOverlay())
  }
  test.beforeEach(() => {
    resetOverlay()
    refresh()
  })
  test.afterAll(() => resetOverlay())

  const pick = () => {
    const tour = db.tours.find((item) => item.slug === "persian-heartland")
    const departure = db.departures.filter((item) => item.tourId === tour?.id && item.startDate > addDays(TODAY, 100) && !item.cancelled).map((item) => departureById(db, item.id)).find((view) => (view?.seatsLeft ?? 0) >= 4)
    if (!tour || !departure) throw new Error("no departure")
    return { tour, departure }
  }
  const input = (patch: Partial<CheckoutInput> = {}): CheckoutInput => {
    const { departure } = pick()
    return {
      draftId: "d-test-1",
      customerId: null,
      contact: { email: "alex@example.com", phone: "+447700900123", country: "gb", locale: "en" },
      travelers: [
        { savedId: null, kind: "adult", givenName: "Alex", familyName: "Morgan", gender: "female", dateOfBirth: "1990-05-01", nationality: "gb", passportNumber: "X1234567", passportExpiry: "2031-01-01", dietary: [], accessibility: false, save: false },
      ],
      departureId: departure.id,
      adults: 1,
      children: 0,
      infants: 0,
      singleRooms: 1,
      extraIds: [],
      couponCode: null,
      giftCardCode: null,
      plan: "deposit",
      method: "card",
      reference: "Visa •••• 4242",
      currency: "USD",
      billing: { name: "Alex Morgan", address: "12 Main Street", city: "London", postal: "N1", country: "gb" },
      ...patch,
    }
  }

  test("a card pays now: paid, one payment with its last four, one invoice, and the same price as the page", () => {
    const { tour, departure } = pick()
    const seats = departure.seatsLeft
    const booking = createCheckoutBooking(db, input())
    refresh()
    expect(booking.status).toBe("deposit_paid")
    expect(db.bookings.filter((item) => item.id === booking.id)).toHaveLength(1)
    const payments = db.payments.filter((item) => item.bookingId === booking.id)
    expect(payments).toHaveLength(1)
    expect(payments[0]).toMatchObject({ status: "succeeded", method: "card", reference: "Visa •••• 4242", kind: "deposit", currency: "USD" })
    expect(db.invoices.filter((item) => item.bookingId === booking.id)).toHaveLength(1)
    const price = priceBooking({ departure: { startDate: departure.startDate, priceCents: departure.priceCents, salePriceCents: departure.salePriceCents }, today: TODAY, singleSupplementCents: tour.singleSupplementCents, adults: 1, children: 0, infants: 0, singleRooms: 1, extras: [], plan: "deposit" })
    expect(booking.totalCents).toBe(price.totalCents)
    expect(booking.lines).toEqual(price.lines)
    expect(booking.schedule).toEqual(price.schedule)
    expect(payments[0]?.amountCents).toBe(price.dueTodayCents)
    expect(departureById(db, departure.id)?.seatsLeft, "seats drop by the party, once").toBe(seats - 1)
  })

  test("confirming the same draft twice is one booking, one payment, one invoice, one customer and one traveler", () => {
    const first = createCheckoutBooking(db, input())
    refresh()
    const counts = () => [db.bookings.length, db.payments.length, db.invoices.length, db.customers.length, db.travelers.length]
    const before = counts()
    const second = createCheckoutBooking(db, input())
    refresh()
    expect(second.id).toBe(first.id)
    expect(counts()).toEqual(before)
  })

  test("the book never holds a whole passport number, or a card's", () => {
    createCheckoutBooking(db, input())
    const stored = JSON.stringify(readOverlay())
    expect(stored).not.toContain("X1234567")
    expect(stored).toContain("•••• 4567")
    expect(stored).not.toContain("4242424242424242")
    expect(stored).toContain("•••• 4242")
  })

  test("each method's status is the truth, and the timeline reads right for it", () => {
    const expected: [CheckoutInput["method"], CheckoutInput["plan"], string, string, string][] = [
      ["card", "deposit", "deposit_paid", "succeeded", "balance"],
      ["card", "full", "fully_paid", "succeeded", "briefing"],
      ["paypal", "deposit", "deposit_paid", "succeeded", "balance"],
      ["wallet", "installments", "deposit_paid", "succeeded", "balance"],
      ["bank_transfer", "deposit", "pending", "pending", "confirmed"],
      ["usdt", "full", "pending", "pending", "confirmed"],
    ]
    for (const [index, [method, plan, status, paymentStatus, now]] of expected.entries()) {
      resetOverlay()
      refresh()
      const booking = createCheckoutBooking(db, input({ draftId: `d-${index}`, method, plan }))
      refresh()
      const payments = db.payments.filter((item) => item.bookingId === booking.id)
      expect(booking.status, method).toBe(status)
      expect(payments[0]?.status, method).toBe(paymentStatus)
      expect(paysNow(method), method).toBe(paymentStatus === "succeeded")
      const money = bookingMoney(db, booking)
      expect(money.paidCents, method).toBe(paymentStatus === "succeeded" ? booking.schedule[0]?.amountCents : 0)
      const steps = bookingTimeline({ status: booking.status, createdOn: booking.createdAt.slice(0, 10), startDate: booking.startDate, endDate: booking.endDate, paidOn: payments.filter((item) => item.status === "succeeded").map((item) => item.createdAt.slice(0, 10)), balanceDue: null, today: TODAY })
      expect(steps.find((step) => step.state === "now")?.id, method).toBe(now)
      const checklist = nextSteps({ booking, payments }, TODAY).map((step) => step.id)
      expect(checklist.includes("waiting"), method).toBe(paymentStatus === "pending")
      expect(checklist.includes("paid"), method).toBe(paymentStatus === "succeeded")
    }
  })

  test("a pending booking holds its seats, and its money isn't in the ledger", () => {
    const { departure } = pick()
    const booking = createCheckoutBooking(db, input({ method: "bank_transfer" }))
    refresh()
    expect(departureById(db, departure.id)?.held).toBeGreaterThanOrEqual(1)
    expect(bookingMoney(db, booking).paymentStatus).toBe("unpaid")
  })

  test("a bank transfer's three working days skip the day the desk is closed", () => {
    // Thursday 5 Nov 2026: Fri, Sat and Mon, because the desk works Monday to Saturday.
    expect(bankHoldUntil("2026-11-05")).toBe("2026-11-09")
  })

  test("a coupon, extras, single rooms, children and infants: the same price everywhere, in dollars and tomans", () => {
    const { tour, departure } = pick()
    const coupon = db.coupons.find((item) => item.code === "WELCOME10" && item.startsAt <= TODAY && item.endsAt >= TODAY)
    if (!coupon) test.skip(true, "the coupon isn't running today")
    const extraIds = offeredExtraIds(tour).filter((id) => id.includes("insurance-plus") || id === "ext-night-before")
    const extras = extraIds.map((id) => db.extras.find((item) => item.id === id)).filter((item) => item !== undefined)
    for (const currency of ["USD", "IRT"] as const) {
      resetOverlay()
      refresh()
      const travelers = [
        input().travelers[0],
        { ...input().travelers[0], givenName: "Sam", passportNumber: "Y7654321" },
        { ...input().travelers[0], givenName: "Kid", kind: "child" as const, dateOfBirth: "2018-01-01", passportNumber: "Z1112223" },
      ] as CheckoutInput["travelers"]
      const booking = createCheckoutBooking(db, input({ draftId: `d-${currency}`, travelers, adults: 2, children: 1, infants: 0, singleRooms: 2, extraIds, couponCode: "WELCOME10", currency }))
      refresh()
      const price = priceBooking({ departure: { startDate: departure.startDate, priceCents: departure.priceCents, salePriceCents: departure.salePriceCents }, today: TODAY, singleSupplementCents: tour.singleSupplementCents, adults: 2, children: 1, infants: 0, singleRooms: 2, extras, coupon, plan: "deposit" })
      expect(booking.totalCents).toBe(price.totalCents)
      expect(booking.lines.map((line) => [line.kind, line.amountCents])).toEqual(price.lines.map((line) => [line.kind, line.amountCents]))
      expect(booking.schedule).toEqual(price.schedule)
      expect(price.discountCents).toBeGreaterThan(0)
      const payment = db.payments.find((item) => item.bookingId === booking.id)
      expect(payment?.amountCents).toBe(price.dueTodayCents)
      expect(payment?.currency).toBe(currency)
      expect(payment?.chargedAmount, "what's charged is what's shown").toBe(chargedUnits(price.dueTodayCents, currency))
      const invoice = db.invoices.find((item) => item.bookingId === booking.id)
      expect(invoice?.totalCents).toBe(price.totalCents)
      expect(invoice?.lines).toEqual(booking.lines)
      expect(bookingMoney(db, booking).dueCents).toBe(price.balanceCents)
    }
  })

  test("an extra the tour doesn't offer can't be slipped in, and a bad coupon can't either", () => {
    expect(() => createCheckoutBooking(db, input({ extraIds: ["ext-balloon-cappadocia"] }))).toThrow(/doesn't offer/)
    expect(() => createCheckoutBooking(db, input({ couponCode: "NOPE" }))).toThrow(/isn't valid/)
  })

  test("a gift card: a row in the book, its code works at payment, partly, and what's left stays on it", () => {
    const card = buyGiftCard(db, { draftId: "g1", design: "wander", amount: 100, currency: "USD", cents: 10_000, to: "Sam", toEmail: "sam@example.com", from: "Alex", message: "Go.", deliverOn: "2026-12-01", method: "card", reference: "Visa •••• 4242", customerId: null, billing: { name: "Alex", email: "a@example.com", address: "1 Road", city: "London", postal: "", country: "gb" } })
    refresh()
    expect(card.code).toMatch(/^KARVAN-[A-Z0-9]{4}-[A-Z0-9]{4}$/)
    expect(isGiftRef(card.code)).toBe(true)
    expect(card.expiresAt > TODAY).toBe(true)
    expect(db.payments.some((item) => item.reference === "Visa •••• 4242"), "a card sold isn't revenue yet").toBe(false)
    expect(buyGiftCard(db, { draftId: "g1", design: "wander", amount: 100, currency: "USD", cents: 10_000, to: "Sam", toEmail: "sam@example.com", from: "Alex", message: "Go.", deliverOn: "2026-12-01", method: "card", reference: "x", customerId: null, billing: { name: "Alex", email: "a@example.com", address: "1 Road", city: "London", postal: "", country: "gb" } }).id, "once per draft").toBe(card.id)
    expect(findGiftCard(db, card.code.toLowerCase().replace(/-/g, " "))?.balanceCents, "any case, any separators").toBe(10_000)

    const booking = createCheckoutBooking(db, input({ draftId: "d-gift", giftCardCode: card.code }))
    refresh()
    const rows = db.payments.filter((item) => item.bookingId === booking.id)
    expect(rows.map((item) => item.method).sort()).toEqual(["card", "gift_card"])
    const giftRow = rows.find((item) => item.method === "gift_card")
    expect(giftRow?.amountCents).toBe(10_000)
    expect(giftRow?.giftCardId).toBe(card.id)
    expect(rows.reduce((sum, item) => sum + item.amountCents, 0)).toBe(booking.schedule[0]?.amountCents)
    expect(booking.status).toBe("deposit_paid")
    expect(findGiftCard(db, card.code)?.status, "spent").toBe("used")
    expect(() => createCheckoutBooking(db, input({ draftId: "d-gift-2", giftCardCode: card.code }))).toThrow(/can't be used/)
  })

  test("a gift card that covers today needs no other method, and pays the booking's first part", () => {
    const big = buyGiftCard(db, { draftId: "g2", design: "wander", amount: 20000, currency: "USD", cents: 2_000_000, to: "Sam", toEmail: "sam@example.com", from: "Alex", message: "", deliverOn: "2026-12-01", method: "card", reference: "x", customerId: null, billing: { name: "Alex", email: "a@example.com", address: "1 Road", city: "London", postal: "", country: "gb" } })
    refresh()
    const booking = createCheckoutBooking(db, input({ draftId: "d-big", giftCardCode: big.code, method: "gift_card", reference: null }))
    refresh()
    const rows = db.payments.filter((item) => item.bookingId === booking.id)
    expect(rows).toHaveLength(1)
    expect(rows[0]?.method).toBe("gift_card")
    expect(booking.status).toBe("deposit_paid")
    expect((findGiftCard(db, big.code)?.balanceCents ?? 0) > 0, "what's left stays on the card").toBe(true)
  })

  test("the last payment closes a booking to the cent, in the currency it was charged in", () => {
    const booking = createCheckoutBooking(db, input({ draftId: "d-close", currency: "IRT" }))
    refresh()
    recordPayment(db, booking.id, bookingMoney(db, booking).dueCents, "card")
    refresh()
    const charged = db.payments.filter((item) => item.bookingId === booking.id).reduce((sum, item) => sum + item.chargedAmount, 0)
    expect(charged).toBe(chargedUnits(booking.totalCents, "IRT"))
  })

  test("a reference is either a booking's or a gift's", () => {
    expect(isBookingRef("TRV-W4CA9N")).toBe(true)
    expect(isBookingRef("NOPE")).toBe(false)
    expect(isBookingRef("TRV-W4CA90"), "0 isn't in the alphabet").toBe(false)
    expect(isGiftRef("KARVAN-7NWA-9DJ5")).toBe(true)
    expect(normalizeRef("trv w4ca9n")).toBe("TRV-W4CA9N")
  })
})

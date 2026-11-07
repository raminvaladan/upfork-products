import { createHmac } from "node:crypto"

import { expect, test } from "@playwright/test"

import { readOverlay, reloadOverlayForTests, resetOverlay } from "../../src/lib/api/overlay-store"
import { formatTimeAgo } from "../../src/lib/format"
import { closeAccount } from "../../src/lib/account/close"
import { POINT_CENTS, REDEEM_CATALOG, REFERRAL_POINTS } from "../../src/lib/account/programme"
import { accountRows, type AccountSlice } from "../../src/lib/account/rows"
import { sliceFor } from "../../src/lib/account/slice"
import { rewardStanding } from "../../src/lib/account/trips"
import { enableTwoStep, newRecoveryCodes, spendOwnRecovery, spendTotp } from "../../src/lib/auth/security"
import { base32, fromBase32, hmacSha1, matchTotp, sha1, stepOf, totpAt } from "../../src/lib/auth/totp"
import { buildDb, type Db } from "../../src/lib/mock/db"
import { SARA_ID } from "../../src/lib/mock/ids"
import {
  addOwnMethod,
  createOwnCollection,
  moveToCollection,
  rateOwnThread,
  readOwnThread,
  redeemReward,
  removeOwnMethod,
  removeOwnReview,
  renameOwnCollection,
  saveOwnDocument,
  setCollectionItem,
  setDefaultMethod,
  startOwnThread,
  submitReview,
  updateOwnReview,
} from "../../src/lib/mock/mutations"
import { applyOverlay } from "../../src/lib/mock/overlay"
import { publicAuthor } from "../../src/lib/site/review-author"

const TODAY = process.env.NEXT_PUBLIC_DEMO_TODAY ?? new Date(Date.now() + 3 * 3_600_000).toISOString().slice(0, 10)
const live = (db: Db) => applyOverlay(db, readOverlay())
const rowsOf = (db: Db, customer = SARA_ID) => accountRows(sliceFor(db, customer) as AccountSlice, readOverlay(), customer)

test.describe("P6b: a traveler's own rows, and nobody else's", () => {
  test.beforeEach(() => {
    resetOverlay()
    reloadOverlayForTests()
  })

  test("every P6b write refuses another customer's row with the same not-found as a made-up id", () => {
    const db = buildDb(TODAY)
    const board = db.collections.find((item) => item.customerId !== SARA_ID) as Db["collections"][number]
    const thread = db.threads.find((item) => item.customerId !== SARA_ID && item.status === "resolved") as Db["threads"][number]
    const review = db.reviews.find((item) => item.customerId && item.customerId !== SARA_ID) as Db["reviews"][number]
    const card = db.savedMethods.find((item) => item.customerId !== SARA_ID) as Db["savedMethods"][number]
    const message = (run: () => unknown) => {
      try {
        run()
        return "no error"
      } catch (error) {
        return (error as { code?: string }).code ?? String(error)
      }
    }
    const pairs: [() => unknown, () => unknown][] = [
      [() => renameOwnCollection(db, board.id, SARA_ID, "Mine now"), () => renameOwnCollection(db, "col-nothing", SARA_ID, "Mine now")],
      [() => setCollectionItem(db, board.id, SARA_ID, board.items[0]?.tourId as string, null), () => setCollectionItem(db, "col-nothing", SARA_ID, "tr-x", null)],
      [() => rateOwnThread(db, thread.id, SARA_ID, 5), () => rateOwnThread(db, "TCK-9999", SARA_ID, 5)],
      [() => readOwnThread(db, thread.id, SARA_ID), () => readOwnThread(db, "TCK-9999", SARA_ID)],
      [() => updateOwnReview(db, review.id, SARA_ID, { body: "A long enough body for the rule." }), () => updateOwnReview(db, "rev-nothing", SARA_ID, { body: "A long enough body for the rule." })],
      [() => removeOwnReview(db, review.id, SARA_ID), () => removeOwnReview(db, "rev-nothing", SARA_ID)],
      [() => setDefaultMethod(db, SARA_ID, card.id), () => setDefaultMethod(db, SARA_ID, "pm-nothing")],
      [() => removeOwnMethod(db, SARA_ID, card.id), () => removeOwnMethod(db, SARA_ID, "pm-nothing")],
    ]
    for (const [theirs, missing] of pairs) {
      expect(message(theirs)).toBe("not_found")
      expect(message(missing)).toBe("not_found")
    }
    expect(Object.keys(readOverlay().collections).filter((name) => Object.keys(readOverlay().collections[name]?.patched ?? {}).length)).toEqual([])
  })

  test("the account's rows never carry another customer's card, board, document, referral or gift card", () => {
    const db = buildDb(TODAY)
    const rows = rowsOf(db)
    for (const name of ["savedMethods", "collections", "documents", "referrals", "travelers", "threads", "reviews", "rewards"] as const) {
      expect((rows[name] as { customerId: string | null }[]).every((row) => row.customerId === SARA_ID), name).toBe(true)
    }
    expect(rows.giftCards.every((card) => card.purchaserId === SARA_ID || card.recipientEmail.toLowerCase() === rows.customer?.email.toLowerCase())).toBe(true)
    // An invitation holds a first name only: no customer id or e-mail of the friend.
    for (const { customerId, ...friend } of rows.referrals) {
      expect(customerId).toBe(SARA_ID)
      expect(JSON.stringify(friend)).not.toMatch(/cus-|@/)
    }
  })

  test("a board: create, rename, move from the device and between boards, note and alert", () => {
    const db = buildDb(TODAY)
    const [first, second] = db.collections.filter((item) => item.customerId === SARA_ID) as [Db["collections"][number], Db["collections"][number]]
    const made = createOwnCollection(db, SARA_ID, "  Honeymoon   ideas ")
    expect(made.name.en).toBe("Honeymoon ideas")
    renameOwnCollection(live(db), made.id, SARA_ID, "Island ideas")
    const fresh = (db.tours.find((tour) => !db.collections.some((board) => board.customerId === SARA_ID && board.items.some((item) => item.tourId === tour.id))) as Db["tours"][number]).id
    moveToCollection(live(db), SARA_ID, fresh, null, made.id)
    const tour = first.items[0]?.tourId as string
    moveToCollection(live(db), SARA_ID, tour, first.id, second.id)
    setCollectionItem(live(db), second.id, SARA_ID, tour, { note: "  With the Kyoto leg  ", priceAlert: true })
    const after = live(db).collections
    expect(after.find((item) => item.id === made.id)?.name.en).toBe("Island ideas")
    expect(after.find((item) => item.id === made.id)?.items.map((item) => item.tourId)).toEqual([fresh])
    expect(after.find((item) => item.id === first.id)?.items.some((item) => item.tourId === tour)).toBe(false)
    const moved = after.find((item) => item.id === second.id)?.items.find((item) => item.tourId === tour)
    expect(moved?.note?.en).toBe("With the Kyoto leg")
    expect(moved?.priceAlert).toBe(true)
  })

  test("a saved card keeps brand, four digits and expiry only; one default always; an expired card is refused", () => {
    const db = buildDb(TODAY)
    const year = Number(TODAY.slice(0, 4))
    const added = addOwnMethod(db, SARA_ID, { brand: "visa", last4: "1881", expiryMonth: 12, expiryYear: year + 3 }, true)
    expect(Object.keys(added).sort()).toEqual(["brand", "customerId", "expiryMonth", "expiryYear", "id", "isDefault", "last4"])
    const raw = JSON.stringify(readOverlay())
    expect(raw).not.toMatch(/4{4}\s?1{3}/)
    expect(raw.match(/\d{12,}/g) ?? []).toEqual([])
    const mine = () => live(db).savedMethods.filter((item) => item.customerId === SARA_ID)
    expect(mine().filter((item) => item.isDefault).map((item) => item.id)).toEqual([added.id])
    removeOwnMethod(live(db), SARA_ID, added.id)
    expect(mine().filter((item) => item.isDefault)).toHaveLength(1)
    expect(() => addOwnMethod(db, SARA_ID, { brand: "visa", last4: "1881", expiryMonth: 1, expiryYear: year - 1 }, false)).toThrow(/expired/)
    expect(() => addOwnMethod(db, SARA_ID, { brand: "visa", last4: "4111111111111111", expiryMonth: 1, expiryYear: year + 1 }, false)).toThrow()
  })

  test("a redemption twice with one request id spends once; points never go below zero; credit becomes a gift card", () => {
    const db = buildDb(TODAY)
    const before = rewardStanding(rowsOf(db).rewards).balance
    const item = REDEEM_CATALOG.find((entry) => entry.id === "credit-50") as (typeof REDEEM_CATALOG)[number]
    const first = redeemReward(live(db), SARA_ID, item.id, "press0001")
    const again = redeemReward(live(db), SARA_ID, item.id, "press0001")
    expect(again.id).toBe(first.id)
    const after = rewardStanding(rowsOf(db).rewards).balance
    expect(before - after).toBe(item.points)
    expect(item.valueCents).toBe(item.points * POINT_CENTS)
    const card = live(db).giftCards.find((entry) => entry.id === first.redemption?.giftCardId)
    expect(card?.initialCents).toBe(item.valueCents)
    expect(card?.code).toBe(first.redemption?.code)
    // Spend until nothing's left: the last attempt is refused and the balance stays at or above zero.
    let presses = 0
    for (;;) {
      try {
        redeemReward(live(db), SARA_ID, "upgrade", `press${String(++presses).padStart(4, "0")}x`)
      } catch {
        break
      }
    }
    expect(rewardStanding(rowsOf(db).rewards).balance).toBeGreaterThanOrEqual(0)
    expect(rewardStanding(rowsOf(db).rewards).balance).toBeLessThan(1_500)
  })

  test("the referral reward is worth what the card promises, and its seed rows match the reward rows", () => {
    const db = buildDb(TODAY)
    expect(REFERRAL_POINTS * POINT_CENTS).toBe(10_000)
    const travelled = db.referrals.filter((row) => row.status === "travelled")
    expect(travelled.map((row) => row.rewardId).sort()).toEqual(db.rewards.filter((row) => row.kind === "referral").map((row) => row.id).sort())
  })

  test("a review written from My Karvan earns its points once per trip, even after a delete and a rewrite", () => {
    const db = buildDb(TODAY)
    const unreviewed = db.bookings.find((booking) => booking.customerId === SARA_ID && booking.status === "completed" && !db.reviews.some((review) => review.bookingId === booking.id)) as Db["bookings"][number]
    const input = { tourId: unreviewed.tourId, bookingId: unreviewed.id, customerId: SARA_ID, authorName: "Sara Ahmadi", authorCountry: "ca", language: "en" as const, rating: 5, scores: { guide: 5, accommodation: 4, value: 5, itinerary: 5 }, travelerType: "family" as const, body: "Twenty characters and more, honestly.", photoIds: [], anonymous: true }
    const first = submitReview(input)
    removeOwnReview(live(db), first.id, SARA_ID)
    submitReview(input)
    const points = live(db).rewards.filter((row) => row.kind === "review" && row.bookingId === unreviewed.id)
    expect(points).toHaveLength(1)
    // Published anonymously: no public reader gets the name.
    const mine = live(db).reviews.find((review) => review.bookingId === unreviewed.id) as Db["reviews"][number]
    expect(publicAuthor(mine, "en").name).not.toContain("Sara")
    expect(publicAuthor(mine, "fa").seed).not.toContain(SARA_ID)
  })

  test("a document needs one of the traveler's own people; a general thread goes to the support desk", () => {
    const db = buildDb(TODAY)
    const theirs = db.travelers.find((item) => item.customerId !== SARA_ID) as Db["travelers"][number]
    expect(() => saveOwnDocument(db, SARA_ID, { travelerId: theirs.id, kind: "visa", country: "fr", label: { en: "Visa", fa: "Visa" }, expiry: TODAY, file: null })).toThrow(/traveler/)
    const thread = startOwnThread(db, SARA_ID, { subject: "A visa question", body: "Do I need one?", language: "en", topic: "general", bookingId: null })
    expect(db.staff.find((person) => person.id === thread.assigneeId)?.role).toBe("support")
    expect(thread.customerId).toBe(SARA_ID)
  })
})

test.describe("P6b: two-step sign-in", () => {
  test.beforeEach(() => {
    resetOverlay()
    reloadOverlayForTests()
  })

  test("SHA-1 and HMAC-SHA1 match Node's, and TOTP matches RFC 6238's SHA-1 vectors", () => {
    for (const text of ["", "abc", "x".repeat(200), "سفر"]) {
      const bytes = new TextEncoder().encode(text)
      expect(Buffer.from(hmacSha1(bytes, bytes)).toString("hex")).toBe(createHmac("sha1", Buffer.from(bytes)).update(Buffer.from(bytes)).digest("hex"))
    }
    expect(Buffer.from(sha1(new TextEncoder().encode("abc"))).toString("hex")).toBe("a9993e364706816aba3e25717850c26c9cd0d89d")
    // RFC 6238 appendix B: the ASCII key "12345678901234567890", eight digits; our six are the last six.
    const secret = base32(new TextEncoder().encode("12345678901234567890"))
    expect(Buffer.from(fromBase32(secret)).toString()).toBe("12345678901234567890")
    const vectors: [number, string][] = [
      [59, "94287082"],
      [1_111_111_109, "07081804"],
      [1_234_567_890, "89005924"],
      [2_000_000_000, "69279037"],
    ]
    for (const [seconds, eight] of vectors) expect(totpAt(secret, stepOf(seconds * 1000))).toBe(eight.slice(-6))
    const now = 1_234_567_890_000
    expect(matchTotp(secret, totpAt(secret, stepOf(now)), now, null)).toBe(stepOf(now))
    expect(matchTotp(secret, totpAt(secret, stepOf(now)), now, stepOf(now))).toBeNull()
  })

  test("a code works once per step, and each recovery code once", () => {
    const secret = base32(new TextEncoder().encode("12345678901234567890"))
    const codes = newRecoveryCodes()
    expect(new Set(codes).size).toBe(10)
    enableTwoStep(SARA_ID, secret, codes, stepOf(Date.now()) - 5)
    expect(spendTotp(SARA_ID, totpAt(secret, stepOf(Date.now())))).toBe(true)
    expect(spendTotp(SARA_ID, totpAt(secret, stepOf(Date.now())))).toBe(false)
    expect(spendOwnRecovery(SARA_ID, (codes[0] as string).toLowerCase().replace("-", " "))).toBe("ok")
    expect(spendOwnRecovery(SARA_ID, codes[0] as string)).toBe("used")
    expect(spendOwnRecovery(SARA_ID, "ZZZZ-ZZZZ")).toBe("wrong")
    expect(JSON.stringify(readOverlay())).not.toContain(codes[1] as string)
  })
})

test.describe("P6b: deleting an account touches nobody else", () => {
  test.beforeEach(() => {
    resetOverlay()
    reloadOverlayForTests()
  })

  test("the demo traveler is reset in this browser: her changes go, another customer's change stays", async () => {
    const db = buildDb(TODAY)
    const other = db.collections.find((item) => item.customerId !== SARA_ID) as Db["collections"][number]
    renameOwnCollection(db, other.id, other.customerId, "Someone else's")
    const mine = db.collections.find((item) => item.customerId === SARA_ID) as Db["collections"][number]
    renameOwnCollection(db, mine.id, SARA_ID, "Mine")
    addOwnMethod(db, SARA_ID, { brand: "visa", last4: "1881", expiryMonth: 12, expiryYear: Number(TODAY.slice(0, 4)) + 2 }, false)
    expect(await closeAccount(rowsOf(live(db)), SARA_ID)).toBe("reset")
    const after = live(db)
    expect(after.collections.find((item) => item.id === mine.id)?.name.en).toBe(mine.name.en)
    expect(after.collections.find((item) => item.id === other.id)?.name.en).toBe("Someone else's")
    expect(after.savedMethods.filter((item) => item.customerId === SARA_ID)).toHaveLength(db.savedMethods.filter((item) => item.customerId === SARA_ID).length)
  })
})

test("a message stamped a moment after the minute's tick reads 'now', never a time in the future (LESSONS P6b.15)", () => {
  const tick = Date.parse("2026-11-07T10:00:00.000Z")
  const stamped = "2026-11-07T10:00:21.000Z" as Parameters<typeof formatTimeAgo>[1]
  expect(formatTimeAgo("en", stamped, tick)).toBe("now")
  expect(formatTimeAgo("fa", stamped, tick)).not.toMatch(/\d|[۰-۹]/)
  expect(formatTimeAgo("en", "2026-11-07T09:58:00.000Z" as Parameters<typeof formatTimeAgo>[1], tick)).toBe("2 minutes ago")
})

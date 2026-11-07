import { expect, test } from "@playwright/test"
import { execFile } from "node:child_process"
import { createHash } from "node:crypto"
import { promisify } from "node:util"

import { addDays, demoToday, operatorDayOf } from "../../src/lib/clock"
import { buildDb, type Db } from "../../src/lib/mock/db"
import { allDepartures } from "../../src/lib/mock/selectors/core"

const run = promisify(execFile)

const DAY = "2026-11-02"
const fingerprint = (db: Db) => createHash("sha256").update(JSON.stringify(db)).digest("hex")

test("two builds of the same day are identical", () => {
  expect(fingerprint(buildDb(DAY))).toBe(fingerprint(buildDb(DAY)))
})

test("a different day changes the dates, not the records", () => {
  const a = buildDb(DAY)
  const stable = ["destinations", "tours", "stays", "extras", "customers", "travelers", "collections", "savedMethods", "referrals", "documents", "staff", "roles", "guides", "agents", "suppliers", "bookings", "payments", "refunds", "invoices", "reviews", "coupons", "giftCards", "banners", "leads", "threads", "notifications", "audit", "rewards"] as const
  for (const offset of [1, 7, 37, 180, 400]) {
    const b = buildDb(addDays(DAY, offset))
    for (const name of stable) {
      const ids = (db: Db) => (db[name] as readonly { id: string }[]).map((row) => row.id).sort()
      expect(ids(b), `${name}, ${offset} days later`).toEqual(ids(a))
    }
    // The people in a booking stay the same: tour, customer, party, status. Only the dates move.
    for (const booking of a.bookings) {
      const later = b.bookings.find((row) => row.id === booking.id) as Db["bookings"][number]
      expect([later.customerId, later.tourId, later.status, later.adults, later.children, later.infants, later.channel], booking.id).toEqual([booking.customerId, booking.tourId, booking.status, booking.adults, booking.children, booking.infants, booking.channel])
    }
  }
})

test("a scheduled departure never moves: same id, same date, on every day it exists", () => {
  const a = buildDb(DAY)
  for (const offset of [1, 30, 200]) {
    const b = buildDb(addDays(DAY, offset))
    const later = new Map(b.departures.map((row) => [row.id, row]))
    let shared = 0
    for (const departure of a.departures) {
      const same = later.get(departure.id)
      if (!same || departure.id === "dep_03_sara") continue
      shared += 1
      expect([same.startDate, same.endDate, same.tourId, same.priceCents, same.salePriceCents, same.guideId], departure.id).toEqual([departure.startDate, departure.endDate, departure.tourId, departure.priceCents, departure.salePriceCents, departure.guideId])
    }
    expect(shared, `${offset} days later`).toBeGreaterThan(100)
  }
})

test("the window keeps rolling: 12 months ahead, nothing in the past shown as upcoming", () => {
  for (const offset of [0, 90, 500]) {
    const today = addDays(DAY, offset)
    const db = buildDb(today)
    const upcoming = allDepartures(db).filter((view) => view.startDate > today)
    expect(upcoming.length, today).toBeGreaterThan(550)
    expect(upcoming.length, today).toBeLessThan(660)
    expect(upcoming.every((view) => view.startDate <= addDays(today, 365)), today).toBe(true)
  }
})

test("the same bytes in every time zone, and the same formatted text", async () => {
  const outputs = await Promise.all(
    ["UTC", "Asia/Tehran", "Pacific/Kiritimati", "America/Los_Angeles"].map(async (zone) => {
      const { stdout } = await run(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/seed/hash.ts", DAY], { env: { ...process.env, TZ: zone }, maxBuffer: 4 * 1024 * 1024 })
      return JSON.parse(stdout) as { hash: string; offset: number; formatted: string[] }
    }),
  )
  // Proof the zones really differed, or this test says nothing.
  expect(new Set(outputs.map((item) => item.offset)).size).toBe(4)
  expect(new Set(outputs.map((item) => item.hash)).size).toBe(1)
  expect(new Set(outputs.map((item) => JSON.stringify(item.formatted))).size).toBe(1)
  // And in this process too.
  expect((outputs[0] as { hash: string }).hash).toBe(fingerprint(buildDb(DAY)))
})

test("today is the operator's calendar day, wherever the machine is", () => {
  // 21:30 UTC on the 2nd is already 00:30 on the 3rd in Istanbul.
  expect(operatorDayOf(new Date("2026-11-02T21:30:00Z"))).toBe("2026-11-03")
  expect(operatorDayOf(new Date("2026-11-02T20:30:00Z"))).toBe("2026-11-02")
  process.env.NEXT_PUBLIC_DEMO_TODAY = "2031-05-20"
  expect(demoToday()).toBe("2031-05-20")
  delete process.env.NEXT_PUBLIC_DEMO_TODAY
})

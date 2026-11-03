import { readFileSync, writeFileSync } from "node:fs"

import { demoToday } from "../../src/lib/clock"
import { byId, buildDb, type Db } from "../../src/lib/mock/db"
import { journalPosts } from "../../src/lib/mock/content/journal"
import { faqs, helpArticles } from "../../src/lib/mock/content/support-content"
import { allDepartures, ledger } from "../../src/lib/mock/selectors/core"
import { collectPhotoSlots } from "./photo-slots"

/**
 * `pnpm seed:check`: prints every §11 volume against the brief, as DECISIONS amends it, and exits 1 if one is off. Numbers come
 * from the book itself.
 */

export async function printVolumes(today = process.argv[2] ?? demoToday()) {
const started = performance.now()
const db: Db = buildDb(today)
const built = performance.now() - started

type Row = { name: string; actual: number; expect: number | readonly [number, number]; note?: string }

const upcoming = allDepartures(db).filter((item) => item.startDate > today)
const past = allDepartures(db).filter((item) => item.startDate <= today)

const rows: Row[] = [
  { name: "Destination", actual: db.destinations.length, expect: 31, note: "§11 says 30, §6.1 names 31 (DECISIONS B1)" },
  { name: "Tour", actual: db.tours.length, expect: 48 },
  { name: "  flagship", actual: db.tours.filter((tour) => tour.kind === "flagship").length, expect: 12 },
  { name: "  generated", actual: db.tours.filter((tour) => tour.kind === "generated").length, expect: 36 },
  { name: "Departure, next 12 months", actual: upcoming.length, expect: [570, 640], note: "~600 in §11" },
  { name: "Departure, past, with bookings", actual: past.length, expect: [40, 260], note: "added: past bookings need one (DECISIONS P2a.4)" },
  { name: "Stay", actual: db.stays.length, expect: 40 },
  { name: "Extra", actual: db.extras.length, expect: 25 },
  { name: "Customer", actual: db.customers.length, expect: 150 },
  { name: "Traveler", actual: db.travelers.length, expect: 320 },
  { name: "Booking", actual: db.bookings.length, expect: 320 },
  { name: "Payment", actual: db.payments.length, expect: 520 },
  { name: "Refund", actual: db.refunds.length, expect: 30 },
  { name: "Invoice", actual: db.invoices.length, expect: 320 },
  { name: "Review", actual: db.reviews.length, expect: 900 },
  { name: "Coupon", actual: db.coupons.length, expect: 30 },
  { name: "Gift card", actual: db.giftCards.length, expect: 40 },
  { name: "Lead", actual: db.leads.length, expect: 60 },
  { name: "Supplier", actual: db.suppliers.length, expect: 25 },
  { name: "Guide", actual: db.guides.length, expect: 18 },
  { name: "Agent", actual: db.agents.length, expect: 12 },
  { name: "Staff", actual: db.staff.length, expect: 14 },
  { name: "Ticket", actual: db.threads.length, expect: 80 },
  { name: "  messages in them", actual: db.threads.reduce((sum, item) => sum + item.messages.length, 0), expect: [240, 420] },
  { name: "Notification", actual: db.notifications.length, expect: 200 },
  { name: "Journal post", actual: journalPosts.length, expect: 18 },
  { name: "Help article", actual: helpArticles.length, expect: 30 },
  { name: "FAQ", actual: faqs.length, expect: 48 },
  { name: "Audit event", actual: db.audit.length, expect: 1000 },
  { name: "Metric day (DECISIONS B5)", actual: db.metrics.length, expect: 541 },
]

const ok = (row: Row) => (typeof row.expect === "number" ? row.actual === row.expect : row.actual >= row.expect[0] && row.actual <= row.expect[1])
const width = Math.max(...rows.map((row) => row.name.length))
let failures = 0
console.log(`The book for ${today}, built in ${Math.round(built)} ms\n`)
for (const row of rows) {
  const passed = ok(row)
  if (!passed) failures += 1
  const expected = typeof row.expect === "number" ? String(row.expect) : `${row.expect[0]}–${row.expect[1]}`
  console.log(`${passed ? "ok  " : "FAIL"} ${row.name.padEnd(width)}  ${String(row.actual).padStart(5)}  expected ${expected}${row.note ? `  ${row.note}` : ""}`)
}

const statusCounts = Object.fromEntries(["pending", "confirmed", "deposit_paid", "fully_paid", "completed", "cancelled"].map((status) => [status, db.bookings.filter((booking) => booking.status === status).length]))
const net = ledger(db).reduce((sum, entry) => sum + entry.amountCents, 0)
const sara = db.bookings.filter((booking) => booking.customerId === "cus-sara-ahmadi")
const next = sara.find((booking) => booking.startDate > today)
const stars = [1, 2, 3, 4, 5].map((rating) => db.reviews.filter((review) => review.rating === rating).length)
console.log(`\nBookings by status: ${JSON.stringify(statusCounts)}`)
console.log(`Reviews at 1 to 5 stars: ${stars.join(" / ")}`)
console.log(`Ledger: ${ledger(db).length} entries, net $${(net / 100).toLocaleString("en-US")}`)
console.log(`Sara Ahmadi: ${sara.filter((booking) => booking.status === "completed").length} past trips; next ${next?.id} on ${next?.startDate}; ${byId(db.tours, next?.tourId ?? "")?.slug}`)

// The list of photo slots for P2b, kept with the code so it can't go stale unnoticed.
const slots = await collectPhotoSlots(db)
const file = new URL("./photo-slots.json", import.meta.url)
const content = `${JSON.stringify(slots, null, 2)}\n`
let previous = ""
try {
  previous = readFileSync(file, "utf8")
} catch {
  // First run.
}
if (previous !== content) writeFileSync(file, content)
console.log(`Photo slots referenced: ${Object.values(slots).flat().length} (scripts/seed/photo-slots.json)`)

if (failures > 0) {
  console.error(`\n${failures} volume(s) off.`)
  process.exit(1)
}
console.log("\nAll volumes match.")
}

import { expect, test } from "@playwright/test"

import { checkInvariants } from "../../scripts/seed/invariants"
import { qaTargets, ROUTES, validateRegistry } from "../../src/config/routes"
import { addDays, diffDays } from "../../src/lib/clock"
import { tourBody, destinationBody } from "../../src/lib/mock/bodies"
import { journalPosts } from "../../src/lib/mock/content/journal"
import { faqs, emailTemplates, helpArticles, helpCategories } from "../../src/lib/mock/content/support-content"
import { byId, buildDb, type Db } from "../../src/lib/mock/db"
import * as catalog from "../../src/lib/schemas/catalog"
import * as commerce from "../../src/lib/schemas/commerce"
import * as content from "../../src/lib/schemas/content"
import * as people from "../../src/lib/schemas/people"

// The book on three very different days: this autumn, deep winter, high summer. Every rule must hold on all of them, because
// a visitor can open the demo on any day.
const DAYS = ["2026-11-02", "2027-02-14", "2027-08-01"]
const books = new Map(DAYS.map((day) => [day, buildDb(day)]))
const reference = books.get("2026-11-02") as Db

for (const day of DAYS) {
  test(`every number agrees on ${day}`, () => {
    expect(checkInvariants(books.get(day) as Db)).toEqual([])
  })
}

test("every number agrees across a year of days: a visitor can open the demo on any of them", () => {
  // Rare collisions only show on some dates: Sara's trips overlapped on 20 of 105 days, a trip was booked after it left on 18.
  for (let offset = 0; offset < 365; offset += 14) {
    const day = addDays("2026-11-02", offset)
    expect(checkInvariants(buildDb(day)), day).toEqual([])
  }
})

test("the check has teeth: it fails when a generator drifts", () => {
  const drifted = (change: (db: Db) => void) => {
    const db = structuredClone(reference)
    change(db)
    return checkInvariants(db)
  }
  const first = (db: Db) => db.bookings[0] as Db["bookings"][number]

  // A total typed by hand, one cent off.
  expect(drifted((db) => (first(db).totalCents += 1)).join()).toContain("≠ lines")
  // A booking's departure quietly moved.
  expect(drifted((db) => (first(db).startDate = addDays(first(db).startDate, 1))).join()).toContain("dates differ")
  // A payment nobody made.
  expect(
    drifted((db) => {
      const row = db.payments.find((payment) => payment.status === "succeeded") as Db["payments"][number]
      row.amountCents += 100
    }).length,
  ).toBeGreaterThan(0)
  // A review that isn't real moves the rating: the check recounts them from the rows, so it still agrees, and the count is what's checked.
  expect(
    drifted((db) => {
      const review = db.reviews.find((item) => item.bookingId) as Db["reviews"][number]
      review.tourId = db.tours.find((tour) => tour.id !== review.tourId)?.id as string
    }).join(),
  ).toContain("reviews another tour")
  // More seats than the departure holds.
  expect(
    drifted((db) => {
      const booking = db.bookings.find((item) => item.status === "fully_paid") as Db["bookings"][number]
      booking.adults += 30
    }).join(),
  ).toContain("seats on a capacity")
  // A refund above the money received.
  expect(
    drifted((db) => {
      const refund = db.refunds[0] as Db["refunds"][number]
      refund.amountCents = 99_999_999
    }).join(),
  ).toContain("refunds more than was paid")
  // A traveler on another customer's booking.
  expect(
    drifted((db) => {
      const booking = first(db)
      const other = db.travelers.find((traveler) => traveler.customerId !== booking.customerId) as Db["travelers"][number]
      booking.travelerIds = [other.id]
    }).join(),
  ).toContain("isn't its customer's")
})

test.describe("every record fits its schema", () => {
  const schemas: { name: keyof Db; schema: { safeParse: (value: unknown) => { success: boolean; error?: unknown } } }[] = [
    { name: "destinations", schema: catalog.destinationCore },
    { name: "tours", schema: catalog.tourCore },
    { name: "stays", schema: catalog.stay },
    { name: "extras", schema: catalog.extra },
    { name: "departures", schema: catalog.departure },
    { name: "waitlist", schema: catalog.waitlistEntry },
    { name: "travelStyles", schema: catalog.travelStyleRecord },
    { name: "regions", schema: catalog.regionRecord },
    { name: "customers", schema: people.customer },
    { name: "travelers", schema: people.traveler },
    { name: "collections", schema: people.wishlistCollection },
    { name: "rewards", schema: people.rewardEvent },
    { name: "savedMethods", schema: people.savedPaymentMethod },
    { name: "referrals", schema: people.referral },
    { name: "documents", schema: people.travelDocument },
    { name: "staff", schema: people.staff },
    { name: "roles", schema: people.roleRecord },
    { name: "guides", schema: people.guide },
    { name: "agents", schema: people.agent },
    { name: "suppliers", schema: people.supplier },
    { name: "payouts", schema: people.payout },
    { name: "bookings", schema: commerce.booking },
    { name: "payments", schema: commerce.payment },
    { name: "refunds", schema: commerce.refund },
    { name: "invoices", schema: commerce.invoice },
    { name: "reviews", schema: commerce.review },
    { name: "coupons", schema: commerce.coupon },
    { name: "giftCards", schema: commerce.giftCard },
    { name: "banners", schema: commerce.banner },
    { name: "leads", schema: commerce.lead },
    { name: "metrics", schema: commerce.metricDay },
    { name: "threads", schema: content.thread },
    { name: "notifications", schema: content.notification },
    { name: "audit", schema: content.auditEvent },
  ]
  for (const { name, schema } of schemas) {
    test(name, () => {
      const bad = (reference[name] as unknown as unknown[]).map((row) => schema.safeParse(row)).filter((result) => !result.success)
      expect(bad.length === 0 ? "" : JSON.stringify(bad[0]?.error).slice(0, 800), `${bad.length} bad rows`).toBe("")
    })
  }
  test("unique ids in every collection", () => {
    for (const { name } of schemas) {
      const rows = reference[name] as unknown as { id?: string }[]
      const ids = rows.flatMap((row) => (row.id ? [row.id] : []))
      expect(new Set(ids).size, name).toBe(ids.length)
    }
  })
  test("journal, help, FAQs and templates", () => {
    for (const post of journalPosts) expect(catalogError(content.journalPost, post), post.id).toBe("")
    for (const article of helpArticles) expect(catalogError(content.helpArticle, article), article.id).toBe("")
    for (const category of helpCategories) expect(catalogError(content.helpCategory, category), category.id).toBe("")
    for (const item of faqs) expect(catalogError(content.faq, item), item.id).toBe("")
    for (const template of emailTemplates) expect(catalogError(content.emailTemplate, template), template.id).toBe("")
  })
})

const catalogError = (schema: { safeParse: (value: unknown) => { success: boolean; error?: unknown } }, value: unknown) => {
  const result = schema.safeParse(value)
  return result.success ? "" : JSON.stringify(result.error).slice(0, 600)
}

test.describe("the catalog's bodies", () => {
  test("every tour's body fits and agrees with its core", async () => {
    for (const tour of reference.tours) {
      const body = await tourBody(reference, tour.id)
      expect(body, tour.id).not.toBeNull()
      expect(catalogError(catalog.tourBody, body), tour.id).toBe("")
      if (!body) continue
      expect(body.itinerary.length, `${tour.id}: days`).toBe(tour.durationDays)
      body.itinerary.forEach((day, index) => expect(day.day, `${tour.id}: day ${index}`).toBe(index + 1))
      expect(body.itinerary.flatMap((day) => day.meals).length, `${tour.id}: meals`).toBe(tour.mealsIncluded)
      for (const day of body.itinerary) {
        if (day.stayId) expect(byId(reference.stays, day.stayId), `${tour.id}: ${day.stayId}`).toBeTruthy()
        for (const extra of day.optionalExtraIds) expect(tour.extraIds, `${tour.id}: ${extra}`).toContain(extra)
      }
    }
  })
  test("a tour's photos and stays belong to its own places", async () => {
    for (const tour of reference.tours) {
      const slugs = tour.destinationIds.map((id) => (byId(reference.destinations, id) as Db["destinations"][number]).slug)
      const ownPhoto = (id: string) => slugs.some((slug) => id.startsWith(`dest-${slug}-`))
      for (const id of tour.photoIds) expect(ownPhoto(id), `${tour.id}: ${id}`).toBe(true)
      const body = await tourBody(reference, tour.id)
      for (const day of body?.itinerary ?? []) {
        expect(ownPhoto(day.photoId), `${tour.id} day ${day.day}: ${day.photoId}`).toBe(true)
        if (!day.stayId) continue
        const stay = byId(reference.stays, day.stayId) as Db["stays"][number]
        expect(tour.destinationIds, `${tour.id} day ${day.day}: ${day.stayId}`).toContain(stay.destinationId)
      }
    }
  })
  test("each stop is where its tour goes", async () => {
    const kmBetween = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
      const r = Math.PI / 180
      const h = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
      return 12742 * Math.asin(Math.sqrt(h))
    }
    for (const tour of reference.tours) {
      const homes = tour.destinationIds.map((id) => (byId(reference.destinations, id) as Db["destinations"][number]).coords)
      const body = await tourBody(reference, tour.id)
      for (const day of body?.itinerary ?? []) {
        for (const stop of day.stops) {
          const nearest = Math.min(...homes.map((home) => kmBetween(home, stop.coords)))
          // Iceland's whole ring, the Nile down to Aswan, or a flight out through Buenos Aires: far, but never another continent.
          expect(nearest, `${tour.id} day ${day.day}: ${stop.name.en}`).toBeLessThan(2500)
        }
      }
    }
  })
  test("every destination's body fits, with twelve months of climate", async () => {
    for (const destination of reference.destinations) {
      const body = await destinationBody(reference, destination.id)
      expect(catalogError(catalog.destinationBody, body), destination.id).toBe("")
      if (!body) continue
      for (let month = 0; month < 12; month++) {
        expect(body.climate.high[month] as number, `${destination.id}: month ${month}`).toBeGreaterThanOrEqual(body.climate.low[month] as number)
      }
    }
  })
  test("prices are coherent with duration and place (§11)", () => {
    for (const tour of reference.tours) {
      const destinations = tour.destinationIds.map((id) => byId(reference.destinations, id) as Db["destinations"][number])
      const dailyCost = destinations.reduce((sum, item) => sum + item.costPerDayUsd, 0) / destinations.length
      const perDay = tour.basePriceCents / 100 / tour.durationDays
      expect(perDay / dailyCost, `${tour.id}: $${perDay} a day where it costs $${dailyCost}`).toBeGreaterThan(0.6)
      // A weekend carries its arrival on two days, so it reads dearer per day.
      expect(perDay / dailyCost, `${tour.id}: ${perDay} a day where it costs ${dailyCost}`).toBeLessThan(tour.durationDays <= 2 ? 3 : 2.6)
      expect(tour.basePriceCents % 1000, `${tour.id}: price ends in $10`).toBe(0)
    }
  })
  test("durations: weekends plus 3 to 16 days (DECISIONS B2)", () => {
    const weekend = reference.tours.filter((tour) => tour.durationDays <= 2)
    expect(weekend.length).toBe(6)
    expect(Math.max(...reference.tours.map((tour) => tour.durationDays))).toBeLessThanOrEqual(16)
  })
})

test.describe("the registry", () => {
  test("is healthy and skips no route", () => {
    expect(validateRegistry()).toEqual([])
    expect(qaTargets().skipped.map((route) => route.id)).toEqual([])
  })
  test("every example is a real record", async () => {
    const slugs = {
      "/tours/[slug]": reference.tours.map((item) => item.slug),
      "/destinations/[slug]": reference.destinations.map((item) => item.slug),
      "/journal/[slug]": journalPosts.map((item) => item.slug),
      "/checkout/success/[ref]": reference.bookings.map((item) => item.id),
      "/account/trips/[ref]": reference.bookings.filter((item) => item.customerId === "cus-sara-ahmadi").map((item) => item.id),
      "/account/wishlist/[collection]": reference.collections.filter((item) => item.customerId === "cus-sara-ahmadi").map((item) => item.id),
      "/account/messages/[thread]": reference.threads.filter((item) => item.customerId === "cus-sara-ahmadi").map((item) => item.id),
      "/admin/bookings/[ref]": reference.bookings.map((item) => item.id),
      "/admin/bookings/[ref]/edit": reference.bookings.map((item) => item.id),
      "/admin/departures/[id]": reference.departures.map((item) => item.id),
      "/admin/leads/[id]": reference.leads.map((item) => item.id),
      "/admin/tours/[id]": reference.tours.map((item) => item.id),
      "/admin/tours/[id]/edit": reference.tours.map((item) => item.id),
      "/admin/preview/tours/[id]": reference.tours.map((item) => item.id),
      "/admin/destinations/[id]": reference.destinations.map((item) => item.id),
      "/admin/customers/[id]": reference.customers.map((item) => item.id),
      "/admin/support/[ticket]": reference.threads.map((item) => item.id),
      "/admin/suppliers/[id]": reference.suppliers.map((item) => item.id),
      "/admin/invoices/[id]": reference.invoices.map((item) => item.id),
      "/admin/content/journal/[id]": journalPosts.map((item) => item.id),
      "/admin/settings/email-templates/[id]": emailTemplates.map((item) => item.id),
    } as Record<string, string[]>
    for (const route of ROUTES.filter((item) => item.params.length > 0)) {
      if (route.path === "/help/[category]/[article]") {
        const article = helpArticles.find((item) => item.slug === route.example?.article)
        expect(article?.category, route.id).toBe(route.example?.category)
        continue
      }
      if (route.allParams) continue
      const value = route.example ? (Object.values(route.example)[0] as string) : undefined
      const known = slugs[route.path]
      expect(known, `${route.path} has a list here`).toBeTruthy()
      expect(known, `${route.id}: ${value}`).toContain(value)
    }
  })
})

test("today's window is what §4 promises", () => {
  const db = reference
  const ages = db.bookings.map((booking) => diffDays(booking.createdAt.slice(0, 10), db.today))
  expect(Math.max(...ages)).toBeLessThanOrEqual(541)
  expect(db.bookings.filter((booking) => booking.startDate > db.today).length).toBeGreaterThan(80)
  expect(db.bookings.filter((booking) => booking.endDate < db.today).length).toBeGreaterThan(120)
})

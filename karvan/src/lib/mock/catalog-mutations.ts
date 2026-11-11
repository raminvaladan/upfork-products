import { ApiError } from "@/lib/api/errors"
import { nowInstant, type ISODate } from "@/lib/clock"
import { byId, type Db } from "@/lib/mock/db"
import { roundPrice, rulesOf, seatPrice, type PriceRules } from "@/lib/pricing"
import type { DestinationBody, DestinationCore, Departure, Extra, Stay, TourBody, TourCore } from "@/lib/schemas/catalog"

import * as bodies from "./bodies"
import { buildDeparture } from "@/lib/mock/gen/departures"

import { auditEvent as audit, createRecord, freshRecordId, planDepartures, removeRecord, updateRecord, type DeparturePlanInput } from "./mutations"

/**
 * The catalog's writes (P7c, §10.7, §10.8). Every one goes through the overlay with its audit event, and every reader takes it from the book:
 * the console's lists, the tour builder, P7b's wizard and departures, the dashboard, and in this browser the public pages that read the API
 * and the checkout (DECISIONS P7c.1, P7c.3). Prices change in one place, `repricePlan`, which the builder, the list's inline edit and P7b's
 * seasonal pricing all call: a second way to price would be a bug.
 */

const omit = <T extends object, K extends keyof T>(value: T, keys: readonly K[]): Omit<T, K> => {
  const copy = { ...value }
  for (const key of keys) delete copy[key]
  return copy
}

// ---- One way to price a tour's dates ----------------------------------------------------------------------------------------------------

export type PriceSource = { basePriceCents: number; pricing: PriceRules }
export type RepricedDate = { id: string; startDate: ISODate; before: number; after: number; saleBefore: number | null; saleAfter: number | null; offer: Departure["offer"] }

/**
 * What each upcoming date of a tour sells for under these prices, written nowhere: the base plus the date's season (a dated window, else its
 * month's band), and its offer. A date's own offer keeps the share off it had (P7b.12's rule); a date without one takes the tour's discount.
 * Past and cancelled dates keep what they sold at; bookings keep their own lines.
 */
export function repricePlan(db: Db, tour: TourCore, next: PriceSource): RepricedDate[] {
  const discount = next.pricing.discountPct
  return db.departures
    .filter((item) => item.tourId === tour.id && !item.cancelled && item.startDate > db.today)
    .map((item) => {
      const after = seatPrice(next.basePriceCents, next.pricing, item.startDate, item.band)
      const own = item.salePriceCents !== null && item.offer !== "tour"
      const saleAfter = own ? roundPrice((after * (item.salePriceCents as number)) / item.priceCents) : discount > 0 ? roundPrice((after * (100 - discount)) / 100) : null
      return { id: item.id, startDate: item.startDate, before: item.priceCents, after, saleBefore: item.salePriceCents, saleAfter, offer: own ? (item.offer ?? null) : discount > 0 ? "tour" : null }
    })
}

function applyReprice(db: Db, tour: TourCore, next: PriceSource, staffId: string, detail: Record<string, string | number | null> = {}) {
  const plan = repricePlan(db, tour, next)
  let changed = 0
  for (const item of plan) {
    const current = byId(db.departures, item.id) as Departure
    if (item.before === item.after && item.saleBefore === item.saleAfter && (current.offer ?? null) === item.offer) continue
    updateRecord(db, "departures", item.id, { priceCents: item.after, salePriceCents: item.saleAfter, offer: item.offer })
    changed += 1
  }
  if (changed > 0) createRecord("audit", audit("tour.repriced", "tour", tour.id, staffId, { dates: changed, baseBefore: tour.basePriceCents, baseAfter: next.basePriceCents, ...detail }))
  return plan
}

const samePrices = (tour: TourCore, next: PriceSource) => tour.basePriceCents === next.basePriceCents && JSON.stringify(rulesOf(tour)) === JSON.stringify(next.pricing)

/** The list's quick edit (§10.7): the base per person, through the same function as the builder's pricing step. */
export function setTourBasePrice(db: Db, tourId: string, basePriceCents: number, staffId: string) {
  const tour = byId(db.tours, tourId)
  if (!tour) throw new ApiError("not_found", `tour ${tourId}`)
  checkBase(basePriceCents)
  const next = { basePriceCents, pricing: rulesOf(tour) }
  const plan = applyReprice(db, tour, next, staffId)
  const row = updateRecord(db, "tours", tourId, { basePriceCents, updatedAt: nowInstant() })
  createRecord("audit", audit("tour.edited", "tour", tourId, staffId, { field: "basePrice", before: tour.basePriceCents, after: basePriceCents }))
  return { tour: row, dates: plan.length }
}

const checkBase = (cents: number) => {
  if (!Number.isInteger(cents) || cents < 10_000 || cents > 10_000_000) throw new ApiError("invalid", "A base price runs from $100 to $100,000")
}

/** P7b's seasonal pricing (§10.5), now a dated window in the tour's own rules: the preview is the window's dates from `repricePlan`. */
export type SeasonPriceInput = { tourId: string; from: ISODate; to: ISODate; pct: number }

function withSeason(db: Db, input: SeasonPriceInput) {
  const tour = byId(db.tours, input.tourId)
  if (!tour) throw new ApiError("not_found", `tour ${input.tourId}`)
  if (!Number.isFinite(input.pct) || input.pct < -30 || input.pct > 50) throw new ApiError("invalid", "A season's share runs from -30% to +50%")
  if (input.to < input.from) throw new ApiError("invalid", "A season ends after it starts")
  const rules = rulesOf(tour)
  const season = { id: `ssn-${input.from}-${input.to}`, from: input.from, to: input.to, pct: Math.round(input.pct) }
  const pricing: PriceRules = { ...rules, seasons: [...rules.seasons.filter((item) => item.id !== season.id), season].slice(-8) }
  return { tour, next: { basePriceCents: tour.basePriceCents, pricing } }
}

export function planSeasonPrice(db: Db, input: SeasonPriceInput) {
  const { tour, next } = withSeason(db, input)
  return repricePlan(db, tour, next).filter((item) => item.startDate >= input.from && item.startDate <= input.to)
}

export function applySeasonPrice(db: Db, input: SeasonPriceInput, staffId: string) {
  const { tour, next } = withSeason(db, input)
  applyReprice(db, tour, next, staffId, { season: input.pct, from: input.from, to: input.to })
  updateRecord(db, "tours", tour.id, { pricing: next.pricing, updatedAt: nowInstant() })
  return planSeasonPrice(db, input)
}

// ---- Tours -------------------------------------------------------------------------------------------------------------------------------

/** What the builder writes: the tour's record and its page, whole. Ids, the code and the kind are the book's. */
export type TourInput = {
  core: Omit<TourCore, "id" | "code" | "kind" | "status" | "publishAt" | "updatedAt">
  body: TourBody
}

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** A slug no other tour has (the builder checks it as it's typed, and the book again on save). */
export const slugTaken = (db: Pick<Db, "tours">, slug: string, exceptId: string | null) => db.tours.some((tour) => tour.slug === slug && tour.id !== exceptId)

function checkTour(db: Db, input: TourInput, exceptId: string | null) {
  const { core } = input
  if (!SLUG.test(core.slug) || core.slug.length > 60) throw new ApiError("invalid", "A slug is lower-case words joined by hyphens")
  if (slugTaken(db, core.slug, exceptId)) throw new ApiError("invalid", "Another tour has this address")
  if (!core.title.en.trim() || !core.title.fa.trim()) throw new ApiError("invalid", "A tour needs its name in both languages")
  if (core.destinationIds.length === 0 || core.destinationIds.some((id) => !byId(db.destinations, id))) throw new ApiError("invalid", "A tour goes somewhere the book knows")
  if (core.styles.length < 1 || core.styles.length > 3) throw new ApiError("invalid", "One to three styles")
  if (core.photoIds.length < 1) throw new ApiError("invalid", "A tour needs a cover")
  if (input.body.itinerary.length < 1 || input.body.itinerary.length > 16) throw new ApiError("invalid", "One to sixteen days")
  if (core.maxGroup < 8 || core.maxGroup > 24 || core.minGroup < 1 || core.minGroup > core.maxGroup) throw new ApiError("invalid", "Group sizes run from 1 to 24")
  checkBase(core.basePriceCents)
  for (const day of input.body.itinerary) if (day.stayId && !byId(db.stays, day.stayId)) throw new ApiError("invalid", `No stay ${day.stayId}`)
}

/** Days renumbered in their order, and the meals counted from them, so the page and the cards agree (P2a's rule for flagships). */
const tidyBody = (body: TourBody): TourBody => ({ ...body, itinerary: body.itinerary.map((day, index) => ({ ...day, day: index + 1 })) })
const mealsOf = (body: TourBody) => body.itinerary.reduce((sum, day) => sum + day.meals.length, 0)

/**
 * A new tour from the builder (row 54): a draft until it's published or scheduled. Its code is the next free of 49 to 99, the two digits a
 * departure's id holds (P2a.2), so a browser can make 51. `draftId` is made at the builder's first press, so a second press finds this one.
 */
export function createTour(db: Db, input: TourInput & { draftId: string }, staffId: string): TourCore {
  const already = db.tours.find((tour) => tour.draftId === input.draftId)
  if (already) return already
  checkTour(db, input, null)
  const used = new Set(db.tours.map((tour) => tour.code))
  let code = 49
  while (used.has(code) && code <= 99) code += 1
  if (code > 99) throw new ApiError("invalid", "This demo holds at most 51 new tours")
  const id = byId(db.tours, `tr-${input.core.slug}`) ? `tr-${input.core.slug}-${code}` : `tr-${input.core.slug}`
  const body = tidyBody(input.body)
  const row: TourCore = { ...input.core, id, code, kind: "generated", durationDays: body.itinerary.length, mealsIncluded: mealsOf(body), status: "draft", updatedAt: nowInstant(), draftId: input.draftId }
  createRecord("tours", row)
  createRecord("tourBodies", { ...body, id })
  createRecord("audit", audit("tour.created", "tour", id, staffId, { title: row.title.en }))
  return row
}

/** An edit (row 54's edit): the record and the page whole, and the upcoming dates re-priced when a price changed. */
export function updateTour(db: Db, tourId: string, input: TourInput, staffId: string) {
  const tour = byId(db.tours, tourId)
  if (!tour) throw new ApiError("not_found", `tour ${tourId}`)
  checkTour(db, input, tourId)
  const body = tidyBody(input.body)
  const next = { basePriceCents: input.core.basePriceCents, pricing: input.core.pricing ?? rulesOf(tour) }
  const plan = samePrices(tour, next) ? [] : applyReprice(db, tour, next, staffId)
  const row = updateRecord(db, "tours", tourId, { ...input.core, pricing: next.pricing, durationDays: body.itinerary.length, mealsIncluded: mealsOf(body), updatedAt: nowInstant() })
  const kept = byId(db.tourBodies, tourId)
  if (kept) updateRecord(db, "tourBodies", tourId, { ...body, id: tourId })
  else createRecord("tourBodies", { ...body, id: tourId })
  createRecord("audit", audit("tour.edited", "tour", tourId, staffId, { dates: plan.length }))
  return { tour: row, repriced: plan.length }
}

/** The bookings that hold a tour: an archived tour keeps them, and they keep it. */
export const tourBookings = (db: Pick<Db, "bookings">, tourId: string) => db.bookings.filter((booking) => booking.tourId === tourId).length

export type TourStatusAction = "publish" | "unpublish" | "archive" | "restore"

/**
 * Publish, unpublish, archive and back (§10.7). Nothing is deleted: an archived tour leaves the site and the lists' default view, and keeps its
 * bookings, its departures and its page (DECISIONS P7c.5). Publishing clears a schedule. Returns what changed and what couldn't.
 */
export function setTourStatus(db: Db, ids: readonly string[], action: TourStatusAction, staffId: string) {
  const changed: string[] = []
  const skipped: string[] = []
  for (const id of ids) {
    const tour = byId(db.tours, id)
    if (!tour) throw new ApiError("not_found", `tour ${id}`)
    const now = tour.status ?? "published"
    const to = action === "publish" ? "published" : action === "unpublish" ? "draft" : action === "archive" ? "archived" : "draft"
    const allowed = action === "restore" ? now === "archived" : action === "archive" ? now !== "archived" : action === "publish" ? now !== "published" && now !== "archived" : now === "published" || now === "scheduled"
    if (!allowed) {
      skipped.push(id)
      continue
    }
    updateRecord(db, "tours", id, { status: to, publishAt: undefined, updatedAt: nowInstant() })
    const verb = action === "publish" ? "tour.published" : action === "archive" ? "tour.archived" : "tour.unpublished"
    createRecord("audit", audit(verb, "tour", id, staffId, { from: now, to, bookings: tourBookings(db, id) }))
    changed.push(id)
  }
  return { changed, skipped }
}

/** "Schedule publish" (§10.7 step 8): a real moment, on the demo's clock; the site shows the tour from then on, in this browser (`onSale`). */
export function scheduleTour(db: Db, tourId: string, at: string, staffId: string) {
  const tour = byId(db.tours, tourId)
  if (!tour) throw new ApiError("not_found", `tour ${tourId}`)
  if (tour.status === "archived") throw new ApiError("invalid", "Restore the tour first")
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(at) || at <= nowInstant()) throw new ApiError("invalid", "A schedule is a moment still to come")
  const row = updateRecord(db, "tours", tourId, { status: "scheduled", publishAt: at, updatedAt: nowInstant() })
  createRecord("audit", audit("tour.scheduled", "tour", tourId, staffId, { at }))
  return row
}

/** Duplicate (§10.7): a draft with the same page and prices, a free address, and no dates of its own. */
export async function duplicateTour(db: Db, tourId: string, staffId: string, draftId: string) {
  const tour = byId(db.tours, tourId)
  if (!tour) throw new ApiError("not_found", `tour ${tourId}`)
  const body = await bodies.tourBody(db, tourId)
  if (!body) throw new ApiError("not_found", `tour body ${tourId}`)
  let slug = `${tour.slug}-copy`
  for (let n = 2; slugTaken(db, slug, null); n += 1) slug = `${tour.slug}-copy-${n}`
  // The copy is a new tour: none of the book's own fields come with it.
  const rest = omit(tour, ["id", "code", "kind", "status", "publishAt", "updatedAt", "draftId"])
  const copy = { en: `${tour.title.en} (copy)`, fa: `${tour.title.fa} (رونوشت)` }
  return createTour(db, { core: { ...rest, slug, title: copy }, body: omit(body as TourBody & { id?: string }, ["id"]), draftId }, staffId)
}

/** A draft made in this browser with no bookings can go; every other tour is archived instead. */
export function discardDraft(db: Db, tourId: string, staffId: string) {
  const tour = byId(db.tours, tourId)
  if (!tour) throw new ApiError("not_found", `tour ${tourId}`)
  if (tour.status !== "draft" || tour.code < 49 || tourBookings(db, tourId) > 0) throw new ApiError("invalid", "Only a new draft with no bookings can be discarded: archive this one")
  for (const departure of db.departures.filter((item) => item.tourId === tourId)) removeRecord("departures", departure.id)
  removeRecord("tourBodies", tourId)
  removeRecord("tours", tourId)
  createRecord("audit", audit("tour.archived", "tour", tourId, staffId, { discarded: 1 }))
}

/**
 * The preview's dates (P7c.6): the book's, this tour's upcoming ones priced as the draft would price them (`repricePlan`), and the dates step 5
 * would make (`planDepartures`), built as the seed builds one. Written nowhere.
 */
export function previewDepartures(db: Db, tour: TourCore, plan: Omit<DeparturePlanInput, "tourId" | "draft"> | null): Departure[] {
  const repriced = new Map(repricePlan(db, tour, { basePriceCents: tour.basePriceCents, pricing: rulesOf(tour) }).map((item) => [item.id, item]))
  const own = db.departures.map((item) => {
    const next = repriced.get(item.id)
    return next ? { ...item, priceCents: next.after, salePriceCents: next.saleAfter, offer: next.offer } : item
  })
  if (!plan) return own
  const made = planDepartures(db, { ...plan, tourId: tour.id, draft: tour })
    .filter((item) => item.state === "new")
    .map((item) => {
      const built = buildDeparture(tour, item.date, db.destinations, item.id)
      return { ...built, capacity: plan.capacity ?? built.capacity, guideId: plan.guideId ?? built.guideId }
    })
  return [...own, ...made]
}

// ---- Destinations -----------------------------------------------------------------------------------------------------------------------

export type DestinationInput = {
  core: Pick<DestinationCore, "name" | "tagline" | "bestMonths" | "currency" | "language" | "timezone" | "costPerDayUsd" | "photos">
  body: Pick<DestinationBody, "description" | "visaNote" | "moneyNote" | "climate" | "seo">
}

/** The destination editor (§10.8, row 55): its record and its page, whole. Best months move the bands of dates made from now on. */
export async function updateDestination(db: Db, id: string, input: DestinationInput, staffId: string) {
  const destination = byId(db.destinations, id)
  if (!destination) throw new ApiError("not_found", `destination ${id}`)
  const body = await bodies.destinationBody(db, id)
  if (!body) throw new ApiError("not_found", `destination body ${id}`)
  if (!input.core.name.en.trim() || !input.core.name.fa.trim()) throw new ApiError("invalid", "A destination needs its name in both languages")
  if (input.core.bestMonths.length === 0 || input.core.bestMonths.some((month) => month < 1 || month > 12)) throw new ApiError("invalid", "At least one best month")
  const climate = input.body.climate
  if ([climate.high, climate.low, climate.rainMm].some((row) => row.length !== 12 || row.some((value) => !Number.isFinite(value)))) throw new ApiError("invalid", "Twelve months of figures")
  if (climate.high.some((value, index) => value < (climate.low[index] as number))) throw new ApiError("invalid", "A month's high is above its low")
  const row = updateRecord(db, "destinations", id, input.core)
  const next = { ...omit(body as DestinationBody & { id?: string }, ["id"]), ...input.body, id }
  if (byId(db.destinationBodies, id)) updateRecord(db, "destinationBodies", id, next)
  else createRecord("destinationBodies", next)
  createRecord("audit", audit("destination.edited", "destination", id, staffId, { name: row.name.en }))
  return row
}

// ---- Extras and stays -------------------------------------------------------------------------------------------------------------------

export type ExtraInput = Pick<Extra, "type" | "name" | "description" | "priceCents" | "unit" | "destinationIds" | "photoId" | "paused">

function checkExtra(db: Db, input: ExtraInput) {
  if (!input.name.en.trim() || !input.name.fa.trim()) throw new ApiError("invalid", "An extra needs its name in both languages")
  if (!Number.isInteger(input.priceCents) || input.priceCents < 0 || input.priceCents > 2_000_000) throw new ApiError("invalid", "A price runs from $0 to $20,000")
  if (input.destinationIds.some((id) => !byId(db.destinations, id))) throw new ApiError("invalid", "A destination the book knows")
}

/** An extra's rule is what the checkout charges (§10.8): its price, per traveler or per booking, where it's offered, and whether it's on sale. */
export function updateExtra(db: Db, id: string, input: ExtraInput, staffId: string) {
  const extra = byId(db.extras, id)
  if (!extra) throw new ApiError("not_found", `extra ${id}`)
  checkExtra(db, input)
  const row = updateRecord(db, "extras", id, input)
  createRecord("audit", audit("extra.edited", "extra", id, staffId, { priceBefore: extra.priceCents, priceAfter: input.priceCents, unit: input.unit, paused: input.paused ? 1 : 0 }))
  return row
}

export function createExtra(db: Db, input: ExtraInput, staffId: string) {
  checkExtra(db, input)
  const row: Extra = { ...input, id: `ext-${freshRecordId("v")}` }
  createRecord("extras", row)
  createRecord("audit", audit("extra.created", "extra", row.id, staffId, { price: row.priceCents, unit: row.unit }))
  return row
}

export type StayInput = Pick<Stay, "name" | "type" | "stars" | "summary" | "roomTypes" | "amenities" | "photoIds" | "contract">

/** A stay's record (§10.8): photos, stars, room types and their supplements, and the contract. The itinerary's nights link here. */
export function updateStay(db: Db, id: string, input: StayInput, staffId: string) {
  const stay = byId(db.stays, id)
  if (!stay) throw new ApiError("not_found", `stay ${id}`)
  if (!input.name.en.trim() || !input.name.fa.trim()) throw new ApiError("invalid", "A stay needs its name in both languages")
  if (input.roomTypes.length === 0 || input.roomTypes.some((room) => !room.name.en.trim() || room.sleeps < 1 || room.supplementCents < 0)) throw new ApiError("invalid", "Every room type has a name, a size and a supplement")
  if (input.contract && (input.contract.to < input.contract.from || input.contract.allotment < 0 || input.contract.releaseDays < 0)) throw new ApiError("invalid", "A contract ends after it starts")
  const row = updateRecord(db, "stays", id, input)
  createRecord("audit", audit("stay.edited", "stay", id, staffId, { rooms: input.roomTypes.length, stars: input.stars }))
  return row
}

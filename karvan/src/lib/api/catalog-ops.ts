import { nowInstant } from "@/lib/clock"
import type { DeparturePlanInput } from "@/lib/mock/mutations"
import type { DestinationInput, ExtraInput, StayInput, TourInput, TourStatusAction } from "@/lib/mock/catalog-mutations"

export type { DestinationInput, ExtraInput, StayInput, TourInput, TourStatusAction }
import type { PriceRules } from "@/lib/pricing"

import { tourDetailOf } from "./catalog"
import { service, withBook, type Book } from "./client"

type Db = ReturnType<Book["live"]>

/**
 * The console's catalog (P7c, §10.7, §10.8). Reads see every tour, whatever its state; writes are the book's own mutations
 * (`lib/mock/catalog-mutations.ts`), each with its audit event, so the lists, the builder, P7b's wizard and departures, the dashboard and, in
 * this browser, the checkout read the same rows a moment later.
 */
export const catalogOpsApi = service("catalogOps", {
  // ---- Tours ---------------------------------------------------------------------------------------------------------------
  tourRows: () =>
    withBook("catalogOps.tourRows", async (book) => {
      const rows = book.catalogAdmin.tourRows(book.live(), nowInstant())
      return { rows, kpis: book.catalogAdmin.tourKpis(rows) }
    }),
  /** What the builder and the edit open with: the record, its page, its dates and what booked it. Null for an id no tour has. */
  tour: (id: string) =>
    withBook("catalogOps.tour", async (book) => {
      const db = book.live()
      const tour = book.byId(db.tours, id)
      if (!tour) return null
      const body = await book.bodies.tourBody(db, id)
      return { tour, body, state: book.catalogAdmin.tourState(tour, nowInstant()), bookings: book.mutations.tourBookings(db, id), departures: book.core.departuresForTour(db, id), card: book.catalog.tourCard(db, tour) }
    }),
  /** Everything the builder offers to choose from. */
  builderBase: () =>
    withBook("catalogOps.builderBase", (book) => {
      const db = book.live()
      return {
        today: db.today,
        destinations: db.destinations.map((item) => ({ id: item.id, slug: item.slug, name: item.name, country: item.country, countryCode: item.countryCode, region: item.region, coords: item.coords, bestMonths: item.bestMonths, costPerDayUsd: item.costPerDayUsd, bands: book.catalogAdmin.monthBands(db, item.id) })),
        stays: db.stays.map((item) => ({ id: item.id, name: item.name, destinationId: item.destinationId, type: item.type, stars: item.stars, photoId: item.photoIds[0] ?? null })),
        extras: db.extras.map((item) => ({ id: item.id, type: item.type, name: item.name, priceCents: item.priceCents, unit: item.unit, destinationIds: item.destinationIds, paused: Boolean(item.paused) })),
        guides: db.guides.map((item) => ({ id: item.id, name: item.name, destinationIds: item.destinationIds })),
        designers: db.staff.filter((item) => db.tours.some((tour) => tour.designerId === item.id)).map((item) => ({ id: item.id, name: item.name, avatarSeed: item.avatarSeed })),
        slugs: db.tours.map((tour) => ({ id: tour.id, slug: tour.slug })),
        regions: db.regions,
        blackouts: db.blackouts,
      }
    }),
  /** A destination's real places, for the itinerary's stops and its pin picker. */
  stops: (destinationIds: readonly string[]) =>
    withBook("catalogOps.stops", async (book) => {
      const db = book.live()
      const bodies = await Promise.all(destinationIds.map((id) => book.bodies.destinationBody(db, id)))
      return destinationIds.map((id, index) => ({ destinationId: id, stops: bodies[index]?.stops ?? [] }))
    }),
  /** What each upcoming date would sell for under these prices, written nowhere (`repricePlan`). Empty for a tour with no dates yet. */
  repricePreview: (tourId: string | null, basePriceCents: number, pricing: PriceRules) =>
    withBook("catalogOps.repricePreview", (book) => {
      const db = book.live()
      const tour = tourId ? book.byId(db.tours, tourId) : undefined
      return tour ? book.mutations.repricePlan(db, tour, { basePriceCents, pricing }) : []
    }),
  /** Step 5's preview: P7b's planner, for a tour the book holds or one the form is still making. */
  planDates: (input: DeparturePlanInput) => withBook("catalogOps.planDates", (book) => book.mutations.planDepartures(book.live(), input)),
  overview: (id: string) =>
    withBook("catalogOps.overview", async (book) => {
      return book.catalogAdmin.tourPerformance(book.live(), id, nowInstant())
    }),
  /** The console's preview of a draft (P7c.6): the tour page's detail from the live book, every state included. */
  previewDetail: (id: string) =>
    withBook("catalogOps.previewDetail", async (book) => {
      const db = book.live()
      const tour = book.byId(db.tours, id)
      return tour ? tourDetailOf(book, db, tour) : null
    }),

  /** The preview tab's tour from the builder's draft in this browser: the live book with the draft in it, written nowhere (P7c.6). */
  previewDraft: (id: string | null, input: TourInput, plan: Omit<DeparturePlanInput, "tourId" | "draft"> | null) =>
    withBook("catalogOps.previewDraft", async (book) => {
      const db = book.live()
      const existing = id ? book.byId(db.tours, id) : undefined
      const tour = { ...existing, ...input.core, id: existing?.id ?? "tr-preview", code: existing?.code ?? 99, kind: existing?.kind ?? "generated", status: existing?.status ?? "draft", durationDays: Math.max(1, input.body.itinerary.length) } as Db["tours"][number]
      const departures = book.mutations.previewDepartures(db, tour, plan)
      const next = { ...db, tours: [...db.tours.filter((item) => item.id !== tour.id), tour], tourBodies: [...db.tourBodies.filter((item) => item.id !== tour.id), { ...input.body, id: tour.id }], departures }
      return tourDetailOf(book, next, tour)
    }),

  create: (input: TourInput & { draftId: string }, plan: Omit<DeparturePlanInput, "tourId" | "draft"> | null, publish: { action: "draft" | "publish" | "schedule"; at?: string }, staffId: string) =>
    withBook("catalogOps.create", (book) => {
      const db = book.live()
      const tour = book.mutations.createTour(db, input, staffId)
      if (plan && !book.live().departures.some((item) => item.tourId === tour.id)) book.mutations.createDepartures(book.live(), { ...plan, tourId: tour.id }, staffId)
      if (publish.action === "publish") book.mutations.setTourStatus(book.live(), [tour.id], "publish", staffId)
      if (publish.action === "schedule" && publish.at) book.mutations.scheduleTour(book.live(), tour.id, publish.at, staffId)
      return tour
    }),
  update: (id: string, input: TourInput, plan: Omit<DeparturePlanInput, "tourId" | "draft"> | null, staffId: string) =>
    withBook("catalogOps.update", (book) => {
      const result = book.mutations.updateTour(book.live(), id, input, staffId)
      const made = plan ? book.mutations.createDepartures(book.live(), { ...plan, tourId: id }, staffId).created.length : 0
      return { ...result, made }
    }),
  setStatus: (ids: string[], action: TourStatusAction, staffId: string) => withBook("catalogOps.setStatus", (book) => book.mutations.setTourStatus(book.live(), ids, action, staffId)),
  schedule: (id: string, at: string, staffId: string) => withBook("catalogOps.schedule", (book) => book.mutations.scheduleTour(book.live(), id, at, staffId)),
  duplicate: (id: string, staffId: string, draftId: string) => withBook("catalogOps.duplicate", (book) => book.mutations.duplicateTour(book.live(), id, staffId, draftId)),
  discard: (id: string, staffId: string) => withBook("catalogOps.discard", (book) => book.mutations.discardDraft(book.live(), id, staffId)),
  setBasePrice: (id: string, cents: number, staffId: string) => withBook("catalogOps.setBasePrice", (book) => book.mutations.setTourBasePrice(book.live(), id, cents, staffId)),

  // ---- Destinations, extras, stays ---------------------------------------------------------------------------------------------
  destinationRows: () => withBook("catalogOps.destinationRows", (book) => book.catalogAdmin.destinationRows(book.live())),
  destination: (id: string) =>
    withBook("catalogOps.destination", async (book) => {
      const db = book.live()
      const destination = book.byId(db.destinations, id)
      if (!destination) return null
      const body = await book.bodies.destinationBody(db, id)
      return {
        destination,
        body,
        bands: book.catalogAdmin.monthBands(db, id),
        tours: db.tours.filter((tour) => tour.destinationIds.includes(id)).map((tour) => ({ id: tour.id, title: tour.title, photoId: tour.photoIds[0] ?? null, state: tour.status ?? "published" })),
        stays: db.stays.filter((stay) => stay.destinationId === id).map((stay) => ({ id: stay.id, name: stay.name, stars: stay.stars, type: stay.type })),
        region: db.regions.find((item) => item.id === destination.region)?.name ?? null,
      }
    }),
  updateDestination: (id: string, input: DestinationInput, staffId: string) => withBook("catalogOps.updateDestination", (book) => book.mutations.updateDestination(book.live(), id, input, staffId)),
  extraRows: () => withBook("catalogOps.extraRows", (book) => book.catalogAdmin.extraRows(book.live())),
  updateExtra: (id: string, input: ExtraInput, staffId: string) => withBook("catalogOps.updateExtra", (book) => book.mutations.updateExtra(book.live(), id, input, staffId)),
  createExtra: (input: ExtraInput, staffId: string) => withBook("catalogOps.createExtra", (book) => book.mutations.createExtra(book.live(), input, staffId)),
  stayRows: () => withBook("catalogOps.stayRows", (book) => book.catalogAdmin.stayRows(book.live())),
  updateStay: (id: string, input: StayInput, staffId: string) => withBook("catalogOps.updateStay", (book) => book.mutations.updateStay(book.live(), id, input, staffId)),
})

export type TourRowsAnswer = Awaited<ReturnType<typeof catalogOpsApi.tourRows>>
export type CatalogTourRow = TourRowsAnswer["rows"][number]
export type BuilderBase = Awaited<ReturnType<typeof catalogOpsApi.builderBase>>
export type CatalogTour = NonNullable<Awaited<ReturnType<typeof catalogOpsApi.tour>>>
export type TourOverview = NonNullable<Awaited<ReturnType<typeof catalogOpsApi.overview>>>
export type DestinationRowView = Awaited<ReturnType<typeof catalogOpsApi.destinationRows>>[number]
export type DestinationEdit = NonNullable<Awaited<ReturnType<typeof catalogOpsApi.destination>>>
export type ExtraRowView = Awaited<ReturnType<typeof catalogOpsApi.extraRows>>[number]
export type StayRowView = Awaited<ReturnType<typeof catalogOpsApi.stayRows>>[number]

/** The site's photographs for the pickers: a static file, fetched when a picker opens (`/api/photos`). */
export type LibraryPhoto = { id: string; category: string; width: number; height: number; alt: { en: string; fa: string } }
let library: Promise<LibraryPhoto[]> | null = null
export const loadPhotoLibrary = () => {
  library ??= fetch("/api/photos").then((response) => {
    if (!response.ok) {
      library = null
      throw new Error(`photos ${response.status}`)
    }
    return response.json() as Promise<LibraryPhoto[]>
  })
  return library
}

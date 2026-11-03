import { expect, test } from "@playwright/test"
import { createSerializer } from "nuqs/server"

import "../../src/lib/mock/runtime"

import { departuresApi, destinationsApi, toursApi } from "../../src/lib/api/catalog"
import { demoToday } from "../../src/lib/clock"
import { buildListing } from "../../src/lib/site/tour-listing-build"
import {
  clearFacet,
  EMPTY_QUERY,
  leavesBetween,
  listingFacets,
  matchesListing,
  relaxations,
  searchListing,
  searchText,
  type ListingData,
  type ListingQuery,
} from "../../src/lib/site/tour-listing"
import { listingParsers, loadListingUrl, queryFromUrl, urlFromQuery } from "../../src/lib/site/tour-listing-url"
import { parseTripQuery, tripHref } from "../../src/lib/site/trip-search"
import { filterTours } from "../../src/lib/tour-cards"

const read = (search: string) => queryFromUrl(loadListingUrl(new URLSearchParams(search)))
let data: ListingData
const day = demoToday()

test.beforeAll(async () => {
  data = await buildListing("en", day)
})

test.describe("every link that already points at /tours lands in the right state", () => {
  test("the mega menus' words", () => {
    expect(read("minDays=3&maxDays=9")).toMatchObject({ minDays: 3, maxDays: 9 })
    expect(read("minPrice=1500&maxPrice=3000")).toMatchObject({ minPrice: 1500, maxPrice: 3000 })
    expect(read("group=small_group").group).toEqual(["small_group"])
    expect(read("region=asia").region).toEqual(["asia"])
    expect(read("dest=kyoto").dest).toEqual(["kyoto"])
    expect(read("maxPrice=1000").maxPrice).toBe(1000)
    expect(read("q=kyoto").q).toBe("kyoto")
    expect(read("style=adventure,beach").style).toEqual(["adventure", "beach"])
  })
  test("the Trip Search Console's words", () => {
    expect(read("from=2026-12-01&to=2026-12-10&flex=2")).toMatchObject({
      from: "2026-12-01",
      to: "2026-12-10",
      flex: 2,
      month: false,
    })
    expect(read("from=2027-03-21&to=2027-04-20&dates=month")).toMatchObject({
      from: "2027-03-21",
      to: "2027-04-20",
      month: true,
    })
    expect(read("length=weekend")).toMatchObject({ minDays: 1, maxDays: 2 })
    expect(read("length=week")).toMatchObject({ minDays: 3, maxDays: 9 })
    expect(read("length=two-weeks")).toMatchObject({ minDays: 10, maxDays: 16 })
    expect(read("kind=experiences")).toMatchObject({ maxDays: 2 })
  })
  test("anything odd in a typed URL reads as not set", () => {
    expect(
      read("minDays=abc&region=mars&style=flying&from=2026-13-40&to=2026-12-01&flex=9&sort=sideways&level=7&area=1,2")
        .minDays,
    ).toBeNull()
    const odd = read("region=mars&style=flying&from=nope&to=2026-12-01&level=7&area=1,2")
    expect(odd).toMatchObject({ region: [], style: [], from: null, to: null, level: [], area: null })
    // A backwards range isn't a range.
    expect(read("from=2026-12-10&to=2026-12-01")).toMatchObject({ from: null, to: null })
  })
  test("a query survives the URL unchanged, in Persian too", () => {
    const serialize = createSerializer(listingParsers)
    const query: ListingQuery = {
      ...EMPTY_QUERY,
      q: "کیوتو",
      dest: ["kyoto", "isfahan"],
      region: ["asia"],
      from: "2027-03-21",
      to: "2027-04-20",
      month: true,
      minDays: 3,
      maxDays: 9,
      minPrice: 500,
      maxPrice: 3000,
      style: ["adventure"],
      group: ["private"],
      level: [2, 3],
      rating: 4.5,
      stay: ["luxury"],
      inc: ["guide"],
      lang: ["fa"],
      deals: true,
      signature: true,
      instant: true,
      free: true,
      area: [10.5, 20.25, 40, 50],
    }
    expect(read(serialize(urlFromQuery(query)).slice(1))).toEqual(query)
  })
})

test.describe("the Trip Search Console's links", () => {
  const labels = { destination: (slug: string) => slug, region: (id: string) => id }
  const trip = (query: string) => parseTripQuery(new URLSearchParams(query), labels)
  const cases: [string, Partial<ListingQuery>][] = [
    ["dest=kyoto", { dest: ["kyoto"] }],
    ["region=asia", { region: ["asia"] }],
    ["from=2026-12-01&to=2026-12-10&flex=2", { from: "2026-12-01", to: "2026-12-10", flex: 2 }],
    ["from=2027-03-21&to=2027-04-20&dates=month", { from: "2027-03-21", to: "2027-04-20", month: true }],
    ["length=week", { minDays: 3, maxDays: 9 }],
    ["style=adventure,beach", { style: ["adventure", "beach"] }],
    ["minPrice=500&maxPrice=3000", { minPrice: 500, maxPrice: 3000 }],
    ["kind=experiences", { maxDays: 2 }],
  ]
  for (const [search, expected] of cases) {
    test(`what it writes is what the list reads: ${search}`, () => {
      expect(read(search)).toMatchObject(expected)
      // parseTripQuery reads the same URL back into the console, and the console writes the same words again.
      expect(new URLSearchParams(tripHref(trip(search)).split("?")[1]).toString()).toBe(
        new URLSearchParams(search).toString(),
      )
    })
  }
  test("who's going isn't a filter", () => {
    expect(read("adults=4&ages=7,9&infants=1&rooms=2&pets=1&access=1")).toEqual(EMPTY_QUERY)
    expect(trip("adults=4&ages=7,9&infants=1&rooms=2")).toMatchObject({
      adults: 4,
      children: [7, 9],
      infants: 1,
      rooms: 2,
    })
  })
})

test.describe("the rows match the book", () => {
  test("every tour, with its destinations as the slugs the menus link with", async () => {
    expect(data.tours).toHaveLength(48)
    const slugs = new Set((await destinationsApi.cards()).map((card) => card.slug))
    for (const tour of data.tours) for (const slug of tour.dest) expect(slugs.has(slug), slug).toBe(true)
  })
  test("no departure on a row has no seats, and none has left", async () => {
    for (const tour of data.tours) {
      const open = (await departuresApi.forTour(tour.id)).filter((view) => view.seatsLeft > 0)
      expect(tour.deps).toHaveLength(open.length)
      for (const offset of tour.deps) expect(offset).toBeGreaterThan(0)
    }
  })
})

test.describe("the counts are what the list will show", () => {
  const queries: [string, ListingQuery][] = [
    ["nothing set", EMPTY_QUERY],
    ["a region", { ...EMPTY_QUERY, region: ["asia"] }],
    ["a style and a price", { ...EMPTY_QUERY, style: ["cultural"], maxPrice: 4000 }],
    ["deals in a length", { ...EMPTY_QUERY, deals: true, minDays: 5, maxDays: 9 }],
  ]
  for (const [name, query] of queries) {
    test(`${name}: each count equals the list you get by choosing it`, () => {
      const facets = listingFacets(data, query)
      const size = (next: Partial<ListingQuery>) =>
        searchListing(data.tours, { ...query, ...next }, "recommended", day).length
      for (const [id, count] of Object.entries(facets.style))
        expect(count, id).toBe(size({ style: [id as "adventure"] }))
      for (const [id, count] of Object.entries(facets.group)) expect(count, id).toBe(size({ group: [id] }))
      for (const [id, count] of Object.entries(facets.level)) expect(count, id).toBe(size({ level: [Number(id)] }))
      for (const [id, count] of Object.entries(facets.stay)) expect(count, id).toBe(size({ stay: [id as "luxury"] }))
      for (const [id, count] of Object.entries(facets.lang)) expect(count, id).toBe(size({ lang: [id] }))
      for (const [id, count] of Object.entries(facets.dest)) expect(count, id).toBe(size({ dest: [id], region: [] }))
      for (const [id, count] of Object.entries(facets.region))
        expect(count, id).toBe(size({ region: [id as "asia"], dest: [] }))
      for (const [id, count] of Object.entries(facets.rating)) expect(count, id).toBe(size({ rating: Number(id) }))
      expect(facets.deals).toBe(size({ deals: true }))
      expect(facets.free).toBe(size({ free: true }))
      expect(facets.inc.guide).toBe(size({ inc: [...new Set([...query.inc, "guide" as const])] }))
    })
  }
  test("against the book's own filter, written by another phase", async () => {
    const cards = await toursApi.cards()
    const count = (next: Partial<ListingQuery>) =>
      searchListing(data.tours, { ...EMPTY_QUERY, ...next }, "recommended", day).length
    expect(count({})).toBe(cards.length)
    for (const style of ["adventure", "cultural", "beach", "family"] as const)
      expect(count({ style: [style] }), style).toBe(filterTours(cards, { styles: [style] }).length)
    for (const group of ["small_group", "private", "family"] as const)
      expect(count({ group: [group] }), group).toBe(filterTours(cards, { groupTypes: [group] }).length)
    expect(count({ deals: true })).toBe(filterTours(cards, { dealsOnly: true }).length)
    expect(count({ signature: true })).toBe(filterTours(cards, { signatureOnly: true }).length)
    expect(count({ free: true })).toBe(filterTours(cards, { freeCancellationOnly: true }).length)
    expect(count({ minDays: 3, maxDays: 9 })).toBe(filterTours(cards, { minDays: 3, maxDays: 9 }).length)
    expect(count({ maxPrice: 1000 })).toBe(filterTours(cards, { maxPriceCents: 100_000 }).length)
    expect(count({ inc: ["flights"] })).toBe(filterTours(cards, { flights: true }).length)
    expect(count({ dest: ["kyoto"] })).toBe(filterTours(cards, { destinationIds: ["dst-kyoto"] }).length)
    expect(count({ region: ["asia"] })).toBe(filterTours(cards, { regions: ["asia"] }).length)
  })
  test("the price bars hold every tour the other filters let through", () => {
    const query = { ...EMPTY_QUERY, minPrice: 2000, style: ["cultural" as const] }
    const facets = listingFacets(data, query)
    const passing = data.tours.filter((tour) => matchesListing(tour, query, day, "price")).length
    expect(facets.bars.reduce((sum, value) => sum + value, 0)).toBe(passing)
  })
})

test.describe("dates", () => {
  test("a range means a departure with seats inside it, counted from the book", async () => {
    const from = data.tours[0]?.next as string
    const views = await departuresApi.between(from, from)
    const expected = new Set(views.filter((view) => view.seatsLeft > 0).map((view) => view.tourId))
    const found = searchListing(data.tours, { ...EMPTY_QUERY, from, to: from }, "recommended", day)
    expect(new Set(found.map((tour) => tour.id))).toEqual(expected)
  })
  test("flex widens both ends", () => {
    const tour = { deps: [10] }
    const base = "2026-11-03"
    expect(leavesBetween(tour, base, "2026-11-13", "2026-11-13", 0)).toBe(true)
    expect(leavesBetween(tour, base, "2026-11-14", "2026-11-14", 0)).toBe(false)
    expect(leavesBetween(tour, base, "2026-11-14", "2026-11-14", 1)).toBe(true)
    expect(leavesBetween(tour, base, "2026-11-12", "2026-11-12", 1)).toBe(true)
  })
})

test.describe("searching words", () => {
  test("either language, Arabic letters, a half-space", async () => {
    const fa = await buildListing("fa", day)
    const hits = (tours: ListingData["tours"], q: string) =>
      searchListing(tours, { ...EMPTY_QUERY, q }, "recommended", day).length
    expect(hits(data.tours, "کیوتو")).toBeGreaterThan(0)
    expect(hits(fa.tours, "kyoto")).toBeGreaterThan(0)
    expect(hits(fa.tours, "کیوتو")).toBe(hits(data.tours, "کیوتو"))
    expect(searchText("كيوتو")).toBe("کیوتو")
    expect(searchText("می‌روم ۱۲")).toBe("می روم 12")
  })
})

test.describe("no results", () => {
  test("each suggestion is the count you really get, the largest first", () => {
    const query: ListingQuery = { ...EMPTY_QUERY, signature: true, maxPrice: 1, dest: ["kyoto"] }
    expect(searchListing(data.tours, query, "recommended", day)).toHaveLength(0)
    const options = relaxations(data.tours, query, day)
    expect(options.length).toBeGreaterThan(0)
    for (const option of options)
      expect(searchListing(data.tours, clearFacet(query, option.facet), "recommended", day)).toHaveLength(option.count)
    expect(options.map((item) => item.count)).toEqual([...options.map((item) => item.count)].sort((a, b) => b - a))
  })
})

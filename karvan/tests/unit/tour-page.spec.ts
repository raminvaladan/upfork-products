import { expect, test } from "@playwright/test"

import { clusterByDistance, dedupeRoute, fitProjection, routePath } from "../../src/lib/site/map-geometry"
import { bookingHref, parseBookingHref, type BookingSelection } from "../../src/lib/site/tour-page"

test.describe("the hand-over to /checkout", () => {
  const full: BookingSelection = {
    slug: "persian-heartland",
    departureId: "dep_01_20270313",
    adults: 2,
    children: 1,
    infants: 1,
    rooms: 2,
    extraIds: ["ext-a", "ext-b"],
    coupon: "WELCOME10",
  }
  test("what the widget writes is what the checkout reads", () => {
    const url = new URL(bookingHref(full), "http://x")
    expect(url.pathname).toBe("/checkout")
    expect(parseBookingHref(url.searchParams)).toEqual(full)
  })
  test("the plain case stays short, and a broken link says so instead of guessing", () => {
    const plain = bookingHref({ ...full, children: 0, infants: 0, extraIds: [], coupon: null })
    expect(plain).toBe("/checkout?tour=persian-heartland&departure=dep_01_20270313&adults=2&rooms=2")
    expect(parseBookingHref(new URLSearchParams("tour=x"))).toBeNull()
    expect(parseBookingHref(new URLSearchParams("tour=x&departure=y&adults=0"))).toBeNull()
    expect(parseBookingHref(new URLSearchParams("tour=x&departure=y&adults=2&rooms=abc"))?.rooms).toBe(1)
  })
})

test.describe("the still's geometry", () => {
  const route = [
    { lat: 29.6, lng: 52.5, name: "Shiraz" },
    { lat: 31.9, lng: 54.4, name: "Yazd" },
    { lat: 32.66, lng: 51.68, name: "Isfahan" },
  ]
  test("every stop lands inside the box, with its padding", () => {
    const project = fitProjection(route, 640, 480, 70)
    for (const stop of route) {
      const { x, y } = project(stop)
      expect(x).toBeGreaterThanOrEqual(69.9)
      expect(x).toBeLessThanOrEqual(570.1)
      expect(y).toBeGreaterThanOrEqual(69.9)
      expect(y).toBeLessThanOrEqual(410.1)
    }
  })
  test("east stays right and north stays up, in any language", () => {
    const project = fitProjection(route, 640, 480, 70)
    expect(project({ lat: 30, lng: 54 }).x).toBeGreaterThan(project({ lat: 30, lng: 52 }).x)
    expect(project({ lat: 32, lng: 53 }).y).toBeLessThan(project({ lat: 30, lng: 53 }).y)
  })
  test("a trip inside one town gets a frame, not a division by zero", () => {
    const project = fitProjection([{ lat: 35, lng: 139 }], 640, 480, 70)
    const { x, y } = project({ lat: 35, lng: 139 })
    expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true)
    expect(routePath([{ x, y }])).toMatch(/^M/)
  })
  test("repeats in one place don't make a line", () => {
    expect(dedupeRoute([route[0], route[0], route[1]] as typeof route)).toHaveLength(2)
  })
  test("clusters: near ones share, far ones don't, every item counted once", () => {
    const items = [
      { id: "a", x: 0, y: 0 },
      { id: "b", x: 20, y: 10 },
      { id: "c", x: 400, y: 0 },
    ]
    const clusters = clusterByDistance(items, (item) => item, 74)
    expect(clusters.map((cluster) => cluster.items.map((item) => item.id))).toEqual([["a", "b"], ["c"]])
    expect(clusters.flatMap((cluster) => cluster.items)).toHaveLength(items.length)
  })
})

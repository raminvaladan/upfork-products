import { expect, test, type Browser } from "@playwright/test"

import "../../src/lib/mock/runtime"

import { departuresApi, toursApi } from "../../src/lib/api/catalog"
import { addDays, diffDays, operatorDayOf } from "../../src/lib/clock"

/**
 * What needs the browser's clock to move the day, on the plain build, because the fixture build's day is frozen so a run can't cross the demo's midnight (scripts/run-fixtures.mjs). A static page holds the day it was rendered, and revalidates at most once a day: for hours after each midnight a visitor can be a day ahead of the page. A page that comes from the server on each request can't be, so /deals is here only for the next day.
 */

const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const TOUR = "kyoto-autumn-colours"
const STATIC_PAGES = ["/", "/tours", `/tours/${TOUR}`, `/fa/tours/${TOUR}`, "/destinations/kyoto", "/travel-styles/beach", "/plan-a-trip", `/compare?tours=persian-heartland,${TOUR}`, "/track-booking"]
const today = operatorDayOf(new Date())

const dateOf = (id: string) => /_(\d{4})(\d{2})(\d{2})$/.exec(id)?.slice(1).join("-") ?? ""

/** Everything the page offers as bookable or as "next": every open date on a tour page, a sale, a chip on compare, a card's next departure. */
const offered = () =>
  ["data-select", "data-departure-option", "data-deal-sale", "data-pick-departure", "data-next"].flatMap((name) =>
    [...document.querySelectorAll(`[${name}]`)].flatMap((node) => {
      if (node.hasAttribute("data-disabled")) return []
      return [node.getAttribute(name) as string]
    }),
  )

async function visitOn(browser: Browser, path: string, day: string, width: number) {
  const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 } })
  const page = await context.newPage()
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  await page.clock.setFixedTime(new Date(`${day}T09:00:00Z`))
  await page.addInitScript((decided) => {
    localStorage.setItem("karvan-consent", decided)
    const seen = { shift: 0, sources: [] as string[] }
    Object.assign(window, { seen })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as unknown as { hadRecentInput: boolean; value: number; sources: { node?: Node; previousRect: DOMRect; currentRect: DOMRect }[] }[]) {
        if (entry.hadRecentInput) continue
        seen.shift += entry.value
        for (const source of entry.sources) seen.sources.push(`${source.node?.nodeName} y${Math.round(source.previousRect.y)}->${Math.round(source.currentRect.y)}`)
      }
    }).observe({ type: "layout-shift", buffered: true })
  }, DECIDED)
  await page.goto(path)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
  return { context, page, problems }
}

/** No hydration error, nothing that has left still offered, nothing moved. */
async function expectHolds(browser: Browser, path: string, day: string, width: number) {
  const { context, page, problems } = await visitOn(browser, path, day, width)
  const label = `${path} at ${width}, browser on ${day}`
  // A tour page's dates need the book, and the rest is settled by then.
  await expect
    .poll(async () => (await page.evaluate(offered)).filter((id) => (dateOf(id) || id) <= day), { message: label, timeout: 30_000 })
    .toEqual([])
  await page.waitForTimeout(800)
  const seen = await page.evaluate(() => (window as never as { seen: { shift: number; sources: string[] } }).seen)
  expect(seen.shift, `${label}: ${seen.sources.join(", ")}`).toBeLessThan(0.01)
  expect(problems, label).toEqual([])
  await context.close()
}

test.describe("a page rendered on an earlier day", () => {
  test.setTimeout(420_000)

  for (const width of [390, 1440]) {
    test(`with the browser on the next day, at ${width}`, async ({ browser }) => {
      const day = addDays(today, 1)
      for (const path of [...STATIC_PAGES, "/deals"]) await expectHolds(browser, path, day, width)
    })

    test(`with the browser on the day the tour's first date leaves, at ${width}`, async ({ browser }) => {
      const tour = await toursApi.bySlug(TOUR)
      const first = (await departuresApi.forTour(tour?.id as string)).find((departure) => departure.seatsLeft > 0)
      const day = first?.startDate as string
      expect(diffDays(today, day), "this test means nothing unless the date is still ahead").toBeGreaterThan(0)
      for (const path of STATIC_PAGES) await expectHolds(browser, path, day, width)
    })
  }

  test("a tour page offers exactly what the book has open on the browser's day", async ({ browser }) => {
    const tour = await toursApi.bySlug(TOUR)
    const first = (await departuresApi.forTour(tour?.id as string)).find((departure) => departure.seatsLeft > 0)
    const day = first?.startDate as string
    process.env.NEXT_PUBLIC_DEMO_TODAY = day
    const open = (await departuresApi.forTour(tour?.id as string)).filter((departure) => departure.seatsLeft > 0).map((departure) => departure.id)
    delete process.env.NEXT_PUBLIC_DEMO_TODAY
    const { context, page } = await visitOn(browser, `/tours/${TOUR}`, day, 1440)
    await expect.poll(() => page.evaluate(() => [...document.querySelectorAll("[data-select]")].map((node) => node.getAttribute("data-select") as string)), { timeout: 30_000 }).not.toContain(first?.id)
    const shown = await page.evaluate(() => [...document.querySelectorAll("[data-select]")].map((node) => node.getAttribute("data-select") as string))
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.filter((id) => !open.includes(id))).toEqual([])
    await context.close()
  })
})

test("a kind with nothing in it today says so and shows every deal, never an empty page", async ({ browser }) => {
  // A day the book has no departure on sale within a week: found in docs/PROGRESS.md, P4c.
  const { context, page } = await visitOn(browser, "/deals?kind=flash", "2027-10-05", 1440)
  await expect(page.locator("[data-deal-banner='flash'] [data-deal-rule]")).toContainText("Nothing in Flash")
  await expect(page.locator("[data-deal-tour]").first()).toBeVisible()
  await expect(page.locator("[data-deal-count]")).toHaveAttribute("data-deal-count", "0")
  await context.close()
})

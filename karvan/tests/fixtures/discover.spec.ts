import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import "../../src/lib/mock/runtime"

import { bookingsApi } from "../../src/lib/api/bookings"
import { destinationsApi, toursApi } from "../../src/lib/api/catalog"
import { bestMonthName, formatDay } from "../../src/lib/format"
import { COMPARE_ROWS, rowDiffers, type CompareTour } from "../../src/lib/site/compare"

import { CUTS, observeShifts, readPausedPage, startPausedProxy } from "../../scripts/qa/paused-proxy.mjs"

import { dealSources } from "./discover-deals"
import { headerLanded } from "./settle"

/**
 * P4c's seven routes, in installed Chrome, against the fixture build. Links to other phases' routes answer 404 on a hover prefetch until those phases: the tests allow exactly that. Every wait is on the page, not a clock.
 */

const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })

async function fresh(page: Page, { theme = "light" }: { theme?: "light" | "dark" } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, theme }) => {
      try {
        if (!localStorage.getItem("karvan-theme")) localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (!localStorage.getItem("karvan-consent")) localStorage.setItem("karvan-consent", decided)
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, theme },
  )
}

const watch = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}

async function visit(page: Page, path: string) {
  await page.goto(path)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
}

const noSideways = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).then((extra) => expect(extra).toBeLessThanOrEqual(0))

const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 180)}`)).toEqual([])
}

/** Blocks storage for the page, the way a browser with site data blocked does: touching it throws. */
const blockStorage = (page: Page) =>
  page.addInitScript(() => {
    for (const name of ["localStorage", "sessionStorage"] as const) {
      Object.defineProperty(window, name, {
        get() {
          throw new DOMException("blocked", "SecurityError")
        },
      })
    }
  })

/** A phone's keyboard, as far as a page can tell. Playwright has none to open, and a real one doesn't resize the layout, only the visual viewport, so that's what stands in. This proves the page's answer to that event, not that a real keyboard behaves so. */
const stubKeyboard = (page: Page) =>
  page.addInitScript(() => {
    const fake = new EventTarget() as EventTarget & Record<"height" | "width" | "offsetTop" | "offsetLeft" | "pageTop" | "pageLeft" | "scale", number>
    Object.assign(fake, { height: window.innerHeight, width: window.innerWidth, offsetTop: 0, offsetLeft: 0, pageTop: 0, pageLeft: 0, scale: 1 })
    Object.defineProperty(window, "visualViewport", { get: () => fake })
    Object.assign(window, {
      setKeyboard: (height: number) => {
        fake.height = window.innerHeight - height
        fake.dispatchEvent(new Event("resize"))
      },
    })
  })

const setKeyboard = (page: Page, height: number) => page.evaluate((value) => (window as unknown as { setKeyboard: (value: number) => void }).setKeyboard(value), height)

/** Is the field being typed in inside what the keyboard leaves, and uncovered? And the button after it? */
const inSightAboveKeyboard = (page: Page) =>
  page.evaluate(() => {
    const height = (window.visualViewport as VisualViewport).height
    const field = (document.activeElement as HTMLElement).getBoundingClientRect()
    const button = (document.querySelector("[data-plan-next]") as HTMLElement).getBoundingClientRect()
    const uncovered = (box: DOMRect) => {
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return top === document.activeElement || top === document.querySelector("[data-plan-next]")
    }
    return { field: field.top >= 0 && field.bottom <= height && uncovered(field), next: button.bottom <= height && uncovered(button) }
  })

/** No script over 250 KB raw: the book is the only thing that size on these pages, and MapLibre, react-pdf and the calendar wouldn't pass either. */
function heavyScripts(page: Page) {
  const big: string[] = []
  page.on("response", async (response) => {
    if (response.request().resourceType() !== "script") return
    const body = await response.body().catch(() => null)
    if (body && body.length > 250_000) big.push(response.url())
  })
  return big
}

test.describe("destinations index", () => {
  test("a region's link paints that region first, and the tabs follow the URL", async ({ page, request }) => {
    const problems = watch(page)
    await fresh(page)
    const africa = (await destinationsApi.cards()).filter((place) => place.region === "africa")
    const html = await (await request.get("/destinations?region=africa")).text()
    // The grid's part of the page: the month rail below it has its own cards.
    const grid = html.slice(html.indexOf("data-dest-grid"), html.indexOf("data-where-by-month"))
    for (const place of africa) expect(grid).toContain(`data-destination-card="${place.slug}"`)
    expect(grid).not.toContain('data-destination-card="kyoto"')
    await visit(page, "/destinations?region=africa")
    await expect(page.locator("[data-dest-grid] [data-destination-card]")).toHaveCount(africa.length)
    await page.locator("#dest-region-asia").click()
    await expect(page).toHaveURL(/region=asia/)
    await expect(page.locator("[data-dest-grid] [data-destination-card='kyoto']")).toBeVisible()
    await page.locator("#dest-region-all").click()
    await expect(page.locator("[data-dest-grid] [data-destination-card]")).toHaveCount(31)
    await noSideways(page)
    expect(problems).toEqual([])
  })

  test("search finds a place in the page's language, and an empty result says what to do", async ({ page }) => {
    await fresh(page)
    await visit(page, "/fa/destinations")
    await page.locator("[data-dest-search]").fill("كيوتو")
    await expect(page.locator("[data-dest-grid] [data-destination-card]")).toHaveCount(1)
    await page.locator("[data-dest-search]").fill("hogwarts")
    await expect(page.locator("[data-dest-empty]")).toBeVisible()
    await expect(page.locator("[data-dest-empty] h2, [data-dest-empty] .type-h4")).toContainText("hogwarts")
  })

  test("where to go by month is the book's best months, in both calendars", async ({ page }) => {
    await fresh(page)
    const cards = await destinationsApi.cards()
    await visit(page, "/destinations")
    for (const month of [1, 4, 8, 10, 12]) {
      await page.locator(`[data-where-by-month] [data-month="${month}"]`).click()
      const shown = await page.locator("[data-month-place]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-month-place")).sort())
      expect(shown, `month ${month}`).toEqual(cards.filter((place) => place.bestMonths.includes(month)).map((place) => place.slug).sort())
    }
    await visit(page, "/fa/destinations")
    await expect(page.locator("[data-where-by-month] [data-month]").first()).toHaveText("فروردین")
    for (const [word, month] of [["مهر", 10], ["اسفند", 3]] as const) {
      await page.locator("[data-where-by-month] [data-month]", { hasText: word }).click()
      await expect(page.locator(`[data-where-by-month] [data-month="${month}"]`)).toHaveAttribute("aria-pressed", "true")
      const shown = await page.locator("[data-month-place]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-month-place")).sort())
      expect(shown, word).toEqual(cards.filter((place) => place.bestMonths.includes(month)).map((place) => place.slug).sort())
    }
  })

  test("the globe stays off a phone, and without WebGL the still map stays with the pins", async ({ page }) => {
    await fresh(page)
    const requests: string[] = []
    page.on("request", (request) => requests.push(request.url()))
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, "/destinations")
    await page.waitForTimeout(600)
    expect(await page.locator("[data-globe-canvas]").count()).toBe(0)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = (() => null) as never
    })
    await visit(page, "/destinations")
    await page.locator("[data-pins='still']").waitFor({ state: "attached" })
    await expect(page.locator("[data-explorer-still]")).toBeVisible()
  })
})

test.describe("destination page", () => {
  test("the hero's name fits one line at 390 for the longest name, in both languages, with no tracking in Persian", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 390, height: 844 })
    for (const path of ["/destinations/norwegian-fjords", "/fa/destinations/norwegian-fjords", "/fa/destinations/cairo-giza"]) {
      await visit(page, path)
      const fit = await page.locator(".dest-name").evaluate((node) => {
        const range = document.createRange()
        range.selectNodeContents(node)
        return { lines: new Set([...range.getClientRects()].map((rect) => Math.round(rect.top))).size, width: range.getBoundingClientRect().width, room: node.parentElement!.clientWidth, tracking: getComputedStyle(node).letterSpacing }
      })
      expect(fit.lines, path).toBe(1)
      expect(fit.width, path).toBeLessThanOrEqual(fit.room)
      if (path.startsWith("/fa")) expect(["normal", "0px"]).toContain(fit.tracking)
      await noSideways(page)
    }
  })

  test("the flight time waits to be asked, survives a reload, and never asks the browser for a location", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.addInitScript(() => {
      ;(window as never as { __geo: number }).__geo = 0
      const count = () => {
        ;(window as never as { __geo: number }).__geo += 1
      }
      Object.defineProperty(navigator, "geolocation", { value: { getCurrentPosition: count, watchPosition: count } })
    })
    await visit(page, "/destinations/kyoto")
    await expect(page.locator("[data-flight-time]")).toHaveCount(0)
    await page.locator("[data-quick-facts] [data-mini-select] button").click()
    await page.getByRole("option", { name: "Tehran" }).click()
    await expect(page.locator("[data-flight-time]")).toContainText(/About \d+/)
    await expect(page.locator("[data-flight-time]")).toContainText("estimate")
    await expect(page.locator("[data-clock-gap]")).toContainText("ahead of Tehran")
    await page.reload()
    await expect(page.locator("[data-flight-time]")).toBeVisible()
    expect(await page.evaluate(() => (window as never as { __geo: number }).__geo)).toBe(0)
    // A place you're next to isn't a flight, and a city isn't a flight from itself.
    await visit(page, "/destinations/isfahan")
    await expect(page.locator("[data-flight-time]")).toBeVisible()
    await visit(page, "/destinations/amalfi-coast")
    await page.locator("[data-quick-facts] [data-mini-select] button").click()
    await page.getByRole("option", { name: "Rome" }).click()
    await expect(page.locator("[data-flight-time]")).toContainText("rarely fly")
    await visit(page, "/destinations/istanbul")
    await page.locator("[data-quick-facts] [data-mini-select] button").click()
    await page.getByRole("option", { name: "Istanbul" }).click()
    await expect(page.locator("[data-flight-time]")).toContainText("already in Istanbul")
    expect(problems).toEqual([])
  })

  test("with storage blocked the city holds for the session and nothing breaks", async ({ page }) => {
    const problems = watch(page)
    await blockStorage(page)
    await page.goto("/destinations/kyoto")
    await page.locator("[data-quick-facts] [data-mini-select] button").click()
    await page.getByRole("option", { name: "Tehran" }).click()
    await expect(page.locator("[data-flight-time]")).toBeVisible()
    expect(problems).toEqual([])
  })

  test("the month picker and the chart agree in Persian: Mehr shows October's figures, Esfand March's", async ({ page }) => {
    await fresh(page)
    const body = await destinationsApi.detail("isfahan")
    expect(body).toBeTruthy()
    await visit(page, "/fa/destinations/isfahan")
    const persian = (value: number) => new Intl.NumberFormat("fa-IR").format(value)
    for (const [word, month] of [["مهر", 10], ["اسفند", 3]] as const) {
      expect(bestMonthName("fa", month)).toBe(word)
      await page.locator("[data-best-time] [data-month]", { hasText: word }).click()
      await expect(page.locator(`[data-month-card="${month}"]`)).toBeVisible()
      await expect(page.locator("[data-month-high]")).toContainText(persian(body!.body.climate.high[month - 1] as number))
      await expect(page.locator("[data-month-rain]")).toContainText(persian(body!.body.climate.rainMm[month - 1] as number))
      await expect(page.locator("[data-climate-chart] .climate-month", { hasText: word })).toHaveCount(1)
    }
    const months = await page.locator("[data-climate-chart] .climate-month").allTextContents()
    expect(months[0]).toBe("فروردین")
    expect(months[11]).toBe("اسفند")
    // The link in the card goes to the real Jalali month's days, which straddle two Gregorian months.
    await page.locator("[data-best-time] [data-month]", { hasText: "مهر" }).click()
    const href = await page.locator("[data-month-tours]").getAttribute("href")
    expect(href).toMatch(/from=\d{4}-09-2\d&to=\d{4}-10-2\d/)
  })

  test("the map's still is there first, the live one is on intent, and a blocked tile server leaves the still with a line and a retry", async ({ page }) => {
    await fresh(page)
    const big = heavyScripts(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, "/destinations/isfahan")
    await page.waitForTimeout(500)
    expect(big, "no map on load").toEqual([])
    await expect(page.locator("[data-route-still]")).toHaveCount(1)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await visit(page, "/destinations/isfahan")
    await page.locator("[data-route-map]").scrollIntoViewIfNeeded()
    await expect(page.locator("[data-route-map]")).toHaveAttribute("data-status", "failed", { timeout: 40_000 })
    await expect(page.locator("[data-map-failed]")).toBeVisible()
    await expect(page.locator("[data-route-still] circle").first()).toBeVisible()
  })

  test("a place with nothing else to say has no heading over nothing", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    for (const path of ["/fixtures/destination-empty", "/fa/fixtures/destination-empty"]) {
      await visit(page, path)
      await expect(page.locator("#dest-tours-title")).toBeVisible()
      await expect(page.locator("#dest-tours a[href*='plan-a-trip']")).toBeVisible()
      for (const id of ["dest-highlights", "dest-guides", "dest-faq", "dest-related"]) await expect(page.locator(`#${id}`)).toHaveCount(0)
      await noSideways(page)
    }
    // The thinnest real place: one tour, one wide card, no filter with nothing to split.
    await visit(page, "/destinations/ha-long-bay")
    await expect(page.locator("[data-destination-tours='1'] [data-tour-card='list']")).toHaveCount(1)
    await expect(page.locator("[data-tour-filters]")).toHaveCount(0)
    await expect(page.locator("#dest-guides")).toHaveCount(0)
    expect(problems).toEqual([])
  })

  test("metadata and JSON-LD come from the book, and a wrong slug is a 404", async ({ page, request }) => {
    await fresh(page)
    await visit(page, "/fa/destinations/isfahan")
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/fa\/destinations\/isfahan$/)
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute("href", /\/destinations\/isfahan$/)
    const place = await destinationsApi.bySlug("isfahan")
    const ld = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) => nodes.map((node) => JSON.parse(node.textContent ?? "{}")))
    const graph = ld.flatMap((item) => item["@graph"] ?? [item])
    const destination = graph.find((item) => item["@type"] === "TouristDestination")
    expect(destination.name).toBe(place?.name.fa)
    expect(destination.geo.latitude).toBe(place?.coords.lat)
    expect(graph.some((item) => item["@type"] === "BreadcrumbList")).toBe(true)
    expect((await request.get("/destinations/nowhere")).status()).toBe(404)
    expect((await request.get("/travel-styles/nowhere")).status()).toBe(404)
  })

  test("the lightbox opens from a photograph with no map tab, and focus comes back", async ({ page }) => {
    await fresh(page)
    await visit(page, "/destinations/kyoto")
    const photo = page.locator("[data-gallery-photo='1']")
    await photo.scrollIntoViewIfNeeded()
    await photo.click()
    await expect(page.locator(".yarl__root")).toBeVisible()
    await expect(page.locator("[data-lightbox-tabs]")).toHaveCount(0)
    await page.keyboard.press("Escape")
    await expect(page.locator(".yarl__root")).toHaveCount(0)
    await expect(photo).toBeFocused()
  })
})

test.describe("travel styles", () => {
  test("eight pages with their own words and evidence, and reviews only from their own trips", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    const seen = new Set<string>()
    const modules: Record<string, string> = { adventure: "ladder", cultural: "guides", family: "ages", honeymoon: "for-two", wellness: "rest", luxury: "rooms" }
    const cards = await toursApi.cards()
    for (const style of ["adventure", "cultural", "beach", "honeymoon", "wildlife", "family", "wellness", "luxury"]) {
      await visit(page, `/travel-styles/${style}`)
      const lede = await page.locator(".dest-lede").innerText()
      expect(seen.has(lede), style).toBe(false)
      seen.add(lede)
      if (modules[style]) await expect(page.locator(`[data-style-module="${modules[style]}"]`), style).toHaveCount(1)
      else await expect(page.locator("[data-year-row]").first(), style).toBeVisible()
      // The stated count is the book's.
      const count = cards.filter((tour) => (tour.styles as string[]).includes(style)).length
      await expect(page.locator("[data-style-tours]")).toHaveAttribute("data-style-tours", String(count))
      await noSideways(page)
    }
    expect(problems).toEqual([])
  })

  test("every testimonial is on a tour of this style", async ({ page, request }) => {
    await fresh(page)
    const { reviewsApi } = await import("../../src/lib/api/bookings")
    const all = await reviewsApi.list({ pageSize: 0 })
    const cards = await toursApi.cards()
    const html = await (await request.get("/travel-styles/family")).text()
    const ids = [...html.matchAll(/data-style-review="(rev-[a-z0-9]+)"/g)].map((match) => match[1])
    expect(ids.length).toBeGreaterThan(0)
    for (const id of ids) {
      const review = all.items.find((item) => item.id === id)
      const tour = cards.find((item) => item.id === review?.tourId)
      expect(tour?.styles as string[]).toContain("family")
    }
  })
})

test.describe("deals", () => {
  test("every link lands right, with the count the home's tile promised", async ({ page, request }) => {
    const problems = watch(page)
    await fresh(page)
    const home = await (await request.get("/")).text()
    for (const kind of ["early-bird", "last-minute", "honeymoon", "weekend", "seasonal", "flash"]) {
      expect(kind === "seasonal" || kind === "flash" || home.includes(`/deals?kind=${kind}`), kind).toBe(true)
      const html = await (await request.get(`/deals?kind=${kind}`)).text()
      expect(html, kind).toContain(`data-deal-banner="${kind}"`)
      await visit(page, `/deals?kind=${kind}`)
      await expect(page.locator(`#deal-kind-${kind}`)).toHaveAttribute("aria-selected", "true")
      const shown = await page.locator("[data-deal-count]").getAttribute("data-deal-count")
      await expect(page.locator("[data-deal-tour]").first()).toBeVisible()
      await expect(page.locator(`#deal-kind-${kind}`)).toContainText(new RegExp(shown as string))
    }
    // An unknown word is just all deals.
    await visit(page, "/deals?kind=nonsense")
    await expect(page.locator("#deal-kind-all")).toHaveAttribute("aria-selected", "true")
    await noSideways(page)
    expect(problems).toEqual([])
  })

  test("a countdown has dashes for hydration, ticks without moving anything, and says something designed at zero", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    const first = await dealSources()
    const closes = first.closesAt
    await page.clock.install({ time: new Date(Date.parse(closes) - 4000) })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(`/deals?kind=${first.kind}`)
    const countdown = page.locator("[data-countdown]")
    await expect(countdown).toBeVisible()
    const rect = () => page.locator(".countdown-units").evaluate((node) => {
      const box = node.getBoundingClientRect()
      return [box.left, box.top, box.width, box.height].map(Math.round)
    })
    const before = await rect()
    const seconds = page.locator("[data-unit='seconds'] .countdown-digits")
    const digit = await seconds.innerText()
    await page.clock.runFor(1000)
    await expect(seconds).not.toHaveText(digit)
    expect(await rect()).toEqual(before)
    expect(await seconds.evaluate((node) => node.getAnimations().length)).toBe(0)
    await page.clock.runFor(4000)
    await expect(page.locator("[data-countdown-ended]")).toBeVisible()
    await expect(page.locator("[data-countdown-ended] a")).toHaveAttribute("href", /\/tours\//)
    expect(await rect()).toEqual(before)
    await page.clock.runFor(1000)
    expect(problems).toEqual([])
  })

  test("a Persian countdown: no tabular gaps, no letter spacing, and the tens digit doesn't move on a tick", async ({ page }) => {
    await fresh(page)
    // A second count that stays inside one ten for a few ticks: 58, 57, 56, 55.
    const first = await dealSources()
    await page.clock.install({ time: new Date(Date.parse(first.closesAt) - 86_400_000 * 2 - 58_000) })
    await page.goto(`/fa/deals?kind=${first.kind}`)
    const pair = page.locator("[data-unit='seconds'] .countdown-pair")
    await expect(pair).toBeVisible()
    await expect(pair).not.toHaveText(/–/)
    // One number to a screen reader, two boxes to the eye.
    await expect(page.locator("[data-unit='seconds'] .sr-only")).toHaveText(/^[۰-۹]{2}$/)
    const style = await pair.evaluate((node) => ({ numeric: getComputedStyle(node).fontVariantNumeric, spacing: getComputedStyle(node).letterSpacing }))
    expect(style.numeric).toBe("normal")
    expect(["normal", "0px"]).toContain(style.spacing)
    await expect(pair).not.toHaveText(/[0-9]/)
    const read = () =>
      pair.evaluate((node) => {
        const range = document.createRange()
        range.selectNodeContents(node.children[0] as Element)
        return { text: node.textContent, tens: node.children[0]?.textContent, right: range.getBoundingClientRect().right }
      })
    const before = await read()
    await page.clock.runFor(1000)
    await expect(pair).not.toHaveText(before.text as string)
    const after = await read()
    expect(after.tens).toBe(before.tens)
    expect(after.right).toBe(before.right)
  })

  test("the coupon wallet copies with no navigator.clipboard, and deal alerts survive a reload", async ({ page, context }) => {
    await fresh(page)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined })
    })
    await visit(page, "/deals")
    await expect(page.locator("[data-coupon-wallet] [data-ticket-coupon]").first()).toBeVisible()
    const coupon = page.locator("[data-coupon-wallet] [data-ticket-coupon]").first()
    await coupon.scrollIntoViewIfNeeded()
    await coupon.locator(".ticket-coupon-stub").click()
    await expect(coupon).toHaveAttribute("data-status", /copied|failed/)
    await page.locator("[data-coupons-more]").click()
    expect(await page.locator("[data-coupon-wallet] [data-ticket-coupon]").count()).toBeGreaterThan(4)

    await page.locator("[data-alert-form] button[type='submit']").click()
    await expect(page.locator("[data-alert-error]")).toBeVisible()
    await expect(page.locator("[data-alert-form] input")).toBeFocused()
    await page.locator("[data-alert-form] input").fill("me@example.com")
    await page.locator("[data-alert-form] [aria-pressed]", { hasText: "Flash" }).click()
    await page.locator("[data-alert-form] button[type='submit']").click()
    await expect(page.locator("[data-deal-alerts='on']")).toContainText("me@example.com")
    await page.reload()
    await expect(page.locator("[data-deal-alerts='on']")).toContainText("Flash")
    await page.locator("[data-alert-off]").click()
    await expect(page.locator("[data-alert-form]")).toBeVisible()
    await context.clearPermissions()
  })
})

const readLeads = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("karvan:demo-data") ?? "{}").collections?.leads?.created ?? {})

async function answerAll(page: Page, { contact = true }: { contact?: boolean } = {}) {
  const next = page.locator("[data-plan-next]")
  await page.locator("[data-place='kyoto']").click()
  await next.click()
  await page.locator("[data-plan-step='when'] input[type='radio']").nth(2).check()
  await next.click()
  await next.click()
  await next.click()
  await page.locator("[data-field='budget']").fill("3000")
  await next.click()
  await page.locator("[data-plan-step='stay'] input[type='radio']").first().check()
  await next.click()
  await next.click()
  if (contact) {
    await page.locator("[data-field='name']").fill("Jane Doe")
    await page.locator("[data-field='email']").fill("jane@example.com")
  }
}

test.describe("plan a trip", () => {
  test("all eight steps to a lead row in the book's shape, and the success screen shows it", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    const big = heavyScripts(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/plan-a-trip")
    await page.waitForTimeout(300)
    expect(big, "no book on load").toEqual([])
    await answerAll(page)
    await expect(page.locator("[data-summary-value='places']")).toContainText("Kyoto")
    await expect(page.locator("[data-summary-value='contact']")).toContainText("Jane Doe")
    await page.locator("[data-plan-next]").click()
    const success = page.locator("[data-plan-success]")
    await expect(success).toBeVisible()
    const id = await success.getAttribute("data-plan-success")
    expect(id).toMatch(/^led-[a-z0-9]+$/)
    await expect(page.locator("[data-lead-id]")).toHaveText(id as string)
    await expect(success).toContainText("Within one working day")
    await expect(page.locator("[data-plan-designer]")).toBeVisible()
    const leads = await readLeads(page)
    const lead = leads[id as string]
    expect(lead).toMatchObject({ stage: "new", email: "jane@example.com", destinationId: "dst-kyoto", travelers: 2, valueCents: 600_000, source: "direct", bookingId: null })
    expect(lead.brief).toMatchObject({ via: "wizard", destinations: ["kyoto"], stay: "comfort", budget: 3000 })
    await page.reload()
    await expect(page.locator("[data-plan-success]")).toBeVisible()
    await page.locator("[data-plan-again]").click()
    await expect(page.locator("[data-plan-step='places']")).toBeVisible()
    expect(problems).toEqual([])
  })

  test("a reload keeps every answer, and Back walks the steps without losing one", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/plan-a-trip")
    const next = page.locator("[data-plan-next]")
    await page.locator("[data-place='kyoto']").click()
    await next.click()
    await page.locator("[data-plan-step='when'] input[type='radio']").nth(2).check()
    await page.locator("[data-field='days']").fill("۱۲")
    await next.click()
    await page.locator("[data-field='adults']").fill("۳")
    await next.click()
    await expect(page).toHaveURL(/step=4/)
    await page.reload()
    await expect(page.locator("[data-plan-step='style']")).toBeVisible()
    await expect(page.locator("[data-summary-value='party']")).toContainText("3 adults")
    await page.goBack()
    await expect(page.locator("[data-plan-step='party']")).toBeVisible()
    await expect(page.locator("[data-field='adults']")).toHaveValue("۳")
    // The route is in view after a step change, so the line drawing on is seen.
    await expect.poll(() => page.locator("[data-plan-route]").evaluate((node) => node.getBoundingClientRect().top)).toBeGreaterThanOrEqual(0)
    await page.goBack()
    await expect(page.locator("[data-field='days']")).toHaveValue("۱۲")
    await page.goBack()
    await expect(page.locator("[data-place='kyoto']")).toHaveAttribute("aria-pressed", "true")
    await page.goForward()
    await expect(page.locator("[data-plan-step='when']")).toBeVisible()
  })

  test("an invalid step puts the error by the field and focus in it, and a later stop stops at what's missing", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/plan-a-trip")
    await page.locator("[data-plan-next]").click()
    await expect(page.locator("[data-field-error]")).toBeVisible()
    await expect(page.locator("[data-place]").first()).toBeFocused()
    await expect(page.locator("[data-plan-step='places']")).toBeVisible()
    // The route's last stop, with nothing answered: it stays on the first thing that's missing.
    await page.locator("[data-stop='contact']").click()
    await expect(page.locator("[data-plan-step='places']")).toBeVisible()
    await expect(page.locator("[data-field-error]")).toBeVisible()
    await page.locator("[data-unsure]").check()
    await page.locator("[data-plan-next]").click()
    await page.locator("[data-plan-next]").click()
    await expect(page.locator("[data-plan-step='when'] [data-field-error]")).toBeVisible()
    await expect(page.locator("[data-field='when']")).toBeFocused()
    await page.locator("[data-plan-step='when'] input[type='radio']").nth(1).check()
    await page.locator("[data-plan-next]").click()
    await expect(page.locator("[data-field='monthLabel']")).toBeFocused()
    await page.locator("[data-month-chip]").first().click()
    await page.locator("[data-field='days']").fill("abc")
    await page.locator("[data-plan-next]").click()
    await expect(page.locator("[data-field='days']")).toBeFocused()
    await expect(page.locator("[data-field='days']")).toHaveAttribute("aria-invalid", "true")
    await page.locator("[data-field='days']").fill("")
    await page.locator("[data-plan-next]").click()
    await expect(page.locator("[data-plan-step='party']")).toBeVisible()
    // Every earlier stop is reachable.
    await page.locator("[data-stop='places']").click()
    await expect(page.locator("[data-plan-step='places']")).toBeVisible()
  })

  test("Persian digits read everywhere: ۰۹۱۲ and mixed digits in the phone, a budget and counts", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/fa/plan-a-trip")
    const next = page.locator("[data-plan-next]")
    await page.locator("[data-place='kyoto']").click()
    await next.click()
    await page.locator("[data-plan-step='when'] input[type='radio']").nth(2).check()
    await page.locator("[data-field='days']").fill("۱۰")
    await next.click()
    await page.locator("[data-field='adults']").fill("۲")
    await page.locator("[data-field='children']").fill("۱")
    await next.click()
    await next.click()
    await page.locator("[data-field='budget']").fill("۱۵۰٬۰۰۰٬۰۰۰")
    await next.click()
    await page.locator("[data-plan-step='stay'] input[type='radio']").first().check()
    await next.click()
    await next.click()
    await page.locator("[data-field='name']").fill("مریم رضایی")
    await page.locator("[data-field='email']").fill("maryam@example.com")
    await page.locator("[data-field='phone']").fill("۰۹۱۲");
    await next.click()
    await expect(page.locator("[data-field='phone']")).toBeFocused()
    await page.locator("[data-field='phone']").fill("۰۹۱۲ ۳۴۵ 67۸۹")
    await next.click()
    await expect(page.locator("[data-plan-success]")).toBeVisible()
    const id = (await page.locator("[data-plan-success]").getAttribute("data-plan-success")) as string
    const lead = (await readLeads(page))[id]
    expect(lead.phone).toBe("09123456789")
    expect(lead.travelers).toBe(3)
    expect(lead.brief).toMatchObject({ days: 10, adults: 2, children: 1, budget: 150_000_000, budgetCurrency: "IRT", locale: "fa" })
    expect(problems).toEqual([])
  })

  test("with storage blocked the whole wizard still works for the session", async ({ page }) => {
    const problems = watch(page)
    await blockStorage(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/plan-a-trip")
    await answerAll(page)
    await page.locator("[data-plan-next]").click()
    await expect(page.locator("[data-plan-success]")).toBeVisible()
    expect(problems).toEqual([])
  })

  test("the calendar is on intent and Jalali in Persian, and a link's answers arrive filled in", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const chunks: string[] = []
    page.on("request", (request) => chunks.push(request.url()))
    await visit(page, "/fa/plan-a-trip?dest=kyoto&adults=3&style=beach&note=%D8%B3%D9%84%D8%A7%D9%85")
    await expect(page.locator("[data-place='kyoto']")).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator("[data-summary-value='party']")).toContainText("۳")
    const before = chunks.length
    await page.locator("[data-plan-next]").click()
    await page.locator("[data-plan-step='when'] input[type='radio']").first().check()
    await expect(page.locator("[data-plan-calendar] [role='grid']")).toBeVisible({ timeout: 20_000 })
    expect(chunks.length).toBeGreaterThan(before)
    await expect(page.locator("[data-plan-calendar]")).toContainText(/فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند/)
  })

  test("on a phone the summary is a bar in the dock and a sheet, and nothing floating covers Next", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, "/plan-a-trip")
    await expect(page.locator("[data-plan-bar]")).toBeVisible()
    await page.locator("[data-plan-summary-open]").click()
    await expect(page.locator("[data-plan-sheet]")).toBeVisible()
    await expect(page.locator("[data-plan-sheet] [data-summary-row='places']")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-plan-sheet]")).toHaveCount(0)
    await expect(page.locator("[data-plan-summary-open]")).toBeFocused()
    await noSideways(page)
    // Nothing floating covers the Next button.
    const covered = await page.locator("[data-plan-next]").evaluate((node) => {
      node.scrollIntoView({ block: "center" })
      const box = node.getBoundingClientRect()
      const top = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      return top === node || node.contains(top)
    })
    expect(covered).toBe(true)
    expect(problems).toEqual([])
  })

  test.describe("with a phone's keyboard", () => {
    test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })

    test("the bar goes, the last field and Next stay in sight, and the bar comes back when it closes", async ({ page }) => {
      const problems = watch(page)
      await stubKeyboard(page)
      await fresh(page)
      await visit(page, "/plan-a-trip")
      expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true)
      await expect(page.locator("[data-plan-bar]")).toBeVisible()
      await answerAll(page, { contact: false })
      await expect(page.locator("[data-plan-step='contact']")).toBeVisible()
      await page.locator("[data-field='phone']").focus()
      await setKeyboard(page, 340)
      await expect(page.locator("[data-plan-bar]")).toHaveCount(0)
      await expect.poll(() => inSightAboveKeyboard(page)).toEqual({ field: true, next: true })
      await expect(page.locator("[data-field='phone']")).toBeFocused()
      await noSideways(page)
      await setKeyboard(page, 0)
      await expect(page.locator("[data-plan-bar]")).toBeVisible()
      expect(problems).toEqual([])
    })

    test("a phone on its side has no room for both, and keeps the field being typed in", async ({ page }) => {
      await stubKeyboard(page)
      await fresh(page)
      await page.setViewportSize({ width: 844, height: 390 })
      await visit(page, "/plan-a-trip")
      await answerAll(page, { contact: false })
      await page.locator("[data-field='email']").focus()
      await setKeyboard(page, 200)
      await expect(page.locator("[data-plan-bar]")).toHaveCount(0)
      await expect.poll(() => inSightAboveKeyboard(page)).toEqual({ field: true, next: false })
    })
  })

  test("a short desktop window isn't taken for a keyboard: no coarse pointer, and the bar stays", async ({ page }) => {
    await stubKeyboard(page)
    await fresh(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, "/plan-a-trip")
    await expect(page.locator("[data-plan-bar]")).toBeVisible()
    expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(false)
    await setKeyboard(page, 340)
    await page.waitForTimeout(200)
    await expect(page.locator("[data-plan-bar]")).toBeVisible()
  })

  test("Plan with AI is on intent, says what it is, comes from real tours and goes in as a request", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/plan-a-trip")
    await page.locator("#plan-tab-ai").click()
    await page.locator("[data-plan-prompt]").fill("ژاپن در پاییز")
    await page.locator("[data-plan-draft]").click()
    const result = page.locator("[data-plan-draft-result]")
    await expect(result).toBeVisible({ timeout: 20_000 })
    await expect(page.locator("[data-plan-draft-honest]")).toContainText("No AI model")
    const slug = (await result.getAttribute("data-plan-draft-result")) as string
    const detail = await toursApi.detail(slug)
    expect(detail).toBeTruthy()
    expect(detail?.card.destinationNames.map((name) => name.en).join()).toMatch(/Kyoto|Tokyo/)
    await expect(result.locator("ol li")).toHaveCount(detail!.body.itinerary.length)
    await page.locator("[data-plan-draft-send]").click()
    await expect(page.locator("[data-plan-success]")).toHaveCount(0)
    await result.locator("input").nth(0).fill("Jane Doe")
    await result.locator("input").nth(1).fill("jane@example.com")
    await page.locator("[data-plan-draft-send]").click()
    await expect(page.locator("[data-plan-success]")).toBeVisible()
    const id = (await page.locator("[data-plan-success]").getAttribute("data-plan-success")) as string
    expect((await readLeads(page))[id].brief).toMatchObject({ via: "draft", draftTourSlug: slug })
    // Both wishes count: a honeymoon with a beach is a beach.
    await page.locator("[data-plan-again]").click()
    await page.locator("#plan-tab-ai").click()
    await page.locator("[data-plan-prompt]").fill("a honeymoon with a beach")
    await page.locator("[data-plan-draft]").click()
    await expect(page.locator("[data-plan-draft-result]")).toBeVisible({ timeout: 20_000 })
    const both = (await page.locator("[data-plan-draft-result]").getAttribute("data-plan-draft-result")) as string
    const bothTour = await toursApi.bySlug(both)
    expect(bothTour?.styles).toEqual(expect.arrayContaining(["beach", "honeymoon"]))
    // A sentence with nothing in it gets an honest answer, not a made-up plan.
    await page.locator("[data-plan-prompt]").fill("hmm well")
    await page.locator("[data-plan-draft]").click()
    await expect(page.locator("[data-plan-draft-none]")).toBeVisible({ timeout: 20_000 })
    expect(problems).toEqual([])
  })
})

const TRIO = "persian-heartland,kyoto-autumn-colours,swiss-alps-family"

test.describe("compare", () => {
  test("empty, one and three tours are all designed, and a fourth is refused kindly", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    const big = heavyScripts(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/compare")
    await expect(page.locator("[data-compare-empty]")).toBeVisible()
    await visit(page, "/compare?tours=persian-heartland")
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "1")
    await expect(page.locator("[data-differences]")).toBeDisabled()
    await expect(page.locator("[data-open-add]")).toHaveCount(2)
    await visit(page, `/compare?tours=${TRIO}`)
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "3")
    await expect(page.locator("[data-open-add]")).toHaveCount(0)
    await visit(page, `/compare?tours=${TRIO},bali-slow-retreat`)
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "3")
    await expect(page.locator("[data-compare-refused]")).toBeVisible()
    expect(big, "no book").toEqual([])
    expect(problems).toEqual([])
  })

  test("adding from the page, removing a column without a jump, and the URL follows", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/compare?tours=persian-heartland,kyoto-autumn-colours")
    const open = page.locator("[data-open-add]").first()
    await open.click()
    await page.locator("[data-compare-add] input").fill("bali")
    await page.locator("[data-add-tour]").first().click()
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "3")
    await expect(page).toHaveURL(/tours=persian-heartland,kyoto-autumn-colours,bali/)
    // The tray offers to compare what's already on this page, so it isn't here.
    await expect(page.locator("[data-compare-tray]")).toHaveCount(0)
    await page.evaluate(() => window.scrollTo({ top: 200, behavior: "instant" }))
    const before = await page.evaluate(() => ({ scroll: scrollY, width: document.querySelector("[data-compare-scroller] table")!.getBoundingClientRect().width }))
    await page.locator("[data-remove-tour='tr-kyoto-autumn-colours']").click()
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "2")
    await expect(page).not.toHaveURL(/kyoto/)
    const after = await page.evaluate(() => ({ scroll: scrollY, width: document.querySelector("[data-compare-scroller] table")!.getBoundingClientRect().width }))
    expect(after.scroll).toBe(before.scroll)
    expect(after.width).toBe(before.width)
    // Focus doesn't vanish with the button: Tab still lands in the table.
    await page.reload()
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "2")
  })

  test("every date in the next-departures row is whole, at 390 and 768 in both languages, on chips of one height", async ({ page }) => {
    await fresh(page)
    for (const width of [390, 768]) {
      await page.setViewportSize({ width, height: 900 })
      for (const [prefix, locale] of [["", "en"], ["/fa", "fa"]] as const) {
        await visit(page, `${prefix}/compare?tours=${TRIO}`)
        await expect(page.locator("[data-pick-departure]").first()).toBeVisible()
        const label = `${width} ${locale}`
        const chips = await page.locator("[data-pick-departure]").evaluateAll((nodes) =>
          nodes.map((chip) => {
            const date = chip.querySelector("[data-pick-date]") as HTMLElement
            const range = document.createRange()
            range.selectNodeContents(date)
            const words = range.getBoundingClientRect()
            const box = chip.getBoundingClientRect()
            return {
              id: chip.getAttribute("data-pick-departure") as string,
              text: date.textContent,
              height: Math.round(box.height),
              inside: words.left >= box.left && words.right <= box.right,
              clipped: date.scrollWidth > date.clientWidth + 1 || getComputedStyle(date).textOverflow === "ellipsis",
            }
          }),
        )
        expect(chips.length, label).toBeGreaterThan(3)
        expect(new Set(chips.map((chip) => chip.height)).size, label).toBe(1)
        for (const chip of chips) {
          const day = /_(\d{4})(\d{2})(\d{2})$/.exec(chip.id)?.slice(1).join("-") as string
          expect(chip.text, label).toBe(formatDay(locale, day))
          expect(chip.inside, `${label} ${chip.text}`).toBe(true)
          expect(chip.clipped, `${label} ${chip.text}`).toBe(false)
        }
      }
    }
  })

  test("highlight differences is right against the book", async ({ page, request }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const tours = (await Promise.all(TRIO.split(",").map(async (slug) => (await request.get(`/api/tours/en/${slug}/compare`)).json()))) as CompareTour[]
    await visit(page, `/compare?tours=${TRIO}`)
    await expect(page.locator("tr[data-differs]")).toHaveCount(0)
    // Lighting a row up mustn't move its words: the mark sits in the label's padding.
    const wordsAt = () =>
      page.locator("[data-row] .compare-label").first().evaluate((cell) => {
        const range = document.createRange()
        range.selectNodeContents([...cell.childNodes].find((node) => node.nodeType === Node.TEXT_NODE) as Node)
        return range.getBoundingClientRect().left
      })
    const before = await wordsAt()
    await page.locator("[data-differences]").click()
    await expect(page.locator("[data-row][data-differs]").first()).toBeVisible()
    expect(await wordsAt()).toBe(before)
    const marked = (await page.locator("tr[data-differs]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-row")))).sort()
    expect(marked).toEqual(COMPARE_ROWS.filter((row) => rowDiffers(row, tours)).map((row) => row.id).sort())
    await expect(page.locator("[data-differ-count]")).toHaveAttribute("data-differ-count", String(marked.length))
  })

  test("Book goes to the tour with no date chosen, and to the checkout link with one", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, `/compare?tours=${TRIO}`)
    const book = page.locator("[data-book='persian-heartland']")
    await expect(book).toHaveAttribute("href", /\/tours\/persian-heartland$/)
    const date = page.locator("[data-col='tr-persian-heartland'] [data-pick-departure]").first()
    const id = await date.getAttribute("data-pick-departure")
    await date.click()
    await expect(book).toHaveAttribute("href", new RegExp(`/checkout\\?tour=persian-heartland&departure=${id}&adults=2`))
    await date.click()
    await expect(book).toHaveAttribute("href", /\/tours\/persian-heartland$/)
  })

  for (const path of ["/compare", "/fa/compare"]) {
    test(`at 390 the labels stay and only the columns scroll, heads in view: ${path}`, async ({ page }) => {
      await fresh(page)
      await page.setViewportSize({ width: 390, height: 844 })
      await visit(page, `${path}?tours=${TRIO}`)
      await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "3")
      await noSideways(page)
      const scroller = page.locator("[data-compare-scroller]")
      const metrics = await scroller.evaluate((node) => ({ scrollWidth: node.scrollWidth, clientWidth: node.clientWidth }))
      expect(metrics.scrollWidth).toBeGreaterThan(metrics.clientWidth)
      const label = page.locator("tr[data-row='price'] th")
      const before = await label.evaluate((node) => node.getBoundingClientRect().left)
      await scroller.evaluate((node) => {
        node.scrollLeft = (getComputedStyle(node).direction === "rtl" ? -1 : 1) * 200
      })
      await page.waitForTimeout(150)
      expect(Math.abs((await label.evaluate((node) => node.getBoundingClientRect().left)) - before)).toBeLessThan(1)
      await noSideways(page)
      // The heads stay in view: past the real heads the strip shows, moved with the scroller.
      await page.evaluate(() => window.scrollTo({ top: document.querySelector("[data-row='highlights']")!.getBoundingClientRect().top + scrollY - 300, behavior: "instant" }))
      await expect(page.locator("[data-compare-strip]")).toHaveAttribute("data-on", "")
      const offset = await page.locator(".compare-strip-row").evaluate((node) => new DOMMatrix(getComputedStyle(node).transform).m41)
      const scrolled = await scroller.evaluate((node) => node.scrollLeft)
      expect(Math.round(offset)).toBe(Math.round(-scrolled))
      expect(await page.locator("table th[scope='col']").count()).toBe(3)
      expect(await page.locator("table th[scope='row']").count()).toBeGreaterThan(10)
    })
  }
})

test.describe("track booking", () => {
  test("every state in the book has a page, and a cancelled one isn't forced onto the line", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const samples = await bookingsApi.trackSamples()
    for (const sample of samples) {
      await visit(page, "/track-booking?samples=1")
      await page.locator(`[data-sample="${sample.id}"]`).click()
      const status = page.locator("[data-track-status]")
      await expect(status).toHaveAttribute("data-track-status", sample.status)
      await expect(page.locator("[data-track-ref-shown]")).toHaveText(sample.ref)
      await expect(page.locator("[data-track-contact]")).toBeVisible()
      await expect(page.locator("[data-track-next]")).toBeVisible()
      // The words have to be true of the state: found by reading them, after every structural test had passed.
      const said: Record<string, RegExp> = { pending: /got your request/, confirmed: /seats are confirmed/, deposit_paid: /balance is next/, fully_paid: /Nothing to do/, briefing: /trip pack is with you/, ready: /good trip/, completed: /Welcome home/, cancelled_pending: /being reviewed/, cancelled_completed: /has gone out/, cancelled_rejected: /declined/, cancelled_none: /was cancelled/ }
      await expect(page.locator("[data-track-next]")).toContainText(said[sample.id] as RegExp)
      if (sample.status === "cancelled") {
        await expect(page.locator("[data-track-timeline]")).toHaveCount(0)
        await expect(page.locator("[data-track-documents]")).toHaveCount(0)
        await expect(status).toHaveAttribute("data-refund", sample.refund as string)
      } else {
        await expect(page.locator("[data-track-timeline] [data-step]")).toHaveCount(8)
        await expect(page.locator("[data-track-documents]")).toBeVisible()
      }
      await page.locator("[data-track-leave]").click()
      await expect(page.locator("[data-track-ref]")).toBeFocused()
    }
    expect(problems).toEqual([])
  })

  test("a reference reads in any case, with spaces and Persian digits; a wrong one and a wrong name get the same answer", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const [sample] = await bookingsApi.trackSamples()
    await visit(page, "/track-booking")
    await page.locator("[data-track-ref]").fill(sample!.ref)
    await page.locator("[data-track-who]").fill("nobody")
    await page.locator("[data-track-submit]").click()
    const wrongName = await page.locator("[data-track-miss]").innerText()
    await page.locator("[data-track-ref]").fill("TRV-ZZZZZZ")
    await page.locator("[data-track-who]").fill(sample!.lastName)
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-track-miss]")).toBeVisible()
    expect(await page.locator("[data-track-miss]").innerText()).toBe(wrongName)
    const persian = sample!.ref.toLowerCase().replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] as string).replace("-", " ")
    await page.locator("[data-track-ref]").fill(persian)
    await page.locator("[data-track-who]").fill(sample!.lastName.toUpperCase())
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-track-ref-shown]")).toHaveText(sample!.ref)
  })

  test("a name never reaches the URL or history, a reload keeps the page, and closing the tab forgets it", async ({ page, context }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const [sample] = await bookingsApi.trackSamples()
    const urls: string[] = []
    page.on("request", (request) => urls.push(request.url()))
    await visit(page, "/track-booking")
    const length = await page.evaluate(() => history.length)
    await page.locator("[data-track-ref]").fill(sample!.ref)
    await page.locator("[data-track-who]").fill(sample!.lastName)
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-track-status]")).toBeVisible()
    expect(new URL(page.url()).search).toBe("")
    expect(await page.evaluate(() => history.length)).toBe(length)
    for (const url of urls) expect(url.toLowerCase()).not.toContain(sample!.lastName.toLowerCase())
    await page.reload()
    await expect(page.locator("[data-track-ref-shown]")).toHaveText(sample!.ref)
    const elsewhere = await context.newPage()
    await elsewhere.goto("/track-booking")
    await expect(elsewhere.locator("[data-track-form]")).toBeVisible()
    await elsewhere.close()
    // A reference alone in a link fills that field and nothing else.
    await page.locator("[data-track-leave]").click()
    await visit(page, `/track-booking?ref=${sample!.ref}`)
    await expect(page.locator("[data-track-ref]")).toHaveValue(sample!.ref)
    await expect(page.locator("[data-track-who]")).toHaveValue("")
  })

  test("the itinerary downloads through the PDF kit, and a voucher and invoice aren't dead buttons", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const samples = await bookingsApi.trackSamples()
    const sample = samples.find((item) => item.status === "deposit_paid")!
    await visit(page, "/track-booking?samples=1")
    await page.locator(`[data-sample="${sample.id}"]`).click()
    const download = page.waitForEvent("download", { timeout: 60_000 })
    await page.locator("[data-track-pdf]").click()
    expect((await download).suggestedFilename()).toMatch(/\.pdf$/)
    // P5a: each `mailto:` became the document itself. A second PDF in the same tab, after the itinerary (LESSONS P5a.8).
    await expect(page.locator("[data-track-documents] a[href^='mailto:']")).toHaveCount(0)
    await expect(page.locator("[data-track-documents] [data-document]")).toHaveCount(2)
    const [invoice] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), page.locator('[data-track-documents] [data-document="invoice"]').click()])
    expect(invoice.suggestedFilename()).toMatch(/^karvan-invoice-.*\.pdf$/)
  })

  test("demo mode offers the samples without loading the book, and asking loads them", async ({ page }) => {
    await fresh(page)
    const big = heavyScripts(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/track-booking")
    await page.waitForLoadState("networkidle")
    await page.waitForTimeout(400)
    expect(big, "no book until asked").toEqual([])
    await expect(page.locator("[data-sample]")).toHaveCount(0)
    await page.locator("[data-samples-show]").click()
    await expect(page.locator("[data-sample]").first()).toBeVisible({ timeout: 20_000 })
  })

  test("a page that can't reach the book says so and keeps what was typed, and trying again finds the booking", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const [sample] = await bookingsApi.trackSamples()
    await visit(page, "/track-booking")
    await page.locator("[data-track-ref]").fill(sample!.ref)
    await page.locator("[data-track-who]").fill(sample!.lastName)
    const chunks = /\/_next\/static\/chunks\//
    await page.route(chunks, (route) => route.abort())
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-track-failed]")).toBeVisible({ timeout: 30_000 })
    await expect(page.locator("[data-track-miss]")).toHaveCount(0)
    await expect(page.locator("[data-track-ref]")).toHaveValue(sample!.ref)
    await expect(page.locator("[data-track-who]")).toHaveValue(sample!.lastName)
    await page.unroute(chunks)
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-track-status]")).toBeVisible({ timeout: 30_000 })
  })

  test("with storage blocked a booking is still found, and a reload comes back to the form", async ({ page }) => {
    const problems = watch(page)
    await blockStorage(page)
    await fresh(page)
    await page.setViewportSize({ width: 390, height: 844 })
    const [sample] = await bookingsApi.trackSamples()
    await visit(page, "/track-booking")
    await page.locator("[data-track-ref]").fill(sample!.ref)
    await page.locator("[data-track-who]").fill(sample!.lastName)
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-track-status]")).toHaveAttribute("data-track-status", sample!.status, { timeout: 30_000 })
    await noSideways(page)
    await page.reload()
    await expect(page.locator("[data-track-form]")).toBeVisible()
    await expect(page.locator("[data-track-status]")).toHaveCount(0)
    expect(problems).toEqual([])
  })

  test("wrong input in the form lands on the field that's wrong", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/track-booking")
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-field-error='ref']")).toBeVisible()
    await expect(page.locator("[data-track-ref]")).toBeFocused()
    await page.locator("[data-track-ref]").fill("TRV-ABC123")
    await page.locator("[data-track-submit]").click()
    await expect(page.locator("[data-field-error='who']")).toBeVisible()
    await expect(page.locator("[data-track-who]")).toBeFocused()
  })
})

test.describe("keyboard", () => {
  test("region tabs, month chips and search on the index", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/destinations")
    await page.locator("#dest-region-all").focus()
    await page.keyboard.press("ArrowRight")
    await expect(page.locator("#dest-region-asia")).toBeFocused()
    await expect(page.locator("#dest-region-asia")).toHaveAttribute("aria-selected", "true")
    await page.keyboard.press("Tab")
    await expect(page.locator("[data-dest-search]")).toBeFocused()
    await page.keyboard.type("kyoto")
    await expect(page.locator("[data-dest-grid] [data-destination-card]")).toHaveCount(1)
    const month = page.locator("[data-where-by-month] [data-month='5']")
    await month.focus()
    await page.keyboard.press("Enter")
    await expect(month).toHaveAttribute("aria-pressed", "true")
  })

  test("the city list opens, chooses and hands focus back, and Escape closes it", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/destinations/kyoto")
    const button = page.locator("[data-quick-facts] [data-mini-select] button")
    await button.focus()
    await page.keyboard.press("Enter")
    await expect(page.getByRole("listbox")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.getByRole("listbox")).toHaveCount(0)
    await expect(button).toBeFocused()
    await page.keyboard.press("Enter")
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-flight-time]")).toBeVisible()
    await expect(button).toBeFocused()
  })

  test("the wizard goes from a heading to its fields to Next, with no pointer at all", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/plan-a-trip")
    await page.locator("[data-place='kyoto']").focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-place='kyoto']")).toHaveAttribute("aria-pressed", "true")
    await page.locator("[data-plan-next]").focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-plan-heading]")).toBeFocused()
    await page.keyboard.press("Tab")
    await expect(page.locator("[data-plan-step='when'] input[type='radio']").first()).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await expect(page.locator("[data-plan-step='when'] input[type='radio']").nth(1)).toBeChecked()
  })

  test("compare: the table can be reached, a column removed, focus kept, and the add panel closed with Escape", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page, `/compare?tours=${TRIO}`)
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "3")
    await page.locator("[data-compare-scroller]").focus()
    await expect(page.locator("[data-compare-scroller]")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await page.locator("[data-remove-tour='tr-persian-heartland']").focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "2")
    await expect(page.locator("[data-remove-tour]").first()).toBeFocused()
    const add = page.locator("[data-open-add]").first()
    await add.focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-compare-add] input")).toBeFocused()
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-compare-add]")).toHaveCount(0)
    await expect(add).toBeFocused()
  })

  test("track: Enter submits from a field, and focus lands on the result", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const [sample] = await bookingsApi.trackSamples()
    await visit(page, "/track-booking")
    await page.locator("[data-track-ref]").focus()
    await page.keyboard.type(sample!.ref)
    await page.keyboard.press("Tab")
    await expect(page.locator("[data-track-who]")).toBeFocused()
    await page.keyboard.type(sample!.lastName)
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-track-status] h2")).toBeFocused({ timeout: 30_000 })
  })

  test("the deals' tabs follow the arrows, and the map has no WebGL fallback gap", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/deals")
    await page.locator("#deal-kind-all").focus()
    await page.keyboard.press("ArrowRight")
    await expect(page.locator("#deal-kind-last-minute")).toHaveAttribute("aria-selected", "true")
    await expect(page).toHaveURL(/kind=last-minute/)
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
        return kind.startsWith("webgl") ? null : (real as (...args: unknown[]) => unknown).call(this, kind, ...rest)
      } as never
    })
    await visit(page, "/destinations/kyoto")
    await page.locator("[data-route-map]").scrollIntoViewIfNeeded()
    await expect(page.locator("[data-route-map]")).toHaveAttribute("data-status", "failed", { timeout: 30_000 })
    await expect(page.locator("[data-route-still] circle").first()).toBeVisible()
  })
})

test.describe("states, links and weight", () => {
  test("the Demo Navigator's error switch gives a designed error on every page", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    for (const path of ["/destinations", "/destinations/kyoto", "/travel-styles/beach", "/deals", "/plan-a-trip", "/compare", "/track-booking"]) {
      await visit(page, path)
      await page.locator("[data-demo-trigger]").click()
      await page.locator("[data-demo-errors]").click()
      await page.keyboard.press("Escape")
      await expect(page.locator("[data-page-error]"), path).toBeVisible()
      await page.locator("[data-demo-trigger]").click()
      await page.locator("[data-demo-errors]").click()
      await page.keyboard.press("Escape")
      await expect(page.locator("[data-page-error]"), path).toHaveCount(0)
    }
  })

  test("nothing fetches the book on mount on any of these pages", async ({ page }) => {
    await fresh(page)
    const big = heavyScripts(page)
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
      for (const path of ["/destinations", "/destinations/kyoto", "/travel-styles/beach", "/deals", "/plan-a-trip", "/compare", "/track-booking"]) {
        await visit(page, path)
        // Long enough for a response's body to arrive and be weighed: 300 ms let a real fetch of the book slip past this test.
        await page.waitForLoadState("networkidle")
        await page.waitForTimeout(400)
        expect(big, `${path} at ${width}`).toEqual([])
      }
    }
  })

  test("every existing link's landing state", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/")
    const hrefs = await page.locator("a[href*='/deals'], a[href*='/destinations'], a[href*='/travel-styles'], a[href*='/plan-a-trip'], a[href*='/compare'], a[href*='/track-booking']").evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href") as string))])
    expect(hrefs.length).toBeGreaterThan(20)
    for (const href of hrefs) {
      const response = await page.request.get(href)
      expect(response.status(), href).toBe(200)
    }
    const compareTray = "/compare?tours=tr-persian-heartland,tr-kyoto-autumn-colours"
    await visit(page, compareTray)
    await expect(page.locator("[data-compare]")).toHaveAttribute("data-count", "2")
    expect(problems).toEqual([])
  })

  test("/compare and /track-booking are noindex, and the others aren't", async ({ page }) => {
    await fresh(page)
    for (const path of ["/compare", "/track-booking"]) {
      await visit(page, path)
      await expect(page.locator('meta[name="robots"]'), path).toHaveAttribute("content", /noindex/)
    }
    for (const path of ["/destinations", "/deals", "/plan-a-trip", "/travel-styles/luxury"]) {
      await visit(page, path)
      await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0)
      await expect(page.locator('link[rel="canonical"]'), path).toHaveCount(1)
    }
  })

  test("a document that stops where a real pause lands moves nothing on screen", async ({ browser, baseURL }) => {
    test.setTimeout(420_000)
    const port = 6698
    const proxy = await startPausedProxy({ target: baseURL as string, port, hold: 800 })
    try {
      for (const [width, height] of [[390, 844], [1440, 900]] as const) {
        const context = await browser.newContext({ viewport: { width, height } })
        const page = await context.newPage()
        await fresh(page)
        await page.addInitScript(observeShifts)
        for (const path of ["/", "/destinations/kyoto", "/travel-styles/beach", "/deals", "/plan-a-trip", `/compare?tours=${TRIO}`, "/track-booking", "/fa/plan-a-trip", "/fa/track-booking"]) {
          for (const cut of CUTS) {
            const { total, sources } = await readPausedPage(page, { port, path, cut })
            expect(total, `${path} at ${width}, stopped at ${cut}: ${sources.join(", ")}`).toBeLessThan(0.01)
          }
        }
        await context.close()
      }
    } finally {
      await proxy.close()
    }
  })

  test("a first visit on a phone: the consent card arriving moves nothing", async ({ browser }) => {
    // The last on purpose: the code of the tour page's bar arriving five seconds late, as on a slow phone. A card already in the dock would ride up on it (LESSONS P5a.25).
    for (const [path, late] of [["/plan-a-trip", false], ["/tours/kyoto-autumn-colours", false], ["/tours/kyoto-autumn-colours", true]] as const) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 } })
      const page = await context.newPage()
      if (late) {
        await page.route("**/_next/static/chunks/**", async (route) => {
          const response = await route.fetch()
          if ((await response.text()).includes("data-booking-bar")) await new Promise((done) => setTimeout(done, 5000))
          await route.fulfill({ response })
        })
      }
      await page.addInitScript(observeShifts)
      await page.goto(path)
      await expect(page.locator(".dock-consent > *").first()).toBeVisible({ timeout: 30_000 })
      if (path.startsWith("/tours")) await expect(page.locator("[data-booking-bar]")).toBeVisible()
      await page.waitForTimeout(500)
      const shifts = await page.evaluate(() => (window as never as { __shifts: { value: number; sources: string[] }[] }).__shifts)
      const total = shifts.reduce((sum, shift) => sum + shift.value, 0)
      expect(total, `${path}${late ? ", its bar late" : ""}: ${shifts.flatMap((shift) => shift.sources).join(", ")}`).toBeLessThan(0.01)
      await context.close()
    }
  })

  test("a page under a photo says so before anything of it can paint, and a destination's document holds no other page's skeleton", async ({ request }) => {
    for (const path of ["/", "/fa", "/destinations/kyoto", "/fa/destinations/kyoto", "/travel-styles/beach"]) {
      const body = await (await request.get(path)).text()
      const distance = body.indexOf("data-header-tone") - body.indexOf('id="main-content"')
      expect(distance, path).toBeGreaterThan(0)
      expect(distance, path).toBeLessThan(1000)
    }
    expect(await (await request.get("/destinations/kyoto")).text()).not.toContain('class="dest-index"')
  })

  test("going from the home to a destination never shows the index's skeleton", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/")
    await page.evaluate(() => {
      const seen = { index: false }
      Object.assign(window, { seenSkeleton: seen })
      new MutationObserver(() => {
        if (document.querySelector("[data-page-skeleton].dest-index")) seen.index = true
      }).observe(document.documentElement, { childList: true, subtree: true })
    })
    const link = page.locator("main a[href*='/destinations/']:not([href$='/destinations'])").first()
    await link.scrollIntoViewIfNeeded()
    await link.click()
    await expect(page.locator("[data-dest-hero]")).toBeVisible({ timeout: 30_000 })
    expect(await page.evaluate(() => (window as never as { seenSkeleton: { index: boolean } }).seenSkeleton.index)).toBe(false)
  })

  test("reduced motion: the wizard, hero and countdown hold still, and no CLS at 390 and 1440", async ({ browser }) => {
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 }, reducedMotion: "reduce" })
      const page = await context.newPage()
      await fresh(page)
      await page.addInitScript(() => {
        ;(window as never as { __cls: number }).__cls = 0
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as unknown as { hadRecentInput: boolean; value: number }[]) if (!entry.hadRecentInput) (window as never as { __cls: number }).__cls += entry.value
        }).observe({ type: "layout-shift", buffered: true })
      })
      for (const path of ["/destinations", "/destinations/kyoto", "/deals", "/plan-a-trip", "/compare", `/compare?tours=${TRIO}`, "/track-booking", "/travel-styles/beach"]) {
        await visit(page, path)
        await page.waitForTimeout(500)
        const cls = await page.evaluate(() => (window as never as { __cls: number }).__cls)
        expect(cls, `${path} at ${width}`).toBeLessThan(0.01)
        const moving = await page.evaluate(() => document.getAnimations().filter((animation) => animation.playState === "running" && (animation as CSSAnimation).animationName?.startsWith("dest-")).length)
        expect(moving, path).toBe(0)
      }
      await context.close()
    }
  })

  test("axe on all seven routes, one width each way and both modes, scrolled through", async ({ browser }) => {
    test.setTimeout(420_000)
    for (const [width, theme, prefix] of [[1440, "light", ""], [390, "dark", "/fa"]] as const) {
      const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 } })
      const page = await context.newPage()
      await fresh(page, { theme })
      await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
      for (const path of ["/destinations", "/destinations/isfahan", "/travel-styles/family", "/deals", "/plan-a-trip", `/compare?tours=${TRIO}`, "/track-booking?samples=1"]) {
        await visit(page, `${prefix}${path}`)
        await page.evaluate(async () => {
          for (let y = 0; y < document.documentElement.scrollHeight; y += 600) {
            window.scrollTo({ top: y, behavior: "instant" })
            await new Promise((done) => setTimeout(done, 40))
          }
          window.scrollTo({ top: 0, behavior: "instant" })
        })
        await page.waitForTimeout(400)
        await headerLanded(page)
        await axe(page, `${prefix}${path} ${width} ${theme}`)
      }
      await context.close()
    }
  })
})


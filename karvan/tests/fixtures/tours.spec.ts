import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import { priceBooking, singleRoomsFor, roomRange } from "../../src/lib/pricing"

/**
 * /tours and /tours/[slug] (P4b), in installed Chrome, against the fixture build. /checkout belongs to P5a, so a link to it answers 404 until then, and links to other phases' routes on a hover
 * prefetch too: the tests allow exactly that. Every wait is on the page, not a clock.
 */

const DECIDED = JSON.stringify({
  state: { decided: true, preferences: false, analytics: false, marketing: false },
  version: 0,
})
const TOUR = "/tours/persian-heartland"
/** Takes children and infants: the Persian Heartland is for ages 12 and up. */
const FAMILY = "/tours/swiss-alps-family"

async function fresh(page: Page, { theme = "light" }: { theme?: "light" | "dark" } = {}) {
  await (
    await page.context().newCDPSession(page)
  ).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, theme }) => {
      try {
        if (!localStorage.getItem("karvan-theme"))
          localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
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
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::/.test(message.text()))
      problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}

async function visit(page: Page, path: string) {
  await page.goto(path)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
}

const count = (page: Page) => page.locator("[data-result-count]").getAttribute("data-result-count").then(Number)
const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(
    serious.map(
      (item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 180)}`,
    ),
  ).toEqual([])
}
const noSideways = (page: Page) =>
  page
    .evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    .then((extra) => expect(extra).toBeLessThanOrEqual(0))
const wheelTo = async (page: Page, y: number) => {
  const viewport = page.viewportSize() as { width: number; height: number }
  await page.mouse.move(viewport.width / 2, viewport.height / 2)
  for (let guard = 0; guard < 80; guard += 1) {
    const now = await page.evaluate(() => window.scrollY)
    if (Math.abs(now - y) < 100) break
    await page.mouse.wheel(0, Math.sign(y - now) * Math.min(600, Math.abs(y - now)))
    await page.waitForTimeout(120)
  }
  await page.waitForTimeout(700)
}
/**
 * Where something sits on the page. `visit` waits for the shell, and the page can still be in React's hidden div after
 * it: every rect in there reads 0, so the wheel would stay at the top and the test would wait on a map nobody asked for
 * (docs/LESSONS.md, P4c.31).
 */
const topOf = async (page: Page, selector: string) => {
  const target = page.locator(selector)
  await target.waitFor({ state: "visible" })
  return target.evaluate((node) => node.getBoundingClientRect().top + window.scrollY)
}

/**
 * A delivery holds every change since the last one, oldest first. Here "not in view" always waits for the next change,
 * which is what the page moving before the first delivery gives (docs/LESSONS.md, P4c.32).
 */
const batchObservers = () => {
  window.IntersectionObserver = class extends window.IntersectionObserver {
    constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
      let held: IntersectionObserverEntry[] = []
      super((entries, observer) => {
        held = [...held, ...entries]
        if (!held.at(-1)?.isIntersecting) return
        callback(held, observer)
        held = []
      }, options)
    }
  }
}

test.describe("/tours: filters and the URL", () => {
  test("each count is the list you get by choosing it, in the browser", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/tours")
    expect(await count(page)).toBe(48)
    for (const facet of ["style", "group"]) {
      const group = page.locator(`[data-facet="${facet}"]`)
      const option = group.locator(".filter-option").first()
      const expected = Number(await option.getAttribute("data-count"))
      await option.click()
      await expect(page.locator("[data-result-count]")).toHaveAttribute("data-result-count", String(expected))
      await option.click()
      await expect(page.locator("[data-result-count]")).toHaveAttribute("data-result-count", "48")
    }
    const deals = page.locator("[data-filter-panel] .filter-option", { hasText: "Deals only" })
    const dealCount = Number(await deals.getAttribute("data-count"))
    await deals.click()
    await expect(page.locator("[data-result-count]")).toHaveAttribute("data-result-count", String(dealCount))
    await expect(page).toHaveURL(/deals=true/)
    expect(problems).toEqual([])
  })

  test("the links that already point here land in the right state, with the first paint already filtered", async ({
    page,
    request,
  }) => {
    await fresh(page)
    const cases: [string, RegExp | string, (found: number) => boolean][] = [
      ["/tours?minDays=3&maxDays=9", /3–9 days/, (found) => found > 0 && found < 48],
      ["/tours?minDays=10", /10–16 days/, (found) => found > 0 && found < 48],
      ["/tours?minPrice=1500&maxPrice=3000", /\$1\.5K|\$1,500/, (found) => found > 0 && found < 48],
      ["/tours?maxPrice=1000", /\$1K|\$1,000/, (found) => found > 0 && found < 48],
      ["/tours?group=small_group", "Small group", (found) => found > 0 && found < 48],
      ["/tours?region=asia", "Asia", (found) => found > 0 && found < 48],
      ["/tours?dest=kyoto", "Kyoto", (found) => found === 2],
      ["/tours?q=kyoto", "“kyoto”", (found) => found > 0 && found < 48],
      ["/tours?style=adventure", "Adventure", (found) => found > 0 && found < 48],
      ["/tours?length=weekend", /1–2 days/, (found) => found > 0 && found < 10],
      ["/tours?kind=experiences", /1–2 days/, (found) => found > 0 && found < 10],
    ]
    for (const [path, chip, ok] of cases) {
      // What a crawler or a slow phone gets, before any script: the filtered count, not all 48.
      const html = await (await request.get(path)).text()
      const served = Number(/data-result-count="(\d+)"/.exec(html)?.[1])
      expect(ok(served), `${path} served ${served}`).toBe(true)
      await visit(page, path)
      expect(await count(page), path).toBe(served)
      await expect(page.locator("[data-active-chips]").getByText(chip).first(), path).toBeVisible()
    }
  })

  test("a shared URL restores the exact state, in Persian too", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    const search = "?region=asia&style=cultural&minDays=5&maxPrice=6000&sort=price_asc&view=list&free=true&rating=4"
    await visit(page, `/tours${search}`)
    const english = await count(page)
    await expect(page.locator('[data-listing-grid="list"]')).toBeVisible()
    await visit(page, `/fa/tours${search}`)
    expect(await count(page)).toBe(english)
    await expect(page.locator('[data-listing-grid="list"]')).toBeVisible()
    await expect(page.locator('[data-view-toggle] button[aria-pressed="true"]')).toHaveText(/فهرست/)
    await expect(page.locator("[data-mini-select] button").first()).toContainText("ارزان‌ترین")
    expect(new URL(page.url()).search).toBe(search)
    await page.reload()
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    expect(await count(page)).toBe(english)
    // Persian words in the URL come back as the same words, whichever script they were typed in.
    await visit(page, `/fa/tours?q=${encodeURIComponent("كيوتو")}`)
    expect(await count(page)).toBeGreaterThan(0)
    await expect(page.locator("[data-active-chips]")).toContainText("كيوتو")
    expect(problems).toEqual([])
  })

  for (const timezoneId of ["Asia/Tehran", "Pacific/Kiritimati", "America/Los_Angeles"]) {
    test(`a picked day goes into the URL as that day in ${timezoneId}`, async ({ browser }) => {
      const context = await browser.newContext({ timezoneId, viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      await fresh(page)
      await visit(page, "/tours")
      await page.locator("[data-exact-dates]").click()
      const calendar = page.locator("[data-date-range]")
      await calendar.waitFor()
      await calendar.locator('button[aria-label*="next" i], [aria-label*="Next" i]').first().click()
      const days = calendar.locator("button:not([disabled])").filter({ hasText: /^(10|20)$/ })
      await days.nth(0).click()
      await days.nth(1).click()
      await expect.poll(() => new URL(page.url()).searchParams.get("to")).toBeTruthy()
      const params = new URL(page.url()).searchParams
      expect(params.get("from")).toMatch(/-10$/)
      expect(params.get("to")).toMatch(/-20$/)
      await context.close()
    })
  }

  test("a month chip counts what's really in it, and no-results says what to let go of", async ({ page }) => {
    await fresh(page)
    await visit(page, "/tours")
    const chip = page.locator("[data-month][data-count]:not([disabled])").nth(1)
    const expected = Number(await chip.getAttribute("data-count"))
    await chip.click()
    await expect(page.locator("[data-result-count]")).toHaveAttribute("data-result-count", String(expected))
    await expect(page).toHaveURL(/dates=month/)
    await visit(page, "/tours?signature=true&maxPrice=1")
    await expect(page.locator("[data-no-results]")).toBeVisible()
    const relax = page.locator("[data-relax]").first()
    const text = (await relax.textContent()) ?? ""
    const promised = Number(/\((\d+)\)/.exec(text)?.[1])
    await relax.click()
    await expect(page.locator("[data-result-count]")).toHaveAttribute("data-result-count", String(promised))
  })

  test("the Trip Search Console opens on /tours from the search you're looking at", async ({ page }) => {
    await fresh(page)
    await visit(page, "/tours?dest=kyoto&adults=3&minPrice=500")
    await page.locator("[data-change-search]").click()
    const sheet = page.locator("[data-search-sheet]")
    await sheet.waitFor()
    await expect(sheet).toContainText("Kyoto")
    await expect(sheet).toContainText("3")
  })

  test("keyboard: filters, sort and view, with focus staying where it is", async ({ page }) => {
    await fresh(page)
    await visit(page, "/tours")
    const box = page.locator("[data-filter-panel] .filter-check").first()
    await box.focus()
    await page.keyboard.press("Space")
    await expect(box).toBeChecked()
    await expect(box).toBeFocused()
    await page.keyboard.press("Space")
    const sort = page.locator("[data-mini-select] button").first()
    await sort.focus()
    await page.keyboard.press("Enter")
    await expect(page.locator('[role="listbox"]')).toBeFocused()
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("Enter")
    await expect(sort).toBeFocused()
    await expect(page).toHaveURL(/sort=price_asc/)
    await sort.focus()
    await page.keyboard.press("Enter")
    await page.keyboard.press("Escape")
    await expect(page.locator('[role="listbox"]')).toHaveCount(0)
    await expect(sort).toBeFocused()
    await page.locator("[data-view-toggle] button").nth(1).focus()
    await page.keyboard.press("Enter")
    await expect(page.locator('[data-listing-grid="list"]')).toBeVisible()
  })

  test("the phone's sheet: live count, Show N, focus back, and no sideways scroll", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/tours")
    const trigger = page.locator("[data-open-filters]")
    await trigger.click()
    const sheet = page.locator("[data-filters-sheet]")
    await sheet.waitFor()
    const option = sheet.locator('[data-facet="style"] .filter-option').first()
    const expected = await option.getAttribute("data-count")
    await option.click()
    await expect(sheet.locator("[data-sheet-show]")).toContainText(String(expected))
    await sheet.locator("[data-sheet-show]").click()
    await expect(sheet).toBeHidden()
    await expect(page.locator("[data-result-count]")).toHaveAttribute("data-result-count", String(expected))
    await expect(trigger).toBeFocused()
    await noSideways(page)
    expect(problems).toEqual([])
    await context.close()
  })
})

test.describe("/tours: more, back, and the rest", () => {
  test("infinite scroll, Load more, and Back returns to the same card with the same cards", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/tours")
    await expect(page.locator("[data-listing-item]")).toHaveCount(12)
    await wheelTo(page, 2400)
    await expect.poll(() => page.locator("[data-listing-item]").count()).toBeGreaterThanOrEqual(24)
    const shown = await page.locator("[data-listing-item]").count()
    const y = await page.evaluate(() => window.scrollY)
    const card = page.locator("[data-listing-item]").nth(13)
    await card.locator("h3 a").scrollIntoViewIfNeeded()
    await page.waitForTimeout(400)
    const before = await page.evaluate(() => window.scrollY)
    const href = await card.locator("h3 a").getAttribute("href")
    await card.locator("h3 a").click()
    await page.waitForURL(`**${href}`)
    await page.locator("[data-tour-page]").waitFor()
    await page.goBack()
    await page.locator("[data-tours-listing]").waitFor()
    // No frame of a short list: the cards are all there as soon as the list is.
    expect(await page.locator("[data-listing-item]").count()).toBeGreaterThanOrEqual(shown)
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(before - 60)
    expect(Math.abs((await page.evaluate(() => window.scrollY)) - before)).toBeLessThan(60)
    expect(y).toBeGreaterThan(0)
    expect(problems).toEqual([])
  })

  test("quick view: opens from the card, focus comes back; saved search and price alert persist", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/tours")
    const trigger = page.locator("[data-quick-view]").first()
    await trigger.focus()
    await page.keyboard.press("Enter")
    const dialog = page.locator("[data-quick-dialog]")
    await dialog.waitFor()
    await expect(dialog.locator("[data-quick-book]")).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(trigger).toBeFocused()

    await page.locator("[data-save-search]").first().click()
    await expect(page.locator("[data-save-search]").first()).toHaveAttribute("aria-pressed", "true")
    const alert = page.locator("[data-price-alert]").first()
    await alert.click()
    const form = page.locator("[data-alert-dialog]")
    await form.waitFor()
    await form.locator("input").fill("nope")
    await form.locator("[data-alert-submit]").click()
    await expect(form.locator('[role="alert"]')).toBeVisible()
    await form.locator("input").fill("info@example.com")
    await form.locator("[data-alert-submit]").click()
    await expect(form).toBeHidden()
    await expect(alert).toBeFocused()
    await page.reload()
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    await expect(page.locator("[data-save-search]").first()).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator("[data-price-alert]").first()).toHaveAttribute("aria-pressed", "true")
    expect(problems).toEqual([])
  })

  test("nothing heavy on first load: no map, no PDF, no book", async ({ page }) => {
    await fresh(page)
    const urls: string[] = []
    page.on("response", (response) => urls.push(response.url()))
    const big: string[] = []
    page.on("response", async (response) => {
      if (response.request().resourceType() !== "script") return
      const body = await response.body().catch(() => null)
      if (body && body.length > 250_000) big.push(response.url())
    })
    for (const path of ["/tours", TOUR, `/fa${TOUR}`]) {
      await visit(page, path)
      await page.waitForLoadState("networkidle")
    }
    expect(urls.filter((url) => /maplibre|openfreemap/.test(url)).filter((url) => !url.includes("tours?"))).toEqual([])
    expect(big, "the book, or anything like it").toEqual([])
    const heavy = await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .filter((entry) => (entry as PerformanceResourceTiming).decodedBodySize > 900_000)
        .map((entry) => entry.name),
    )
    expect(heavy).toEqual([])
  })

  test("the map: opens the map chunk only here; tiles blocked and no WebGL leave the still with its pills", async ({
    page,
  }) => {
    await fresh(page)
    const problems = watch(page)
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await visit(page, "/tours?view=map")
    await expect(page.locator("[data-map-still]")).toBeVisible()
    await expect(page.locator("[data-map-still] [data-map-pill]").first()).toBeVisible()
    await expect(page.locator("[data-map-failed]")).toBeVisible({ timeout: 25_000 })
    await expect(page.locator(".map-live-ready")).toHaveCount(0)
    // A pill and its card answer each other, without any tile.
    const pill = page.locator("[data-map-still] [data-map-pill]:not([data-cluster])").first()
    await pill.click()
    await expect(page.locator("[data-map-picked]")).toBeVisible()
    await page.unroute(/tiles\.openfreemap\.org/)
    expect(problems).toEqual([])
    await noSideways(page)
  })

  test("hover goes both ways on the still: a pill lights its cards, a card lights its pill", async ({ page }) => {
    await fresh(page)
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await visit(page, "/tours?view=map")
    await page.locator("[data-map-failed]").waitFor({ timeout: 25_000 })
    const card = page.locator("[data-listing-item]").first()
    const id = (await card.getAttribute("data-listing-item")) as string
    await card.hover()
    const lit = page.locator(`[data-map-still] [data-map-pill][data-ids~="${id}"]`)
    await expect(lit).toHaveAttribute("data-active", "")
    await page.mouse.move(0, 0)
    await expect(lit).not.toHaveAttribute("data-active", "")
    await lit.hover()
    await expect(card).toHaveAttribute("data-map-hover", "")
  })

  test("the live map, when the tile server answers: follows the theme with no error, takes hover both ways, draws the route", async ({
    page,
  }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/tours?view=map")
    const ready = await page
      .locator(".map-live-ready")
      .waitFor({ timeout: 40_000 })
      .then(
        () => true,
        () => false,
      )
    test.skip(!ready, "the tile server didn't answer from this network")
    const live = page.locator("[data-live-map]")
    await expect(live).toHaveAttribute("data-style", /positron/)
    await expect(live.locator("[data-map-pill]").first()).toBeVisible()
    const card = page.locator("[data-listing-item]").first()
    const id = (await card.getAttribute("data-listing-item")) as string
    await card.hover()
    await expect(live.locator(`[data-map-pill][data-ids~="${id}"]`)).toHaveAttribute("data-active", "")
    await page.evaluate(() => document.documentElement.classList.add("dark"))
    await expect(live).toHaveAttribute("data-style", /dark/)
    await page.waitForTimeout(2500)
    await expect(live.locator("[data-map-pill]").first()).toBeVisible()
    const glyphs: string[] = []
    page.on("response", (response) => {
      if (/fonts\/.*\.pbf/.test(response.url()) && response.status() >= 400) glyphs.push(response.url())
    })
    await page.mouse.move(800, 500)
    await page.mouse.wheel(0, -200)
    await page.waitForTimeout(1500)
    expect(glyphs, "a theme switch must not ask for fonts the new style doesn't have").toEqual([])
    expect(problems).toEqual([])
    await visit(page, TOUR)
    await wheelTo(page, (await topOf(page, "#itinerary")) - 100)
    await page.locator("[data-route-map] .map-live-ready").waitFor({ timeout: 40_000 })
    await expect(page.locator('[data-route-marker="1"]')).toBeVisible()
    await page.locator('[data-route-marker="4"]').click()
    await expect(page.locator('[data-day="4"]')).toHaveAttribute("data-active", "")
  })

  test("an observer that reports two changes at once: the map still comes", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(batchObservers)
    await visit(page, TOUR)
    await wheelTo(page, (await topOf(page, "#itinerary")) - 100)
    await expect.poll(() => page.locator("[data-route-map]").getAttribute("data-status")).not.toBe("still")
  })

  test("an observer that reports two changes at once: the list still grows", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(batchObservers)
    await visit(page, "/tours")
    await expect(page.locator("[data-listing-item]")).toHaveCount(12)
    await wheelTo(page, 2400)
    await expect.poll(() => page.locator("[data-listing-item]").count()).toBeGreaterThanOrEqual(24)
  })

  test("no WebGL: the still, a note, and nothing broken, on both pages", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function patched(
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        if (/webgl/.test(type)) return null
        return original.call(this, type as "2d", ...(rest as [])) as never
      } as typeof HTMLCanvasElement.prototype.getContext
    })
    await visit(page, "/tours?view=map")
    await expect(page.locator("[data-map-failed]")).toBeVisible()
    await visit(page, TOUR)
    await wheelTo(page, (await topOf(page, "#itinerary")) - 100)
    await expect(page.locator("[data-route-still] svg")).toBeVisible()
    await expect(page.locator("[data-route-map] [data-map-failed]")).toBeVisible()
    expect(
      await page.locator("[data-route-still]").evaluate((node) => node.getBoundingClientRect().height),
    ).toBeGreaterThan(200)
    expect(problems).toEqual([])
  })

  test("the demo's error switch: a designed failure on both pages, and retry", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(() => localStorage.setItem("karvan:demo-network", JSON.stringify({ errorRate: 1 })))
    await visit(page, "/tours")
    await expect(page.locator("[data-listing-error]")).toBeVisible()
    await visit(page, TOUR)
    await expect(page.locator("[data-tour-error]")).toBeVisible()
    await axe(page, "error")
  })
})

test.describe("the tour page: section nav", () => {
  for (const [label, path] of [
    ["English", TOUR],
    ["Persian", `/fa${TOUR}`],
  ] as const) {
    test(`${label}: an anchor lands with its heading in view, under both bars, going down and coming up`, async ({
      page,
    }) => {
      await fresh(page)
      const problems = watch(page)
      await visit(page, path)
      const headingClear = async (id: string) => {
        await expect
          .poll(async () => {
            const { heading, nav, header } = await page.evaluate((target) => {
              const headerBox = document.querySelector("[data-site-header]") as HTMLElement
              return {
                heading: (document.querySelector(`#${target} h2, #${target} h1`) as HTMLElement).getBoundingClientRect()
                  .top,
                nav: (document.querySelector("[data-tour-nav]") as HTMLElement).getBoundingClientRect().bottom,
                header: headerBox.hasAttribute("data-hidden") ? 0 : headerBox.getBoundingClientRect().bottom,
              }
            }, id)
            return heading >= Math.max(nav, header) - 1 && heading < 420
          }, `#${id}`)
          .toBe(true)
        await expect(page.locator(`[data-nav-link="${id}"]`)).toHaveAttribute("aria-current", "location")
      }
      for (const id of ["reviews", "policies", "dates", "overview"]) {
        // A click on the element itself: when its first hit test lands mid-slide, Playwright retries by calling scrollIntoView on it, which no finger does, and Lenis then starts from a stale position.
        await page.locator(`[data-nav-link="${id}"]`).evaluate((node) => (node as HTMLElement).click())
        await page.waitForTimeout(1600)
        await headingClear(id)
      }
      expect(problems).toEqual([])
    })
  }

  test("a shared link with a hash lands the same way, and the nav never leaves the top", async ({ page }) => {
    await fresh(page)
    await visit(page, `${TOUR}#dates`)
    await page.waitForTimeout(800)
    const box = await page.evaluate(() => ({
      heading: (document.querySelector("#dates h2") as HTMLElement).getBoundingClientRect().top,
      nav: (document.querySelector("[data-tour-nav]") as HTMLElement).getBoundingClientRect().bottom,
    }))
    expect(box.heading).toBeGreaterThanOrEqual(box.nav)
    expect(box.heading).toBeLessThan(500)
    // Scrolling up brings the header back, and the nav moves under it instead of being covered.
    await page.mouse.move(700, 500)
    await page.mouse.wheel(0, -320)
    await page.waitForTimeout(900)
    const shown = await page.evaluate(() => ({
      nav: (document.querySelector("[data-tour-nav]") as HTMLElement).getBoundingClientRect().top,
      header: (document.querySelector(".site-header__bar") as HTMLElement).getBoundingClientRect().bottom,
      hidden: (document.querySelector("[data-site-header]") as HTMLElement).hasAttribute("data-hidden"),
    }))
    expect(shown.hidden).toBe(false)
    expect(shown.nav).toBeGreaterThanOrEqual(shown.header - 1)
  })
})

test.describe("the keyboard, through the tour page", () => {
  test("section nav, a Select in the table, and the widget's steppers", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, FAMILY)
    const link = page.locator('[data-nav-link="dates"]')
    await link.focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("#dates h2")).toBeFocused()
    await expect(page).toHaveURL(/#dates$/)
    await page.waitForTimeout(1200)
    const select = page.locator("[data-select]").nth(1)
    const id = await select.getAttribute("data-select")
    await select.focus()
    await page.keyboard.press("Enter")
    await expect(page.locator(`[data-departure="${id}"]`)).toHaveClass(/dates-row-on/)
    await expect(select).toBeFocused()
    const total = () => page.locator("[data-booking-total]").getAttribute("data-booking-total").then(Number)
    const before = await total()
    await page.locator('[data-stepper="adults"] button').nth(1).focus()
    await page.keyboard.press("Enter")
    await expect.poll(total).toBeGreaterThan(before)
    await expect(page.locator('[data-stepper="adults"] [data-stepper-value]')).toHaveAttribute(
      "data-stepper-value",
      "3",
    )
    expect(problems).toEqual([])
  })

  test("the itinerary with the tile server blocked: the route's still stays, with a note", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await visit(page, TOUR)
    await wheelTo(page, (await topOf(page, "#itinerary")) - 100)
    await expect(page.locator("[data-route-map] [data-map-failed]")).toBeVisible({ timeout: 25_000 })
    await expect(page.locator("[data-route-still] svg")).toBeVisible()
    await expect(page.locator("[data-route-map] .map-live-ready")).toHaveCount(0)
    expect(problems).toEqual([])
  })
})

test.describe("the booking widget", () => {
  test("the price on screen is priceBooking's, as the party and the extras change", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, FAMILY)
    const row = page.locator("[data-select]").first()
    const departureId = await row.getAttribute("data-select")
    const rowBox = page.locator(`[data-departure="${departureId}"]`)
    const facts = await page.evaluate(() => {
      const script = [...document.querySelectorAll('script[type="application/ld+json"]')]
        .map((node) => node.textContent)
        .join("")
      return script.length
    })
    expect(facts).toBeGreaterThan(0)
    await row.scrollIntoViewIfNeeded()
    await row.click()
    await expect(rowBox).toHaveClass(/dates-row-on/)
    const total = () => page.locator("[data-booking-total]").getAttribute("data-booking-total").then(Number)
    const seats = Number(await rowBox.getAttribute("data-seats"))
    expect(seats).toBeGreaterThan(3)
    const start = await total()
    await page.locator('[data-stepper="children"] button').nth(1).click()
    await expect.poll(total).toBeGreaterThan(start)
    const withChild = await total()
    await page.locator('[data-stepper="rooms"] button').nth(1).click()
    await expect.poll(total).toBeGreaterThan(withChild)
    // Read what the widget says and rebuild it with the one function the checkout will call.
    const lines = await page.locator("[data-booking-breakdown] [data-line]").evaluateAll((nodes) =>
      nodes.map((node) => ({
        kind: (node as HTMLElement).dataset.line,
        cents: Number((node as HTMLElement).dataset.cents),
      })),
    )
    const adultLine = lines.find((line) => line.kind === "adult")?.cents as number
    const single = lines.find((line) => line.kind === "single_supplement")?.cents as number
    const unit = adultLine / 2
    const price = priceBooking({
      departure: { startDate: "2099-01-01", priceCents: unit, salePriceCents: null },
      today: "2026-11-03",
      singleSupplementCents: single / singleRoomsFor(2, 2),
      adults: 2,
      children: 1,
      infants: 0,
      singleRooms: singleRoomsFor(2, 2),
      extras: [],
    })
    expect(await total()).toBe(price.totalCents)
    expect(roomRange(2)).toEqual({ min: 1, max: 2 })
    // The add buttons on the page and the widget are the same switch.
    const extra = page.locator("[data-extra-toggle]").first()
    await extra.scrollIntoViewIfNeeded()
    const beforeExtra = await total()
    await extra.click()
    await expect.poll(total).toBeGreaterThan(beforeExtra)
    expect(
      await page
        .locator("[data-booking-breakdown] [data-line]")
        .evaluateAll((nodes) => nodes.reduce((sum, node) => sum + Number((node as HTMLElement).dataset.cents), 0)),
    ).toBe(await total())
    expect(problems).toEqual([])
  })

  test("every currency: the lines shown add up to the total shown", async ({ page }) => {
    await fresh(page)
    await visit(page, TOUR)
    const switcher = page.locator("[data-booking-panel] [data-currency-switch] button").first()
    for (const currency of ["EUR", "GBP", "AED", "TRY", "IRT", "USD"]) {
      await switcher.click()
      await page.locator(`[data-booking-panel] [data-currency="${currency}"]`).click()
      await expect(switcher).toContainText(currency === "IRT" ? "Toman" : currency)
      const digits = (text: string | null) => Number((text ?? "").replace(/[^\d]/g, ""))
      const shown = await page.locator("[data-booking-breakdown] [data-line] span:last-child").allTextContents()
      const total = await page.locator("[data-booking-total]").textContent()
      expect(
        shown.reduce((sum, text) => sum + digits(text), 0),
        currency,
      ).toBe(digits(total))
    }
  })

  test("coupon: valid, min spend, unknown, expired, scheduled, removed", async ({ page }) => {
    await fresh(page)
    await visit(page, TOUR)
    await page.locator('[data-booking-fold="coupon"] summary').first().click()
    const input = page.locator("[data-coupon-input]")
    const apply = page.locator("[data-coupon-apply]")
    const message = page.locator("[data-coupon-message]")
    for (const [code, state] of [
      ["NOPE123", "unknown"],
      ["SUMMER15", "expired"],
      ["SPRING10", "scheduled"],
    ] as const) {
      await input.fill(code)
      await apply.click()
      await expect(message).toHaveAttribute("data-coupon-message", state)
      expect(((await message.textContent()) ?? "").length).toBeGreaterThan(5)
    }
    const total = () => page.locator("[data-booking-total]").getAttribute("data-booking-total").then(Number)
    const before = await total()
    await input.fill("welcome10")
    await apply.click()
    await page.locator('[data-coupon-applied="WELCOME10"]').waitFor()
    await expect.poll(total).toBeLessThan(before)
    const lines = await page.locator('[data-line="discount"]').getAttribute("data-cents")
    expect(Number(lines)).toBeLessThan(0)
    await page.locator("[data-coupon-applied] button").click()
    await expect.poll(total).toBe(before)
    // A code with a minimum this party doesn't reach: it says what's missing and takes nothing off.
    await input.fill("EXPLORE18")
    await apply.click()
    await page.locator('[data-coupon-applied="EXPLORE18"]').waitFor()
    await page.locator('[data-stepper="adults"] button').first().click()
    await expect(page.locator('[data-coupon-issue="min_spend"]')).toBeVisible()
    await expect(page.locator('[data-line="discount"]')).toHaveCount(0)
  })

  test("the sticky column: it follows, and never reaches what comes after it", async ({ page }) => {
    await fresh(page)
    await visit(page, TOUR)
    const end = await topOf(page, "[data-tour-after]")
    const samples: number[] = []
    await page.mouse.move(600, 500)
    for (let y = 900; y < end + 400; y += 900) {
      await wheelTo(page, y)
      const box = await page.evaluate(() => {
        const panel = (
          document.querySelector("[data-booking-stick] [data-booking-panel]") as HTMLElement
        ).getBoundingClientRect()
        const after = (document.querySelector("[data-tour-after]") as HTMLElement).getBoundingClientRect()
        const nav = (document.querySelector("[data-tour-nav]") as HTMLElement).getBoundingClientRect()
        return {
          top: panel.top,
          bottom: panel.bottom,
          after: after.top,
          navBottom: nav.bottom,
          height: window.innerHeight,
        }
      })
      expect(box.bottom, `y=${y}`).toBeLessThanOrEqual(box.after + 1)
      if (box.bottom < box.after - 40) {
        expect(box.top, `y=${y}`).toBeGreaterThanOrEqual(box.navBottom - 1)
        expect(box.bottom, `y=${y}`).toBeLessThanOrEqual(box.height)
        samples.push(box.top)
      }
    }
    // Scrolling down it holds one place: no jump from section to section.
    expect(new Set(samples.slice(1).map(Math.round)).size).toBeLessThanOrEqual(2)
    await page.mouse.wheel(0, 200)
    await noSideways(page)
  })

  test("the dates table: Select chooses, full dates say why, the link hands over to /checkout", async ({ page }) => {
    await fresh(page)
    await visit(page, "/tours/kyoto-autumn-colours")
    const full = page.locator('[data-departure][data-seats="0"]').first()
    await full.scrollIntoViewIfNeeded()
    await expect(full.locator("button[data-select]")).toHaveCount(0)
    await expect(full).toContainText(/seats are taken/)
    const choose = page.locator("[data-select]").nth(1)
    const id = (await choose.getAttribute("data-select")) as string
    await choose.click()
    await expect(page.locator("[data-chosen-date]").first()).toHaveAttribute(
      "data-chosen-date",
      id.replace(/^dep_\d+_(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3"),
    )
    const href = (await page.locator("[data-reserve]").first().getAttribute("data-reserve")) as string
    expect(href).toContain(`departure=${id}`)
    expect(href).toContain("tour=kyoto-autumn-colours")
    expect(href).toContain("adults=2")
    await page.locator("[data-dates-view=calendar]").click()
    await expect(page.locator("[data-price-heatmap]")).toBeVisible()
    await expect(page.locator(`[data-cell="${id}"]`)).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator("[data-heatmap-legend]")).toBeVisible()
  })

  test("a tour with every date full: it says so everywhere and offers what's left", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    for (const path of ["/fixtures/tour-sold-out", "/fa/fixtures/tour-sold-out"]) {
      await visit(page, path)
      await expect(page.locator("[data-all-full]").first()).toBeVisible()
      await expect(page.locator("[data-party-problem]"), "no date chosen is not a date with no seats").toHaveCount(0)
      await expect(page.locator("[data-dates-full]")).toBeVisible()
      await expect(page.locator("a[data-reserve]")).toHaveCount(0)
      await expect(page.locator("[data-ask-designer]").first()).toBeVisible()
      await expect(page.locator("[data-select]")).toHaveCount(0)
      await expect(page.locator("[data-waitlist]").first()).toBeVisible()
    }
    expect(problems).toEqual([])
  })

  test("joining a waitlist writes to the overlay", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/tours/kyoto-autumn-colours")
    const join = page.locator("[data-waitlist]").first()
    const id = (await join.getAttribute("data-waitlist")) as string
    await join.scrollIntoViewIfNeeded()
    await join.click()
    await expect(page.locator(`[data-waitlist="${id}"]`)).toHaveAttribute("data-waitlist-state", "done")
    const saved = await page.evaluate(() =>
      Object.values(JSON.parse(localStorage.getItem("karvan:demo-data") ?? "{}").collections?.waitlist?.created ?? {}),
    )
    expect(saved).toEqual([expect.objectContaining({ departureId: id, seats: 2 })])
    expect(problems).toEqual([])
  })

  test("the phone: a bar in the dock opens a sheet, collides with nothing, and focus comes back", async ({
    browser,
  }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await fresh(page)
    const problems = watch(page)
    await visit(page, `/fa${TOUR}`)
    const bar = page.locator("[data-booking-bar]")
    await bar.waitFor()
    expect(await bar.evaluate((node) => Boolean(node.closest("[data-dock]")))).toBe(true)
    await expect
      .poll(async () =>
        page.evaluate(() => {
          const bar = (document.querySelector("[data-booking-bar]") as HTMLElement).getBoundingClientRect()
          const corners = [...document.querySelectorAll(".dock-corners button")]
            .map((node) => node.getBoundingClientRect())
            .filter((rect) => rect.width > 0)
          return bar.bottom <= innerHeight + 1 && corners.every((rect) => rect.bottom <= bar.top + 1)
        }),
      )
      .toBe(true)
    const open = page.locator("[data-open-booking]")
    await open.click()
    const sheet = page.locator("[data-booking-sheet]")
    await sheet.waitFor()
    await expect(sheet.locator("[data-booking-total]")).toBeVisible()
    await expect(sheet.locator("[data-reserve]")).toBeInViewport()
    const barTotal = await page.locator("[data-bar-price]").getAttribute("data-bar-price")
    expect(await sheet.locator("[data-booking-total]").getAttribute("data-booking-total")).toBe(barTotal)
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
    await expect(open).toBeFocused()
    await noSideways(page)
    expect(problems).toEqual([])
    await context.close()
  })
})

test.describe("gallery, share, PDF", () => {
  test("the lightbox: the real count, keys, a map tab, focus back", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, TOUR)
    const all = page.locator("[data-show-all]")
    await expect(all).toHaveAttribute("data-show-all", "12")
    await expect(all).toContainText("12 photos")
    await all.focus()
    await page.keyboard.press("Enter")
    await page.locator(".yarl__root").waitFor()
    await page.keyboard.press("ArrowRight")
    await page.keyboard.press("ArrowLeft")
    await page.locator('[data-lightbox-tab="map"]').click()
    await expect(page.locator("[data-lightbox-map] svg")).toBeVisible()
    await page.locator('[data-lightbox-tab="photos"]').click()
    await page.keyboard.press("Escape")
    await expect(page.locator(".yarl__root")).toHaveCount(0)
    await expect(all).toBeFocused()
    expect(problems).toEqual([])
  })

  test("share with no navigator.clipboard, as on a LAN link", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(() =>
      Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true }),
    )
    await visit(page, TOUR)
    const share = page.locator("[data-share]")
    await share.click()
    await page.locator("[data-share-copy]").click()
    await expect(page.locator("[data-share-copy]")).toHaveAttribute("data-share-copy", "copied")
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-share-menu]")).toHaveCount(0)
    await expect(share).toBeFocused()
  })

  for (const [lang, path] of [
    ["en", TOUR],
    ["fa", `/fa${TOUR}`],
  ] as const) {
    test(`the PDF in ${lang}: renderer only on the click, a real file comes down`, async ({ page }, testInfo) => {
      await fresh(page)
      const problems = watch(page)
      const fonts: string[] = []
      page.on("request", (request) => {
        if (request.url().includes("/fonts/pdf/")) fonts.push(request.url())
      })
      await visit(page, path)
      await page.waitForLoadState("networkidle")
      expect(fonts).toEqual([])
      const button = page.locator("[data-pdf]")
      await button.scrollIntoViewIfNeeded()
      const [download] = await Promise.all([page.waitForEvent("download", { timeout: 90_000 }), button.click()])
      const file = testInfo.outputPath(download.suggestedFilename())
      await download.saveAs(file)
      expect(fonts.length).toBeGreaterThan(0)
      expect(download.suggestedFilename()).toContain(`-${lang}.pdf`)
      const { statSync, copyFileSync, mkdirSync, readFileSync } = await import("node:fs")
      mkdirSync(".cache/qa/p4b", { recursive: true })
      copyFileSync(file, `.cache/qa/p4b/itinerary-${lang}.pdf`)
      // With its photographs in it: a PDF without them was 35 KB, the day the optimizer refused their widths.
      expect(statSync(file).size).toBeGreaterThan(150_000)
      expect(readFileSync(file).subarray(0, 4).toString()).toBe("%PDF")
      expect(problems).toEqual([])
    })
  }
})

test.describe("what stays on this device", () => {
  test("helpful votes and a question survive a reload, with no book on the page until they're used", async ({
    page,
  }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, TOUR)
    const vote = page.locator("[data-helpful]").first()
    await vote.scrollIntoViewIfNeeded()
    const id = (await vote.getAttribute("data-helpful")) as string
    const before = Number(await vote.getAttribute("data-count"))
    await vote.click()
    await expect(vote).toHaveAttribute("data-count", String(before + 1))
    const ask = page.locator("[data-ask-question]")
    await ask.scrollIntoViewIfNeeded()
    await ask.click()
    const dialog = page.locator("[data-ask-dialog]")
    await dialog.waitFor()
    await dialog.locator("[data-ask-submit]").click()
    await expect(dialog.locator('[role="alert"]').first()).toBeVisible()
    await dialog.locator("#ask-name").fill("Test Reader")
    await dialog.locator("#ask-question").fill("Is the walking hard on day three?")
    await dialog.locator("[data-ask-submit]").click()
    await expect(dialog).toBeHidden()
    await expect(ask).toBeFocused()
    await expect(page.locator("[data-asked]")).toContainText("Is the walking hard")
    await page.reload()
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    await expect(page.locator(`[data-helpful="${id}"]`)).toHaveAttribute("data-count", String(before + 1))
    await expect(page.locator(`[data-helpful="${id}"]`)).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator("[data-asked]")).toContainText("Is the walking hard")
    expect(problems).toEqual([])
  })

  test("with storage blocked, both pages work for the visit", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get: () => {
          throw new Error("blocked")
        },
      })
      Object.defineProperty(window, "sessionStorage", {
        get: () => {
          throw new Error("blocked")
        },
      })
    })
    const problems = watch(page)
    await page.goto(FAMILY)
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    await page.locator('[data-stepper="children"] button').nth(1).click()
    const vote = page.locator("[data-helpful]").first()
    await vote.click()
    await expect(vote).toHaveAttribute("aria-pressed", "true")
    await page.goto("/tours")
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    await page.locator("[data-filter-panel] .filter-option").first().click()
    await expect(page).toHaveURL(/deals=true/)
    await page.locator("[data-save-search]").first().click()
    expect(problems).toEqual([])
  })
})

test.describe("reading it", () => {
  test("reviews: the rest arrive on a filter, pages, the summary is the book's; filters narrow", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    let fetched = 0
    page.on("request", (request) => {
      if (request.url().includes("/reviews")) fetched += 1
    })
    await visit(page, TOUR)
    await page.waitForLoadState("networkidle")
    expect(fetched).toBe(0)
    const reviews = page.locator("[data-reviews]")
    await reviews.scrollIntoViewIfNeeded()
    await expect(reviews.locator("[data-review]")).toHaveCount(4)
    await reviews.locator("[data-read-all]").click()
    await expect(reviews.locator("[data-review-pages]")).toBeVisible()
    expect(fetched).toBe(1)
    const bar = reviews.locator('[data-rating-bar="5"]')
    const fives = Number(await bar.getAttribute("data-count"))
    await bar.click()
    await expect(reviews.locator('[data-review][data-rating="5"]').first()).toBeVisible()
    await expect(reviews.locator('[data-review]:not([data-rating="5"])')).toHaveCount(0)
    expect(fives).toBeGreaterThan(0)
    await expect(reviews.locator("[data-say-chips]")).toContainText("Counted word by word")
    expect(problems).toEqual([])
  })

  test("metadata: title, canonical, hreflang, and TouristTrip from the book", async ({ page, request }) => {
    const html = await (await request.get(`/fa${TOUR}`)).text()
    expect(html).toMatch(/<link rel="canonical" href="[^"]*\/fa\/tours\/persian-heartland"/)
    expect(html).toMatch(/hrefLang="en" href="[^"]*\/tours\/persian-heartland"/)
    await fresh(page)
    await visit(page, TOUR)
    expect(await page.title()).not.toBe("")
    const graph = await page.evaluate(() =>
      [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap(
        (node) => JSON.parse(node.textContent ?? "{}")["@graph"] ?? [],
      ),
    )
    const trip = graph.find((item: { "@type": string }) => item["@type"] === "TouristTrip")
    expect(trip.name).toContain("Persian Heartland")
    expect(trip.offers.priceCurrency).toBe("USD")
    expect(trip.offers.lowPrice).toBeGreaterThan(0)
    expect(trip.aggregateRating.reviewCount).toBeGreaterThan(0)
    expect(trip.itinerary.numberOfItems).toBe(10)
    expect(graph.find((item: { "@type": string }) => item["@type"] === "BreadcrumbList").itemListElement).toHaveLength(
      3,
    )
  })

  test("reduced motion: the route is drawn, nothing waits on a transition", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await fresh(page)
    await visit(page, TOUR)
    const offset = await page
      .locator("[data-route-still] .route-still-line")
      .evaluate((node) => getComputedStyle(node).strokeDashoffset)
    expect(Number.parseFloat(offset)).toBe(0)
    await context.close()
  })

  test("Persian: right to left, Persian digits, no Latin number in the facts or the booking", async ({ page }) => {
    await fresh(page)
    await visit(page, `/fa${TOUR}`)
    expect(await page.evaluate(() => document.documentElement.dir)).toBe("rtl")
    for (const selector of [
      "[data-key-facts]",
      "[data-booking-head]",
      "[data-booking-breakdown]",
      "[data-departures-table]",
    ]) {
      const text = (await page.locator(selector).first().textContent()) ?? ""
      expect(text, selector).not.toMatch(/[0-9]/)
    }
    const nav = await page.locator("[data-nav-link]").first().boundingBox()
    const next = await page.locator("[data-nav-link]").nth(1).boundingBox()
    expect((nav?.x ?? 0) > (next?.x ?? 0)).toBe(true)
  })

  for (const [name, path] of [
    ["the longest Persian title", "/fa/tours/aegean-and-amalfi"],
    ["no deal", "/tours/nile-and-pharaohs"],
    ["no review has a photo", "/tours/cappadocia-for-two"],
    ["a day trip with no night", "/tours/bondi-to-coogee-in-a-day"],
    ["the longest trip", "/fa/tours/machu-picchu-to-patagonia"],
  ] as const) {
    test(`worst case: ${name}`, async ({ page }) => {
      await fresh(page)
      const problems = watch(page)
      await visit(page, path)
      for (const section of await page.locator("[data-tour-section]").all())
        expect(((await section.textContent()) ?? "").trim().length).toBeGreaterThan(40)
      await expect(page.locator("[data-tour-page]")).not.toContainText(/undefined|\bNaN\b|\[object/)
      await noSideways(page)
      expect(problems).toEqual([])
    })
  }

  for (const [label, path] of [
    ["en", "/tours"],
    ["fa", "/fa/tours"],
    ["map", "/tours?view=map"],
    ["tour en", TOUR],
    ["tour fa", `/fa${TOUR}`],
    ["sold out", "/fixtures/tour-sold-out"],
  ] as const) {
    test(`axe, no sideways scroll at each width: ${label}`, async ({ browser }) => {
      test.slow()
      for (const width of [390, 768, 1440, 1600]) {
        const context = await browser.newContext({ viewport: { width, height: width < 768 ? 844 : 900 } })
        const page = await context.newPage()
        await fresh(page)
        await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
        await visit(page, path)
        await page.waitForTimeout(400)
        await axe(page, `${label} ${width}`)
        await noSideways(page)
        await context.close()
      }
    })
  }
})

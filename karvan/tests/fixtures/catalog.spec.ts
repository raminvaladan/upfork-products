import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import "../../src/lib/mock/runtime"
import { resetOverlay } from "../../src/lib/api/overlay-store"
import { addDays, demoToday, nowInstant } from "../../src/lib/clock"
import { live } from "../../src/lib/mock/runtime"
import { planDepartures, setTourBasePrice, updateExtra } from "../../src/lib/mock/mutations"
import { tourKpis, tourRows } from "../../src/lib/mock/selectors/catalog-admin"
import { departureById, departuresForTour, offeredExtras } from "../../src/lib/mock/selectors/core"
import { quote, rulesOf, singleRoomsFor } from "../../src/lib/pricing"
import { bookingHref } from "../../src/lib/site/tour-page"

/**
 * P7c's catalog in installed Chrome against the fixture build: the list's views against their selectors, the grid, bulk and inline price; the
 * builder end to end (a tour made in it is listed, previewed, and bookable at the checkout in the same browser on step 5's dates); one catalog
 * (a price changed in the console is the checkout's total, an extra's rule is what it charges); autosave, step checks, the checklist, the edit's
 * diff, the states; media, the itinerary, SEO against what the page prints; destinations, extras, stays; not found; Persian, storage, motion.
 */

const TODAY = demoToday()
const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const STAFF = "stf-daniel-rezaei"
const ADMIN = JSON.stringify({ state: { role: "admin", account: STAFF, until: Date.now() + 86_400_000 }, version: 0 })
const KYOTO = "tr-kyoto-autumn-colours"
type Lang = "en" | "fa"
const at = (lang: Lang, path: string) => `${lang === "fa" ? "/fa" : ""}${path}`

async function prepare(page: Page, { theme = "light", blockStorage = false, reduced = false }: { theme?: "light" | "dark"; blockStorage?: boolean; reduced?: boolean } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }, ...(reduced ? [{ name: "prefers-reduced-motion", value: "reduce" }] : [])] })
  await page.addInitScript(
    ({ decided, session, theme, blockStorage }) => {
      try {
        if (!sessionStorage.getItem("qa-seeded")) {
          sessionStorage.setItem("qa-seeded", "1")
          localStorage.setItem("karvan-consent", decided)
          localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
          localStorage.setItem("karvan-role", session)
        }
      } catch {
        // Blocked storage.
      }
      if (blockStorage) {
        // The session is read before this point by the guard? No: the role is set in memory below, then every write throws.
        const memory = new Map<string, string>([["karvan-role", session], ["karvan-consent", decided]])
        const blocked = { getItem: (key: string) => memory.get(key) ?? null, setItem: () => { throw new DOMException("blocked", "SecurityError") }, removeItem: () => undefined, clear: () => undefined, key: () => null, length: 0 }
        Object.defineProperty(window, "localStorage", { configurable: true, get: () => blocked })
      }
    },
    { decided: DECIDED, session: ADMIN, theme, blockStorage },
  )
}
const watch = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::|Simulated failure|tiles|maplibre|WebGL/i.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}
const urlsOf = (page: Page) => {
  const urls: string[] = []
  page.on("request", (request) => urls.push(decodeURIComponent(request.url())))
  return urls
}
const toast = (page: Page) => page.locator("[data-sonner-toast]").last()
const listReady = (page: Page) => page.locator("[data-table='tours'] [data-row-id], [data-tour-grid] [data-tour-card-id]").first().waitFor({ timeout: 60_000 })
const builderReady = (page: Page) => page.locator("[data-wizard] [data-wizard-step='basics']").waitFor({ timeout: 60_000 })
async function step(page: Page, id: string) {
  await page.locator(`[data-wizard-step="${id}"] button`).click()
  await page.locator(`[data-wizard-step="${id}"].is-current`).waitFor()
}
async function next(page: Page) {
  await page.locator("[data-wizard-next]").click()
}

test.describe("the tours list", () => {
  test("views equal their selectors, KPIs open their view, the grid toggle keeps the address through a reload and Back", async ({ page }) => {
    const problems = watch(page)
    await prepare(page)
    await page.goto("/admin/tours")
    await listReady(page)
    const rows = tourRows(live(), nowInstant())
    const kpis = tourKpis(rows)
    for (const view of ["all", "published", "draft", "scheduled", "signature", "archived"] as const) {
      await expect(page.locator(`[data-view="${view}"] [data-view-count]`)).toHaveAttribute("data-view-count", String(rows.filter((row) => row.views.includes(view)).length))
    }
    await expect(page.locator('[data-kpi="total"]')).toHaveAttribute("data-kpi-value", String(kpis.total))
    await expect(page.locator('[data-kpi="premium"]')).toHaveAttribute("data-kpi-value", String(kpis.premium))
    await page.locator('[data-kpi="premium"]').click()
    await expect(page).toHaveURL(/view=signature/)
    await expect(page.locator("[data-table='tours'] [data-row-id]")).toHaveCount(kpis.premium)
    await page.locator('[data-layout-option="grid"]').click()
    await expect(page).toHaveURL(/layout=grid/)
    await expect(page.locator("[data-tour-grid] [data-tour-card-id]")).toHaveCount(kpis.premium)
    await page.reload()
    await expect(page.locator("[data-tour-grid] [data-tour-card-id]")).toHaveCount(kpis.premium)
    await page.goto("/admin")
    await page.goBack()
    await expect(page.locator("[data-tour-grid] [data-tour-card-id]")).toHaveCount(kpis.premium)
    // A card opens the tour's console page, not the public one.
    await expect(page.locator("[data-tour-grid] [data-tour-card-id] h3 a").first()).toHaveAttribute("href", /\/admin\/tours\/tr-/)
    expect(problems).toEqual([])
  })

  test("bulk unpublish and publish, duplicate, and an inline price that the checkout charges in the same browser", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page)
    await page.goto("/admin/tours")
    await listReady(page)
    const first = page.locator("[data-table='tours'] [data-row-id]").nth(0)
    const second = page.locator("[data-table='tours'] [data-row-id]").nth(1)
    const ids = [await first.getAttribute("data-row-id"), await second.getAttribute("data-row-id")] as string[]
    for (const row of [first, second]) await row.getByRole("checkbox").check()
    await page.locator('[data-bulk-action="unpublish"]').click()
    await expect(toast(page)).toContainText("2")
    await expect(page.locator('[data-view="draft"] [data-view-count]')).toHaveAttribute("data-view-count", "2")
    await page.locator('[data-view="draft"]').click()
    await expect(page.locator("[data-table='tours'] [data-row-id]")).toHaveCount(2)
    // The selection outlives the action (P7a's table): check each, which leaves a checked one checked.
    for (const id of ids) await page.locator(`[data-table='tours'] [data-row-id="${id}"]`).getByRole("checkbox").check()
    await page.locator('[data-bulk-action="publish"]').click()
    await expect(page.locator('[data-view="draft"] [data-view-count]')).toHaveAttribute("data-view-count", "0")
    await page.locator('[data-view="all"]').click()
    // Duplicate from the row's menu: a draft copy.
    const row = page.locator(`[data-table='tours'] [data-row-id="${ids[0]}"]`)
    await row.locator("[data-row-menu]").click()
    await page.locator('[data-row-action="duplicate"]').click()
    await expect(page.locator('[data-view="draft"] [data-view-count]')).toHaveAttribute("data-view-count", "1")

    // The quick price, written through `setTourBasePrice`; replayed here on the spec's own book to know the dates' new prices.
    await page.locator('[data-table-search] input, input[data-table-search]').first().fill("Kyoto")
    const kyoto = page.locator(`[data-table='tours'] [data-row-id="${KYOTO}"]`)
    await kyoto.locator(`[data-price-edit="${KYOTO}"]`).click()
    const input = page.locator(`[data-price-input="${KYOTO}"]`)
    const base = live().tours.find((item) => item.id === KYOTO)?.basePriceCents as number
    const newBase = base + 37_000
    await input.fill(String(newBase / 100))
    await input.press("Enter")
    await expect(kyoto.locator(`[data-base-price="${newBase}"]`)).toBeVisible()
    resetOverlay()
    setTourBasePrice(live(), KYOTO, newBase, STAFF)
    const book = live()
    const tour = book.tours.find((item) => item.id === KYOTO) as (typeof book.tours)[number]
    const date = departuresForTour(book, KYOTO).find((item) => item.seatsLeft >= 2 && item.startDate > addDays(TODAY, 70)) as NonNullable<ReturnType<typeof departureById>>
    const expected = quote({ unitPriceCents: date.effectivePriceCents, singleSupplementCents: tour.singleSupplementCents, adults: 2, children: 0, infants: 0, singleRooms: singleRoomsFor(2, 1), extras: [], rules: rulesOf(tour) })
    await page.goto(bookingHref({ slug: tour.slug, departureId: date.id, adults: 2, children: 0, infants: 0, rooms: 1, extraIds: [], coupon: null }))
    await expect(page.locator("[data-summary-total]").first()).toHaveAttribute("data-summary-total", String(expected.totalCents), { timeout: 60_000 })
    resetOverlay()
  })
})

test.describe("one catalog", () => {
  test("an extra's rule changed in the console is what the checkout charges", async ({ page }) => {
    await prepare(page)
    const book = live()
    const tour = book.tours.find((item) => item.id === KYOTO) as (typeof book.tours)[number]
    const extra = offeredExtras(book, tour).find((item) => item.unit === "per_person") as (typeof book.extras)[number]
    await page.goto("/admin/extras")
    await page.locator(`[data-table='extras'] [data-row-id="${extra.id}"]`).click()
    const form = page.locator(`[data-extra-form="${extra.id}"]`)
    await form.locator("#tb-price").fill("77")
    await form.locator("#ext-unit").click()
    await page.getByRole("option").nth(1).click()
    await form.locator("[data-extra-save]").click()
    await expect(toast(page)).toBeVisible()
    resetOverlay()
    updateExtra(live(), extra.id, { ...extra, priceCents: 7_700, unit: "per_booking" }, STAFF)
    const after = live()
    const date = departuresForTour(after, KYOTO).find((item) => item.seatsLeft >= 2 && item.startDate > addDays(TODAY, 70)) as NonNullable<ReturnType<typeof departureById>>
    const expected = quote({ unitPriceCents: date.effectivePriceCents, singleSupplementCents: tour.singleSupplementCents, adults: 2, children: 0, infants: 0, singleRooms: 0, extras: [{ id: extra.id, name: extra.name, priceCents: 7_700, unit: "per_booking" }], rules: rulesOf(tour) })
    await page.goto(bookingHref({ slug: tour.slug, departureId: date.id, adults: 2, children: 0, infants: 0, rooms: 1, extraIds: [extra.id], coupon: null }))
    await expect(page.locator("[data-summary-total]").first()).toHaveAttribute("data-summary-total", String(expected.totalCents), { timeout: 60_000 })
    resetOverlay()
  })

  test("what reaches the public site, as DECISIONS P7c.4 says: price and on-sale in the same browser, the page's words from the server", async ({ page }) => {
    await prepare(page)
    await page.goto(`/admin/tours/${KYOTO}`)
    await page.locator("[data-unpublish-tour]").click()
    await expect(toast(page)).toBeVisible()
    await page.goto("/tours/kyoto-autumn-colours")
    // The page itself is the server's, from the seed; its booking box reads this browser's book and says it's off sale.
    await expect(page.locator("[data-tour-page]")).toBeVisible()
    await expect(page.locator("[data-off-sale]")).toBeVisible({ timeout: 60_000 })
    const other = await page.context().browser()?.newContext()
    const fresh = await other?.newPage()
    if (fresh) {
      await fresh.goto("/tours/kyoto-autumn-colours")
      await expect(fresh.locator("[data-reserve]").first()).toBeVisible({ timeout: 60_000 })
      await expect(fresh.locator("[data-off-sale]")).toHaveCount(0)
      await other?.close()
    }
  })
})

test.describe("the builder", () => {
  test("a tour made in it is listed and counted, its preview draws the draft, and it's bookable at the checkout on step 5's dates", async ({ page, context }) => {
    test.setTimeout(420_000)
    const problems = watch(page)
    const urls = urlsOf(page)
    await prepare(page)
    await page.goto("/admin/tours/new")
    await builderReady(page)
    // Step 1: it doesn't move on with nothing in it, and says why.
    await next(page)
    await expect(page.locator('[data-wizard-step="basics"].is-current')).toBeVisible()
    await expect(page.locator('[data-field-error="min"]').first()).toBeVisible()
    await page.locator("#tb-title-en").fill("Silk Road in Autumn")
    await page.locator("#tb-title-fa").fill("جادهٔ ابریشم در پاییز")
    await expect(page.locator("#tb-slug")).toHaveValue("silk-road-in-autumn")
    await page.locator("#tb-summary-en").fill("Twelve unhurried days along the old caravan roads, with a guide who grew up on them.")
    await page.locator("#tb-summary-fa").fill("دوازده روز آرام در راه‌های کهن کاروان‌رو، با راهنمایی که در همین راه‌ها بزرگ شده.")
    await page.locator('[data-region="mena"]').click()
    await page.locator('[data-destination="dst-isfahan"]').click()
    await page.locator('[data-chips="styles"] [data-chip="cultural"]').click()
    await page.locator("#tb-startCity-en").fill("Isfahan")
    await page.locator("#tb-startCity-fa").fill("اصفهان")
    await page.locator("#tb-endCity-en").fill("Isfahan")
    await page.locator("#tb-endCity-fa").fill("اصفهان")
    await next(page)
    // Step 2: five of the site's own photographs.
    await page.locator('[data-wizard-step="media"].is-current').waitFor()
    await page.locator("[data-add-photos]").first().click()
    await page.locator("[data-photo-picker] [data-pick]").first().waitFor({ timeout: 60_000 })
    for (let index = 0; index < 5; index += 1) await page.locator("[data-photo-picker] [data-pick]").nth(index).click()
    await page.locator("[data-picker-add]").click()
    await expect(page.locator("[data-photo-tile]")).toHaveCount(5)
    await next(page)
    // Step 3: days from the templates, in both languages.
    for (const kind of ["arrival", "free", "goodbye"]) {
      await page.locator("[data-day-templates]").click()
      await page.locator(`[data-template="${kind}"]`).click()
    }
    await expect(page.locator("[data-day-card]")).toHaveCount(3)
    await next(page)
    // Step 4: the base, and a child share of its own, which the checkout states (not the house's 75%).
    await page.locator("#tb-base").fill("2400")
    await page.locator("#tb-childPct").fill("60")
    await next(page)
    // Step 5: P7b's planner, on by default: Saturdays every two weeks.
    await page.locator('[data-wizard-step="departures"].is-current').waitFor()
    await expect(page.locator("[data-plan-new]")).not.toHaveAttribute("data-plan-new", "0", { timeout: 60_000 })
    const planned = Number(await page.locator("[data-plan-new]").getAttribute("data-plan-new"))
    await next(page)
    // Step 6: three included, two not, from the templates.
    for (let index = 0; index < 3; index += 1) await page.locator('[data-templates="inclusions"] [data-template-item]').first().click()
    for (let index = 0; index < 2; index += 1) await page.locator('[data-templates="exclusions"] [data-template-item]').first().click()
    await next(page)
    await next(page)
    // Step 8: the checklist, the preview of the draft, and publishing now.
    await page.locator('[data-wizard-step="review"].is-current').waitFor()
    await expect(page.locator('[data-check="photos"][data-check-ok]')).toBeVisible()
    const [preview] = await Promise.all([context.waitForEvent("page"), page.locator("[data-preview-tab]").click()])
    await preview.locator('[data-tour-preview="ready"]').waitFor({ timeout: 90_000 })
    await expect(preview.locator("h1").first()).toContainText("Silk Road in Autumn")
    await expect(preview).toHaveTitle(/Tour preview/)
    const robots = await preview.locator('meta[name="robots"]').getAttribute("content")
    expect(robots).toMatch(/noindex/)
    await preview.close()
    await page.locator('[data-publish-option="publish"]').click()
    await page.locator("[data-wizard-submit]").click()
    await page.waitForURL(/\/admin\/tours\/tr-silk-road-in-autumn/, { timeout: 90_000 })
    await page.locator("[data-tour-overview]").waitFor({ timeout: 60_000 })
    await expect(page.locator("[data-overview-upcoming]")).not.toHaveAttribute("data-overview-upcoming", "0")
    // In the list and the KPIs.
    await page.goto("/admin/tours")
    await listReady(page)
    await expect(page.locator('[data-kpi="total"]')).toHaveAttribute("data-kpi-value", "49")
    await expect(page.locator('[data-table="tours"] [data-row-id="tr-silk-road-in-autumn"]')).toHaveCount(1)
    // Its dates are step 5's: the same planner, on the code the book gave it.
    const code = 49
    const dates = planDepartures(live(), { tourId: "tr-silk-road-in-autumn", rule: { weekdays: [6], from: addDays(TODAY, 30), to: addDays(TODAY, 30 * 9), every: 2 }, capacity: 16, guideId: null, priceCents: null, draft: { id: "tr-silk-road-in-autumn", code, seasonMonths: [3, 4, 5, 9, 10, 11] } }).filter((item) => item.state === "new")
    expect(planned).toBeGreaterThan(0)
    const first = dates[0]
    expect(first).toBeTruthy()
    await page.goto(bookingHref({ slug: "silk-road-in-autumn", departureId: (first as { id: string }).id, adults: 2, children: 0, infants: 0, rooms: 1, extraIds: [], coupon: null }))
    await expect(page.locator("[data-summary-total]").first()).toBeVisible({ timeout: 90_000 })
    await page.locator("[data-party-fold] summary").click()
    await expect(page.locator('[data-party-fold] [data-stepper="children"]')).toContainText("at 60% of the adult price")
    expect(problems).toEqual([])
    expect(urls.filter((url) => /@example|silk.*%40|\+44/.test(url))).toEqual([])
  })

  test("autosave keeps the draft through a reload, and the checklist opens the step that's missing", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page)
    await page.goto("/admin/tours/new")
    await builderReady(page)
    await page.locator("#tb-title-en").fill("Autumn on the Coast")
    await expect(page.locator('[data-autosave="saved"]')).toBeVisible({ timeout: 30_000 })
    await page.reload()
    await builderReady(page)
    await page.locator("[data-draft-restore]").click()
    await expect(page.locator("#tb-title-en")).toHaveValue("Autumn on the Coast")
    // An edit has every step open: the review's checklist sends to the missing one.
    await page.goto(`/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    // Take a required thing away: the checklist names it and its button opens the step that mends it.
    await page.locator("#tb-summary-en").fill("")
    await step(page, "review")
    await expect(page.locator('[data-check="names"]:not([data-check-ok])')).toBeVisible()
    await page.locator('[data-check="names"] [data-open-step="basics"]').click()
    await expect(page.locator('[data-wizard-step="basics"].is-current')).toBeVisible()
    await expect(page.locator("#tb-summary-en")).toBeVisible()
  })

  test("a Persian edit saves and lands on the Persian overview, not the English one", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page)
    await page.goto(`/fa/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    await page.locator("#tb-title-fa").fill("رنگ‌های پاییز کیوتو")
    await step(page, "review")
    await page.locator("[data-wizard-submit]").click()
    await page.locator("[data-diff-confirm]").click()
    await page.waitForURL(new RegExp(`/fa/admin/tours/${KYOTO}$`), { timeout: 60_000 })
    await expect(page.locator("html")).toHaveAttribute("lang", /^fa/)
    await expect(page.locator("h1").first()).toContainText("رنگ‌های پاییز کیوتو")
  })

  test("an edit's diff shows exactly what changed, and the save writes it", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page)
    await page.goto(`/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    await page.locator("#tb-title-en").fill("Kyoto in Autumn Colour")
    await step(page, "pricing")
    const base = (live().tours.find((item) => item.id === KYOTO)?.basePriceCents as number) / 100
    await page.locator("#tb-base").fill(String(base + 100))
    await step(page, "review")
    await page.locator("[data-wizard-submit]").click()
    const review = page.locator("[data-diff-review]")
    await expect(review.locator("[data-diff-path]")).toHaveCount(2)
    await expect(review.locator('[data-diff-path="title"]')).toContainText("Kyoto in Autumn Colour")
    await expect(review.locator('[data-diff-path="base"]')).toContainText(String(base + 100))
    await review.locator("[data-diff-confirm]").click()
    await page.waitForURL(new RegExp(`/admin/tours/${KYOTO}$`), { timeout: 60_000 })
    await expect(page.locator("h1").first()).toContainText("Kyoto in Autumn Colour")
  })

  test("media: reorder by pointer and keyboard, the cover and focal point read back, alt text in both languages", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page)
    await page.goto(`/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    await step(page, "media")
    const tiles = page.locator("[data-photo-tile]")
    const before = await tiles.evaluateAll((items) => items.map((item) => item.getAttribute("data-photo-tile")))
    // By keyboard: the handle, Space, the arrow toward the next, Space. dnd-kit listens for the arrow a task after the lift (LESSONS P7a.12).
    const handle = page.locator('[data-photo-index="0"] [data-focus="handle"]')
    await handle.focus()
    await page.locator('[data-sortable="live"]').waitFor()
    await page.locator('[data-photo-index="0"] [data-focus="handle"]').focus()
    await page.keyboard.press("Space")
    await expect(page.locator('[data-drag-handle="live"][aria-pressed="true"]')).toHaveCount(1)
    await page.keyboard.press("ArrowRight")
    await expect(page.locator('[id^="DndLiveRegion"]')).toContainText("place 2")
    await page.keyboard.press("Space")
    await expect.poll(async () => (await tiles.evaluateAll((items) => items.map((item) => item.getAttribute("data-photo-tile"))))[1]).toBe(before[0])
    // By pointer: the third tile's handle onto the first.
    const third = page.locator('[data-photo-index="2"] [data-drag-handle]')
    const target = page.locator('[data-photo-index="0"]')
    const from = await third.boundingBox()
    const to = await target.boundingBox()
    if (from && to) {
      await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2)
      await page.mouse.down()
      await page.mouse.move(from.x + 12, from.y + 4, { steps: 4 })
      await page.mouse.move(to.x + to.width / 3, to.y + to.height / 2, { steps: 12 })
      await page.mouse.up()
    }
    const order = await tiles.evaluateAll((items) => items.map((item) => item.getAttribute("data-photo-tile")))
    expect(order[0]).not.toBe(before[0])
    // The cover is the first; the focal point on the chosen photograph.
    await page.locator('[data-photo-index="0"] [data-focus="choose"]').click()
    const box = page.locator("[data-focal-box]")
    // The editor sits under the gallery: a mouse at page coordinates presses only what's on screen.
    await box.scrollIntoViewIfNeeded()
    const area = await box.boundingBox()
    if (area) await page.mouse.click(area.x + area.width * 0.25, area.y + area.height * 0.75)
    await expect(page.locator("[data-focal-picker]")).toHaveAttribute("data-focal", "25,75")
    await page.locator("[data-focal-box]").press("ArrowRight")
    await expect(page.locator("[data-focal-picker]")).toHaveAttribute("data-focal", "26,75")
    await page.locator("[data-photo-editor] #tb-photos-0-alt-en").fill("Maple leaves over a temple roof in Kyoto")
    await page.locator("[data-photo-editor] #tb-photos-0-alt-fa").fill("برگ‌های افرا روی بام معبدی در کیوتو")
    await step(page, "review")
    await page.locator("[data-wizard-submit]").click()
    await page.locator("[data-diff-confirm]").click()
    await page.waitForURL(new RegExp(`/admin/tours/${KYOTO}$`), { timeout: 60_000 })
    // KarvanImage crops the cover by the tour's own focal point.
    const cover = page.locator(`.cat-photos [data-photo="${order[0]}"] img`).first()
    await expect(cover).toHaveCSS("object-position", "26% 75%")
    // The preview draws the alt text the page will print, and the tour page's own gallery crops the cover at the chosen point.
    await page.goto(`/admin/preview/tours/${KYOTO}`)
    await page.locator('[data-tour-preview="ready"]').waitFor({ timeout: 90_000 })
    await expect(page.locator('img[alt="Maple leaves over a temple roof in Kyoto"]').first()).toBeAttached()
    await expect(page.locator('[data-gallery-photo="0"] img').first()).toHaveCSS("object-position", "26% 75%")
    await page.goto(`/fa/admin/preview/tours/${KYOTO}`)
    await page.locator('[data-tour-preview="ready"]').waitFor({ timeout: 90_000 })
    await expect(page.locator('img[alt="برگ‌های افرا روی بام معبدی در کیوتو"]').first()).toBeAttached()
  })

  test("itinerary: a day moved by keyboard; the route map waits for intent, a still first, and stays a still with the tiles blocked", async ({ page }) => {
    test.setTimeout(240_000)
    await page.route(/tiles|openfreemap|maptiler|basemaps|arcgis|cartocdn|\.pbf/, (route) => route.abort())
    await prepare(page)
    await page.goto(`/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    await step(page, "itinerary")
    await expect(page.locator('[data-builder-route="drawn"] [data-route-map]')).toBeVisible()
    const titles = () => page.locator("[data-day-card] .tb-day-toggle .truncate").allTextContents()
    const before = await titles()
    await page.locator('[data-day-card="1"] [data-drag-handle]').focus()
    await page.locator('[data-sortable="live"]').waitFor()
    await page.locator('[data-day-card="1"] [data-drag-handle]').focus()
    await page.keyboard.press("Space")
    await expect(page.locator('[data-drag-handle="live"][aria-pressed="true"]')).toHaveCount(1)
    await page.keyboard.press("ArrowDown")
    await expect(page.locator('[id^="DndLiveRegion"]')).toContainText("day 2")
    await page.keyboard.press("Space")
    await expect.poll(async () => (await titles())[1]).toBe(before[0])
    // The still is drawn whatever the tiles do; the live map never claims to be ready with them blocked.
    await expect(page.locator("[data-route-map] svg").first()).toBeVisible()
    await expect(page.locator('[data-route-map][data-status="ready"]')).toHaveCount(0)
  })

  test("SEO: the builder's title, description and JSON-LD are what the tour page prints", async ({ page }) => {
    await prepare(page)
    await page.goto("/tours/kyoto-autumn-colours")
    const printed = JSON.parse((await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].map((script) => script.textContent ?? "").find((text) => text.includes("TouristTrip")))) ?? "{}")
    const title = await page.title()
    const description = await page.locator('meta[name="description"]').getAttribute("content")
    await page.goto(`/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    await step(page, "seo")
    await expect(page.locator("[data-serp-title]")).toHaveAttribute("data-serp-title", title)
    await expect(page.locator("[data-serp-description]")).toHaveAttribute("data-serp-description", description ?? "")
    const shown = JSON.parse((await page.locator("[data-ld-preview]").textContent()) ?? "{}")
    expect(shown).toEqual(printed)
  })

  test("publish, unpublish, schedule and archive are written and read back; a tour with bookings is archived, never deleted", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page)
    const book = live()
    const booked = book.tours.find((tour) => tour.id !== KYOTO && book.bookings.some((booking) => booking.tourId === tour.id)) as (typeof book.tours)[number]
    // The list counts what holds the tour: bookings not cancelled.
    const count = book.bookings.filter((booking) => booking.tourId === booked.id && booking.status !== "cancelled").length
    await page.goto("/admin/tours")
    await listReady(page)
    await page.locator(`[data-table='tours'] [data-row-id="${booked.id}"] [data-row-menu]`).click()
    await page.locator('[data-row-action="archive"]').click()
    await expect(page.locator("[data-archive-dialog]")).toContainText(String(count))
    await page.locator("[data-archive-confirm]").click()
    await expect(page.locator('[data-view="archived"] [data-view-count]')).toHaveAttribute("data-view-count", "1")
    await page.goto(`/admin/tours/${booked.id}`)
    await expect(page.locator('[data-tour-state="archived"]').first()).toBeVisible({ timeout: 60_000 })
    await page.locator("[data-restore-tour]").click()
    await expect(page.locator('[data-tour-state="draft"]').first()).toBeVisible()
    await page.locator("[data-publish-tour]").click()
    await expect(page.locator('[data-tour-state="published"]').first()).toBeVisible()
    // A schedule from the builder's last step: off the site until its moment.
    await page.goto(`/admin/tours/${KYOTO}/edit`)
    await builderReady(page)
    await step(page, "review")
    await page.locator('[data-publish-option="schedule"]').click()
    await page.locator("#tb-publishTime").fill("23:59")
    await page.locator("[data-wizard-submit]").click()
    await page.locator("[data-diff-confirm]").click()
    await page.waitForURL(new RegExp(`/admin/tours/${KYOTO}$`), { timeout: 60_000 })
    await expect(page.locator('[data-tour-state="scheduled"]').first()).toBeVisible({ timeout: 60_000 })
  })
})

test.describe("destinations, extras and stays", () => {
  test("a destination's climate in Jalali months in Persian; an edit is written and read back", async ({ page }) => {
    await prepare(page, { theme: "dark" })
    await page.goto("/fa/admin/destinations/dst-kyoto")
    await page.locator("[data-climate-table]").waitFor({ timeout: 60_000 })
    await expect(page.locator("[data-climate-table] thead th").nth(1)).toHaveText("فروردین")
    await expect(page.locator("[data-climate-month]").first()).toHaveAttribute("data-climate-month", "4")
    const cell = page.locator('[data-climate-cell="high-4"]')
    const value = Number(await cell.inputValue())
    await cell.fill(String(value + 2))
    await page.locator("[data-destination-save]").click()
    await expect(page.locator("[data-sonner-toast]").last()).toBeVisible()
    await page.reload()
    await expect(page.locator('[data-climate-cell="high-4"]')).toHaveValue(String(value + 2), { timeout: 60_000 })
  })

  test("a stay's room type is added and read back in its peek", async ({ page }) => {
    await prepare(page)
    const stay = live().stays[0] as ReturnType<typeof live>["stays"][number]
    await page.goto("/admin/stays")
    await page.locator(`[data-table='stays'] [data-row-id="${stay.id}"]`).click()
    const form = page.locator(`[data-stay-form="${stay.id}"]`)
    await form.locator("[data-add-room]").click()
    const index = stay.roomTypes.length
    await form.locator(`#tb-rooms-${index}-name-en`).fill("Garden suite")
    await form.locator(`#tb-rooms-${index}-name-fa`).fill("سوئیت باغ")
    await form.locator("[data-stay-save]").click()
    await expect(toast(page)).toBeVisible()
    // A reload keeps the peek in the address (P7a.5): it opens again on the stay, read from the book.
    await page.reload()
    await expect(page.locator(`[data-stay-form="${stay.id}"] [data-room]`)).toHaveCount(index + 1, { timeout: 60_000 })
  })

  test("an unknown id gets its designed answer and a malformed one is a 404", async ({ page }) => {
    await prepare(page)
    await page.goto("/admin/tours/tr-no-such-tour")
    await expect(page.locator('[data-catalog-not-found="tr-no-such-tour"]')).toBeVisible({ timeout: 60_000 })
    await page.goto("/admin/destinations/dst-atlantis")
    await expect(page.locator('[data-catalog-not-found="dst-atlantis"]')).toBeVisible({ timeout: 60_000 })
    for (const path of ["/admin/tours/not-a-tour", "/admin/tours/NOPE!/edit", "/admin/destinations/kyoto", "/admin/preview/tours/x"]) {
      const response = await page.request.get(path)
      expect(response.status(), path).toBe(404)
    }
  })
})

test.describe("everywhere", () => {
  for (const lang of ["en", "fa"] as const) {
    test(`${lang}: the eight pages answer 200 with noindex, read in their direction, with Persian digits in Persian, and pass axe`, async ({ page }) => {
      test.setTimeout(300_000)
      const problems = watch(page)
      const urls = urlsOf(page)
      await prepare(page, { theme: lang === "fa" ? "dark" : "light", reduced: true })
      for (const path of ["/admin/tours", "/admin/tours/new", `/admin/tours/${KYOTO}`, `/admin/tours/${KYOTO}/edit`, "/admin/destinations", "/admin/destinations/dst-kyoto", "/admin/extras", "/admin/stays"]) {
        const response = await page.goto(at(lang, path))
        expect(response?.status(), path).toBe(200)
        expect(await page.locator('meta[name="robots"]').getAttribute("content"), path).toMatch(/noindex/)
        await expect(page.locator("html")).toHaveAttribute("dir", lang === "fa" ? "rtl" : "ltr")
        await page.locator("[data-row-id], [data-wizard], [data-tour-overview], [data-destination-editor]").first().waitFor({ timeout: 60_000 })
        if (lang === "fa") expect(await page.locator("main").innerText(), path).toMatch(/[۰-۹]/)
        const scroll = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
        expect(scroll, path).toBeLessThanOrEqual(0)
        const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()
        expect(axe.violations.filter((item) => item.impact === "serious" || item.impact === "critical").map((item) => `${path}: ${item.id} ${item.nodes[0]?.target}`)).toEqual([])
      }
      expect(problems).toEqual([])
      expect(urls.filter((url) => /@example|%40|\+44|7700/.test(url))).toEqual([])
    })
  }

  test("with storage blocked the builder still builds a tour for the page view", async ({ page }) => {
    test.setTimeout(180_000)
    await prepare(page, { blockStorage: true })
    await page.goto("/admin/tours/new")
    await builderReady(page)
    await page.locator("#tb-title-en").fill("Storm Coast")
    await expect(page.locator("#tb-slug")).toHaveValue("storm-coast")
    await expect(page.locator("[data-autosave]")).toBeVisible()
  })
})

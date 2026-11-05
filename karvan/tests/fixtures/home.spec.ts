import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import { headerLanded } from "./settle"

/** The home page (P4a), in installed Chrome, against the fixture build. Links to routes not built yet answer 404 when hovered: P5a onward build them, and P8 proves none is left. */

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
    if (message.type() === "error" && !/404/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}

async function visit(page: Page, path = "/") {
  await page.goto(path)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
}

/** Scrolls an element's section into view the way a person does, and lets the glide end. */
async function reach(page: Page, selector: string) {
  const top = await page.locator(selector).first().evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
  await page.evaluate((y) => window.scrollTo({ top: y - 120, behavior: "instant" }), top)
  await page.waitForTimeout(700)
}

const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 160)}`)).toEqual([])
}

const scrollThrough = async (page: Page) => {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: "instant" })
      await new Promise((resolve) => setTimeout(resolve, 90))
    }
    window.scrollTo({ top: 0, behavior: "instant" })
  })
  await page.waitForTimeout(600)
  await headerLanded(page)
}

test("metadata and structured data: canonical, hreflang, the book's rating, and an FAQ that matches the page", async ({ request }) => {
  for (const [path, canonical] of [
    ["/", 'rel="canonical" href="http://localhost:6600"'],
    ["/fa", 'rel="canonical" href="http://localhost:6600/fa"'],
  ] as const) {
    const html = await (await request.get(path)).text()
    expect(html).toContain(canonical)
    expect(html).toContain('hrefLang="fa"')
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => JSON.parse(match[1] as string))
    const graph = blocks.find((block) => block["@graph"])["@graph"]
    expect(graph[0].aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: 4.5, reviewCount: 880 })
    expect(graph[1].potentialAction["@type"]).toBe("SearchAction")
    const faq = blocks.find((block) => block["@type"] === "FAQPage")
    expect(faq.mainEntity.length).toBe(5)
    expect(html).toContain(faq.mainEntity[0].name)
  }
})

const showing = async (page: Page) => Number(await page.locator('[data-slide][aria-current="true"]').getAttribute("data-slide"))

test.describe("hero", () => {
  test("the first photo never goes back to its blur: a slow image still paints straight in, while a card's image waits and fades", async ({ page }) => {
    await fresh(page)
    await page.route(/hero-1\.webp/, async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 2500))
      await route.continue()
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    const photo = page.locator('[data-photo="hero-1"]').first()
    expect(await photo.getAttribute("data-state")).not.toBe("pending")
    await page.waitForFunction(() => document.querySelector<HTMLImageElement>('[data-photo="hero-1"] img')?.complete, undefined, { timeout: 15_000 })
    expect(await photo.getAttribute("data-state")).not.toBe("pending")
    expect(await photo.locator("img").evaluate((img) => getComputedStyle(img).opacity)).toBe("1")
  })

  test("opens on hero-1, in the server's HTML, and only that photo is in the first document", async ({ request }) => {
    const html = await (await request.get("/")).text()
    expect(html).toContain("hero-1.webp")
    expect(html).not.toContain("heroes%2Fhero-2.webp")
    expect(html).not.toContain("heroes%2Fhero-3.webp")
  })

  test("crossfades by fading only the incoming picture, and the indicators work from the keyboard", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    const stage = page.locator("[data-hero-stage]")
    // The clock runs from first paint, and on a loaded machine the page is ready after a slide or two; a whole round is 42 s. Focus holds it, so what's showing can be read from there (LESSONS P5a.24).
    await page.locator('[data-slide="0"]').focus()
    const from = await showing(page)
    const next = page.locator(`[data-slide="${(from + 1) % (await page.locator("[data-slide]").count())}"]`)
    // Every frame of the fade, from before the key: the fade lasts 1.68 s, and on a loaded machine two checks after the key took longer than that (LESSONS P5a.24).
    await page.evaluate(() => {
      const record = window as never as { __fade: number[][] }
      record.__fade = []
      const sample = () => {
        const layers = [...document.querySelectorAll("[data-hero-layer][data-shown]")]
        if (layers.length === 2) record.__fade.push(layers.map((layer) => Number(getComputedStyle(layer).opacity)))
        requestAnimationFrame(sample)
      }
      requestAnimationFrame(sample)
    })
    await page.keyboard.press("ArrowRight")
    await expect(next).toHaveAttribute("aria-current", "true")
    await expect(next).toBeFocused()
    // While the new picture fades in, the old one stays fully opaque under it, in every frame.
    const fade = () => page.evaluate(() => (window as never as { __fade: number[][] }).__fade)
    await expect.poll(async () => (await fade()).length).toBeGreaterThan(0)
    const frames = await fade()
    expect(frames.filter(([old]) => old !== 1)).toEqual([])
    expect(frames.some(([, incoming]) => (incoming as number) < 1)).toBe(true)
    // Afterwards one layer is left, plus the next slide getting ready.
    await page.waitForFunction(() => document.querySelectorAll("[data-hero-layer][data-shown]").length === 1, undefined, { timeout: 8000 })
    await expect(stage).toBeVisible()
    await page.keyboard.press("ArrowLeft")
    await expect(page.locator(`[data-slide="${from}"]`)).toHaveAttribute("aria-current", "true")
    expect(problems).toEqual([])
  })

  test("advances by itself, holds on the pause button and on the words, not on the bare photograph", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    const timerState = () => page.locator(".hero-timer").evaluate((element) => getComputedStyle(element).animationPlayState)
    await page.mouse.move(1300, 300)
    expect(await timerState()).toBe("running")
    // On the words: held.
    await page.locator("#home-title").hover()
    await expect.poll(timerState).toBe("paused")
    await page.mouse.move(1300, 300)
    await expect.poll(timerState).toBe("running")
    // The real control.
    const pause = page.locator(".hero-pause")
    await pause.click()
    await expect(pause).toHaveAttribute("aria-pressed", "true")
    await page.mouse.move(1300, 300)
    await expect.poll(timerState).toBe("paused")
    const before = await page.locator(".hero-timer").evaluate((element) => getComputedStyle(element).transform)
    await page.waitForTimeout(500)
    expect(await page.locator(".hero-timer").evaluate((element) => getComputedStyle(element).transform)).toBe(before)
    await pause.click()
    // The pointer is still on the controls, which hold it by themselves.
    await expect.poll(timerState).toBe("paused")
    // Read while it's held: the steps above took long enough on a loaded machine for the slides to have moved on from the first (LESSONS P5a.24).
    const from = await showing(page)
    const next = (from + 1) % (await page.locator("[data-slide]").count())
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await page.mouse.move(1300, 300)
    await expect.poll(timerState).toBe("running")
    // It reaches the next slide with no help.
    await expect(page.locator(`[data-slide="${next}"]`)).toHaveAttribute("aria-current", "true", { timeout: 15_000 })
  })

  test("a page that wakes after the first slide's time still moves on: the bar's end isn't lost", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    // The bar runs from first paint in the server's HTML. Hold back the code that listens for its end until well after it.
    await page.route("**/_next/static/chunks/**", async (route) => {
      const response = await route.fetch()
      if ((await response.text()).includes("data-hero-stage")) await new Promise((done) => setTimeout(done, 10_000))
      await route.fulfill({ response })
    })
    await visit(page)
    await expect(page.locator('[data-slide="1"]')).toHaveAttribute("aria-current", "true", { timeout: 20_000 })
    await expect(page.locator('[data-hero-layer="1"][data-shown]').first()).toBeAttached({ timeout: 20_000 })
  })

  test("a slide chosen during a fade arrives, however slowly its picture loads", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.route(/hero-3\.webp/, async (route) => {
      await new Promise((done) => setTimeout(done, 4000))
      await route.continue()
    })
    await visit(page)
    // The pointer stays on the controls, which holds the clock.
    await page.locator('[data-slide="1"]').click()
    await page.locator('[data-hero-layer="1"][data-shown]').first().waitFor({ state: "attached", timeout: 20_000 })
    await page.locator('[data-slide="2"]').click()
    await expect(page.locator('[data-slide="2"]')).toHaveAttribute("aria-current", "true")
    await expect(page.locator('[data-hero-layer="2"][data-shown]').first()).toBeAttached({ timeout: 20_000 })
  })

  test("the route line mirrors in RTL", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/fa")
    await page.locator("[data-route-from]").waitFor({ state: "attached" })
    const scale = await page.locator("[data-hero-route]").evaluate((element) => getComputedStyle(element).scale)
    expect(scale).toMatch(/^-1/)
    // The first city is on the right in Persian.
    const first = await page.locator('[data-slide="0"]').boundingBox()
    const second = await page.locator('[data-slide="1"]').boundingBox()
    expect(first!.x).toBeGreaterThan(second!.x)
  })

  test("reduced motion: one still photograph, a drawn line, no drift, no timer, no pause button", async ({ page }) => {
    await fresh(page)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await page.locator("[data-route-from]").waitFor({ state: "attached" })
    await page.mouse.move(1300, 300)
    await page.waitForTimeout(9500)
    await expect(page.locator('[data-slide="0"]')).toHaveAttribute("aria-current", "true")
    await expect(page.locator("[data-hero-layer][data-shown]")).toHaveCount(1)
    expect(await page.locator(".hero-drift").first().evaluate((element) => getComputedStyle(element).animationName)).toBe("none")
    expect(await page.locator(".hero-route-reveal").evaluate((element) => getComputedStyle(element).strokeDashoffset)).toMatch(/^0/)
    await expect(page.locator(".hero-pause")).toBeHidden()
    // A person's choice still works, at once.
    await page.locator('[data-slide="2"]').click()
    await page.waitForFunction(() => document.querySelector('[data-hero-layer="2"][data-shown]'), undefined, { timeout: 15_000 })
  })
})

test.describe("sections", () => {
  test("tabs, rails and the FAQ work from the keyboard", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-destinations")
    const first = page.locator("#explorer-region-asia")
    await first.focus()
    await page.keyboard.press("ArrowRight")
    await expect(page.locator("#explorer-region-europe")).toHaveAttribute("aria-selected", "true")
    await expect(page.locator("#explorer-region-europe")).toBeFocused()
    await expect(page.locator("#explorer-region-panel [data-destination-card]").first()).toBeVisible()
    await page.keyboard.press("End")
    await expect(page.locator("#explorer-region-oceania")).toHaveAttribute("aria-selected", "true")
    await expect(page.locator("#explorer-region-panel [data-destination-card]")).toHaveCount(2)

    await reach(page, "#tour-rail-trending")
    await page.locator("#tour-rail-trending").focus()
    await page.keyboard.press("ArrowRight")
    await expect(page.locator("#tour-rail-bestSellers")).toHaveAttribute("aria-selected", "true")
    await expect(page.locator("#tour-rail-panel [data-tour-card]").first()).toBeVisible()
    const rail = page.locator("#tour-rail-panel ul.rail")
    await rail.focus()
    await page.keyboard.press("ArrowRight")

    await reach(page, "#home-faq")
    await page.locator("[data-faq-item] summary").first().focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-faq-item]").first()).toHaveAttribute("open", "")
    await page.keyboard.press("Enter")
    await expect(page.locator("[data-faq-item]").first()).not.toHaveAttribute("open", "")
    expect(problems).toEqual([])
  })

  test("FAQ search: finds in Persian with an Arabic ي, says when there's nothing, and clears", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/fa")
    await reach(page, "#home-faq")
    await page.waitForTimeout(1200)
    const input = page.locator("[data-faq-input]")
    await input.fill("پيش‌پرداخت")
    await expect(page.locator("[data-faq-item]:visible").first()).toBeVisible()
    await input.fill("زززقق")
    await expect(page.locator("[data-faq-empty]")).toBeVisible()
    await expect(page.locator("[data-faq-item]:visible")).toHaveCount(0)
    await expect(page.locator("[data-faq-status]")).not.toHaveText("")
    await page.locator("[data-faq-clear]").click()
    await expect(page.locator("[data-faq-empty]")).toBeHidden()
    await expect(page.locator("[data-faq-item]:visible").first()).toBeVisible()
    await expect(input).toBeFocused()
    await page.locator('[data-topic="visas"]').click()
    await expect(page.locator('[data-faq-group="visas"]')).toBeVisible()
    await expect(page.locator('[data-faq-group="booking"]')).toBeHidden()
  })

  test("the review filter shows one destination's reviews, and a Persian review on an English page is marked", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-reviews")
    await page.waitForTimeout(1500)
    const chip = page.locator("[data-review-chips] button").nth(1)
    const place = await chip.getAttribute("data-place")
    await chip.click()
    await expect(chip).toHaveAttribute("aria-pressed", "true")
    const shown = page.locator(`[data-review-wall] li:visible`)
    expect(await shown.count()).toBeGreaterThan(0)
    for (const item of await shown.all()) expect(await item.getAttribute("data-place")).toBe(place)
    await page.locator("[data-review-chips] button").first().click()
    await expect(page.locator('article[lang="fa"][dir="rtl"]').first()).toBeAttached()
  })

  test("a photo story plays, pauses and says what it is: no dead play button", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "[data-story-player]")
    const player = page.locator("[data-story-player]").first()
    const button = player.locator("button")
    await button.click()
    await expect(player).toHaveAttribute("data-playing", "")
    await expect(player.locator(".story-progress > span")).not.toHaveCount(0)
    await expect(player.locator(".story-progress [data-done]")).toHaveCount(1, { timeout: 8000 })
    await button.click()
    await expect(player).not.toHaveAttribute("data-playing", "")
  })

  test("every number agrees with the book: the hero, the wall and the footer say the same rating", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    const digits = (text: string | null) => (text ?? "").match(/\d[\d.,]*/g)?.join(" ")
    const hero = digits(await page.locator("[data-hero-rating]").textContent())
    const footer = digits(await page.locator("[data-footer-rating]").textContent())
    expect(footer).toContain(hero?.split(" ")[0])
    expect(hero).toBe("4.5 880")
    await expect(page.locator("[data-rating-summary]")).toContainText("880")
  })

  test("Persian: no Latin digit in the home page's own text", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/fa")
    const text = await page.locator("#main-content").evaluate((root) => {
      const clone = root.cloneNode(true) as HTMLElement
      // Reviews written in English, wordmarks, codes, and what's Latin on purpose.
      for (const element of clone.querySelectorAll('[lang="en"], [dir="ltr"], code, script, [data-trip-console], .sr-only')) element.remove()
      return clone.textContent ?? ""
    })
    // TRC-20 is the network's name in the FAQ's payment answer, Latin in Persian too.
    expect((text.match(/[^\s]*[0-9][^\s]*/g) ?? []).filter((word) => !word.includes("TRC-20"))).toEqual([])
  })
})

test.describe("cards", () => {
  test("save and compare from a card last across a reload", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#tour-rail-panel")
    const card = page.locator("#tour-rail-panel [data-tour-card]").first()
    await card.getByRole("button", { name: /save/i }).click()
    await card.getByRole("button", { name: /compare/i }).click()
    await page.waitForTimeout(300)
    await page.reload()
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    await reach(page, "#tour-rail-panel")
    const again = page.locator("#tour-rail-panel [data-tour-card]").first()
    await expect(again.locator('button[aria-pressed="true"]')).toHaveCount(2)
  })

  test("a card has one tab stop for its link, the button sits at the same height in a row, and hover fetches the next photo only then", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#tour-rail-panel")
    const cards = page.locator("#tour-rail-panel [data-tour-card]")
    const boxes = await cards.evaluateAll((list) => list.slice(0, 4).map((card) => ({ height: card.getBoundingClientRect().height, cta: card.querySelector(".tour-card-cta")!.getBoundingClientRect().top - card.getBoundingClientRect().top })))
    expect(new Set(boxes.map((box) => Math.round(box.height))).size).toBe(1)
    expect(new Set(boxes.map((box) => Math.round(box.cta))).size).toBe(1)
    const first = cards.first()
    expect(await first.locator("img").count()).toBe(1)
    await first.hover({ position: { x: 120, y: 90 } })
    await expect.poll(() => first.locator("img").count()).toBeGreaterThan(1)
  })

  test("the long Persian title and tomans fit a narrow card, with nothing cut in a number", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/fa/fixtures/cards")
    const card = page.locator('[data-fixture="narrow"] [data-tour-card]')
    await expect(card).toBeVisible()
    const clipped = await card.locator("span.truncate").evaluateAll((spans) => spans.filter((span) => span.scrollWidth > span.clientWidth + 1).map((span) => span.textContent))
    expect(clipped).toEqual([])
    await expect(card).toContainText("میلیون")
    for (const variant of ["list", "compact"]) await expect(page.locator(`[data-fixture="${variant}"] [data-tour-card="${variant}"]`).first()).toBeVisible()
  })

  test("save still works with storage blocked, and the page stands", async ({ page }) => {
    const problems = watch(page)
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new Error("blocked")
        },
      })
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#tour-rail-panel")
    const card = page.locator("#tour-rail-panel [data-tour-card]").first()
    await card.getByRole("button", { name: /save/i }).click()
    await expect(card.locator('button[aria-pressed="true"]')).toHaveCount(1)
    expect(problems).toEqual([])
  })
})

test.describe("coupon", () => {
  test("copying tears the stub off, confirms, and puts the code on the clipboard", async ({ page, context }) => {
    await fresh(page)
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-offers")
    const coupon = page.locator("[data-ticket-coupon]").first()
    const code = await coupon.getAttribute("data-ticket-coupon")
    await coupon.locator(".ticket-coupon-stub").click()
    await expect(coupon).toHaveAttribute("data-status", "copied")
    await expect(coupon.locator('[role="status"]')).toContainText(code!)
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(code)
    await expect(coupon).toHaveAttribute("data-status", "idle", { timeout: 6000 })
  })

  test("with the clipboard blocked it says so, selects the code, and doesn't celebrate", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: () => Promise.reject(new Error("denied")) } })
      document.execCommand = () => false
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-offers")
    const coupon = page.locator("[data-ticket-coupon]").first()
    const code = await coupon.getAttribute("data-ticket-coupon")
    await coupon.locator(".ticket-coupon-stub").click()
    await expect(coupon).toHaveAttribute("data-status", "failed")
    await expect(coupon.locator('[role="status"]')).toContainText(code!)
    expect(await page.evaluate(() => getSelection()?.toString())).toBe(code)
    expect(await coupon.locator(".ticket-coupon-stub").evaluate((element) => getComputedStyle(element).opacity)).toBe("1")
    await expect(page.locator('canvas[style*="position: fixed"]')).toHaveCount(0)
  })

  test("where navigator.clipboard doesn't exist (a LAN link is not a secure context), the old way still copies", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: undefined })
      ;(window as unknown as { __copied: boolean }).__copied = false
      document.execCommand = (command: string) => {
        ;(window as unknown as { __copied: boolean }).__copied = command === "copy"
        return true
      }
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-offers")
    const coupon = page.locator("[data-ticket-coupon]").first()
    await coupon.locator(".ticket-coupon-stub").click()
    await expect(coupon).toHaveAttribute("data-status", "copied")
    expect(await page.evaluate(() => (window as unknown as { __copied: boolean }).__copied)).toBe(true)
  })

  test("reduced motion gets a plain confirmation: no tear and no confetti", async ({ page, context }) => {
    await fresh(page)
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-offers")
    const coupon = page.locator("[data-ticket-coupon]").first()
    await coupon.locator(".ticket-coupon-stub").click()
    await expect(coupon).toHaveAttribute("data-status", "copied")
    expect(await coupon.locator(".ticket-coupon-stub").evaluate((element) => getComputedStyle(element).transform)).toBe("none")
    await expect(page.locator('canvas[style*="position: fixed"]')).toHaveCount(0)
  })

  test("terms open on a click and close on Escape and outside, in the DOM only while open", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-offers")
    const coupon = page.locator("[data-ticket-coupon]").first()
    const info = coupon.locator(".ticket-coupon-info button")
    await page.mouse.move(2, 2)
    await expect(coupon.locator('[role="tooltip"]')).toHaveCount(0)
    await info.focus()
    await page.keyboard.press("Enter")
    await expect(coupon.locator('[role="tooltip"]')).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(coupon.locator('[role="tooltip"]')).toHaveCount(0)
  })
})

test.describe("globe", () => {
  test("loads in view on a desktop, stops off-screen, and pins sit on the sphere", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    let cobeRequested = 0
    page.on("response", async (response) => {
      if (response.url().includes(".js") && (await response.body().catch(() => Buffer.alloc(0))).includes("createProgram")) cobeRequested += 1
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await page.waitForTimeout(800)
    expect(cobeRequested, "no globe at first load").toBe(0)
    await expect(page.locator("[data-globe-canvas]")).toHaveCount(0)
    await reach(page, "#home-destinations")
    await page.locator("[data-globe-canvas][data-ready]").waitFor({ state: "attached", timeout: 20_000 })
    expect(cobeRequested).toBeGreaterThan(0)
    await page.locator("#explorer-region-africa").click()
    await expect(page.locator('[data-pin="maasai-mara"]')).toHaveAttribute("data-on", "")
    expect(problems).toEqual([])
  })

  test("a phone gets tabs and a rail, and never asks for the globe", async ({ page }) => {
    await fresh(page)
    let cobe = false
    page.on("response", async (response) => {
      if (response.url().includes(".js") && (await response.body().catch(() => Buffer.alloc(0))).includes("createProgram")) cobe = true
    })
    await page.setViewportSize({ width: 390, height: 844 })
    await visit(page)
    await reach(page, "#home-destinations")
    await page.waitForTimeout(1500)
    expect(cobe).toBe(false)
    await expect(page.locator("[data-globe-canvas]")).toHaveCount(0)
    await expect(page.locator("#explorer-region-panel [data-destination-card]").first()).toBeVisible()
  })

  test("no WebGL: the still map stays and its pins work", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type.startsWith("webgl")) return null
        return (original as (...args: unknown[]) => unknown).call(this, type, ...rest)
      } as typeof original
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-destinations")
    await page.locator('[data-pins="still"]').waitFor({ state: "attached", timeout: 15_000 })
    await expect(page.locator("[data-globe-canvas]")).toHaveCount(0)
    await expect(page.locator("[data-explorer-still] .world-dots-land")).toBeVisible()
    await page.locator('[data-pin="cape-town"]').hover({ force: true })
    await expect(page.locator('[data-pin-preview="cape-town"]')).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator('[data-pin-preview="cape-town"]')).toHaveCount(0)
    expect(problems).toEqual([])
  })

  test("reduced motion: the still map, no canvas", async ({ page }) => {
    await fresh(page)
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await reach(page, "#home-destinations")
    await page.locator('[data-pins="still"]').waitFor({ state: "attached", timeout: 15_000 })
    await expect(page.locator("[data-globe-canvas]")).toHaveCount(0)
  })
})

test.describe("weight, prefetch, and never blank", () => {
  test("no request for the book until intent, and no RSC request on load or on a scroll with the pointer away", async ({ page }) => {
    await fresh(page)
    const big: string[] = []
    let rsc = 0
    page.on("request", (request) => {
      if (request.url().includes("_rsc=")) rsc += 1
    })
    page.on("response", async (response) => {
      if (response.request().resourceType() !== "script") return
      const body = await response.body().catch(() => null)
      if (body && body.length > 250_000) big.push(response.url())
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    await page.mouse.move(2, 450)
    await page.waitForTimeout(1000)
    expect(rsc, "on load").toBe(0)
    for (let step = 0; step < 14; step++) {
      await page.mouse.wheel(0, 900)
      await page.waitForTimeout(160)
    }
    await page.waitForTimeout(800)
    expect(big, "the 125 KB book, or anything like it").toEqual([])
    expect(rsc, "after scrolling").toBe(0)
  })

  test("sections are there after a fast scroll, an anchor jump and the back button", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    const visibleHeadings = () =>
      page.locator("#main-content h2").evaluateAll((headings) =>
        headings
          .filter((heading) => {
            const box = heading.getBoundingClientRect()
            return box.top >= 0 && box.bottom <= innerHeight
          })
          .map((heading) => {
            let opacity = 1
            for (let element: Element | null = heading; element; element = element.parentElement) opacity *= Number(getComputedStyle(element).opacity)
            return opacity
          }),
      )
    // Fast: straight to the bottom, then look back at everything on the way up.
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
    await page.waitForTimeout(400)
    for (const anchor of ["#home-reviews", "#home-offers", "#home-tours"]) {
      await page.evaluate((id) => document.querySelector(id)!.scrollIntoView({ block: "center", behavior: "instant" }), anchor)
      await page.waitForTimeout(250)
      const seen = await visibleHeadings()
      expect(seen.length, anchor).toBeGreaterThan(0)
      for (const opacity of seen) expect(opacity, anchor).toBeGreaterThan(0.9)
    }
    // Back from another page: restored scroll, not blank.
    await page.evaluate(() => document.querySelector("#home-offers")!.scrollIntoView({ block: "center", behavior: "instant" }))
    await page.goto("/design-system")
    await page.goBack()
    await page.waitForTimeout(800)
    await page.evaluate(() => document.querySelector("#home-offers")!.scrollIntoView({ block: "center", behavior: "instant" }))
    await page.waitForTimeout(250)
    for (const opacity of await visibleHeadings()) expect(opacity).toBeGreaterThan(0.9)
  })

  test("the scrollytelling doesn't trap the wheel and the page keeps moving through its release", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page)
    const how = await page.locator(".how").evaluate((element) => {
      const box = element.getBoundingClientRect()
      return { top: box.top + window.scrollY, height: box.height }
    })
    await page.evaluate((y) => window.scrollTo({ top: y - 300, behavior: "instant" }), how.top)
    await page.mouse.move(2, 450)
    await page.waitForTimeout(400)
    let last = await page.evaluate(() => window.scrollY)
    const stageTops: number[] = []
    for (let step = 0; step < 24; step++) {
      await page.mouse.wheel(0, 180)
      await page.waitForTimeout(220)
      const now = await page.evaluate(() => window.scrollY)
      expect(now, "every wheel moves the page").toBeGreaterThan(last)
      last = now
      stageTops.push(await page.locator(".how-stage").evaluate((element) => Math.round(element.getBoundingClientRect().top)))
    }
    // The stage holds at the top, then leaves by exactly as much as the page moves: no jump larger than one wheel's glide.
    let largest = 0
    for (let index = 1; index < stageTops.length; index++) largest = Math.max(largest, Math.abs((stageTops[index] as number) - (stageTops[index - 1] as number)))
    expect(largest).toBeLessThan(260)
    expect(stageTops).toContain(0)
  })

  for (const [width, height] of [
    [390, 844],
    [1440, 900],
  ] as const) {
    for (const path of ["/", "/fa"]) {
      test(`CLS 0 on ${path} at ${width}, through a whole scroll`, async ({ page }) => {
        await fresh(page)
        await page.addInitScript(() => {
          ;(window as unknown as { __cls: number }).__cls = 0
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
              if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value
            }
          }).observe({ type: "layout-shift", buffered: true })
        })
        await page.setViewportSize({ width, height })
        await visit(page, path)
        await page.mouse.move(2, height / 2)
        await page.waitForTimeout(800)
        await scrollThrough(page)
        const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
        expect(cls).toBeLessThan(0.0015)
      })
    }
  }
})

test.describe("accessibility and overflow", () => {
  for (const width of [390, 768, 1366, 1440, 1600]) {
    for (const path of ["/", "/fa"]) {
      test(`axe and no sideways scroll on ${path} at ${width}`, async ({ page }) => {
        await fresh(page, { theme: path === "/fa" ? "dark" : "light" })
        await page.setViewportSize({ width, height: 900 })
        await visit(page, path)
        await scrollThrough(page)
        await page.waitForTimeout(800)
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0)
        await axe(page, `${path} ${width}`)
      })
    }
  }
})

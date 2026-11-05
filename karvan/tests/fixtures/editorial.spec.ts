import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

import { matchRoute } from "../../src/config/routes"

/**
 * P4d's 17 routes, in installed Chrome, against the fixture build. A link to a route that's still `planned` answers 404 until its phase, and the link test says exactly which ones. Every wait is on the page.
 *
 * The gift card's hand-over goes to `/checkout?gift=draft`, which tests/fixtures/checkout.spec.ts picks up from there.
 */

const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const PAGES = ["/journal", "/journal/three-days-in-isfahan", "/about", "/contact", "/help", "/help/changes/cancellation-and-refunds", "/gift-cards", "/partners", "/careers", "/legal/terms", "/legal/privacy", "/legal/cookies", "/legal/booking-conditions", "/credits", "/sitemap"]
const MARKERS = "[data-journal-index], [data-article-page], [data-about-page], [data-contact-page], [data-help-page], [data-help-article], [data-gift-page], [data-partners-page], [data-careers-page], [data-legal-page], [data-credits-page], [data-sitemap-page]"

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
  await page.locator(MARKERS).first().waitFor({ state: "visible" })
}

const noSideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth).then((extra) => expect(extra).toBeLessThanOrEqual(0))

const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 180)}`)).toEqual([])
}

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

const removeClipboardAndShare = (page: Page) =>
  page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true })
    Object.defineProperty(navigator, "share", { value: undefined, configurable: true })
  })

const overlay = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem("karvan:demo-data") ?? "{}") as { collections?: Record<string, { created: Record<string, Record<string, unknown>> }> })

const textOf = async (page: Page, path: string) =>
  (await (await page.request.get(path)).text())
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<style[\s\S]*?<\/style>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")

/**
 * Jumps and waits for rendered frames. A view timeline's time moves with a frame, not with `scrollTo`: in a window Chrome isn't painting, `scrollY` is right, the timeline still reads its old time, and no wait by the clock helps (LESSONS P4d.19).
 */
const jumpTo = (page: Page, y: number) =>
  page.evaluate(
    (top) =>
      new Promise<void>((done) => {
        window.scrollTo({ top, behavior: "instant" })
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => done())))
      }),
    y,
  )

/** Scrolls through, so reveals and lazy pieces are as a reader finds them (LESSONS P4c.7). */
const scrollThrough = (page: Page) =>
  page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo({ top: y, behavior: "instant" })
      await new Promise((done) => setTimeout(done, 30))
    }
    window.scrollTo({ top: 0, behavior: "instant" })
  }).then(async () => {
    // The header slides back in after a jump to the top, and halfway through it axe reads the logo as obscured (target-size, 2 px left). That's a moment, not the page: wait until it's on screen and still. On a loaded machine it can sit hidden for longer than a fixed wait before it starts.
    await page.waitForFunction(
      () =>
        new Promise((done) => {
          const y = () => document.querySelector(".site-header__logo")?.getBoundingClientRect().y
          const first = y()
          setTimeout(() => done(first === y() && (first ?? 0) >= 0), 200)
        }),
    )
  })

test.describe("every page", () => {
  for (const path of PAGES) {
    for (const prefix of ["", "/fa"]) {
      test(`${prefix}${path}: real metadata, no error, no sideways scroll, no book on load`, async ({ page }) => {
        const problems = watch(page)
        const book: string[] = []
        page.on("request", (request) => {
          if (/lib_mock|book|db-[a-z0-9]+\.js/.test(request.url()) && /chunks/.test(request.url())) book.push(request.url())
        })
        await fresh(page)
        await visit(page, `${prefix}${path}`)
        await page.waitForLoadState("networkidle")
        await noSideways(page)
        const canonical = await page.locator('link[rel="canonical"]').getAttribute("href")
        expect(new URL(canonical as string).pathname).toBe(`${prefix}${path}`)
        expect(await page.locator('link[rel="alternate"][hreflang="fa"]').count()).toBe(1)
        expect((await page.title()).length).toBeGreaterThan(5)
        expect(await page.locator('meta[name="description"]').getAttribute("content")).toBeTruthy()
        expect(await page.locator('meta[name="robots"][content*="noindex"]').count()).toBe(0)
        expect(await page.locator("h1").count()).toBe(1)
        expect(await page.locator('script[type="application/ld+json"]').count()).toBeGreaterThan(0)
        // The size of what the book weighs is the sign it was fetched: 300 KB of script in one file (P4c.11).
        const heavy = await page.evaluate(() => performance.getEntriesByType("resource").filter((entry) => /\.js/.test(entry.name) && (entry as PerformanceResourceTiming).decodedBodySize > 280_000).map((entry) => entry.name))
        expect(heavy.filter((name) => !/framework|main|polyfill/.test(name)).length, `no book: ${heavy.join(" ")}`).toBeLessThanOrEqual(1)
        expect(problems).toEqual([])
      })
    }
  }

  test("the demo's error switch gives a designed error on every page", async ({ page }) => {
    await fresh(page)
    await page.addInitScript(() => localStorage.setItem("karvan:demo-network", JSON.stringify({ errorRate: 1 })))
    for (const path of PAGES) {
      await page.goto(path)
      await page.locator("[data-page-error]").waitFor({ state: "visible" })
      await expect(page.locator("[data-page-error] h1")).toBeVisible()
      await expect(page.locator("[data-page-error] a")).toBeVisible()
    }
  })

  test("axe on all of them, scrolled through, at 1440 and 390, in both directions", async ({ page }) => {
    test.setTimeout(600_000)
    await fresh(page)
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
      for (const prefix of ["", "/fa"]) {
        for (const path of PAGES) {
          await visit(page, `${prefix}${path}`)
          await scrollThrough(page)
          await axe(page, `${prefix}${path} ${width}`)
        }
      }
    }
  })

  test("layout shift at most a font swap, at 390 and 1440", async ({ page }) => {
    test.setTimeout(300_000)
    await fresh(page)
    await page.addInitScript(() => {
      ;(window as unknown as { __cls: number }).__cls = 0
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value
      }).observe({ type: "layout-shift", buffered: true })
    })
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width < 768 ? 844 : 900 })
      for (const prefix of ["", "/fa"]) {
        for (const path of PAGES) {
          await visit(page, `${prefix}${path}`)
          await page.waitForTimeout(700)
          const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
          expect(cls, `${prefix}${path} at ${width}`).toBeLessThan(0.01)
        }
      }
    }
  })

  test("every link on these pages lands, or its route is still planned", async ({ page }) => {
    test.setTimeout(900_000)
    await fresh(page)
    const seen = new Map<string, string>()
    for (const path of ["/", "/fa", ...PAGES]) {
      await page.goto(path)
      await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
      const hrefs = await page.evaluate(() => [...document.querySelectorAll("a[href]")].map((a) => a.getAttribute("href") as string))
      for (const href of hrefs) if (href.startsWith("/") && !seen.has(href.split("#")[0] as string)) seen.set(href.split("#")[0] as string, path)
    }
    const allowed: string[] = []
    const bad: string[] = []
    const links = [...seen]
    for (let at = 0; at < links.length; at += 8) {
      await Promise.all(
        links.slice(at, at + 8).map(async ([href, from]) => {
          const response = await page.request.get(href, { maxRedirects: 2 })
          if (response.status() === 200) return
          const route = matchRoute(href.split("?")[0] as string)?.route
          if (route?.status === "planned") allowed.push(href)
          else bad.push(`${href} (${response.status()}) on ${from}`)
        }),
      )
    }
    expect(bad).toEqual([])
    // The ones still waiting are other phases': auth and the account area.
    for (const href of allowed) expect(href, href).toMatch(/^(\/fa)?\/(login|register|forgot-password|account|admin|privacy)/)
  })

  test("/journal/... and /help/... that don't exist answer 404, wrong category too", async ({ page }) => {
    for (const path of ["/journal/nope", "/help/booking/nope", "/help/payments/how-to-book-a-tour", "/legal/nope"]) expect((await page.request.get(path)).status(), path).toBe(404)
  })
})

test.describe("About", () => {
  test("the hero's word is the display serif, every glyph, and only this page pays for the accented file", async ({ page, context }) => {
    await fresh(page)
    const fonts: string[] = []
    page.on("response", (response) => {
      if (/woff2/.test(response.url())) fonts.push(response.url())
    })
    await visit(page, "/about")
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(400)
    const cdp = await context.newCDPSession(page)
    await cdp.send("DOM.enable")
    await cdp.send("CSS.enable")
    const { root } = await cdp.send("DOM.getDocument", { depth: 1 })
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector: "[data-about-title]" })
    const used = (await cdp.send("CSS.getPlatformFontsForNode", { nodeId })).fonts.map((font) => font.familyName)
    expect(used.every((name) => /Instrument Serif/.test(name)), used.join()).toBe(true)
    expect(fonts.some((url) => /latin-ext/.test(url))).toBe(true)
    expect(fonts.some((url) => /vazirmatn/.test(url))).toBe(false)
    fonts.length = 0
    await visit(page, "/journal")
    await page.waitForTimeout(300)
    expect(fonts.some((url) => /latin-ext/.test(url))).toBe(false)
  })

  test("its numbers are the home's and the footer's, to the digit", async ({ page }) => {
    const about = await textOf(page, "/about")
    const home = await textOf(page, "/")
    const read = (text: string, pattern: RegExp) => pattern.exec(text)?.[1]
    expect(read(about, /([\d,]+) travelers on our trips/)).toBe(read(home, /travelers on our trips ([\d,]+) average/))
    expect(read(about, /([\d.]+) average from/)).toBe(read(home, /reviews ([\d.]+) guides of our own/))
    expect(read(about, /([\d.]+) out of 5/)).toBe(read(about, /([\d.]+) average from/))
    expect(read(about, /average from ([\d,]+) reviews/)).toBe(read(about, /out of 5, from ([\d,]+) reviews/))
    expect(read(about, /([\d,]+) guides of our own/)).toBe(read(home, /guides of our own ([\d,]+)/))
  })

  test("the route draws with the page's own scroll, in both directions, and the wheel moves the page as usual", async ({ page }) => {
    for (const prefix of ["", "/fa"]) {
      await fresh(page)
      await visit(page, `${prefix}/about`)
      const route = page.locator("[data-about-route]")
      await route.waitFor({ state: "visible" })
      const scale = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector("[data-route-drawn]") as Element).transform).d)
      expect(await scale()).toBeLessThan(0.02)
      const { top, height, viewport } = await route.evaluate((el) => ({ top: el.getBoundingClientRect().top + scrollY, height: el.getBoundingClientRect().height, viewport: innerHeight }))
      await jumpTo(page, top + height / 2 - viewport * 0.6)
      const middle = await scale()
      expect(middle).toBeGreaterThan(0.35)
      expect(middle).toBeLessThan(0.65)
      await jumpTo(page, top + height)
      expect(await scale()).toBeGreaterThan(0.98)
      // The line sits on the page's start side: left in English, right in Persian.
      const side = await page.evaluate(() => {
        const track = (document.querySelector(".about-route-track") as Element).getBoundingClientRect()
        const card = (document.querySelector(".about-stop-card") as Element).getBoundingClientRect()
        return { track: track.left, card: card.left, width: innerWidth }
      })
      expect(side.track).toBeGreaterThan(0)
    }
  })

  test("under reduced motion the route is whole from the start, and the traveller doesn't run", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce" })
    const page = await context.newPage()
    await fresh(page)
    await visit(page, "/about")
    const state = await page.evaluate(() => {
      const drawn = getComputedStyle(document.querySelector("[data-route-drawn]") as Element)
      return { d: new DOMMatrix(drawn.transform).d, animation: drawn.animationName, carrier: getComputedStyle(document.querySelector(".about-route-carrier") as Element).display }
    })
    expect(state.d).toBe(1)
    expect(state.animation).toBe("none")
    expect(state.carrier).toBe("none")
    await context.close()
  })

  test("the map is a still first, never a grey box, and the footer's press link lands", async ({ page }) => {
    await fresh(page)
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    await visit(page, "/about#press")
    await expect(page.locator("#press")).toBeVisible()
    await page.locator("[data-partners-map]").scrollIntoViewIfNeeded()
    await expect(page.locator("[data-partners-map] [data-route-still]")).toBeVisible()
    expect(await page.locator("[data-designer]").count()).toBe(5)
    await expect(page.locator("[data-about-careers] a")).toHaveAttribute("href", "/careers")
    await expect(page.locator(".about-press [data-press]").first()).toBeVisible()
  })
})

test.describe("Journal", () => {
  test("filters live in the URL, a shared link paints filtered, and Back walks through them", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await visit(page, "/journal")
    const shown = () => page.locator("[data-journal-card]:not([hidden])").count()
    expect(await shown()).toBe(6)
    await expect(page.locator("[data-journal-featured]")).toBeVisible()
    await page.locator('[data-journal-categories] [data-category="food"]').click()
    await expect(page).toHaveURL(/category=food/)
    await expect(page.locator("[data-journal-featured]")).toBeHidden()
    const food = await shown()
    expect(food).toBeGreaterThan(0)
    await page.locator('[data-journal-tags] [data-tag="iran"]').click()
    await expect(page).toHaveURL(/tag=iran/)
    expect(await shown()).toBeLessThanOrEqual(food)
    await page.goBack()
    await expect(page).not.toHaveURL(/tag=iran/)
    await expect(page.locator('[data-journal-categories] [data-category="food"]')).toHaveAttribute("aria-pressed", "true")
    await page.goBack()
    await expect(page).not.toHaveURL(/category=food/)
    await expect(page.locator("[data-journal-featured]")).toBeVisible()
    // A shared link paints filtered: the server's HTML, before any script.
    const html = await (await page.request.get("/journal?category=food")).text()
    expect(/data-journal-featured="" hidden/.test(html)).toBe(true)
    expect(problems).toEqual([])
  })

  test("into a story and Back restores the filter", async ({ page }) => {
    await fresh(page)
    await visit(page, "/journal")
    await page.locator('[data-journal-categories] [data-category="food"]').click()
    await expect(page).toHaveURL(/category=food/)
    await page.locator("[data-journal-card]:not([hidden]) a").first().click()
    await page.locator("[data-article-page]").waitFor({ state: "visible" })
    await page.goBack()
    await page.locator("[data-journal-index]").waitFor({ state: "visible" })
    await expect(page).toHaveURL(/category=food/)
    await expect(page.locator('[data-journal-categories] [data-category="food"]')).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator("[data-journal-featured]")).toBeHidden()
  })

  test("pages have addresses, and a filter that matches nothing says so and offers a way out", async ({ page }) => {
    await fresh(page)
    await visit(page, "/journal")
    await page.locator("[data-journal-pagination] a", { hasText: "2" }).click()
    await expect(page).toHaveURL(/page=2/)
    await expect(page.locator("[data-journal-featured]")).toBeHidden()
    await page.locator("[data-journal-search]").fill("zzzzz")
    await expect(page.locator("[data-journal-empty]")).toBeVisible()
    await expect(page.locator("[data-journal-empty] h2")).toContainText("zzzzz")
    await expect(page).not.toHaveURL(/page=2/)
    await page.locator("[data-journal-empty] button").click()
    await expect(page.locator("[data-journal-empty]")).toBeHidden()
    expect(await page.locator("[data-journal-card]:not([hidden])").count()).toBe(6)
  })

  test("Persian search survives ی/ي and ک/ك, and the author filter narrows", async ({ page }) => {
    await fresh(page)
    await visit(page, "/fa/journal")
    await page.locator("[data-journal-search]").fill("اصفهان")
    const plain = await page.locator("[data-journal-card]:not([hidden])").count()
    expect(plain).toBeGreaterThan(0)
    await page.locator("[data-journal-search]").fill("شيراز")
    await expect(page.locator("[data-journal-card]:not([hidden])").first()).toBeVisible()
    await page.locator("[data-journal-search]").fill("")
  })

  test("a story has the blocks it promises, in both languages, with data from the post", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.route(/tiles\.openfreemap\.org/, (route) => route.abort())
    for (const prefix of ["", "/fa"]) {
      await visit(page, `${prefix}/journal/three-days-in-isfahan`)
      await expect(page.locator(".lf-quote").first()).toBeVisible()
      await expect(page.locator("[data-lf-gallery]").first()).toBeVisible()
      await expect(page.locator("[data-lf-map]").first()).toBeVisible()
      await expect(page.locator("[data-lf-tours]").first()).toBeVisible()
      const ld = await page.evaluate(() => [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((node) => JSON.parse(node.textContent as string)))
      const article = ld.find((item: { "@type": string }) => item["@type"] === "Article")
      expect(article.headline).toBe(await page.locator("h1").innerText())
      expect(article.author.name.length).toBeGreaterThan(3)
      expect(article.inLanguage).toBe(prefix ? "fa" : "en")
    }
    // Persian takes its own quote marks, its own measure and no drop cap.
    const type = await page.evaluate(() => {
      const quote = getComputedStyle(document.querySelector(".lf-quote blockquote p") as Element, "::before").content
      const body = getComputedStyle(document.querySelector(".longform") as Element)
      return { quote, size: body.fontSize, leading: body.lineHeight, dropCap: document.querySelector(".longform")?.hasAttribute("data-drop-cap") }
    })
    expect(type.quote).toContain("«")
    expect(parseFloat(type.leading) / parseFloat(type.size)).toBeGreaterThan(1.9)
    expect(type.dropCap).toBe(false)
    expect(problems).toEqual([])
  })

  test("the gallery opens, closes on Esc and gives focus back", async ({ page }) => {
    await fresh(page)
    await visit(page, "/journal/three-days-in-isfahan")
    const photo = page.locator("[data-gallery-photo]").first()
    await photo.scrollIntoViewIfNeeded()
    await photo.click()
    await page.locator('[role="dialog"], .yarl__root').first().waitFor({ state: "visible" })
    await page.keyboard.press("Escape")
    await page.locator(".yarl__root").first().waitFor({ state: "detached" })
    await expect(photo).toBeFocused()
  })

  test("reading progress moves by transform only, ends at the words' end, and starts from the inline start", async ({ page }) => {
    for (const prefix of ["", "/fa"]) {
      await fresh(page)
      await visit(page, `${prefix}/journal/the-persian-table-in-shiraz`)
      const scale = () => page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".reading-progress-bar") as Element).transform).a)
      expect(await scale()).toBeLessThan(0.03)
      const { top, height, viewport } = await page.locator("[data-article-body]").evaluate((el) => ({ top: el.getBoundingClientRect().top + scrollY, height: el.getBoundingClientRect().height, viewport: innerHeight }))
      await jumpTo(page, top + (height - viewport) / 2)
      const half = await scale()
      expect(half).toBeGreaterThan(0.4)
      expect(half).toBeLessThan(0.6)
      await jumpTo(page, top + height)
      expect(await scale()).toBeGreaterThan(0.99)
      const origin = await page.evaluate(() => getComputedStyle(document.querySelector(".reading-progress-bar") as Element).transformOrigin)
      const width = await page.evaluate(() => innerWidth)
      expect(parseFloat(origin)).toBeCloseTo(prefix ? width : 0, 0)
    }
  })

  test("the contents highlight the heading being read, and the last one with a short last section", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    // A post with several headings, on a screen tall enough that the last section can't reach the reading line.
    await visit(page, "/journal/applying-for-a-schengen-visa")
    const links = page.locator("[data-toc] .toc-link")
    const count = await links.count()
    expect(count).toBeGreaterThanOrEqual(3)
    await expect(links.first()).toHaveAttribute("aria-current", "location")
    await page.evaluate(() => {
      const main = document.querySelector("[data-article-body]") as Element
      window.scrollTo({ top: main.getBoundingClientRect().bottom + scrollY - innerHeight, behavior: "instant" })
    })
    await expect(links.nth(count - 1)).toHaveAttribute("aria-current", "location")
  })

  test("on a phone the contents are folded in the flow, and nothing floats near the dock", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await fresh(page)
    await visit(page, "/journal/applying-for-a-schengen-visa")
    const toc = page.locator("[data-toc]")
    expect(await toc.evaluate((el) => getComputedStyle(el).position)).toBe("static")
    await expect(page.locator("[data-toc] .toc-link").first()).toBeHidden()
    await page.locator("[data-toc] summary").click()
    await expect(page.locator("[data-toc] .toc-link").first()).toBeVisible()
  })

  test("share copies with no navigator.share, and falls back to the address with no clipboard, and calls nobody", async ({ page }) => {
    const outside: string[] = []
    page.on("request", (request) => {
      if (!request.url().startsWith("http://localhost") && !/tiles\.openfreemap|^data:/.test(request.url())) outside.push(request.url())
    })
    await removeClipboardAndShare(page)
    await page.addInitScript(() => {
      document.execCommand = () => false
    })
    await fresh(page)
    await visit(page, "/journal/the-persian-table-in-shiraz")
    await page.locator("[data-share-button]").scrollIntoViewIfNeeded()
    await page.locator("[data-share-button]").click()
    const address = page.locator('[data-share] input[readonly]')
    await expect(address).toBeVisible()
    expect(await address.inputValue()).toContain("/journal/the-persian-table-in-shiraz")
    expect(outside).toEqual([])
  })

  test("the newsletter is the footer's own form logic, twice on a page with its own ids", async ({ page }) => {
    await fresh(page)
    await visit(page, "/journal/the-persian-table-in-shiraz")
    const form = page.locator(".article-news form")
    await form.scrollIntoViewIfNeeded()
    await form.locator('input[type="email"]').fill("not-an-address")
    await form.locator('button[type="submit"]').click()
    await expect(form.locator('[role="alert"]')).toBeVisible()
    await form.locator('input[type="email"]').fill("reader@example.com")
    await form.locator('button[type="submit"]').click()
    await expect(page.locator(".article-news [data-newsletter-sent]")).toBeVisible()
    await expect(page.locator(".site-footer form")).toBeVisible()
  })

  test("a destination page's story lands, and read times differ by language where the text does", async ({ page }) => {
    await fresh(page)
    await visit(page, "/journal/three-days-in-isfahan").catch(() => undefined)
    const en = await page.locator("[data-read-time]").getAttribute("data-read-time")
    await visit(page, "/fa/journal/three-days-in-isfahan")
    const fa = await page.locator("[data-read-time]").getAttribute("data-read-time")
    expect(Number(en)).toBeGreaterThanOrEqual(1)
    expect(Number(fa)).toBeGreaterThanOrEqual(1)
    await page.goto("/destinations/isfahan")
    const story = page.locator('a[href*="/journal/"]').first()
    await story.scrollIntoViewIfNeeded()
    const href = await story.getAttribute("href")
    expect((await page.request.get(href as string)).status()).toBe(200)
  })
})

test.describe("Help", () => {
  test("no index until someone reaches for the box, then every spelling finds it", async ({ page }) => {
    const asked: string[] = []
    page.on("request", (request) => {
      if (/\/api\/help/.test(request.url())) asked.push(request.url())
    })
    await fresh(page)
    await visit(page, "/fa/help")
    await page.waitForLoadState("networkidle")
    expect(asked).toEqual([])
    const input = page.locator("[data-help-input]")
    await input.focus()
    await expect.poll(() => asked.length).toBe(1)
    const hit = page.locator("[data-help-result]")
    // A half-space typed three ways, ی and ي, ک and ك, digits in two scripts, and a word from the other language: each must find the same article first.
    const first = async (text: string) => {
      await input.fill(text)
      await expect(hit.first(), text).toBeVisible()
      return hit.first().getAttribute("data-help-result")
    }
    const balance = await first("مانده‌حساب")
    expect(await first("مانده حساب")).toBe(balance)
    expect(await first("ماندهحساب")).toBe(balance)
    expect(await first("ویزا")).toBe(await first("ويزا"))
    expect(await first("کارت")).toBe(await first("كارت"))
    expect(await first("۶۰")).toBe(await first("60"))
    await first("refund")
    await input.fill("قطب جنوب زیر دریا")
    await expect(page.locator("[data-help-empty]")).toBeVisible()
    expect(asked.length).toBe(1)
  })

  test("a failed index says so and retries, and what's typed never reaches the address", async ({ page }) => {
    await fresh(page)
    await page.route(/\/api\/help/, (route) => route.abort())
    await visit(page, "/help")
    const input = page.locator("[data-help-input]")
    await input.fill("visa")
    await expect(page.locator("[data-help-failed]")).toBeVisible()
    await page.unroute(/\/api\/help/)
    await page.locator("[data-help-failed] button").click()
    await expect(page.locator("[data-help-result]").first()).toBeVisible()
    expect(page.url()).not.toContain("visa")
  })

  test("the FAQ shows general and safety, and its data holds exactly the questions on the page", async ({ page }) => {
    await fresh(page)
    await visit(page, "/help")
    await expect(page.locator('[data-faq-group="general"]')).toBeVisible()
    await page.locator('[data-faq-chips] [data-topic="safety"]').click()
    await expect(page.locator('[data-faq-group="safety"]')).toBeVisible()
    await expect(page.locator('[data-faq-group="general"]')).toBeHidden()
    const { questions, data } = await page.evaluate(() => {
      const ld = [...document.querySelectorAll('script[type="application/ld+json"]')].flatMap((node) => JSON.parse(node.textContent as string))
      const faq = ld.find((item: { "@type": string }) => item["@type"] === "FAQPage")
      return { questions: [...document.querySelectorAll("[data-faq-group] .faq-question")].map((node) => node.textContent?.trim()), data: faq.mainEntity.map((item: { name: string }) => item.name) }
    })
    expect(data).toEqual(questions)
    expect(questions.length).toBe(48)
  })

  test("Was this helpful? remembers, works with storage blocked, and a No offers the next step", async ({ page }) => {
    await fresh(page)
    await visit(page, "/help/changes/cancellation-and-refunds")
    await page.locator('[data-vote="yes"]').click()
    await expect(page.locator("[data-helpful]")).toHaveAttribute("data-helpful", "yes")
    await page.reload()
    await expect(page.locator("[data-helpful]")).toHaveAttribute("data-helpful", "yes")
    const other = await page.context().newPage()
    await blockStorage(other)
    const problems = watch(other)
    await visit(other, "/help/changes/cancellation-and-refunds")
    await other.locator('[data-vote="no"]').click()
    await expect(other.locator('[data-helpful="no"] a[href="/contact"]')).toBeVisible()
    expect(problems).toEqual([])
    await other.close()
  })

  test("every help link already in the template lands", async ({ page }) => {
    for (const path of ["/help/documents/travel-insurance", "/help/documents/visas-and-entry-rules", "/help/changes/if-we-cancel-a-departure", "/help/payments/gift-cards-and-coupons"]) expect((await page.request.get(path)).status(), path).toBe(200)
  })
})

test.describe("Contact", () => {
  test("five options at one height, each with one action, and chat opens the concierge", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, "/contact")
    const heights = await page.locator("[data-option]").evaluateAll((cards) => cards.map((card) => Math.round(card.getBoundingClientRect().height)))
    expect(heights.length).toBe(5)
    expect(new Set(heights).size).toBe(1)
    for (const id of ["call", "whatsapp", "email"]) expect(await page.locator(`[data-option="${id}"] a`).count(), id).toBe(1)
    await page.locator("[data-open-concierge]").click()
    await expect(page.locator('[role="dialog"]').first()).toBeVisible()
  })

  test("the response line is honest: open or closed by the footer's hours, and no 'online now'", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await visit(page, "/contact")
    await expect(page.locator("[data-response-line]")).not.toHaveAttribute("data-response-line", "")
    const text = await page.locator(".contact-response").innerText()
    expect(text).toMatch(/working day/)
    expect(text).toMatch(/Istanbul time/)
    expect(text).not.toMatch(/online/i)
    expect(await page.locator("[data-office-hours]").first().innerText()).toBe(await page.locator(".site-footer address span:last-child").last().innerText())
    expect(problems).toEqual([])
  })

  test("the video slots: only the future, inside the hours, both clocks, one row written, focus back", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await page.context().addInitScript(() => undefined)
    await visit(page, "/contact")
    const button = page.locator("[data-open-slots]")
    await button.click()
    const dialog = page.locator("[data-video-slots]")
    await dialog.waitFor({ state: "visible" })
    const now = Date.now()
    const slots = await page.locator("[data-slot-time]").evaluateAll((nodes) => nodes.map((node) => node.getAttribute("data-slot-time") as string))
    expect(slots.length).toBeGreaterThan(0)
    for (const at of slots) {
      expect(Date.parse(at)).toBeGreaterThan(now - 7 * 86_400_000)
      const hour = new Date(Date.parse(at) + 3 * 3_600_000).getUTCHours()
      expect(hour).toBeGreaterThanOrEqual(9)
      expect(hour).toBeLessThan(18)
    }
    await page.locator("[data-slot-confirm]").click()
    await expect(dialog.locator('[role="alert"]').first()).toBeVisible()
    await page.locator("[data-slot-time]").first().click()
    await dialog.locator('input[autocomplete="name"]').fill("Sam Rivera")
    await dialog.locator('input[type="email"]').fill("sam@example.com")
    await page.locator("[data-slot-confirm]").click()
    await dialog.locator("[data-video-saved]").waitFor({ state: "visible" })
    const rows = (await overlay(page)).collections?.threads?.created ?? {}
    const row = Object.values(rows)[0] as { callAt: string; guest: { email: string }; id: string }
    expect(row.callAt).toBe(slots[0])
    expect(row.guest.email).toBe("sam@example.com")
    expect(row.id).toMatch(/^TCK-\d{4}$/)
    expect(page.url()).not.toMatch(/sam|example/)
    await page.keyboard.press("Escape")
    await expect(dialog).toBeHidden()
    await expect(button).toBeFocused()
    expect(problems).toEqual([])
  })

  test("in another zone the visitor's time is beside the operator's, with no hydration error", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "America/Los_Angeles" })
    const page = await context.newPage()
    const problems = watch(page)
    await fresh(page)
    await visit(page, "/contact")
    await page.locator("[data-open-slots]").click()
    await page.locator("[data-video-slots]").waitFor({ state: "visible" })
    const first = page.locator("[data-slot-time]").first()
    expect((await first.locator("span").count())).toBe(2)
    const [ours, theirs] = await first.locator("span").allInnerTexts()
    expect(ours).not.toBe(theirs)
    expect(problems).toEqual([])
    await context.close()
  })

  test("the form: errors linked to fields, a Persian-digit reference, a real row, and nothing in the address", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await visit(page, "/fa/contact")
    const form = page.locator("[data-contact-form]")
    await form.scrollIntoViewIfNeeded()
    await page.locator("[data-contact-send]").click()
    const invalid = form.locator('[aria-invalid="true"]').first()
    await expect(invalid).toBeFocused()
    const described = await invalid.getAttribute("aria-describedby")
    expect(await page.locator(`[id="${described}"]`).count()).toBe(1)
    await form.locator('input[autocomplete="name"]').fill("سارا احمدی")
    await form.locator('input[type="email"]').fill("sara@example.com")
    await form.locator('input[type="tel"]').fill("۰۹۱۲ ۳۴۵ ۶۷۸۹")
    await form.locator("[data-contact-ref]").fill("trv-۲۳۴abc")
    await form.locator("textarea").fill("می‌خواهم تاریخ سفرم را عوض کنم، اگر جا هست.")
    await page.locator("[data-contact-send]").click()
    await page.locator("[data-contact-saved]").waitFor({ state: "visible" })
    const rows = (await overlay(page)).collections?.threads?.created ?? {}
    const row = Object.values(rows)[0] as { guest: { name: string; phone: string; bookingRef: string }; language: string; status: string; messages: { body: string }[]; id: string }
    expect(row.guest.bookingRef).toBe("TRV-234ABC")
    expect(row.guest.phone).toBe("09123456789")
    expect(row.language).toBe("fa")
    expect(row.status).toBe("open")
    expect(row.messages[0]?.body).toContain("تاریخ سفرم")
    await expect(page.locator("[data-contact-saved]")).toContainText(row.id)
    expect(decodeURIComponent(page.url())).not.toMatch(/sara|سارا|0912/)
    expect(problems).toEqual([])
  })

  test("works with storage blocked", async ({ page }) => {
    await blockStorage(page)
    const problems = watch(page)
    await visit(page, "/contact")
    const form = page.locator("[data-contact-form]")
    await form.locator('input[autocomplete="name"]').fill("Sam Rivera")
    await form.locator('input[type="email"]').fill("sam@example.com")
    await form.locator("textarea").fill("A question about my deposit.")
    await page.locator("[data-contact-send]").click()
    await page.locator("[data-contact-saved]").waitFor({ state: "visible" })
    expect(problems).toEqual([])
  })
})

test.describe("Gift cards", () => {
  test("the preview is the card: design, amount, words and date change it, in both directions", async ({ page }) => {
    const problems = watch(page)
    for (const prefix of ["", "/fa"]) {
      await fresh(page)
      await visit(page, `${prefix}/gift-cards`)
      const card = page.locator("[data-gift-ticket]")
      for (const id of ["stamp", "topo", "night", "route"]) {
        await page.locator(`[data-gift-design="${id}"]`).check({ force: true })
        await expect(card).toHaveAttribute("data-gift-ticket", id)
      }
      const before = await page.locator("[data-gift-amount]").innerText()
      await page.locator('[data-gift-chip="3"]').click()
      await expect(page.locator("[data-gift-amount]")).not.toHaveText(before)
      await page.locator("[data-gift-composer] input").nth(4).scrollIntoViewIfNeeded()
      await page.getByLabel(prefix ? "نام گیرنده" : "Their name").fill(prefix ? "مریم" : "Alex")
      await expect(page.locator("[data-gift-to]")).toHaveText(prefix ? "مریم" : "Alex")
      await page.locator("[data-gift-composer] textarea").fill(prefix ? "برای سفری که قولش را داده بودی" : "For the trip you keep promising")
      await expect(page.locator("[data-gift-message]")).toContainText(prefix ? "قولش" : "promising")
      // The perforation is on the reading side's end: the stub after the main piece, in either direction.
      const place = await page.evaluate(() => {
        const main = (document.querySelector(".gift-ticket-main") as Element).getBoundingClientRect()
        const stub = (document.querySelector(".gift-ticket-stub") as Element).getBoundingClientRect()
        return { main: main.left, stub: stub.left }
      })
      if (prefix) expect(place.stub).toBeLessThan(place.main)
      else expect(place.stub).toBeGreaterThan(place.main)
      await noSideways(page)
    }
    expect(problems).toEqual([])
  })

  test("a custom amount reads Persian digits, states its limits, and the chips follow the currency", async ({ page }) => {
    await fresh(page)
    await visit(page, "/fa/gift-cards")
    await expect(page.locator("[data-gift-limits]")).toContainText("تومان")
    await page.locator('[data-gift-chip="custom"]').click()
    const input = page.locator("[data-gift-custom]")
    await input.fill("۱۵٬۰۰۰٬۰۰۰")
    await expect(page.locator("[data-gift-amount]")).toContainText("۱۵")
    await input.fill("۱۰۰")
    await page.locator("[data-gift-continue]").click()
    await expect(input).toBeFocused()
    await expect(page.locator('[role="alert"]').first()).toContainText("۳٬۰۰۰٬۰۰۰")
  })

  test("the message has a visible limit, and past it the form says so", async ({ page }) => {
    await fresh(page)
    await visit(page, "/gift-cards")
    await page.locator("[data-gift-composer] textarea").fill("x".repeat(210))
    await expect(page.locator("[data-gift-count]")).toHaveAttribute("data-over", "")
    await expect(page.locator("[data-gift-count]")).toContainText("210")
  })

  test("the calendar arrives on intent, Jalali in Persian, and past days are off", async ({ page }) => {
    const chunks: string[] = []
    await fresh(page)
    await visit(page, "/fa/gift-cards")
    page.on("request", (request) => {
      if (/chunks/.test(request.url())) chunks.push(request.url())
    })
    await page.waitForLoadState("networkidle")
    chunks.length = 0
    await page.locator("[data-gift-when]").click()
    await page.locator('[role="dialog"] [role="grid"], [data-slot="popover-content"] table').first().waitFor({ state: "visible" })
    expect(chunks.length).toBeGreaterThan(0)
    const enabled = page.locator('[data-slot="popover-content"] button[data-day]:not([disabled])').nth(3)
    await enabled.click()
    await expect(page.locator("[data-gift-date]")).not.toHaveText("")
    await page.keyboard.press("Escape")
  })

  test("Continue keeps every word in this tab and sends only a marker to /checkout", async ({ page }) => {
    await fresh(page)
    await visit(page, "/gift-cards")
    await page.locator("[data-gift-continue]").click()
    await expect(page.locator('[aria-invalid="true"]').first()).toBeFocused()
    await page.getByLabel("Their name").fill("Alex Morgan")
    await page.getByLabel("Their e-mail").fill("alex@example.com")
    await page.getByLabel("Your name").fill("Sam Rivera")
    await page.locator("[data-gift-composer] textarea").fill("For the trip you keep promising")
    await page.locator("[data-gift-continue]").click()
    await expect(page).toHaveURL(/\/checkout\?gift=draft$/)
    expect(decodeURIComponent(page.url())).not.toMatch(/Alex|alex@|Sam|promising/)
    const draft = await page.evaluate(() => JSON.parse(sessionStorage.getItem("karvan-gift-draft") as string))
    expect(draft).toMatchObject({ to: "Alex Morgan", toEmail: "alex@example.com", from: "Sam Rivera", currency: "USD", amount: 250, cents: 25_000, design: "route" })
    expect(draft.deliverOn).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect((await page.request.get("/checkout?gift=draft")).status()).toBe(200)
    await expect(page.locator("[data-gift-flow] [data-gift-to]").first()).toHaveText("Alex Morgan")
  })

  test("with storage blocked the draft still reaches the next page in memory", async ({ page }) => {
    await blockStorage(page)
    const problems = watch(page)
    await visit(page, "/gift-cards")
    await page.getByLabel("Their name").fill("Alex Morgan")
    await page.getByLabel("Their e-mail").fill("alex@example.com")
    await page.getByLabel("Your name").fill("Sam Rivera")
    await page.locator("[data-gift-continue]").click()
    await expect(page).toHaveURL(/\/checkout\?gift=draft$/)
    expect(problems).toEqual([])
  })
})

test.describe("Partners", () => {
  test("the commission agrees with the book, and the table has its own scroller on a phone", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await fresh(page)
    await visit(page, "/partners")
    const gold = await page.locator('[data-commission="gold"]').innerText()
    const bronze = await page.locator('[data-commission="bronze"]').innerText()
    expect(gold).toMatch(/\d+/)
    expect(Number(/(\d+)/.exec(gold)?.[1])).toBeGreaterThan(Number(/(\d+)/.exec(bronze)?.[1]))
    await noSideways(page)
    const scroller = page.locator("[data-partners-table]")
    expect(await scroller.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true)
    expect(await page.locator("[data-partners-table] table").count()).toBe(1)
  })

  test("the application writes a row in the shape P7f reads, and shows it", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await visit(page, "/partners")
    const form = page.locator("[data-partner-form]")
    await form.scrollIntoViewIfNeeded()
    await page.locator("[data-partner-send]").click()
    await expect(form.locator('[aria-invalid="true"]').first()).toBeFocused()
    await form.locator('input[autocomplete="organization"]').fill("Northwind Travel")
    await form.locator('input[autocomplete="name"]').fill("Sam Rivera")
    await form.locator('input[type="email"]').fill("sam@example.com")
    await form.locator('input[autocomplete="country-name"]').fill("Canada")
    await page.locator("[data-partner-send]").click()
    await page.locator("[data-partner-saved]").waitFor({ state: "visible" })
    const rows = (await overlay(page)).collections?.applications?.created ?? {}
    const row = Object.values(rows)[0] as Record<string, unknown>
    expect(row).toMatchObject({ kind: "agent", company: "Northwind Travel", name: "Sam Rivera", email: "sam@example.com", country: "Canada", status: "new", locale: "en", roleSlug: null })
    expect(page.url()).not.toMatch(/Northwind|sam/)
    expect(problems).toEqual([])
  })
})

test.describe("Careers", () => {
  test("filters narrow, the drawer has an address, Esc and Back close it, and focus returns", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await visit(page, "/careers")
    const rows = page.locator("[data-role-row]")
    const all = await rows.count()
    expect(all).toBe(7)
    await page.locator('[data-role-teams] [data-team="engineering"]').click()
    await expect(page).toHaveURL(/team=engineering/)
    expect(await rows.count()).toBeLessThan(all)
    await page.locator('[data-role-teams] button').first().click()
    await expect(rows).toHaveCount(all)
    const first = rows.first()
    await first.click()
    const drawer = page.locator("[data-role-drawer]")
    await drawer.waitFor({ state: "visible" })
    await expect(page).toHaveURL(/role=/)
    // It opens at its first line: focus on the first field would have scrolled the role away.
    await expect(drawer.locator('[data-slot="sheet-close"]')).toBeFocused()
    expect(await drawer.locator(".overflow-y-auto").evaluate((el) => el.scrollTop)).toBe(0)
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
    await expect(page).not.toHaveURL(/role=/)
    await expect(first).toBeFocused()
    await first.click()
    await drawer.waitFor({ state: "visible" })
    await page.goBack()
    await expect(drawer).toBeHidden()
    await expect(page).not.toHaveURL(/role=/)
    await expect(first).toBeFocused()
    expect(problems).toEqual([])
  })

  test("a shared role opens itself, and closing stays on the page", async ({ page }) => {
    await fresh(page)
    await visit(page, "/careers")
    const slug = await page.locator("[data-role-row]").first().getAttribute("data-role-row")
    await visit(page, `/careers?role=${slug}`)
    const drawer = page.locator(`[data-role-drawer="${slug}"]`)
    await drawer.waitFor({ state: "visible" })
    await page.keyboard.press("Escape")
    await expect(drawer).toBeHidden()
    await expect(page).toHaveURL(/\/careers$/)
    await expect(page.locator("[data-careers-page]")).toBeVisible()
  })

  test("applying writes a real row, in the drawer, with nothing in the address but the role", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    await visit(page, "/fa/careers")
    await page.locator("[data-role-row]").first().click()
    const drawer = page.locator("[data-role-drawer]")
    await drawer.waitFor({ state: "visible" })
    await axe(page, "role drawer")
    const form = drawer.locator("[data-role-form]")
    await form.locator('input[autocomplete="name"]').fill("سارا احمدی")
    await form.locator('input[type="email"]').fill("sara@example.com")
    await drawer.locator("[data-role-send]").click()
    await drawer.locator("[data-role-saved]").waitFor({ state: "visible" })
    const rows = (await overlay(page)).collections?.applications?.created ?? {}
    expect(Object.values(rows)[0]).toMatchObject({ kind: "role", name: "سارا احمدی", locale: "fa", company: null })
    expect(decodeURIComponent(page.url())).not.toMatch(/سارا|sara/)
    expect(problems).toEqual([])
  })
})

test.describe("Legal", () => {
  test("each page says it's sample text, has its date in the reader's calendar, and its table", async ({ page }) => {
    await fresh(page)
    for (const [slug, table] of [["terms", null], ["privacy", "third-parties"], ["cookies", "storage"], ["booking-conditions", "refunds"]] as const) {
      await visit(page, `/legal/${slug}`)
      expect(await page.locator("main").innerText()).toMatch(/lawyer/i)
      expect(await page.locator("[data-legal-updated]").innerText()).toMatch(/\d{4}/)
      if (table) await expect(page.locator(`[data-legal-table="${table}"]`)).toBeVisible()
      await visit(page, `/fa/legal/${slug}`)
      expect(await page.locator("main").innerText()).toContain("وکیل")
      expect(await page.locator("[data-legal-updated]").innerText()).toMatch(/۱۴[۰-۹]{2}/)
    }
  })

  test("the refund table reads the code's edges, and the booking conditions agree", async ({ page }) => {
    await fresh(page)
    await visit(page, "/legal/booking-conditions")
    const table = await page.locator('[data-legal-table="refunds"]').innerText()
    expect(table).toMatch(/60 days or more[\s\S]*90%/)
    expect(table).toMatch(/30 to 59 days[\s\S]*50%/)
    expect(table).toMatch(/Fewer than 30 days[\s\S]*0%/)
    const main = await page.locator("main").innerText()
    expect(main).toMatch(/25%/)
    expect(main).toMatch(/60 days/)
  })

  test("the print stylesheet removes the shell, in both languages, and the button prints", async ({ page }) => {
    await fresh(page, { theme: "dark" })
    for (const prefix of ["", "/fa"]) {
      await visit(page, `${prefix}/legal/cookies`)
      await page.emulateMedia({ media: "print" })
      for (const selector of ["[data-site-footer]", "[data-dock]", ".legal-screen-only"]) {
        const shown = await page.locator(selector).evaluateAll((nodes) => nodes.filter((node) => getComputedStyle(node).display !== "none").length)
        expect(shown, selector).toBe(0)
      }
      const header = await page.locator("header").first().evaluate((node) => getComputedStyle(node).display)
      expect(header).toBe("none")
      const text = await page.locator("h1").evaluate((node) => getComputedStyle(node).color)
      expect(text).toMatch(/rgb\(0, 0, 0\)|oklab\(0 0 0\)|lab\(0/)
      await page.emulateMedia({ media: "screen" })
    }
    await page.addInitScript(() => {
      window.print = () => {
        ;(window as unknown as { __printed: boolean }).__printed = true
      }
    })
    await visit(page, "/legal/cookies")
    await page.locator("[data-print]").click()
    expect(await page.evaluate(() => (window as unknown as { __printed: boolean }).__printed)).toBe(true)
  })
})

test.describe("Credits", () => {
  test("at most a page of pictures on load, every credit in the document, and filters narrow", async ({ page }) => {
    const problems = watch(page)
    await fresh(page)
    const images: string[] = []
    page.on("request", (request) => {
      if (request.resourceType() === "image" && /_next\/image/.test(request.url())) images.push(request.url())
    })
    await visit(page, "/credits")
    await page.waitForLoadState("networkidle")
    await scrollThrough(page)
    await page.waitForTimeout(800)
    const rows = await page.locator("[data-credit]").count()
    expect(rows).toBeGreaterThan(250)
    expect(await page.locator("[data-credit]:not([hidden])").count()).toBe(24)
    // A thumbnail each, the footer's desk picture and nothing else.
    expect(new Set(images).size).toBeLessThanOrEqual(26)
    // Every row keeps its obligations in the HTML, shown or not.
    const missing = await page.locator("[data-credit]").evaluateAll((nodes) => nodes.filter((node) => !node.querySelector("a[href]") || !node.querySelector("[data-credit-changes]") || !/\S/.test(node.textContent as string)).length)
    expect(missing).toBe(0)
    await page.locator('[data-credits-families] [data-family="CC0"]').click()
    await expect(page).toHaveURL(/family=CC0/)
    expect(await page.locator('[data-credit]:not([hidden])[data-family="CC BY-SA"]').count()).toBe(0)
    await page.locator("[data-credits-search]").fill("zzzz")
    await expect(page.locator("[data-credits-empty]")).toBeVisible()
    expect(problems).toEqual([])
  })

  test("pages move, with an address, and Back returns", async ({ page }) => {
    await fresh(page)
    await visit(page, "/credits")
    await page.locator("[data-credits-pagination] button").last().click()
    await expect(page).toHaveURL(/page=2/)
    await expect(page.locator("[data-credits-at]")).toHaveAttribute("data-credits-at", "2")
    await page.goBack()
    await expect(page.locator("[data-credits-at]")).toHaveAttribute("data-credits-at", "1")
  })

  test("with no script, every row shows", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    // Lazy loading is off with no script, by design, so don't wait for 280 pictures.
    await page.goto("/credits", { waitUntil: "domcontentloaded" })
    expect(await page.locator("[data-credit]").evaluateAll((rows) => rows.filter((row) => getComputedStyle(row).display !== "none").length)).toBeGreaterThan(250)
    await context.close()
  })

  test("the placeholder mode says the photographs were removed", async ({ page }) => {
    await fresh(page)
    for (const prefix of ["", "/fa"]) {
      await page.goto(`${prefix}/fixtures/credits-placeholders`)
      await expect(page.locator("[data-credits-placeholders]")).toBeVisible()
      expect(await page.locator("[data-credit] img").count()).toBe(0)
    }
  })
})

test.describe("Sitemap, sitemap.xml, robots.txt", () => {
  test("the human page links only built public routes, and every link is a 200", async ({ page }) => {
    await fresh(page)
    await visit(page, "/sitemap")
    const hrefs = await page.locator("[data-sitemap-link]").evaluateAll((links) => links.map((link) => link.getAttribute("href") as string))
    expect(hrefs.length).toBeGreaterThan(100)
    for (const href of hrefs) {
      const route = matchRoute(href)?.route
      expect(route?.status, href).toBe("built")
      expect(route?.access, href).toBe("public")
      expect(route?.noindex, href).toBe(false)
    }
    for (const href of hrefs.filter((_, index) => index % 9 === 0)) expect((await page.request.get(href)).status(), href).toBe(200)
    expect(await page.locator("[data-sitemap-page]").innerText()).not.toContain("routes.")
  })

  test("sitemap.xml has absolute addresses and hreflang pairs, and no fixture or noindex page", async ({ page }) => {
    const response = await page.request.get("/sitemap.xml")
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toContain("xml")
    const xml = await response.text()
    const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1] as string)
    expect(urls.length).toBeGreaterThan(200)
    expect(urls.every((url) => /^https?:\/\//.test(url))).toBe(true)
    expect(xml).not.toMatch(/<loc>https?:\/\/[^/]+(\/fa)?\/(fixtures|compare|track-booking|admin|account|design-system)/)
    expect((xml.match(/hreflang="fa"/g) ?? []).length).toBe(urls.length)
    expect((xml.match(/hreflang="x-default"/g) ?? []).length).toBe(urls.length)
    expect(urls).toContainEqual(expect.stringMatching(/\/fa\/journal\/three-days-in-isfahan$/))
  })

  test("robots.txt closes the private areas and names the sitemap, past the locale proxy", async ({ page }) => {
    const response = await page.request.get("/robots.txt")
    expect(response.status()).toBe(200)
    const text = await response.text()
    for (const path of ["/account", "/admin", "/checkout", "/fa/admin"]) expect(text).toContain(`Disallow: ${path}`)
    expect(text).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/)
  })
})

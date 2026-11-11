import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"
import { writeFileSync } from "node:fs"
import { gzipSync } from "node:zlib"

/** The global shell, in installed Chrome, against the fixture build (demo mode on). Each test starts with consent decided unless it says otherwise. */

const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })

async function fresh(page: Page, { consent = true, theme = "light" }: { consent?: boolean; theme?: "light" | "dark" } = {}) {
  // Windows' Transparency effects setting reaches Chrome as prefers-reduced-transparency: test what most visitors get, on any machine.
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, consent, theme }) => {
      try {
        if (!localStorage.getItem("karvan-theme")) localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (consent && !localStorage.getItem("karvan-consent")) localStorage.setItem("karvan-consent", decided)
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, consent, theme },
  )
}

const watch = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    // A link to a route later phases build answers 404 when prefetched on hover. The registry knows them (BUILD-RULES); P8 proves none is left.
    if (message.type() === "error" && !/404/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}

const LONG = "/fixtures/long?photo=hero-2"

/** Goes to a page and waits for the shell to hydrate: a click before that is a click on plain HTML. */
async function visit(page: Page, path: string) {
  await page.goto(path)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
}

/** Lets a Lenis glide finish, so the next wheel really moves the page the other way. */
const glide = (page: Page) => page.waitForTimeout(900)

const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target}`)).toEqual([])
}

test.describe("header", () => {
  test("starts light over a photograph, morphs at 40 px, hides going down, returns going up, and nothing shifts", async ({ page }) => {
    await fresh(page)
    const problems = watch(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    const header = page.locator("[data-site-header]")
    await expect(header).not.toHaveAttribute("data-scrolled")
    const light = await header.evaluate((element) => getComputedStyle(element).color)
    const height = await header.evaluate((element) => element.getBoundingClientRect().height)

    await page.mouse.move(700, 500)
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 40)
      await page.waitForTimeout(60)
    }
    await expect(header).toHaveAttribute("data-scrolled", "")
    // Its box never changes height: only the layers inside it move.
    expect(await header.evaluate((element) => element.getBoundingClientRect().height)).toBe(height)
    await expect.poll(() => header.evaluate((element) => getComputedStyle(element).color)).not.toBe(light)

    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(50)
    }
    await expect(header).toHaveAttribute("data-hidden", "")
    await glide(page)
    await page.mouse.wheel(0, -120)
    await expect(header).not.toHaveAttribute("data-hidden")
    expect(problems).toEqual([])
  })

  test("a tiny reversal at the end of a scroll doesn't flicker it, and keyboard focus brings it back", async ({ page }) => {
    await fresh(page)
    await visit(page, LONG)
    const header = page.locator("[data-site-header]")
    await page.mouse.move(700, 500)
    for (let i = 0; i < 10; i++) {
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(50)
    }
    await expect(header).toHaveAttribute("data-hidden", "")
    await glide(page)
    // Eight pixels back isn't "looking for the header".
    await page.mouse.wheel(0, -8)
    await page.waitForTimeout(400)
    await expect(header).toHaveAttribute("data-hidden", "")
    await page.locator(".site-header__logo").focus()
    await expect(header).not.toHaveAttribute("data-hidden")
  })

  test("the real glass has a blur; a visitor who asked for less transparency gets a solid bar and a stronger scrim, no blur", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    const scrim = page.locator(".site-header__scrim")
    const read = () => scrim.evaluate((element) => ({ filter: getComputedStyle(element).backdropFilter, background: getComputedStyle(element).backgroundColor, console: getComputedStyle(document.querySelector("[data-trip-console]")!).backdropFilter }))
    const glass = await read()
    expect(glass.filter).toContain("blur")
    expect(glass.console).toContain("blur")
    expect(glass.background).toContain("0.62")
    await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "reduce" }] })
    await expect.poll(async () => (await read()).filter).toBe("none")
    const solid = await read()
    expect(solid.background).toContain("0.82")
    expect(solid.console).toBe("none")
  })

  test("a page without a photograph keeps its content below the header, and the tone is right on first paint with no JavaScript", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await page.goto(LONG)
    const over = await page.evaluate(() => ({ color: getComputedStyle(document.querySelector("[data-site-header]")!).color, top: document.querySelector("[data-fixture-hero]")!.getBoundingClientRect().top, header: document.querySelector("[data-site-header]")!.getBoundingClientRect().top }))
    expect(over.top).toBe(over.header) // The hero starts where the header does: it slides under.
    await page.goto("/fixtures/long?tone=page")
    const plain = await page.evaluate(() => {
      const header = document.querySelector("[data-site-header]")!.getBoundingClientRect()
      return { headerBottom: header.bottom, main: document.querySelector("main")!.getBoundingClientRect().top, color: getComputedStyle(document.querySelector("[data-site-header]")!).color }
    })
    expect(plain.main).toBeGreaterThanOrEqual(plain.headerBottom)
    expect(plain.color).not.toBe(over.color)
    await context.close()
  })
})

test.describe("mega menus", () => {
  const trigger = (page: Page, menu: string) => page.locator(`[data-menu-trigger="${menu}"]`)
  const firstItem = (page: Page) => page.locator("#mega-viewport [data-mega-item]").first()

  test.beforeEach(async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  test("the keyboard walks every menu: arrows across, down into it, Escape back to where you were", async ({ page }) => {
    const problems = watch(page)
    await visit(page, LONG)
    await trigger(page, "destinations").focus()

    for (const menu of ["destinations", "tours", "styles"]) {
      await trigger(page, menu).focus()
      await page.keyboard.press("ArrowDown")
      await expect(trigger(page, menu)).toHaveAttribute("aria-expanded", "true")
      await expect(firstItem(page)).toBeFocused()
      await page.keyboard.press("Escape")
      await expect(trigger(page, menu)).toHaveAttribute("aria-expanded", "false")
      await expect(trigger(page, menu)).toBeFocused()
    }

    // Right moves along the bar, and with a menu open the menu follows.
    await trigger(page, "destinations").focus()
    await page.keyboard.press("Enter")
    await expect(trigger(page, "destinations")).toHaveAttribute("aria-expanded", "true")
    await page.keyboard.press("ArrowRight")
    await expect(trigger(page, "tours")).toBeFocused()
    await expect(trigger(page, "tours")).toHaveAttribute("aria-expanded", "true")
    await expect(trigger(page, "destinations")).toHaveAttribute("aria-expanded", "false")

    // Inside a panel the arrows go by what's on screen: right from a tile is the tile beside it.
    await page.keyboard.press("ArrowLeft")
    await page.keyboard.press("ArrowDown")
    const before = await page.evaluate(() => (document.activeElement as HTMLElement).getBoundingClientRect().left)
    await page.keyboard.press("ArrowDown")
    await page.keyboard.press("ArrowRight")
    const after = await page.evaluate(() => (document.activeElement as HTMLElement).getBoundingClientRect().left)
    expect(after).toBeGreaterThan(before)
    expect(problems).toEqual([])
  })

  test("the regions are tabs: moving to one shows its destinations", async ({ page }) => {
    await visit(page, LONG)
    await trigger(page, "destinations").click()
    await page.getByRole("tab", { name: /Oceania/ }).focus()
    await expect(page.locator("#mega-region-panel a")).toHaveCount(2)
    await page.getByRole("tab", { name: /Europe/ }).focus()
    await expect(page.locator("#mega-region-panel a")).toHaveCount(8)
  })

  test("closes on an outside click and on Escape, and keeps its hover grace", async ({ page }) => {
    await visit(page, LONG)
    await trigger(page, "styles").click()
    await expect(page.locator("#mega-viewport a").first()).toBeVisible()
    await page.mouse.click(700, 860)
    await expect(trigger(page, "styles")).toHaveAttribute("aria-expanded", "false")

    // Hover opens after the delay; a click right after it means yes, not close.
    await trigger(page, "tours").hover()
    await expect(trigger(page, "tours")).toHaveAttribute("aria-expanded", "true")
    await trigger(page, "tours").click()
    await expect(trigger(page, "tours")).toHaveAttribute("aria-expanded", "true")
    await page.keyboard.press("Escape")
    await expect(trigger(page, "tours")).toHaveAttribute("aria-expanded", "false")
  })

  test("RTL mirrors it: in Persian the right arrow goes back, and the panel lays out from the right", async ({ page }) => {
    await visit(page, `/fa${LONG}`)
    await trigger(page, "tours").focus()
    await page.keyboard.press("ArrowLeft")
    await expect(trigger(page, "styles")).toBeFocused()
    await page.keyboard.press("ArrowRight")
    await expect(trigger(page, "tours")).toBeFocused()
    await trigger(page, "destinations").click()
    const positions = await page.evaluate(() => {
      const rail = document.querySelector('#mega-viewport [role="tablist"]')!.getBoundingClientRect()
      const tiles = document.querySelector("#mega-region-panel")!.getBoundingClientRect()
      return { rail: rail.left, tiles: tiles.left }
    })
    expect(positions.rail).toBeGreaterThan(positions.tiles)
    // Persian digits everywhere in the menus, and no number cut short in the budget column.
    await page.keyboard.press("Escape")
    for (const menu of ["destinations", "tours", "styles"]) {
      await trigger(page, menu).click()
      await expect(page.locator("#mega-viewport a").first()).toBeVisible()
      await expect.poll(() => page.locator("#mega-viewport").innerText()).not.toMatch(/[0-9]/)
    }
    await trigger(page, "tours").click()
    await page.locator("#mega-viewport a").first().waitFor()
    await page.setViewportSize({ width: 1366, height: 768 })
    const cut = await page.locator("#mega-viewport span.truncate").evaluateAll((spans) => spans.filter((span) => span.scrollWidth > span.clientWidth + 1 && /[۰-۹]/.test(span.textContent ?? "") && !span.closest("section:last-of-type")).map((span) => span.textContent))
    expect(cut.filter((text) => /تا|کمتر|بیشتر/.test(text ?? ""))).toEqual([])
  })

  test("real content: counts, prices and photographs from the book, in the visitor's currency", async ({ page }) => {
    await visit(page, LONG)
    await trigger(page, "destinations").click()
    await expect(page.locator("#mega-region-panel")).toContainText("Kyoto")
    await expect(page.locator("#mega-region-panel")).toContainText(/from \$[\d,]+/)
    await expect(page.locator('#mega-region-panel [data-photo="dest-kyoto-cover"] img')).toBeVisible()
    await trigger(page, "tours").click()
    await expect(page.locator("#mega-viewport")).toContainText("All 48 tours")
    await trigger(page, "styles").click()
    await expect(page.locator("#mega-viewport a")).toHaveCount(8)
  })
})

test.describe("weight and prefetch", () => {
  test("the shell's cost, RSC requests per view, and no book until intent", async ({ browser }, info) => {
    const open = async (path: string) => {
      const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
      await context.addInitScript((decided) => localStorage.setItem("karvan-consent", decided), DECIDED)
      const page = await context.newPage()
      const scripts: { url: string; raw: number; gzip: number }[] = []
      const rsc: string[] = []
      page.on("request", (request) => {
        if (request.url().includes("_rsc=") || request.headers().rsc) rsc.push(request.url())
      })
      page.on("response", async (response) => {
        if (response.request().resourceType() !== "script") return
        const body = await response.body().catch(() => null)
        if (body) scripts.push({ url: response.url(), raw: body.length, gzip: gzipSync(body).length })
      })
      await page.goto(path, { waitUntil: "networkidle" })
      await page.waitForTimeout(2500)
      const total = () => scripts.reduce((sum, row) => ({ raw: sum.raw + row.raw, gzip: sum.gzip + row.gzip }), { raw: 0, gzip: 0 })
      return { context, page, scripts, rsc, total }
    }
    const blank = await open("/fixtures/blank")
    const blankTotal = blank.total()
    await blank.context.close()
    const shell = await open("/fixtures/shell")
    const shellTotal = shell.total()
    const firstLoad = shell.scripts.map((row) => row.url)
    const html = await (await shell.page.request.get("/fixtures/shell")).body()
    const blankHtml = await (await shell.page.request.get("/fixtures/blank")).body()
    const index = await (await shell.page.request.get("/api/shell/en/index")).body()

    // The rest of the page's links stay quiet until reached for.
    const rscOnLoad = shell.rsc.length
    await shell.page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await shell.page.waitForTimeout(1500)
    const rscWithFooter = shell.rsc.length

    // Intent on the palette: it opens with no book.
    const beforePalette = shell.scripts.length
    await shell.page.keyboard.press("Control+k")
    await expect(shell.page.locator("[data-palette]")).toBeVisible()
    await expect(shell.page.locator("[data-palette]")).toContainText("Tours")
    await shell.page.waitForLoadState("networkidle")
    const paletteCost = shell.scripts.slice(beforePalette).reduce((sum, row) => sum + row.gzip, 0)
    const paletteHasBook = shell.scripts.some((row) => row.raw > 250_000 && !firstLoad.includes(row.url))
    await shell.page.keyboard.press("Escape")

    const beforeMenu = shell.scripts.length
    await shell.page.evaluate(() => window.scrollTo(0, 0))
    await shell.page.locator('[data-menu-trigger="destinations"]').click()
    await expect(shell.page.locator("#mega-region-panel a").first()).toBeVisible()
    await shell.page.waitForTimeout(1500)
    const menuCost = shell.scripts.slice(beforeMenu).reduce((sum, row) => sum + row.gzip, 0)
    const rscWithMenu = shell.rsc.length

    const report = {
      blank: blankTotal,
      shell: shellTotal,
      shellAdds: { raw: shellTotal.raw - blankTotal.raw, gzip: shellTotal.gzip - blankTotal.gzip },
      html: { shell: gzipSync(html).length, blank: gzipSync(blankHtml).length, raw: html.length },
      indexGzip: gzipSync(index).length,
      rscOnLoad,
      rscWithFooter,
      rscWithMenu,
      paletteCost,
      paletteHasBook,
      menuCost,
      firstLoad: [...shell.scripts].slice(0, firstLoad.length).sort((a, b) => b.gzip - a.gzip).map((row) => `${row.url.split("/").pop()} ${row.gzip}`),
    }
    await shell.context.close()
    // eslint-disable-next-line no-console
    console.log(`\nSHELL_WEIGHT ${JSON.stringify(report)}`)
    writeFileSync(info.outputPath("shell-weight.json"), JSON.stringify(report, null, 2))
    expect(rscOnLoad, "no route is prefetched on load").toBeLessThanOrEqual(1)
    expect(rscWithFooter, "the footer's links don't prefetch").toBeLessThanOrEqual(1)
    expect(rscWithMenu, "an open menu's dozens of links don't prefetch").toBeLessThanOrEqual(1)
    expect(paletteHasBook, "the palette doesn't load the book").toBe(false)
    // 40 KB until P5b; P5b's session (who, until when, another tab's sign-out) and the sign-in link's way back sit in every page's shell:
    // 41.6 KB measured on its final build (docs/PROGRESS.md, P5b). P8 decides whether to win it back.
    expect(report.shellAdds.gzip, "the shell's first load").toBeLessThanOrEqual(42_500)
  })

  test("no request for the book on load or on scroll, at phone width too", async ({ page }) => {
    await fresh(page, { consent: false })
    await page.setViewportSize({ width: 390, height: 844 })
    const big: string[] = []
    page.on("response", async (response) => {
      if (response.request().resourceType() !== "script") return
      const body = await response.body().catch(() => null)
      if (body && body.length > 250_000) big.push(response.url())
    })
    await page.goto(LONG, { waitUntil: "networkidle" })
    await page.mouse.move(200, 400)
    await page.mouse.wheel(0, 1500)
    await page.waitForTimeout(2500)
    expect(big).toEqual([])
  })
})

test.describe("palette", () => {
  test.beforeEach(async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  test("Ctrl+K opens and closes, / opens unless you're typing, Escape returns focus", async ({ page }) => {
    const problems = watch(page)
    await visit(page, LONG)
    const palette = page.locator("[data-palette]")
    await page.keyboard.press("Control+k")
    await expect(palette).toBeVisible()
    await page.keyboard.press("Control+k")
    await expect(palette).toBeHidden()
    await page.keyboard.press("/")
    await expect(palette).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(palette).toBeHidden()

    await page.locator("[data-palette-trigger]").focus()
    await page.keyboard.press("Enter")
    await expect(palette).toBeVisible()
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-palette-trigger]")).toBeFocused()
    expect(problems).toEqual([])
  })

  test("finds in both languages, shows thumbnails and prices, and ends in Ask Karvan AI", async ({ page }) => {
    await visit(page, LONG)
    await page.keyboard.press("Control+k")
    const palette = page.locator("[data-palette]")
    await palette.waitFor()
    await page.keyboard.type("kyoto")
    await expect(palette.locator("[cmdk-item]").first()).toContainText("Kyoto")
    await expect(palette.locator('[data-photo="dest-kyoto-cover"]').first()).toBeVisible()
    await expect(palette).toContainText(/\$[\d,]+/)
    const last = palette.locator("[cmdk-item]").last()
    await expect(last).toContainText("Ask Karvan AI: kyoto")
    await page.keyboard.press("Control+k")
    await visit(page, `/fa${LONG}`)
    await page.keyboard.press("Control+k")
    await page.locator("[data-palette]").waitFor()
    await page.keyboard.type("Kyoto")
    await expect(page.locator("[data-palette] [cmdk-item]").first()).toContainText("کیوتو")
  })

  test("what's typed while the palette is still loading lands in its input", async ({ page }) => {
    await visit(page, LONG)
    let release = () => {}
    const held = new Promise<void>((resolve) => (release = resolve))
    await page.route("**/api/shell/en/palette", async (route) => {
      await held
      await route.continue()
    })
    await page.keyboard.press("Control+k")
    await page.keyboard.type("kyoto")
    release()
    await expect(page.locator("[data-palette] input")).toHaveValue("kyoto")
  })

  test("Ask Karvan AI carries the question to the concierge, and the toggle-theme action works", async ({ page }) => {
    await visit(page, LONG)
    await page.keyboard.press("Control+k")
    await page.locator("[data-palette]").waitFor()
    await page.keyboard.type("safari under $9000")
    await page.locator("[data-ask-karvan]").click()
    await expect(page.locator("[data-concierge]")).toBeVisible()
    await expect(page.locator("[data-concierge-reply]").first()).toContainText(/tours?/, { timeout: 30_000 })
    await page.keyboard.press("Escape")

    await page.keyboard.press("Control+k")
    await page.locator("[data-palette]").waitFor()
    await page.keyboard.type("theme")
    await page.locator("[cmdk-item]").filter({ hasText: /dark theme/ }).click()
    await expect(page.locator("html")).toHaveClass(/dark/)
  })
})

test.describe("concierge", () => {
  test.beforeEach(async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
  })

  test("answers from the real book with real tours, says what it is, and doesn't block the page", async ({ page }) => {
    const problems = watch(page)
    await visit(page, LONG)
    await page.locator("[data-concierge-trigger]").click()
    const panel = page.locator("[data-concierge]")
    await expect(panel).toContainText("no AI model")
    await panel.locator("[data-concierge-suggestion]").first().click()
    await expect(panel.locator("[data-concierge-tours] li").first()).toBeVisible({ timeout: 30_000 })
    await expect(panel.locator("[data-concierge-tours]")).toContainText(/Tokyo|Kyoto|Japan/)
    // One tour found: nothing to compare, so it isn't offered. Next, a question with several.
    await expect(panel.getByRole("button", { name: "Draft a day-by-day plan" })).toBeVisible()
    await panel.locator("textarea").fill("Honeymoon with beaches and culture")
    await page.keyboard.press("Enter")
    await expect(panel.locator("[data-concierge-reply]").nth(1).locator("[data-concierge-tours] li").nth(1)).toBeVisible({ timeout: 30_000 })
    // The page behind it still works: a button out there still answers.
    await page.locator("[data-save='0']").click()
    await expect(panel).toBeVisible()
    // Follow-ups use what it just showed.
    await panel.getByRole("button", { name: "Draft a day-by-day plan" }).last().click()
    await expect(panel.locator("[data-concierge-plan] li").first()).toBeVisible({ timeout: 30_000 })
    await expect(panel.getByRole("button", { name: "Compare these" }).last()).toBeEnabled({ timeout: 30_000 })
    await panel.getByRole("button", { name: "Compare these" }).last().click()
    await expect(panel.locator("[data-concierge-compare] table")).toBeVisible({ timeout: 30_000 })
    await page.keyboard.press("Escape")
    await expect(panel).toBeHidden()
    await expect(page.locator("[data-concierge-trigger]")).toBeFocused()
    expect(problems).toEqual([])
  })

  test("in natural Persian, and honest when nothing fits", async ({ page }) => {
    await visit(page, `/fa${LONG}`)
    await page.locator("[data-concierge-trigger]").click()
    const panel = page.locator("[data-concierge]")
    await panel.locator("textarea").fill("معنی زندگی چیست")
    await page.keyboard.press("Enter")
    await expect(panel.locator("[data-concierge-reply]").first()).toContainText("فقط از روی تورهای همین سایت", { timeout: 30_000 })
    await expect(panel.locator("[data-concierge-reply]").first().getByRole("button").first()).toBeEnabled({ timeout: 30_000 })
    await panel.locator("textarea").fill("ماه عسل با ساحل و فرهنگ")
    await page.keyboard.press("Enter")
    await expect(panel.locator("[data-concierge-tours] li").first()).toBeVisible({ timeout: 30_000 })
    await expect(panel.locator("[data-concierge-reply]").last()).toContainText("تور پیدا کردم")
  })

  test("reduced motion: the whole answer arrives at once", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await fresh(page)
    await visit(page, LONG)
    await page.locator("[data-concierge-trigger]").click()
    const panel = page.locator("[data-concierge]")
    await panel.locator("[data-concierge-suggestion]").nth(1).click()
    await expect(panel.locator("[data-concierge-reply]").first()).toContainText(/tours?\b/, { timeout: 30_000 })
    // No typewriter: when the first words are there, the sentence is whole.
    const text = (await panel.locator("[data-concierge-reply] p").first().textContent()) as string
    expect(text.endsWith(".")).toBe(true)
    await context.close()
  })
})

test.describe("stores", () => {
  test("wishlist and compare persist across a reload, and hold ids, not copies", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    await page.locator("[data-save='0']").click()
    await page.locator("[data-save='1']").click()
    await page.locator("[data-compare='0']").click()
    await page.locator("[data-compare='1']").click()
    await expect(page.locator('[data-popover-trigger="wishlist"] .header-badge')).toContainText("2")
    await expect(page.locator("[data-compare-tray]")).toBeVisible()

    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-wishlist") as string).state)
    expect(Object.keys(stored).sort()).toEqual(["ids", "places"])
    expect(stored.ids.every((id: unknown) => typeof id === "string")).toBe(true)

    await page.reload()
    await expect(page.locator('[data-popover-trigger="wishlist"] .header-badge')).toContainText("2")
    await expect(page.locator("[data-compare-tray]")).toBeVisible()
    await page.locator('[data-popover-trigger="wishlist"]').click()
    await expect(page.locator("[data-wishlist-panel] li")).toHaveCount(2)
    await expect(page.locator("[data-wishlist-panel] li").first().locator("[data-photo] img")).toBeVisible()
    // Outside click closes, focus returns to the button.
    await page.keyboard.press("Escape")
    await expect(page.locator("[data-wishlist-panel]")).toBeHidden()
    await expect(page.locator('[data-popover-trigger="wishlist"]')).toBeFocused()

    // Compare stops at three.
    await page.locator("[data-compare='2']").click()
    await page.locator("[data-compare='3']").click()
    await expect(page.locator("[data-compare-tray] li")).toHaveCount(3)
    await expect(page.locator('[data-compare-trigger] .header-badge')).toContainText("3")
  })

  test("blocked storage: everything still works, in memory, and the demo says changes won't last", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await context.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("Blocked", "SecurityError")
        },
      })
    })
    const page = await context.newPage()
    const problems = watch(page)
    await visit(page, LONG)
    await page.locator("[data-save='0']").click()
    await expect(page.locator('[data-popover-trigger="wishlist"] .header-badge')).toContainText("1")
    await page.locator("[data-compare='0']").click()
    await expect(page.locator("[data-compare-tray]")).toBeVisible()
    await page.keyboard.press("Control+k")
    await expect(page.locator("[data-palette]")).toBeVisible()
    await page.keyboard.press("Escape")
    await page.locator("[data-demo-trigger]").click()
    await expect(page.locator("[data-demo-navigator]")).toBeVisible()
    await expect(page.locator("[data-demo-not-persistent]")).toBeVisible({ timeout: 20_000 })
    expect(problems).toEqual([])
    await context.close()
  })

  test("the currency switcher changes every price and survives a reload; the language keeps the route and query", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    await page.locator('[data-popover-trigger="locale"]').click()
    const panel = page.locator("[data-locale-panel]")
    await panel.getByPlaceholder("Find a currency").fill("euro")
    await panel.getByRole("radio", { name: /EUR/ }).click()
    await expect(page.locator('[data-popover-trigger="locale"]')).toContainText("EUR")
    await page.keyboard.press("Escape")
    await page.locator('[data-menu-trigger="destinations"]').click()
    await expect(page.locator("#mega-region-panel")).toContainText("€")
    await page.keyboard.press("Escape")
    await page.reload()
    await expect(page.locator('[data-popover-trigger="locale"]')).toContainText("EUR")
    await page.locator('[data-popover-trigger="locale"]').click()
    await page.locator("[data-locale-panel]").getByRole("radio", { name: "فارسی" }).click()
    await expect(page).toHaveURL(/\/fa\/fixtures\/long\?photo=hero-2/)
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
  })

  test("a returning member's header is right on the first paint: no jump from Sign in to the avatar", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: true, viewport: { width: 1440, height: 900 } })
    await context.addInitScript(() => localStorage.setItem("karvan-role", JSON.stringify({ state: { role: "traveler" }, version: 0 })))
    const page = await context.newPage()
    await page.goto(LONG, { waitUntil: "domcontentloaded" })
    await expect(page.locator("html")).toHaveAttribute("data-role", "traveler")
    await expect(page.locator('[data-popover-trigger="account"]')).toBeVisible()
    await expect(page.locator("[data-site-header]").getByRole("link", { name: "Sign in" })).toBeHidden()
    await page.locator('[data-popover-trigger="notifications"]').click()
    await expect(page.locator("[data-notifications-panel]")).toContainText(/unread/i, { timeout: 30_000 })
    await context.close()
  })
})

test.describe("search console", () => {
  test("search writes the URL, and the date in it is the day picked in Tehran, Kiritimati and Los Angeles (UpFork L-VHAN)", async ({ browser }) => {
    for (const timezoneId of ["Asia/Tehran", "Pacific/Kiritimati", "America/Los_Angeles"]) {
      const context = await browser.newContext({ timezoneId, viewport: { width: 1440, height: 900 } })
      const page = await context.newPage()
      await fresh(page)
      await visit(page, LONG)
      await page.locator('[data-search-field="when"]').click()
      const panel = page.locator('[data-search-panel="when"]')
      await expect(panel.locator("table").first()).toBeVisible({ timeout: 30_000 })
      // Two days in the second month shown: always in the future, whatever today is. The cell says which day it is.
      const secondMonth = panel.locator("table").nth(1)
      const start = secondMonth.locator('td[data-day$="-10"]').first()
      const end = secondMonth.locator('td[data-day$="-15"]').first()
      const [startDay, endDay] = [await start.getAttribute("data-day"), await end.getAttribute("data-day")]
      await start.locator("button").click()
      await end.locator("button").click()
      await page.keyboard.press("Escape")
      await page.locator("[data-search-submit]").click()
      await page.waitForURL(/\/tours/)
      const url = new URL(page.url())
      expect(url.searchParams.get("from"), `${timezoneId} from`).toBe(startDay)
      expect(url.searchParams.get("to"), `${timezoneId} to`).toBe(endDay)
      await context.close()
    }
  })

  test("Jalali in Persian, picked in Tehran: the URL holds the Gregorian day of the Jalali day clicked", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Asia/Tehran", viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await fresh(page)
    await visit(page, `/fa${LONG}`)
    await page.locator('[data-search-field="when"]').click()
    const panel = page.locator('[data-search-panel="when"]')
    await expect(panel.locator("table").first()).toBeVisible({ timeout: 30_000 })
    const start = panel.locator("table").nth(1).locator("td:not([data-outside]) button").nth(9)
    const label = (await start.textContent()) as string
    await start.click()
    await page.keyboard.press("Escape")
    await page.locator("[data-search-submit]").click()
    await page.waitForURL(/\/fa\/tours/)
    const from = new URL(page.url()).searchParams.get("from") as string
    // The same day, read in the Persian calendar, is the number on the button clicked.
    const persian = new Intl.DateTimeFormat("fa-IR-u-nu-arabext-ca-persian", { day: "numeric", timeZone: "UTC" }).format(Date.parse(`${from}T00:00:00Z`))
    expect(persian).toBe(label.trim())
    await context.close()
  })

  test("where: type, arrow, enter; travelers: stepper; all without a native input type", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const problems = watch(page)
    await visit(page, LONG)
    await page.locator('[data-search-field="where"]').click()
    const input = page.locator('[data-search-panel="where"] input')
    await expect(input).toBeFocused()
    await input.fill("kyo")
    await expect(page.locator('[data-search-panel="where"] mark').first()).toHaveText(/kyo/i)
    await page.keyboard.press("Enter")
    await expect(page.locator('[data-search-field="where"]')).toContainText("Kyoto")
    await expect(page.locator('[data-search-field="where"]')).toBeFocused()

    await page.locator('[data-search-field="who"]').click()
    const panel = page.locator('[data-search-panel="who"]')
    await panel.getByRole("button", { name: "One more: Children" }).click()
    await expect(panel.locator('[data-stepper="Child 1\'s age"]')).toBeVisible()
    await panel.getByRole("button", { name: "One more: Adults" }).click()
    await page.keyboard.press("Escape")
    await expect(page.locator('[data-search-field="who"]')).toContainText("4 travelers")

    await page.locator("[data-search-submit]").click()
    await page.waitForURL(/\/tours/)
    expect(page.url()).toContain("dest=kyoto")
    expect(page.url()).toContain("adults=3")
    expect(page.url()).toContain("ages=7")
    await page.goBack()
    await page.reload()
    expect(await page.locator('input[type="date"], select, datalist').count()).toBe(0)
    expect(problems).toEqual([])
  })

  test("Jalali in Persian, in a sheet on a phone", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    const page = await context.newPage()
    await fresh(page)
    await visit(page, `/fa${LONG}`)
    await page.locator('[data-search-field="when"]').click()
    const panel = page.locator('[data-search-panel="when"]')
    await expect(panel.locator("table").first()).toBeVisible({ timeout: 30_000 })
    await expect(panel).toContainText(/فروردین|اردیبهشت|خرداد|تیر|مرداد|شهریور|مهر|آبان|آذر|دی|بهمن|اسفند/)
    const box = (await panel.boundingBox()) as { height: number; width: number }
    expect(box.width).toBe(390)
    expect(box.height).toBeGreaterThan(700)
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    await context.close()
  })

  test("the header folds the console into a pill when it scrolls away", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    await page.mouse.move(700, 400)
    const nav = page.getByRole("navigation", { name: "Main" })
    await expect(nav).not.toHaveAttribute("data-away")
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(50)
    }
    await expect(nav).toHaveAttribute("data-away", "true")
    await glide(page)
    await page.mouse.wheel(0, -80)
    await expect(page.locator("[data-site-header]")).not.toHaveAttribute("data-hidden")
    await page.locator('button:has-text("Where to?")').click()
    await expect(page.locator("[data-search-sheet] [data-trip-console]")).toBeVisible()
  })
})

test.describe("demo navigator", () => {
  test("lists all 130 routes, changes role, resets with a warning, and has the only Get Karvan link", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    const problems = watch(page)
    await visit(page, LONG)
    await page.locator("[data-demo-trigger]").click()
    const panel = page.locator("[data-demo-navigator]")
    // 129 to P7b, and P7c's draft preview (/admin/preview/tours/[id]).
    await expect(panel.locator("[data-route-status]")).toHaveCount(130)
    for (const group of ["Site", "Booking", "Auth", "Account", "Admin", "System"]) await expect(panel.locator(`[data-demo-group="${group}"]`)).toBeVisible()
    await expect(panel.locator("[data-get-karvan]")).toHaveAttribute("href", /upfork\.dev\/products\/nextjs-travel-agency-booking-template/)
    expect(await page.locator("[data-get-karvan]").count()).toBe(1)

    await panel.getByRole("radio", { name: "Traveler" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-role", "traveler")
    await expect(page.locator('[data-popover-trigger="account"]')).toBeVisible()
    await panel.getByRole("radio", { name: "Guest" }).click()
    // The sheet is modal, so the header behind it is out of the accessibility tree: look for the element itself.
    await expect(page.locator("[data-site-header] a.when-guest")).toBeVisible()

    await panel.getByRole("radio", { name: "Lapis" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-preset", "lapis")

    // Reset through the overlay: seed a change, confirm, see it gone.
    await page.evaluate(() => localStorage.setItem("karvan:demo-data", JSON.stringify({ v: 1, collections: { reviews: { created: [], patched: {}, removed: [] } } })))
    await page.locator("[data-demo-reset]").click()
    await page.locator("[data-demo-reset-confirm]").click()
    await expect.poll(() => page.evaluate(() => localStorage.getItem("karvan:demo-data"))).toBeNull()

    await panel.locator("[data-demo-errors]").click()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("karvan:demo-network") ?? "{}").errorRate)).toBe(1)
    await panel.locator("[data-demo-errors]").click()
    expect(problems).toEqual([])
  })
})

test.describe("floating things at 390", () => {
  test("everything a thumb reaches for is at least 44 px tall and wide, or has a hit area that is", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await context.addInitScript(() => localStorage.setItem("karvan-role", JSON.stringify({ state: { role: "traveler" }, version: 0 })))
    const page = await context.newPage()
    await fresh(page)
    await visit(page, LONG)
    await page.locator("[data-compare='0']").click()
    await page.locator("[data-compare-tray]").waitFor()
    /** The box a finger can land on: the element's, or a larger one drawn by its ::after, as the Button component does on touch. */
    const measure = (selector: string) =>
      page.evaluate((query) => {
        const small: string[] = []
        for (const element of document.querySelectorAll<HTMLElement>(query)) {
          if (element.offsetParent === null && getComputedStyle(element).position !== "fixed") continue
          const box = element.getBoundingClientRect()
          const after = getComputedStyle(element, "::after")
          const height = Math.max(box.height, after.position === "absolute" ? Number.parseFloat(after.height) || 0 : 0)
          const width = Math.max(box.width, after.position === "absolute" ? Number.parseFloat(after.width) || 0 : 0)
          if (height < 43.5 || width < 43.5) small.push(`${(element.getAttribute("aria-label") ?? element.textContent ?? element.tagName).slice(0, 30)} ${Math.round(width)}x${Math.round(height)}`)
        }
        return small
      }, selector)
    expect(await measure("[data-site-header] a, [data-site-header] button")).toEqual([])
    expect(await measure(".dock button, .dock a")).toEqual([])
    await page.locator("[data-mobile-menu-trigger]").click()
    await page.locator("[data-mobile-menu]").waitFor()
    expect(await measure("[data-mobile-menu] a, [data-mobile-menu] button")).toEqual([])
    await page.keyboard.press("Escape")
    await page.locator('[data-search-field="who"]').click()
    await page.locator('[data-search-panel="who"]').waitFor()
    expect(await measure('[data-search-panel="who"] button')).toEqual([])
    await context.close()
  })

  test("never collide, and with all of them showing the footer's links can still be clicked", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
    await context.addInitScript(() => localStorage.setItem("karvan-role", JSON.stringify({ state: { role: "traveler" }, version: 0 })))
    const page = await context.newPage()
    await visit(page, LONG)
    await page.locator("[data-compare='0']").click()
    await page.locator("[data-compare='1']").click()
    await expect(page.locator("[data-compare-tray]")).toBeVisible()
    await expect(page.locator("[data-cookie-consent]")).toBeVisible({ timeout: 15_000 })
    await page.locator("[data-toast]").click()
    await page.locator("html").evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await page.waitForTimeout(800)
    const toast = page.locator("[data-sonner-toast]").first()

    const boxes = await page.evaluate(() => {
      const named: Record<string, string> = {
        pill: "[data-demo-trigger]",
        concierge: "[data-concierge-trigger]",
        top: ".back-to-top",
        tray: "[data-compare-tray]",
        consent: "[data-cookie-consent]",
        tabs: ".dock-tabs nav",
      }
      return Object.fromEntries(
        Object.entries(named).map(([name, selector]) => {
          const box = document.querySelector(selector)?.getBoundingClientRect()
          return [name, box ? { left: box.left, right: box.right, top: box.top, bottom: box.bottom } : null]
        }),
      )
    })
    const toastBox = await toast.boundingBox()
    const list = Object.entries(boxes).filter(([, box]) => box) as [string, { left: number; right: number; top: number; bottom: number }][]
    if (toastBox) list.push(["toast", { left: toastBox.x, right: toastBox.x + toastBox.width, top: toastBox.y, bottom: toastBox.y + toastBox.height }])
    expect(list.map(([name]) => name).sort()).toEqual(["concierge", "consent", "pill", "tabs", "toast", "top", "tray"])
    const hits: string[] = []
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const [nameA, a] = list[i] as [string, { left: number; right: number; top: number; bottom: number }]
        const [nameB, b] = list[j] as [string, { left: number; right: number; top: number; bottom: number }]
        if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom) hits.push(`${nameA} on ${nameB}`)
      }
    }
    expect(hits).toEqual([])

    // A toast is on top of the page for its four seconds, by design. After that, each footer link, scrolled into view above the dock, is what a
    // finger on it would hit.
    await expect(toast).toBeHidden({ timeout: 15_000 })
    const blocked = await page.evaluate(async () => {
      // A column is a closed accordion on a phone: what it holds can't be hit until it's open.
      for (const details of document.querySelectorAll("[data-site-footer] details")) (details as HTMLDetailsElement).open = true
      const links = [...document.querySelectorAll<HTMLElement>("[data-site-footer] a, [data-site-footer] button, [data-site-footer] summary")].filter((element) => element.offsetParent !== null)
      const dockHeight = Number.parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--dock-h"))
      const covered: string[] = []
      for (const link of links) {
        const y = link.getBoundingClientRect().top + window.scrollY
        window.scrollTo(0, Math.max(0, y - (innerHeight - dockHeight) / 2))
        await new Promise((resolve) => requestAnimationFrame(resolve))
        const box = link.getBoundingClientRect()
        const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2)
        if (!hit || !(link === hit || link.contains(hit) || hit.contains(link))) covered.push(`${link.textContent?.slice(0, 40) ?? link.tagName}, under ${hit?.tagName}.${String(hit?.className).slice(0, 50)}, at y=${Math.round(box.top)} of ${innerHeight}, dock ${dockHeight}`)
      }
      return { covered, total: links.length }
    })
    expect(blocked.total).toBeGreaterThan(15)
    expect(blocked.covered).toEqual([])
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0)
    await context.close()
  })

  test("the consent bar is honest: nothing optional is on, and the choice sticks", async ({ page }) => {
    await visit(page, LONG)
    const consent = page.locator("[data-cookie-consent]")
    await expect(consent).toBeVisible({ timeout: 15_000 })
    await consent.getByRole("button", { name: "Choose for myself" }).click()
    for (const toggle of await consent.getByRole("switch").all()) await expect(toggle).not.toBeChecked()
    await consent.getByRole("button", { name: "Necessary only" }).click()
    await expect(consent).toBeHidden()
    await page.reload()
    await page.waitForTimeout(1800)
    await expect(consent).toBeHidden()
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-consent") as string).state.analytics)).toBe(false)
    await page.locator("[data-cookie-settings]").click()
    await expect(consent).toBeVisible({ timeout: 15_000 })
  })
})

test.describe("other global pieces", () => {
  test("skip link, back to top, offline banner, route progress", async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await fresh(page)
    const problems = watch(page)
    await visit(page, LONG)
    await page.keyboard.press("Tab")
    const skip = page.locator(".skip-link")
    await expect(skip).toBeFocused()
    await page.keyboard.press("Enter")
    await expect(page.locator("#main-content")).toBeFocused()

    const top = page.locator(".back-to-top")
    await expect(top).not.toHaveAttribute("data-visible")
    await page.mouse.move(700, 400)
    for (let i = 0; i < 14; i++) {
      await page.mouse.wheel(0, 200)
      await page.waitForTimeout(40)
    }
    await expect(top).toHaveAttribute("data-visible", "")
    const dash = await top.locator("circle").getAttribute("stroke-dashoffset")
    expect(Number(dash)).toBeLessThan(2 * Math.PI * 21)
    await top.click()
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 8000 }).toBeLessThan(5)

    await context.setOffline(true)
    await expect(page.locator("[data-offline-banner]")).toBeVisible()
    await context.setOffline(false)
    await expect(page.locator("[data-offline-banner]")).toBeHidden()

    // The line runs while a page is on its way and finishes when it arrives.
    const line = page.locator(".route-progress")
    await page.route("**/*_rsc=*", async (route) => {
      await new Promise((resolve) => setTimeout(resolve, 700))
      await route.continue()
    })
    await page.locator(".site-header__logo").click()
    await expect(line).toHaveAttribute("data-state", "running")
    await expect(page).toHaveURL(/localhost:6602\/$/)
    await expect(line).toHaveAttribute("data-state", "done")
    expect(problems).toEqual([])
    await context.close()
  })

  test("reduced motion: the header stays put and the page scrolls natively", async ({ browser }) => {
    const context = await browser.newContext({ reducedMotion: "reduce", viewport: { width: 1440, height: 900 } })
    const page = await context.newPage()
    await fresh(page)
    await visit(page, LONG)
    await page.waitForTimeout(2500)
    expect(await page.evaluate(() => document.documentElement.classList.contains("lenis"))).toBe(false)
    await page.mouse.move(700, 400)
    for (let i = 0; i < 8; i++) {
      await page.mouse.wheel(0, 300)
      await page.waitForTimeout(40)
    }
    const header = page.locator("[data-site-header]")
    await expect(header).toHaveAttribute("data-scrolled", "")
    await expect(header).not.toHaveAttribute("data-hidden")
    await context.close()
  })

  test("the save and compare buttons P4a's cards will use: heart, badge, and the fourth tour refused out loud", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    await page.getByRole("button", { name: "Save the first tour" }).click()
    await expect(page.locator('[data-popover-trigger="wishlist"] .header-badge')).toContainText("1")
    await expect(page.getByRole("button", { name: "Remove the first tour from your wishlist" })).toHaveAttribute("aria-pressed", "true")
    for (const index of [1, 2, 3]) await page.locator(`[data-compare='${index}']`).click()
    await page.getByRole("button", { name: "Add the first tour to compare" }).click()
    await expect(page.locator("[data-sonner-toast]").first()).toContainText("up to 3")
    await expect(page.locator("[data-compare-tray] li")).toHaveCount(3)
  })

  test("recently viewed: empty renders nothing and fetches nothing, then shows in the rail and the palette", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    let indexRequests = 0
    page.on("request", (request) => {
      if (request.url().includes("/api/shell/en/index")) indexRequests++
    })
    await page.goto("/fixtures/shell", { waitUntil: "networkidle" })
    expect(indexRequests).toBe(0)
    await visit(page, LONG)
    await expect(page.locator("[data-recent-rail]")).toHaveCount(0)
    await page.locator("[data-view='0']").click()
    await expect(page.locator("[data-recent-rail] li")).toHaveCount(1)
    await page.reload()
    await expect(page.locator("[data-recent-rail] li")).toHaveCount(1)
    await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
    await page.keyboard.press("Control+k")
    await expect(page.locator("[data-palette]")).toContainText("Recently viewed")
  })

  test("a chunk that can't load tells the visitor and doesn't take the page down, and the next click works", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    await page.route("**/api/shell/en/palette", (route) => route.abort())
    await page.keyboard.press("Control+k")
    await expect(page.locator("[data-sonner-toast]").first()).toContainText("didn't load")
    await expect(page.locator("[data-site-header]")).toBeVisible()
    await page.unroute("**/api/shell/en/palette")
    await page.keyboard.press("Control+k")
    await expect(page.locator("[data-palette]")).toBeVisible()
  })

  test("the theme customizer applies, persists before the first paint, and resets", async ({ page }) => {
    await fresh(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await visit(page, LONG)
    await page.locator("[data-demo-trigger]").click()
    await page.getByRole("button", { name: "Open the theme customizer" }).click()
    const panel = page.locator("[data-customizer]")
    await panel.getByRole("radio", { name: "Sharp" }).click()
    await panel.getByRole("radio", { name: "Compact" }).click()
    await panel.getByRole("radio", { name: "Geist" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-radius", "sharp")
    await expect(page.locator("html")).toHaveAttribute("data-density", "compact")
    await expect(page.locator("html")).toHaveAttribute("data-font-latin", "geist")
    await expect(panel.locator("[data-direction-preview] [dir=rtl]")).toBeVisible()
    await page.reload({ waitUntil: "commit" })
    await expect(page.locator("html")).toHaveAttribute("data-radius", "sharp")
    await page.locator("[data-demo-trigger]").click()
    await page.getByRole("button", { name: "Open the theme customizer" }).click()
    await page.locator("[data-customizer-reset]").click()
    await expect(page.locator("html")).not.toHaveAttribute("data-radius")
  })
})

test.describe("layout shift and accessibility", () => {
  test("CLS 0 at 390 on the home page and the long page, both languages", async ({ browser }) => {
    for (const path of ["/", "/fa", LONG, `/fa${LONG}`]) {
      const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
      const page = await context.newPage()
      await context.addInitScript(() => {
        ;(window as unknown as { __cls: number }).__cls = 0
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean })[]) {
            if (!entry.hadRecentInput) (window as unknown as { __cls: number }).__cls += entry.value
          }
        }).observe({ type: "layout-shift", buffered: true })
      })
      await page.goto(path, { waitUntil: "networkidle" })
      await page.waitForTimeout(2500)
      const cls = await page.evaluate(() => (window as unknown as { __cls: number }).__cls)
      expect(cls, path).toBeLessThan(0.0005)
      await context.close()
    }
  })

  const variants: [string, number, "light" | "dark"][] = [
    ["", 1440, "light"],
    ["/fa", 390, "dark"],
  ]
  for (const [prefix, width, theme] of variants) {
    test(`axe, ${prefix || "/en"} ${width} ${theme}: the page, the footer and every overlay`, async ({ browser }) => {
      test.setTimeout(240_000)
      const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 768, isMobile: width < 768 })
      const page = await context.newPage()
      await fresh(page, { theme })
      await page.goto(`${prefix}/`)
      await page.waitForLoadState("networkidle")
      await axe(page, "holding")
      await page.goto(`${prefix}${LONG}`)
      await page.waitForLoadState("networkidle")
      await axe(page, "long")
      await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
      await page.waitForTimeout(600)
      await axe(page, "footer")
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.waitForTimeout(300)

      // On a busy machine hover has opened a menu long before the click arrives, and that click closes it (LESSONS P3.7, P5a.23).
      const openMega = async (name: string) => {
        const panel = page.locator("#mega-viewport a").first()
        const trigger = page.locator(`[data-menu-trigger="${name}"]`)
        await trigger.click()
        await panel.waitFor({ timeout: 5000 }).catch(async () => {
          await trigger.click()
          await panel.waitFor()
        })
      }
      const steps: [string, () => Promise<void>][] = width >= 1280
        ? [
            ["destinations", async () => { await page.locator('[data-menu-trigger="destinations"]').click(); await page.locator("#mega-region-panel a").first().waitFor() }],
            ["tours", () => openMega("tours")],
            ["styles", () => openMega("styles")],
            ["locale", async () => { await page.keyboard.press("Escape"); await page.locator('[data-popover-trigger="locale"]').click(); await page.locator("[data-locale-panel]").waitFor() }],
          ]
        : [["mobile-menu", async () => { await page.locator("[data-mobile-menu-trigger]").click(); await page.locator("[data-mobile-menu]").waitFor() }]]
      for (const [name, run] of steps) {
        await run()
        await page.waitForTimeout(350)
        // Until the panel has finished opening: a colour read halfway fails for a reason nobody sees.
        await page.evaluate(() => Promise.all(document.getAnimations().filter((item) => item.effect?.getComputedTiming().iterations !== Infinity).map((item) => item.finished.catch(() => undefined))))
        await axe(page, name)
      }
      await page.goto(`${prefix}${LONG}`)
      const dialogs: [string, string, string][] = [
        ["palette", "[data-palette-trigger]", "[data-palette]"],
        ["concierge", "[data-concierge-trigger]", "[data-concierge]"],
        ["demo", "[data-demo-trigger]", "[data-demo-navigator]"],
        ["when", '[data-search-field="when"]', '[data-search-panel="when"] table'],
        ["where", '[data-search-field="where"]', '[data-search-panel="where"]'],
        ["who", '[data-search-field="who"]', '[data-search-panel="who"]'],
        ["style", '[data-search-field="style"]', '[data-search-panel="style"]'],
      ]
      for (const [name, opener, ready] of dialogs) {
        await page.goto(`${prefix}${LONG}`)
        await page.locator(opener).first().click()
        await page.locator(ready).first().waitFor({ timeout: 30_000 })
        await page.waitForTimeout(450)
        await axe(page, name)
      }
      await context.close()
    })
  }
})

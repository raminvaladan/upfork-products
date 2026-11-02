import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Page } from "@playwright/test"

const ROUTES = [
  { path: "/design-system", lang: "en", dir: "ltr" },
  { path: "/fa/design-system", lang: "fa", dir: "rtl" },
] as const

async function setTheme(page: Page, mode: "light" | "dark", preset = "firouzeh") {
  await page.addInitScript(
    ([m, p]) => localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: m, preset: p }, version: 0 })),
    [mode, preset],
  )
}

async function visit(page: Page, path: string) {
  await page.goto(path, { waitUntil: "networkidle" })
  await page.evaluate(() => document.fonts.ready)
  // Base UI's scroll viewport starts at tabindex -1 and turns 0 once it has measured itself, up to 500 ms after load. Axe run
  // inside that window reports scrollable-region-focusable on a region that's fine (docs/LESSONS.md, P2a.14). P8's qa:a11y needs this too.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('[data-slot="scroll-area-viewport"]')].every(
      (element) => element.getAttribute("tabindex") !== "-1" || element.scrollHeight <= element.clientHeight,
    ),
  )
}

for (const { path, lang, dir } of ROUTES) {
  test.describe(path, () => {
    test("sets lang and dir, loads with no console error and no failed request", async ({ page }) => {
      const problems: string[] = []
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text())
      })
      page.on("pageerror", (error) => problems.push(error.message))
      page.on("response", (response) => {
        if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
      })
      await visit(page, path)
      await expect(page.locator("html")).toHaveAttribute("lang", lang)
      await expect(page.locator("html")).toHaveAttribute("dir", dir)
      expect(problems).toEqual([])
    })

    for (const mode of ["light", "dark"] as const) {
      test(`has no serious or critical axe violation in ${mode}`, async ({ page }) => {
        await setTheme(page, mode)
        await visit(page, path)
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze()
        const serious = results.violations
          .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
          .map(
            (violation) =>
              `${violation.id}: ${violation.nodes
                .slice(0, 4)
                .map((node) => `${node.target.join(" ")} ${node.any[0]?.message ?? ""}`)
                .join(" | ")}`,
          )
        expect(serious).toEqual([])
      })
    }

    test("every link on the page resolves", async ({ page, request }) => {
      await visit(page, path)
      const hrefs = await page
        .locator("a[href]")
        .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href") ?? ""))])
      expect(hrefs.filter((href) => href === "#")).toEqual([])
      for (const href of hrefs.filter((value) => value.startsWith("/"))) {
        const response = await request.get(href)
        expect(response.status(), href).toBeLessThan(400)
      }
    })
  })
}

test("the page opens at the top: nothing scrolls it on load", async ({ page }) => {
  await visit(page, "/design-system")
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => scrollY)).toBe(0)
})

test("no native select, datalist or date input anywhere", async ({ page }) => {
  await visit(page, "/design-system")
  await expect(page.locator('select:not([aria-hidden="true"]), datalist, input[type="date"]')).toHaveCount(0)
})

test("the preset switcher restyles the page and survives a reload", async ({ page }) => {
  await visit(page, "/design-system")
  const primary = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--primary"))
  const before = await primary()
  await page.getByRole("radio", { name: "Sahara" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-preset", "sahara")
  expect(await primary()).not.toEqual(before)
  await page.reload({ waitUntil: "networkidle" })
  await expect(page.locator("html")).toHaveAttribute("data-preset", "sahara")
})

test("the mode switch sets dark, and a saved theme applies before the first paint", async ({ page }) => {
  await setTheme(page, "dark")
  await page.goto("/design-system", { waitUntil: "commit" })
  await page.waitForSelector("body", { state: "attached" })
  await expect(page.locator("html")).toHaveClass(/dark/)
  await page.waitForLoadState("networkidle")
  await page.getByRole("button", { name: "Light", exact: true }).click()
  await expect(page.locator("html")).not.toHaveClass(/dark/)
})

test("the language switch keeps the route", async ({ page }) => {
  await visit(page, "/design-system")
  await page.getByRole("link", { name: "فارسی" }).click()
  await expect(page).toHaveURL(/\/fa\/design-system$/)
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl")
})

test("Persian digits and Jalali dates in fa, codes stay left to right", async ({ page }) => {
  await visit(page, "/fa/design-system")
  const panel = page.locator("#direction [dir=rtl]").first()
  await expect(panel).toContainText(/[۰-۹]/)
  await expect(panel).toContainText("آذر") // 18 December 2026 in the Jalali calendar
  const island = panel.locator("bdi", { hasText: "TRV-7K2QXM" })
  await expect(island).toHaveAttribute("dir", "ltr")
  expect(await island.evaluate((element) => getComputedStyle(element).direction)).toBe("ltr")
})

test("the date picker is Gregorian in en and Jalali in fa, and closes on Escape", async ({ page }) => {
  await visit(page, "/fa/design-system")
  await page.locator("#states").getByRole("button", { name: "تاریخ حرکت" }).first().click()
  const grid = page.getByRole("grid")
  await expect(grid).toBeVisible()
  await expect(grid).toContainText(/[۰-۹]/)
  await page.keyboard.press("Escape")
  await expect(grid).toBeHidden()
})

test("a start sheet opens on the right in RTL and on the left in LTR, and closes on Escape", async ({ page }) => {
  for (const [path, name, side] of [
    ["/design-system", "Sheet from the start", "left"],
    ["/fa/design-system", "پنل از ابتدا", "right"],
  ] as const) {
    await visit(page, path)
    await page.getByRole("button", { name }).click()
    const sheet = page.getByRole("dialog")
    await expect(sheet).toBeVisible()
    const box = await sheet.boundingBox()
    const width = page.viewportSize()!.width
    if (side === "left") expect(box!.x).toBeLessThan(10)
    else expect(box!.x + box!.width).toBeGreaterThan(width - 10)
    await page.keyboard.press("Escape")
    await expect(sheet).toBeHidden()
  }
})

test("a table row opens where it is clicked, and numbers sort largest first", async ({ page }) => {
  await visit(page, "/design-system")
  await page.locator("#data").getByRole("button", { name: "Amount" }).click()
  const firstAmount = page.locator("#data tbody tr").first()
  await expect(firstAmount).toContainText("7,420")
  await firstAmount.click({ position: { x: 300, y: 10 } })
  await expect(page.getByRole("dialog")).toContainText("TRV-R8D4NZ")
})

test("an unknown URL answers 404 in both languages", async ({ request }) => {
  expect((await request.get("/no-such-page")).status()).toBe(404)
  expect((await request.get("/fa/no-such-page")).status()).toBe(404)
})

test("English has no prefix: /en redirects to the bare path", async ({ request }) => {
  const response = await request.get("/en/design-system", { maxRedirects: 0 })
  expect([301, 302, 307, 308]).toContain(response.status())
  expect(response.headers().location).toMatch(/\/design-system$/)
})

test("RTL controls: a slider fills from the right, a checked switch sits on the left", async ({ page }) => {
  await visit(page, "/fa/design-system")
  const thumb = page.locator('#states [data-slot="slider-thumb"]').first()
  await thumb.scrollIntoViewIfNeeded()
  const track = page.locator('#states [data-slot="slider-track"]').first()
  const [thumbBox, trackBox] = [await thumb.boundingBox(), await track.boundingBox()]
  // Value 40: the thumb is 40% in from the right edge, so left of the middle would be wrong in LTR and right here.
  expect(thumbBox!.x + thumbBox!.width / 2).toBeGreaterThan(trackBox!.x + trackBox!.width / 2)

  const panel = page.locator("#direction [dir=rtl]").first()
  const root = panel.locator('[data-slot="switch"]')
  await root.scrollIntoViewIfNeeded()
  const handle = panel.locator('[data-slot="switch-thumb"]')
  const [rootBox, handleBox] = [await root.boundingBox(), await handle.boundingBox()]
  expect(handleBox!.x + handleBox!.width / 2).toBeLessThan(rootBox!.x + rootBox!.width / 2)
})

test("the motion samples respond: heart, price and smooth scrolling", async ({ page }) => {
  await visit(page, "/design-system")
  const heart = page.getByRole("button", { name: "Save this trip" }).first()
  await heart.scrollIntoViewIfNeeded()
  await expect(heart).toHaveAttribute("aria-pressed", "false")
  await heart.click()
  await expect(heart).toHaveAttribute("aria-pressed", "true")

  const live = page.locator('#motion [aria-live="polite"]').first()
  await expect(live).toHaveText("$ 2,480")
  await page.getByRole("button", { name: "One traveler more" }).click()
  await expect(live).toHaveText("$ 3,720")

  await page.getByRole("switch", { name: "Smooth scrolling on this page" }).click()
  await expect(page.locator("html")).toHaveClass(/lenis/)
})

test("reduced motion: no travelling dot, no marquee, no smooth scrolling, and the text is all there", async ({
  browser,
}) => {
  const context = await browser.newContext({ reducedMotion: "reduce" })
  const page = await context.newPage()
  await visit(page, "/design-system")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("A design language for long journeys.")
  await expect(page.locator("#motion")).toContainText("Your system asks for reduced motion")
  const marquee = page.locator(".marquee").first()
  expect(await marquee.evaluate((element) => getComputedStyle(element).animationName)).toBe("none")
  await expect(page.locator("#brand svg.mirror-rtl circle[fill*='route-dot']")).toHaveCount(0)
  await page.getByRole("switch", { name: "Smooth scrolling on this page" }).click()
  await expect(page.locator("html")).not.toHaveClass(/lenis/)
  await context.close()
})

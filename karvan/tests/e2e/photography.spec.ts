import { expect, test, type Page } from "@playwright/test"

/** The Photography section of /design-system (P2b): KarvanImage in both themes and both directions, over a scrim, with no jump. */

const ROUTES = [
  { path: "/design-system", lang: "en" },
  { path: "/fa/design-system", lang: "fa" },
] as const

async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "domcontentloaded" })
  await page.locator("#photography").scrollIntoViewIfNeeded()
}

/** Scrolls through the section so every lazy picture is asked for, then waits until each has loaded or failed. */
async function loadAll(page: Page) {
  const images = page.locator("#photography img[data-nimg]")
  const count = await images.count()
  for (let i = 0; i < count; i++) await images.nth(i).scrollIntoViewIfNeeded()
  await page.waitForFunction(() => [...document.querySelectorAll<HTMLImageElement>("#photography img[data-nimg]")].every((img) => img.complete), undefined, { timeout: 60_000 })
  return count
}

for (const { path, lang } of ROUTES) {
  test.describe(path, () => {
    test("every photograph loads: no failed request, no console error, none left blank", async ({ page }) => {
      const problems: string[] = []
      page.on("console", (message) => {
        if (message.type() === "error") problems.push(message.text())
      })
      page.on("pageerror", (error) => problems.push(error.message))
      page.on("response", (response) => {
        if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`)
      })
      await open(page, path)
      const count = await loadAll(page)
      expect(count).toBeGreaterThanOrEqual(10)
      const broken = await page.evaluate(() =>
        [...document.querySelectorAll<HTMLImageElement>("#photography img[data-nimg]")].filter((img) => !img.naturalWidth).map((img) => img.currentSrc),
      )
      expect(broken).toEqual([])
      expect(problems).toEqual([])
    })

    test("a photograph's box has its final size before the picture arrives, and does not move when it does", async ({ page }) => {
      // Hold every picture back, measure the boxes, let them through, measure again.
      let release = () => {}
      const gate = new Promise<void>((resolve) => (release = resolve))
      await page.route("**/_next/image**", async (route) => {
        await gate
        await route.continue()
      })
      await open(page, path)
      const boxes = () =>
        page.evaluate(() => [...document.querySelectorAll<HTMLElement>('#photography [data-slot="karvan-image"]')].map((box) => box.getBoundingClientRect()).map((r) => [Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]))
      const before = await boxes()
      expect(before.length).toBeGreaterThanOrEqual(10)
      expect(before.every(([w, h]) => w > 40 && h > 40)).toBe(true)
      release()
      await loadAll(page)
      expect(await boxes()).toEqual(before)
    })

    test("no layout shift is blamed on a photograph", async ({ page }) => {
      await page.addInitScript(() => {
        ;(window as unknown as { __shifts: number }).__shifts = 0
        new PerformanceObserver((list) => {
          for (const entry of list.getEntries() as unknown as { hadRecentInput: boolean; value: number; sources?: { node?: Node }[] }[]) {
            if (entry.hadRecentInput) continue
            if (entry.sources?.some((source) => source.node instanceof Element && source.node.closest('[data-slot="karvan-image"]'))) (window as unknown as { __shifts: number }).__shifts += entry.value
          }
        }).observe({ type: "layout-shift", buffered: true })
      })
      await open(page, path)
      await loadAll(page)
      await page.waitForTimeout(600)
      expect(await page.evaluate(() => (window as unknown as { __shifts: number }).__shifts)).toBeLessThan(0.005)
    })

    test("alt text says what the picture shows, in the language of the part of the page it is in", async ({ page }) => {
      await open(page, path)
      // The "both directions" panels are islands in the other language on every page: their pictures speak that language, the rest speak the page's.
      const other = lang === "fa" ? "en" : "fa"
      const own = await page.locator(`#photography img[alt]:not([alt='']):not([lang="${other}"] *)`).evaluateAll((images) => images.map((img) => img.getAttribute("alt") ?? ""))
      const islands = await page.locator(`#photography [lang="${other}"] img[alt]:not([alt=''])`).evaluateAll((images) => images.map((img) => img.getAttribute("alt") ?? ""))
      expect(own.length).toBeGreaterThanOrEqual(2)
      expect(islands.length).toBeGreaterThanOrEqual(1)
      const persian = /\p{Script=Arabic}/u
      for (const alt of [...own, ...islands]) expect(alt.length).toBeGreaterThan(30)
      for (const alt of own) expect(persian.test(alt), alt).toBe(lang === "fa")
      for (const alt of islands) expect(persian.test(alt), alt).toBe(other === "fa")
    })

    test("text over a photograph is the light night colour in both themes, on top of the scrim", async ({ page }) => {
      await open(page, path)
      await loadAll(page)
      for (const mode of ["light", "dark"]) {
        const text = page.locator(`#photography .${mode} [data-slot="karvan-image"] p.type-h3`).first()
        await expect(text).toBeVisible()
        // Next's CSS build turns oklch() into lab(): read the lightness from whichever form the browser reports (docs/LESSONS.md, L-AJE7).
        const colour = await text.evaluate((element) => getComputedStyle(element).color)
        const lightness = colour.startsWith("lab(")
          ? Number(/lab\(([\d.]+)/.exec(colour)?.[1])
          : colour.startsWith("oklch(")
            ? Number(/oklch\(([\d.]+)/.exec(colour)?.[1]) * 100
            : Math.max(...(colour.match(/\d+/g) ?? ["0"]).slice(0, 3).map(Number)) / 2.55
        expect(lightness, colour).toBeGreaterThan(88)
        const scrim = page.locator(`#photography .${mode} [data-slot="karvan-image"] .scrim-bottom`).first()
        expect(await scrim.evaluate((element) => getComputedStyle(element).maskImage)).toContain("linear-gradient")
      }
    })
  })
}

test("the dark theme darkens a photograph by six per cent, the light one does not", async ({ page }) => {
  await open(page, "/design-system")
  const dim = (mode: string) => page.locator(`#photography .${mode} [data-slot="karvan-image"]`).first().evaluate((box) => getComputedStyle(box, "::after").opacity)
  expect(await dim("light")).toBe("0")
  expect(Number(await dim("dark"))).toBeCloseTo(0.06, 2)
})

test("the avatar route draws the same face for the same seed, and refuses a bad one", async ({ request }) => {
  const a = await request.get("/api/avatar/cus-014.svg")
  expect(a.status()).toBe(200)
  expect(a.headers()["content-type"]).toContain("image/svg+xml")
  expect(a.headers()["cache-control"]).toContain("immutable")
  const body = await a.text()
  expect(body).toContain("<svg")
  expect(await (await request.get("/api/avatar/cus-014.svg")).text()).toBe(body)
  expect(await (await request.get("/api/avatar/cus-015.svg")).text()).not.toBe(body)
  expect((await request.get("/api/avatar/%3Cscript%3E")).status()).toBe(400)
})

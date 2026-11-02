import { expect, test, type BrowserContext, type Page } from "@playwright/test"
import { execFileSync } from "node:child_process"
import { writeFileSync } from "node:fs"
import { gzipSync } from "node:zlib"

// The data layer in the installed Chrome, through the fixture build. Hydration is the point of half of these tests: a date
// that differs between the server's HTML and the browser logs a React error, and these fail on any console error.

const OVERLAY_KEY = "karvan:demo-data"

function watch(page: Page) {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/favicon/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}

/** Everything a page downloaded as JavaScript, in raw and gzipped bytes. */
function watchScripts(page: Page) {
  const scripts: { url: string; raw: number; gzip: number; zod: boolean; query: boolean }[] = []
  page.on("response", async (response) => {
    const url = response.url()
    if (!url.includes("/_next/static/") || !url.endsWith(".js")) return
    try {
      const body = await response.body()
      const text = body.toString("utf8")
      scripts.push({ url: url.split("/").pop() as string, raw: body.length, gzip: gzipSync(body).length, zod: text.includes("ZodError"), query: text.includes("QueryClient") })
    } catch {
      // The page navigated away.
    }
  })
  return scripts
}

const total = (rows: { raw: number; gzip: number }[]) => rows.reduce((sum, row) => ({ raw: sum.raw + row.raw, gzip: sum.gzip + row.gzip }), { raw: 0, gzip: 0 })

test.describe("hydration", () => {
  for (const timezoneId of ["Asia/Tehran", "Pacific/Kiritimati", "America/Los_Angeles", "UTC"]) {
    for (const prefix of ["", "/fa"]) {
      test(`${prefix || "/en"} in ${timezoneId}: server and browser agree`, async ({ browser }) => {
        const context = await browser.newContext({ timezoneId })
        const page = await context.newPage()
        const problems = watch(page)
        await page.goto(`${prefix}/fixtures/seeded`)
        await expect(page.getByTestId("departure").first()).toBeVisible()
        await page.waitForTimeout(800)
        await expect(page.getByTestId("sample-day")).toHaveText((await page.getByTestId("client-day").textContent()) as string)
        await expect(page.getByTestId("sample-money")).toHaveText((await page.getByTestId("client-money").textContent()) as string)
        expect(problems).toEqual([])
        await context.close()
      })
    }
  }

  test("a page built long ago: no hydration error, and it catches up to the real day", async ({ browser }) => {
    const context = await browser.newContext({ timezoneId: "Asia/Tehran" })
    const page = await context.newPage()
    const problems = watch(page)
    // The visitor's clock runs months past the day this page was rendered.
    await page.clock.setFixedTime(new Date("2027-06-15T09:00:00Z"))
    await page.goto("/fixtures/seeded")
    const seedDay = await page.getByTestId("seed-day").textContent()
    expect(seedDay).not.toBe("2027-06-15")
    await expect(page.getByTestId("today")).toHaveText("2027-06-15")
    // The stale list rolled: it was re-read for the real day, so nothing in the past is left.
    await expect(page.locator("[data-testid=departure]").first()).toHaveAttribute("data-start", /.+/)
    await expect.poll(async () => {
      const starts = await page.locator("[data-testid=departure]").evaluateAll((rows) => rows.map((row) => row.getAttribute("data-start") as string))
      return starts.length > 0 && starts.every((start) => start > "2027-06-15")
    }).toBe(true)
    expect(problems).toEqual([])
    await context.close()
  })

  test("no JavaScript needed for the first paint: the HTML already holds the seed", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false })
    const page = await context.newPage()
    await page.goto("/fixtures/seeded")
    expect(await page.locator("[data-testid=departure]").count()).toBeGreaterThan(5)
    await context.close()
  })
})

test.describe("the client's bill", () => {
  test("measures what importing and using a service costs", async ({ browser }, info) => {
    const report: Record<string, unknown> = {}
    const open = async (path: string) => {
      const context = await browser.newContext()
      const page = await context.newPage()
      const scripts = watchScripts(page)
      await page.goto(path, { waitUntil: "networkidle" })
      return { context, page, scripts }
    }

    const blank = await open("/fixtures/blank")
    const blankJs = total(blank.scripts)
    const blankRows = [...blank.scripts].sort((a, b) => b.gzip - a.gzip)
    await blank.context.close()

    const light = await open("/fixtures/light")
    await expect(light.page.getByTestId("today")).toBeVisible()
    const lightJs = total(light.scripts)
    const lightNames = new Set(light.scripts.map((row) => row.url))
    await expect(light.page.getByTestId("count")).toHaveText("none")

    // Using it: this is the moment the book arrives.
    const started = Date.now()
    await light.page.getByTestId("load").click()
    await expect(light.page.getByTestId("count")).toHaveText("48")
    const firstRead = Date.now() - started
    await light.page.waitForLoadState("networkidle")
    const book = light.scripts.filter((row) => !lightNames.has(row.url))
    const bookJs = total(book)
    await light.context.close()

    const seeded = await open("/fixtures/seeded")
    await expect(seeded.page.getByTestId("departure").first()).toBeVisible()
    expect(seeded.scripts.filter((row) => row.zod).map((row) => row.url), "no zod on a public page").toEqual([])
    await seeded.page.waitForTimeout(800)
    const seededJs = total(seeded.scripts)
    const seededNames = new Set(seeded.scripts.map((row) => row.url))
    const html = await seeded.page.request.get("/fixtures/seeded")
    const htmlBody = await html.body()
    // The book's largest piece must not be on a seeded public page.
    const heaviest = [...book].sort((a, b) => b.raw - a.raw)[0]
    const seededPaysForBook = heaviest ? seededNames.has(heaviest.url) : false
    await seeded.context.close()

    const consolePage = await open("/fixtures/data")
    await expect(consolePage.page.getByTestId("kpis")).not.toHaveText("loading")
    await consolePage.page.waitForFunction(() => Boolean(window.__fixture))
    const buildMs = await consolePage.page.evaluate(() => (window.__fixture as NonNullable<Window["__fixture"]>).timeBuild("2026-11-02"))
    await consolePage.context.close()

    report.blankChunks = blankRows
    report.blankPage = blankJs
    report.lightPage = lightJs
    report.importCost = { raw: lightJs.raw - blankJs.raw, gzip: lightJs.gzip - blankJs.gzip }
    report.bookChunks = book
    report.bookCost = bookJs
    report.seededPage = seededJs
    report.seededHtml = { raw: htmlBody.length, gzip: gzipSync(htmlBody).length }
    report.seededPaysForBook = seededPaysForBook
    report.firstReadMs = firstRead
    report.buildDbInChromeMs = Math.round(buildMs)
    // eslint-disable-next-line no-console
    console.log(`\nWEIGHT ${JSON.stringify(report)}`)
    writeFileSync(info.outputPath("weight.json"), JSON.stringify(report, null, 2))

    expect(seededPaysForBook, "a seeded public page must not download the book").toBe(false)
    expect(lightJs.gzip - blankJs.gzip, "importing a hook and a service stays small").toBeLessThan(25_000)
    expect(bookJs.gzip, "the book chunk was measured").toBeGreaterThan(0)
    expect(book.filter((row) => row.zod).map((row) => row.url), "no zod in the book").toEqual([])
  })
})

test.describe("hooks", () => {
  test("console-style reads return computed data through every kind of hook", async ({ page }) => {
    const problems = watch(page)
    await page.goto("/fixtures/data")
    await expect(page.getByTestId("kpis")).toContainText("grossBookings=")
    await expect(page.getByTestId("funnel")).not.toHaveText("loading")
    const steps = ((await page.getByTestId("funnel").textContent()) as string).split(">").map(Number)
    expect(steps.length).toBe(5)
    steps.forEach((step, index) => {
      if (index > 0) expect(step).toBeLessThanOrEqual(steps[index - 1] as number)
    })
    await expect(page.getByTestId("sara")).toContainText("Sara Ahmadi|6|TRV-W4CA9N")
    await expect(page.getByTestId("trips")).toHaveText("7")
    await expect(page.getByTestId("search")).toContainText("persian-heartland")
    await expect(page.getByTestId("detail")).toContainText("|")
    await expect(page.getByTestId("trip")).toContainText("TRV-W4CA9N|")
    await expect(page.getByTestId("now")).toHaveText("known")
    expect(problems).toEqual([])
  })

  test("the book in Chrome is byte for byte the one Node builds", async ({ page }) => {
    await page.goto("/fixtures/data")
    await page.waitForFunction(() => Boolean(window.__fixture))
    const browserHash = await page.evaluate(() => (window.__fixture as NonNullable<Window["__fixture"]>).hash("2026-11-02"))
    const output = execFileSync(process.execPath, ["node_modules/tsx/dist/cli.mjs", "scripts/seed/hash.ts", "2026-11-02"], { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 })
    expect(browserHash).toBe((JSON.parse(output) as { hash: string }).hash)
  })

  test("simulated latency and errors can be switched on", async ({ page }) => {
    await page.goto("/fixtures/data")
    await page.waitForFunction(() => Boolean(window.__fixture))
    await expect(page.getByTestId("kpis")).not.toHaveText("loading")
    await page.evaluate(() => (window.__fixture as NonNullable<Window["__fixture"]>).network({ errorRate: 1 }))
    await page.reload()
    await expect(page.getByTestId("dashboard-error")).toContainText("Simulated failure", { timeout: 30_000 })
    await page.evaluate(() => (window.__fixture as NonNullable<Window["__fixture"]>).network({ errorRate: 0 }))
    await page.reload()
    await expect(page.getByTestId("kpis")).toContainText("grossBookings=")
  })
})

test.describe("the overlay", () => {
  const seats = (page: Page, id: string) => page.locator(`[data-testid=departure][data-id="${id}"]`).getAttribute("data-seats")

  async function bookOnce(page: Page) {
    await page.goto("/fixtures/seeded")
    await expect(page.getByTestId("departure").first()).toBeVisible({ timeout: 15_000 })
    const row = page.locator("[data-testid=departure]").filter({ hasNot: page.locator('[data-seats="0"],[data-seats="1"]') }).first()
    await page.getByTestId("book").click({ timeout: 15_000 })
    await expect(page.getByTestId("booked")).toHaveText(/^TRV-/, { timeout: 30_000 })
    await expect(page.getByTestId("dirty")).toHaveText("true")
    return row
  }

  test("a seeded public page stays free of the book until there's a change", async ({ page }) => {
    const scripts = watchScripts(page)
    await page.goto("/fixtures/seeded")
    await expect(page.getByTestId("departure").first()).toBeVisible()
    await page.waitForTimeout(800)
    await expect(page.getByTestId("dirty")).toHaveText("false")
    await expect(page.getByTestId("fetching")).toHaveText("false")
    const before = scripts.length
    await page.getByTestId("book").click()
    await expect(page.getByTestId("booked")).toHaveText(/^TRV-/, { timeout: 30_000 })
    expect(scripts.length, "the book arrives on the first change").toBeGreaterThan(before)
  })

  test("a booking moves the seats, survives a reload, reaches another tab, and resets", async ({ context, page }: { context: BrowserContext; page: Page }) => {
    const problems = watch(page)
    await page.goto("/fixtures/seeded")
    await expect(page.getByTestId("departure").first()).toBeVisible()
    const seedRows = await page.locator("[data-testid=departure]").evaluateAll((rows) => rows.map((row) => [row.getAttribute("data-id"), Number(row.getAttribute("data-seats"))] as const))
    const target = seedRows.find(([, count]) => count >= 2) as readonly [string, number]

    const other = await context.newPage()
    await other.goto("/fixtures/seeded")
    await expect(other.getByTestId("dirty")).toHaveText("false")

    await page.getByTestId("book").click()
    await expect(page.getByTestId("booked")).toHaveText(/^TRV-/, { timeout: 30_000 })
    await expect.poll(() => seats(page, target[0] as string)).toBe(String(target[1] - 2))

    // The other tab heard about it.
    await expect(other.getByTestId("dirty")).toHaveText("true")
    await expect.poll(() => seats(other, target[0] as string)).toBe(String(target[1] - 2))
    await other.close()

    // A reload: first the seed, identical to the server's HTML, then the overlay on top.
    await page.reload()
    await expect(page.getByTestId("dirty")).toHaveText("true")
    await expect.poll(() => seats(page, target[0] as string)).toBe(String(target[1] - 2))
    expect(await page.evaluate((key) => window.localStorage.getItem(key), OVERLAY_KEY)).toContain("TRV-")

    await page.getByTestId("reset").click()
    await expect(page.getByTestId("dirty")).toHaveText("false")
    await expect.poll(() => seats(page, target[0] as string)).toBe(String(target[1]))
    expect(await page.evaluate((key) => window.localStorage.getItem(key), OVERLAY_KEY)).toBeNull()
    expect(problems).toEqual([])
  })

  test("cancelling through the hooks files a refund and frees the seats", async ({ page }) => {
    await page.goto("/fixtures/data")
    await expect(page.getByTestId("kpis")).toContainText("grossBookings=")
    await expect(page.getByTestId("free")).not.toHaveText("none")
    const before = (await page.getByTestId("kpis").textContent()) as string
    await page.getByTestId("create").click()
    await expect(page.getByTestId("created")).toHaveText(/^TRV-/, { timeout: 30_000 })
    await expect.poll(() => page.getByTestId("kpis").textContent()).not.toBe(before)
    await page.getByTestId("cancel").click()
    await expect(page.getByTestId("refund")).toHaveText(/\d+/, { timeout: 30_000 })
    await page.getByTestId("reset").click()
    await expect.poll(() => page.getByTestId("kpis").textContent()).toBe(before)
  })

  test("blocked storage: the page works and says changes won't last", async ({ browser }) => {
    const context = await browser.newContext()
    await context.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("The operation is insecure.", "SecurityError")
        },
      })
    })
    const page = await context.newPage()
    const problems = watch(page)
    // The theme store and its boot script read storage too: the whole page has to survive this.
    await bookOnce(page)
    await expect(page.getByTestId("persistent")).toHaveText("false")
    await expect(page.getByTestId("dirty")).toHaveText("true")
    expect(problems).toEqual([])
    await context.close()
  })

  for (const [name, payload] of [
    ["an older schema", JSON.stringify({ v: 0, collections: { bookings: { created: { x: { id: "x" } }, patched: {}, removed: [] } } })],
    ["garbage", "{ not json"],
    ["a newer schema", JSON.stringify({ v: 99, collections: {} })],
  ] as const) {
    test(`${name} in storage: starts clean, and saves over it`, async ({ browser }) => {
      const context = await browser.newContext()
      await context.addInitScript(
        ([key, value]) => {
          if (!sessionStorage.getItem("seeded")) {
            localStorage.setItem(key as string, value as string)
            sessionStorage.setItem("seeded", "1")
          }
        },
        [OVERLAY_KEY, payload],
      )
      const page = await context.newPage()
      const problems = watch(page)
      await page.goto("/fixtures/seeded")
      await expect(page.getByTestId("departure").first()).toBeVisible()
      await expect(page.getByTestId("dirty")).toHaveText("false")
      await page.getByTestId("book").click()
      await expect(page.getByTestId("booked")).toHaveText(/^TRV-/, { timeout: 30_000 })
      const saved = JSON.parse((await page.evaluate((key) => window.localStorage.getItem(key), OVERLAY_KEY)) as string) as { v: number }
      expect(saved.v).toBe(1)
      expect(problems).toEqual([])
      await context.close()
    })
  }
})

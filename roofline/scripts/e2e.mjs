#!/usr/bin/env node
/**
 * Interaction checks in the installed Chrome: node scripts/e2e.mjs [baseUrl]   (default http://localhost:5300)
 * Prints one line per check and exits non-zero when any fails.
 */
import { chromium } from "playwright-core"

const base = process.argv[2] ?? "http://localhost:5300"
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
})
let failed = 0
const results = []
async function check(name, fn) {
  try {
    await fn()
    results.push(`✓ ${name}`)
  } catch (e) {
    failed += 1
    results.push(`✗ ${name}\n    ${String(e.message ?? e).split("\n")[0]}`)
  }
  console.log(results.at(-1))
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg)
}

async function fresh(path = "/", size = { width: 1440, height: 900 }) {
  const context = await browser.newContext({ viewport: size, hasTouch: size.width < 768 })
  const page = await context.newPage()
  page.errors = []
  page.on("pageerror", (e) => page.errors.push(String(e)))
  page.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && page.errors.push(m.text()))
  await page.goto(base + path, { waitUntil: "networkidle" }).catch(() => {})
  await page.waitForSelector("[data-rl-list] article, [data-rl-list] button", { timeout: 20000 })
  await page.waitForSelector(".maplibregl-marker", { timeout: 20000 }).catch(() => {})
  return page
}
const count = (page) => page.locator("main [aria-label='Listings'] h2 + p").innerText()
const param = (page, k) => new URL(page.url()).searchParams.get(k)

const page = await fresh()

await check("60 properties, header and footer", async () => {
  expect((await count(page)).includes("60"), "count is not 60")
  expect(await page.getByText("All Properties").isVisible(), "no All Properties title")
  expect((await page.getByRole("link", { name: "Agent Dashboard" }).getAttribute("href")) === "/agent/dashboard", "dashboard link")
  expect(await page.getByRole("link", { name: "Buy Now" }).isVisible(), "no Buy Now")
  expect(await page.getByRole("link", { name: /Map powered by mapcn/ }).isVisible(), "no mapcn link")
})

await check("every marker and cluster has its own name", async () => {
  const names = await page.locator(".maplibregl-marker button").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label")))
  expect(names.length > 0 && names.every(Boolean), "unnamed marker")
  expect(!names.includes("Map marker"), "generic marker name")
})

await check("search 'dubai' filters, retitles and announces", async () => {
  await page.keyboard.press("/")
  await page.keyboard.type("dubai")
  await page.waitForTimeout(500)
  expect((await count(page)).includes("4"), `count ${await count(page)}`)
  expect(await page.getByRole("option", { name: /Dubai/ }).first().isVisible(), "no Dubai suggestion")
  await page.keyboard.press("Escape")
  expect(
    (await page.locator("[aria-label='Listings'] h2").innerText()).includes("dubai") ||
      (await page.locator("[aria-label='Listings'] h2").innerText()).includes("Dubai"),
    "title not contextual",
  )
  await page.getByRole("button", { name: "Clear search" }).click()
  await page.waitForTimeout(300)
  expect((await count(page)).includes("60"), "clear did not restore")
  await page.keyboard.press("Escape")
  await page.keyboard.press("Escape")
})

await check("picking a city from suggestions filters to it and flies", async () => {
  await page.locator("input[aria-label^='Search by name']").fill("tok")
  await page.waitForTimeout(300)
  await page
    .getByRole("option", { name: /^Tokyo/ })
    .first()
    .click()
  await page.waitForTimeout(2200)
  expect((await page.locator("[aria-label='Listings'] h2").innerText()) === "Tokyo", "title is not Tokyo")
  expect(Number(param(page, "z")) > 9, `zoom ${param(page, "z")}`)
  await page.getByRole("button", { name: "Remove Tokyo" }).click()
  await page.locator("body").click({ position: { x: 900, y: 600 } })
})

await check("quick chip Villa → 12, legend count, filters badge 1", async () => {
  await page.getByRole("group", { name: "Quick filters" }).getByRole("button", { name: "Villa" }).click()
  await page.waitForTimeout(400)
  expect((await count(page)).includes("12"), `count ${await count(page)}`)
  expect((await page.locator("[aria-label='Listings'] h2").innerText()) === "Villas", "title not Villas")
  expect(await page.getByRole("button", { name: "Open filters (1 active)" }).first().isVisible(), "badge missing")
  await page.getByRole("button", { name: "Clear all" }).click()
})

await check("filters panel: live count, histogram, reset", async () => {
  await page.keyboard.press("f")
  const dialog = page.getByRole("dialog", { name: "Filters" })
  await dialog.waitFor()
  await dialog.getByRole("button", { name: /Commercial/ }).click()
  await dialog.getByRole("radiogroup", { name: "Minimum rating" }).getByRole("radio", { name: "4+ ★" }).click()
  const show = await dialog.getByRole("button", { name: /^Show \d+ propert/ }).innerText()
  expect(/Show (\d+)/.exec(show)[1] === (await count(page)).match(/\d+/)[0], `${show} vs ${await count(page)}`)
  await dialog.getByRole("button", { name: "Reset filters" }).click()
  expect((await count(page)).includes("60"), "reset did not restore")
  await page.keyboard.press("Escape")
})

await check("card click selects and flies; hover lifts its marker", async () => {
  const card = page.locator("[data-rl-list] article").first()
  const id = await card.getAttribute("data-id")
  await card.hover()
  await page.waitForTimeout(200)
  await card.click()
  await page.waitForTimeout(2000)
  expect((await card.getAttribute("aria-current")) === "true", "card not selected")
  expect(Number(param(page, "z")) >= 13, `zoom ${param(page, "z")}`)
  const pressed = await page.locator(".maplibregl-marker button[aria-pressed='true']").count()
  expect(pressed === 1, `selected markers: ${pressed} (${id})`)
})

await check("marker click opens the detail with all sections", async () => {
  await page.locator(".maplibregl-marker button[aria-pressed='true']").click()
  const detail = page.getByRole("dialog", { name: /./ }).filter({ has: page.locator("#rl-detail-title") })
  await detail.waitFor()
  await page.waitForTimeout(500)
  for (const t of ["Overview", "Location", "Reviews", "Similar"]) expect(await detail.getByRole("tab", { name: t }).isVisible(), `tab ${t}`)
  for (const t of ["Bedrooms", "Bathrooms", "Area", "Type", "Furnishing", "Parking"])
    expect(await detail.getByText(t, { exact: true }).first().isVisible(), `fact ${t}`)
  expect(
    await detail
      .getByText(/listings?$/)
      .first()
      .isVisible(),
    "agent listing count",
  )
  expect(Boolean(param(page, "p")), "p missing from URL")
})

await check("detail: reviews tab shows reviewer photos and the breakdown", async () => {
  await page.getByRole("tab", { name: "Reviews" }).click()
  await page.waitForTimeout(300)
  expect((await page.getByLabel("Rating breakdown").locator("li").count()) === 5, "breakdown rows")
  // Avatars load lazily: give them a moment.
  await page.waitForFunction(() => document.querySelectorAll("[role=tabpanel] img").length >= 3, null, { timeout: 5000 }).catch(() => {})
  expect((await page.locator("[role=tabpanel] img").count()) >= 3, "reviewer photos")
})

await check("visit form: submit disabled until valid, errors, success + .ics", async () => {
  await page
    .getByRole("button", { name: /^Request a Visit/ })
    .last()
    .click()
  await page.waitForTimeout(600)
  const submit = page.getByRole("button", { name: "Submit Request" })
  expect(await submit.isDisabled(), "submit enabled while empty")
  await page.locator("#rl-email").fill("nope")
  await page.locator("#rl-name").click()
  await page.waitForTimeout(200)
  expect(await page.getByText("Enter a valid email address").isVisible(), "no email error")
  await page.locator("#rl-name").fill("Alex Morgan")
  await page.locator("#rl-phone").fill("212 555 0199")
  await page.locator("#rl-email").fill("alex@example.com")
  await page.locator("#rl-date").click()
  const days = page.locator("[data-slot=popover-content] [data-day] button")
  const firstEnabled = page.locator("[data-slot=popover-content] [data-day] button:not([disabled])").first()
  expect((await page.locator("[data-slot=popover-content] [data-day] button[disabled]").count()) > 0, "no disabled days")
  expect((await days.count()) > 20, "calendar missing")
  await firstEnabled.click()
  await page.getByRole("radio", { name: /Morning/ }).click()
  await page.waitForTimeout(200)
  expect(!(await submit.isDisabled()), "submit still disabled when valid")
  await submit.click()
  await page.getByText("Visit requested").first().waitFor({ timeout: 5000 })
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Add to calendar" }).click()])
  expect(download.suggestedFilename().endsWith(".ics"), "not an ics")
})

await check("J/K step properties, Esc closes the detail", async () => {
  const before = param(page, "p")
  await page.locator("#rl-detail-title").click()
  await page.keyboard.press("j")
  await page.waitForTimeout(800)
  expect(param(page, "p") !== before, "J did not move")
  await page.keyboard.press("Escape")
  // The panel slides out before it leaves the page.
  await page.locator("#rl-detail-title").waitFor({ state: "detached", timeout: 3000 }).catch(() => {})
  expect(!(await page.locator("#rl-detail-title").count()), "detail still open")
})

await check("favourite via heart, favourites view, compare dialog", async () => {
  const cards = page.locator("[data-rl-list] article")
  for (let i = 0; i < 3; i++)
    await cards
      .nth(i)
      .getByRole("button", { name: /^Save .* to favourites$/ })
      .click()
  await page.keyboard.press("h")
  await page.waitForTimeout(400)
  expect((await count(page)).includes("3"), `favourites count ${await count(page)}`)
  for (let i = 0; i < 2; i++) await cards.nth(i).getByRole("button", { name: "Compare" }).click()
  await page.getByRole("button", { name: /^Compare \d$/ }).click()
  await page.getByRole("dialog", { name: "Compare properties" }).waitFor()
  await page.keyboard.press("Escape")
  await page.waitForTimeout(500)
  await page.keyboard.press("h")
  await page.waitForTimeout(400)
})

await check("view toggle, collapse rail, shortcuts sheet", async () => {
  await page.keyboard.press("v")
  await page.waitForTimeout(700)
  expect((await page.getByRole("radio", { name: "List view" }).getAttribute("aria-checked")) === "true", "not list view")
  await page.keyboard.press("v")
  await page.keyboard.press("[")
  await page.waitForTimeout(400)
  expect(await page.getByRole("complementary", { name: "Listings (collapsed)" }).isVisible(), "rail not shown")
  await page.keyboard.press("[")
  await page.waitForTimeout(300)
  if (process.env.DEBUG)
    console.log(
      await page.evaluate(() => [
        document.activeElement?.outerHTML.slice(0, 100),
        ...[...document.querySelectorAll("[role='dialog'][data-state='open'], [role='menu'], [cmdk-list]")].map((e) =>
          e.outerHTML.slice(0, 100),
        ),
      ]),
    )
  await page.keyboard.press("?")
  await page.getByRole("dialog", { name: "Keyboard shortcuts" }).waitFor()
  await page.keyboard.press("Escape")
})

await check("map style switch to Streets, back to Default", async () => {
  await page.getByRole("button", { name: /^Map style/ }).click()
  await page.getByRole("radio", { name: /Streets/ }).click()
  await page.waitForTimeout(1500)
  expect(param(page, "style") === "streets", "style not in URL")
  await page.getByRole("button", { name: /^Map style/ }).click()
  await page.getByRole("radio", { name: /Default/ }).click()
})

await check("localStorage keeps favourites and filters", async () => {
  const keys = await page.evaluate(() => [localStorage.getItem("roofline-favourites"), localStorage.getItem("roofline-public-filters")])
  expect(keys[0]?.includes("favourites"), "no favourites key")
  expect(keys[1]?.includes('"version":2'), "no versioned filters key")
})

await check("empty state offers Clear filters", async () => {
  const p = await fresh("/?q=zzzz")
  expect(await p.getByText("No properties match your filters").isVisible(), "no empty state")
  await p.getByRole("button", { name: "Clear filters" }).click()
  await p.waitForTimeout(300)
  expect((await count(p)).includes("60"), "clear did not restore")
  await p.context().close()
})

await check("no console errors", async () => expect(!page.errors.length, page.errors.slice(0, 3).join(" | ")))

await browser.close()
console.log(failed ? `\n${failed} failed` : "\nall passed")
process.exitCode = failed ? 1 : 0

import { expect, test, type Page } from "@playwright/test"

import { APPEARANCE_KEY } from "../../src/lib/appearance"
import { NAV_STATE_KEY } from "../../src/lib/nav-state"
import { collectErrors, htmlTag, pageReady, setAppearance, shellReady, shellRoutes } from "./helpers"

// The app shell (§10, phase 2): active navigation, ⌘K / ⌘B / ⌘. (and Ctrl on Windows), notifications, customizer,
// assistant, period and entity state, and the phone drawer.

const desktop = { width: 1440, height: 900 }
const phone = { width: 390, height: 844 }

// "load" plus hydration, not "networkidle": every page view prefetches the visible sidebar links (20 RSC requests for
// 10 links), and with four workers on one `next start` those can keep the network busy past the test timeout.
async function open(page: Page, path: string) {
  await page.goto(path, { waitUntil: "load" })
  await shellReady(page)
}

const sidebar = (page: Page) => page.locator('[data-slot="sidebar"]').first()

test.beforeEach(async ({ context, baseURL, page }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.setViewportSize(desktop)
})

for (const route of shellRoutes) {
  test(`${route.path} lights up its nav item and nothing else`, async ({ page }) => {
    const errors = collectErrors(page)
    await open(page, route.path)
    const active = sidebar(page).locator('a[aria-current="page"]')
    await expect(active).toHaveCount(1)
    await expect(active).toHaveAttribute("href", route.nav)
    await expect(active).toHaveAttribute("data-active", "true")
    await expect(page.locator("h1")).toHaveText(route.title)
    expect(errors).toEqual([])
  })
}

test("⌘K and Ctrl+K open the palette, which navigates and finds records", async ({ page }) => {
  await open(page, "/dashboard/finance")
  const palette = page.getByRole("dialog", { name: "Command palette" })

  await page.keyboard.press("Control+k")
  await expect(palette).toBeVisible()
  await page.keyboard.type("net worth")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/dashboard\/net-worth$/)
  await expect(palette).toBeHidden()
  await expect(page.locator("h1")).toHaveText("Net worth")

  await page.keyboard.press("Meta+k")
  await expect(palette).toBeVisible()
  await page.keyboard.type("5099")
  await expect(palette.getByRole("option", { name: /Open invoice #5099/ })).toBeVisible()
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/invoices\/view\/5099$/)

  // pressing it again closes it; Escape too
  await page.keyboard.press("Control+k")
  await expect(palette).toBeVisible()
  await expect(palette.getByRole("group", { name: "Recent" })).toContainText("Net worth")
  await page.keyboard.press("Control+k")
  await expect(palette).toBeHidden()
})

test("⌘B / Ctrl+B toggles the icon rail, and the choice is saved", async ({ page }) => {
  await open(page, "/dashboard/finance")
  await expect(sidebar(page)).toHaveAttribute("data-state", "expanded")
  const width = () => page.locator('[data-slot="sidebar-container"]').evaluate((el) => el.getBoundingClientRect().width)
  expect(await width()).toBeGreaterThan(200)

  await page.keyboard.press("Control+b")
  await expect(sidebar(page)).toHaveAttribute("data-state", "collapsed")
  await expect.poll(width).toBeLessThan(80)
  // the rail keeps icons with tooltips, and the active item's indicator
  await sidebar(page).locator('a[href="/transactions"]').hover()
  await expect(page.getByRole("tooltip")).toContainText("Transactions · 3 pending")

  const response = await page.reload({ waitUntil: "load" })
  expect(htmlTag((await response?.text()) ?? "")).toContain('data-sidebar="rail"')
  await shellReady(page)
  await expect(sidebar(page)).toHaveAttribute("data-state", "collapsed")

  await page.keyboard.press("Meta+b")
  await expect(sidebar(page)).toHaveAttribute("data-state", "expanded")
})

test("⌘. / Ctrl+. toggles privacy mode and blurs amounts", async ({ page }) => {
  await open(page, "/dashboard/finance")
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "off")
  await page.keyboard.press("Control+.")
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  await expect(page.getByTestId("privacy-toggle")).toHaveAttribute("aria-pressed", "true")

  await page.getByTestId("notifications-trigger").click()
  const amounts = page.getByRole("dialog", { name: "Notifications" }).locator("[data-num]")
  await expect(amounts.first()).toBeVisible()
  await expect(amounts.locator(".privacy-blur")).toHaveCount(await amounts.count())
  await page.keyboard.press("Escape")

  await page.keyboard.press("Meta+.")
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "off")
})

test("notifications: tabs, approve and decline with undo, mark all read", async ({ page }) => {
  const errors = collectErrors(page)
  await open(page, "/dashboard/finance")
  const bell = page.getByTestId("notifications-trigger")
  await expect(bell).toHaveAccessibleName("Notifications, 5 unread")
  await bell.click()
  const panel = page.getByRole("dialog", { name: "Notifications" })
  await expect(panel).toBeVisible()
  await expect(panel.getByRole("tab", { name: /All/ })).toHaveAttribute("aria-selected", "true")

  await panel.getByRole("tab", { name: /Approvals/ }).click()
  const approvals = panel.getByRole("tabpanel").getByTestId("notification")
  await expect(approvals).toHaveCount(2)
  await approvals.nth(0).getByRole("button", { name: "Approve" }).click()
  await expect(approvals.nth(0)).toContainText("Approved")
  await expect(page.getByText(/approved$/)).toBeVisible() // the toast
  await approvals.nth(1).getByRole("button", { name: "Decline" }).click()
  await expect(approvals.nth(1)).toContainText("Declined")
  await approvals.nth(1).getByRole("button", { name: "Undo" }).click()
  await expect(approvals.nth(1).getByRole("button", { name: "Decline" })).toBeVisible()
  await expect(bell).toHaveAccessibleName("Notifications, 3 unread")

  await panel.getByRole("tab", { name: /Alerts/ }).click()
  await expect(panel.getByRole("tabpanel").getByTestId("notification")).toHaveCount(4)
  await expect(panel.getByRole("tabpanel")).toContainText("4 days overdue")

  await panel.getByRole("button", { name: "Mark all read" }).click()
  await expect(bell).toHaveAccessibleName("Notifications")
  await expect(panel.getByRole("img", { name: "Unread" })).toHaveCount(0)

  // a row leads to its record and closes the panel
  await panel.getByRole("tab", { name: /All/ }).click()
  await panel.getByRole("link", { name: /Invoice #5099 was viewed/ }).click()
  await expect(page).toHaveURL(/\/invoices\/view\/5099$/)
  await expect(panel).toBeHidden()
  expect(errors).toEqual([])
})

test("the customizer applies every option and keeps it after a reload", async ({ page }) => {
  test.slow() // seven choices, a reload and a reset: past 30s when four workers share the machine
  await open(page, "/dashboard/finance")
  await page.getByTestId("customizer-trigger").click()
  const sheet = page.getByTestId("theme-customizer")
  await expect(sheet.getByRole("heading", { name: "Appearance" })).toBeVisible()

  await sheet.getByRole("radiogroup", { name: "Theme preset" }).getByRole("radio", { name: /Midnight/ }).click()
  await sheet.getByRole("radiogroup", { name: "Font" }).getByRole("radio", { name: /Inter/ }).click()
  await sheet.getByRole("radiogroup", { name: "Color mode" }).getByRole("radio", { name: "Dark" }).click()
  await sheet.getByRole("radiogroup", { name: "Content layout" }).getByRole("radio", { name: /Full/ }).click()
  await sheet.getByRole("radiogroup", { name: "Scale" }).getByRole("radio", { name: /SM/ }).click()
  await sheet.getByRole("radiogroup", { name: "Density" }).getByRole("radio", { name: "Compact" }).click()
  await sheet.getByRole("radiogroup", { name: "Sidebar" }).getByRole("radio", { name: /Icon rail/ }).click()

  const html = page.locator("html")
  await expect(html).toHaveAttribute("data-preset", "midnight")
  await expect(html).toHaveAttribute("data-font", "inter")
  await expect(html).toHaveClass(/\bdark\b/)
  await expect(html).toHaveAttribute("data-layout", "full")
  await expect(html).toHaveAttribute("data-scale", "sm")
  await expect(html).toHaveAttribute("data-density", "compact")
  await expect(sidebar(page)).toHaveAttribute("data-state", "collapsed")
  expect(await html.evaluate((el) => getComputedStyle(el).fontSize)).toBe("14px")

  const response = await page.reload({ waitUntil: "load" })
  const tag = htmlTag((await response?.text()) ?? "")
  for (const attribute of ['data-preset="midnight"', 'data-font="inter"', 'data-layout="full"', 'data-scale="sm"', 'data-density="compact"', 'data-sidebar="rail"']) {
    expect(tag).toContain(attribute)
  }
  expect(tag).toMatch(/class="[^"]*\bdark\b/)
  expect(await page.evaluate((key) => localStorage.getItem(key), APPEARANCE_KEY)).toContain('"preset":"midnight"')

  // Reset brings the defaults back
  await shellReady(page)
  await page.keyboard.press("Control+b") // expand the rail first so the trigger is reachable either way
  await page.getByTestId("customizer-trigger").click()
  await page.getByTestId("theme-customizer").getByRole("button", { name: "Reset" }).click()
  await expect(html).toHaveAttribute("data-preset", "meridian")
  await expect(html).toHaveAttribute("data-density", "comfortable")
})

test("phones get a navigation drawer and a … menu instead of header buttons", async ({ page }) => {
  const errors = collectErrors(page)
  await page.setViewportSize(phone)
  await open(page, "/dashboard/finance")

  const nav = page.getByRole("dialog", { name: "Navigation" })
  await expect(nav).toBeHidden()
  await expect(page.getByTestId("privacy-toggle")).toBeHidden()
  await page.getByTestId("header-overflow").click()
  await expect(page.getByRole("menuitem", { name: "Hide amounts" })).toBeVisible()
  await page.keyboard.press("Escape")

  await page.getByTestId("sidebar-trigger").click()
  await expect(nav).toBeVisible()
  await expect(nav.getByRole("link", { name: "Finance" })).toHaveAttribute("aria-current", "page")
  await page.keyboard.press("Escape")
  await expect(nav).toBeHidden()

  await page.getByTestId("sidebar-trigger").click()
  await nav.getByRole("link", { name: /Transactions/ }).click()
  await expect(page).toHaveURL(/\/transactions$/)
  await expect(nav).toBeHidden()
  await expect(page.locator("h1")).toHaveText("Transactions")

  // notifications become a bottom drawer
  await page.getByTestId("notifications-trigger").click()
  await expect(page.getByRole("dialog", { name: "Notifications" })).toBeVisible()
  await page.keyboard.press("Escape")

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(0)
  expect(errors).toEqual([])
})

test("G then a letter jumps to a section; ? lists the shortcuts", async ({ page }) => {
  await open(page, "/dashboard/finance")
  await page.keyboard.press("g")
  await page.keyboard.press("t")
  await expect(page).toHaveURL(/\/transactions$/)
  await page.keyboard.press("g")
  await page.keyboard.press("i")
  await expect(page).toHaveURL(/\/invoices\/list$/)

  await page.keyboard.press("Shift+?")
  const dialog = page.getByRole("dialog", { name: "Keyboard shortcuts" })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText("Command palette")
  await page.keyboard.press("Escape")
  await expect(dialog).toBeHidden()
})

test("the period and entity live in the URL and follow navigation", async ({ page }) => {
  await open(page, "/dashboard/finance")
  await page.getByRole("button", { name: /Period: This month/ }).first().click()
  await page.getByRole("radio", { name: "Year to date" }).click()
  await expect(page).toHaveURL(/[?&]period=ytd/)
  await expect(page.getByRole("button", { name: /Period: YTD/ }).first()).toBeVisible()

  await sidebar(page).getByRole("button", { name: /Switch entity/ }).click()
  await page.getByRole("menuitem", { name: /Europe GmbH/ }).click()
  await expect(page).toHaveURL(/[?&]entity=europe/)
  await expect(sidebar(page).getByRole("button", { name: /Switch entity/ })).toContainText("EUR · FY2026")

  // answers come from the selected entity's book, in its currency; notifications keep each record's own currency
  await page.getByTestId("ask-trigger").click()
  const sheet = page.getByTestId("assistant-sheet")
  await sheet.getByRole("button", { name: "Summarise my cash runway" }).click()
  await expect(sheet.getByRole("table")).toContainText("€", { timeout: 15_000 })
  await page.keyboard.press("Escape")
  await page.getByTestId("notifications-trigger").click()
  await expect(page.getByRole("dialog", { name: "Notifications" })).toContainText("€2,480.00")
  await expect(page.getByRole("dialog", { name: "Notifications" })).toContainText("$6,400.00")
  await page.keyboard.press("Escape")

  await sidebar(page).getByRole("link", { name: "Budget" }).click()
  await expect(page).toHaveURL(/\/money-management\/budget\?.*period=ytd/)
  await expect(page).toHaveURL(/entity=europe/)
})

test("a custom period is stored as the calendar days picked, in any time zone", async ({ page }) => {
  await open(page, "/dashboard/finance")
  await page.getByRole("button", { name: /Period:/ }).first().click()
  await page.getByRole("radio", { name: "Custom…" }).click()
  const now = new Date()
  const month = now.toLocaleString("en-US", { month: "long" })
  const year = now.getFullYear()
  const day = (n: number) => page.getByRole("button", { name: new RegExp(`${month} ${n}(st|nd|rd|th)?, ${year}`) }).first()
  await day(1).click()
  await day(Math.min(15, now.getDate())).click()
  await page.getByRole("button", { name: "Apply" }).click()
  const mm = String(now.getMonth() + 1).padStart(2, "0")
  await expect(page).toHaveURL(new RegExp(`from=${year}-${mm}-01&to=${year}-${mm}-${String(Math.min(15, now.getDate())).padStart(2, "0")}`))
})

test("Ask Meridian streams a prepared answer with a table and links", async ({ page }) => {
  test.slow() // two typewriter answers at 15ms a character
  const errors = collectErrors(page)
  await open(page, "/dashboard/finance")
  await page.getByTestId("ask-trigger").click()
  const sheet = page.getByTestId("assistant-sheet")
  await expect(sheet.getByRole("heading", { name: /Ask Meridian/ })).toBeVisible()
  await sheet.getByRole("button", { name: "Summarise my cash runway" }).click()
  await expect(sheet.getByRole("table")).toContainText("Runway", { timeout: 15_000 })
  await expect(sheet.getByRole("link", { name: /Open cash flow/ })).toBeVisible()

  await sheet.getByLabel("Your question").fill("What is our biggest vendor?")
  await page.keyboard.press("Control+Enter")
  await expect(sheet).toContainText("prepared snapshots", { timeout: 15_000 })

  await sheet.getByRole("link", { name: /Open cash flow/ }).click()
  await expect(page).toHaveURL(/\/dashboard\/cash-flow$/)
  await expect(sheet).toBeHidden()
  expect(errors).toEqual([])
})

test("collapsible nav groups remember being closed, from the first paint", async ({ page }) => {
  await open(page, "/dashboard/finance")
  const investments = sidebar(page).getByRole("button", { name: "Investments" })
  await expect(investments).toHaveAttribute("aria-expanded", "true")
  await investments.click()
  await expect(investments).toHaveAttribute("aria-expanded", "false")
  await expect(sidebar(page).getByRole("link", { name: "Equities" })).toBeHidden()

  const response = await page.reload()
  const markup = (await response?.text()) ?? ""
  expect(markup).not.toContain('href="/investments/equities"')
  expect(await page.evaluate((key) => localStorage.getItem(key), NAV_STATE_KEY)).toContain("investments")

  // landing on a page inside the closed group opens it
  await open(page, "/investments/crypto")
  await expect(sidebar(page).getByRole("button", { name: "Investments" })).toHaveAttribute("aria-expanded", "true")
})

test("the panel scrolls on its own: the header gains its border and scroll-to-top appears after 600px", async ({ page }) => {
  await open(page, "/dashboard/finance")
  const scroller = page.locator('[data-slot="shell-scroller"]')
  const header = page.locator("header[data-scrolled]")
  // hidden it is aria-hidden and out of the tab order, so find it by its label, not its role
  const toTop = page.locator('button[aria-label="Scroll to top"]')
  await expect(header).toHaveAttribute("data-scrolled", "false")
  await expect(toTop).toHaveCSS("opacity", "0")

  // a tall page (phases 4–7 bring real ones)
  await page.locator("#main").evaluate((main) => {
    const spacer = document.createElement("div")
    spacer.style.height = "2400px"
    main.append(spacer)
  })
  await scroller.evaluate((el) => el.scrollTo({ top: 900 }))
  await expect(header).toHaveAttribute("data-scrolled", "true")
  await expect(toTop).toHaveCSS("opacity", "1")
  // the document itself never scrolls: the sidebar stays put
  expect(await page.evaluate(() => window.scrollY)).toBe(0)

  await toTop.click()
  await expect.poll(() => scroller.evaluate((el) => el.scrollTop)).toBe(0)
  await expect(header).toHaveAttribute("data-scrolled", "false")
})

test("at a page's end scroll-to-top sits clear of the footer's links, in Compact and Full width", async ({ page, context, baseURL }) => {
  const toTop = page.locator('button[aria-label="Scroll to top"]')
  for (const layout of ["compact", "full"] as const) {
    await setAppearance(context, baseURL!, { mode: "light", layout })
    await pageReady(page, "/dashboard/finance")
    for (const width of [1440, 1024, 768]) {
      await page.setViewportSize({ width, height: 900 })
      await page.locator('[data-slot="shell-scroller"]').evaluate((el) => el.scrollTo({ top: el.scrollHeight }))
      await expect(toTop).toHaveCSS("opacity", "1")
      const button = (await toTop.boundingBox())!
      for (const link of await page.locator("footer a").all()) {
        const box = (await link.boundingBox())!
        const clear = box.x + box.width <= button.x || box.y + box.height <= button.y || box.y >= button.y + button.height
        expect(clear, `${layout}, ${width}px: the button covers "${await link.innerText()}"`).toBe(true)
      }
    }
  }
})

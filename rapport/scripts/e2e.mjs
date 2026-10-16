#!/usr/bin/env node
/**
 * Clicks through every feature of the contacts app in the installed Chrome and reports each check.
 *
 *   node scripts/e2e.mjs                      (against RAPPORT_URL, default http://localhost:5500)
 *
 * Exits 1 when a check fails or the page logs an error.
 */
import { existsSync } from "node:fs"
import { chromium } from "playwright-core"

const base = process.env.RAPPORT_URL ?? "http://localhost:5500"
const chrome = [process.env.RAPPORT_CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find(
  (p) => p && existsSync(p)
)

const results = []
const check = (name, ok, detail = "") => {
  results.push({ name, ok })
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail && !ok ? ` (${detail})` : ""}`)
}

const browser = await chromium.launch({ executablePath: chrome })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ["clipboard-read", "clipboard-write"] })
await context.addInitScript(() => {
  try {
    localStorage.removeItem("rapport:prefs")
  } catch {}
})
const page = await context.newPage()
const errors = []
page.on("pageerror", (e) => errors.push(e.message))
page.on("console", (m) => m.type() === "error" && errors.push(m.text()))

const rows = () => page.locator("[data-row-button]")
const count = () => rows().count()
const go = async (path = "/") => {
  await page.goto(base + path, { waitUntil: "networkidle" })
  await page.waitForSelector("[data-row-button]", { timeout: 60_000 })
  await page.waitForTimeout(300)
}
const nav = (name) => page.getByRole("navigation", { name: "Folders and labels" }).getByRole("button", { name: new RegExp(`^${name}`) })
const toastHas = async (text) => {
  try {
    await page.locator("[data-sonner-toast]", { hasText: text }).first().waitFor({ timeout: 4000 })
    return true
  } catch {
    return false
  }
}
const undo = async () => {
  await page.locator("[data-sonner-toast] button", { hasText: "Undo" }).first().click()
  await page.waitForTimeout(300)
}
const menuItems = async () => (await page.getByRole("menuitem").allInnerTexts()).map((t) => t.trim())

try {
  await go()
  check("All Contacts shows 25", (await count()) === 25, String(await count()))
  check("group headers with counts (A · 2)", (await page.getByRole("heading", { name: /^A · 2$/ }).count()) === 1)
  check("photos on every row, no initials", (await page.locator("[data-row-button] img").count()) === 25)
  check("A–Z rail", (await page.getByRole("navigation", { name: "Jump to letter" }).count()) === 1)

  for (const [name, n] of [
    ["Favourites", 7],
    ["Spam", 4],
    ["Blocked", 4],
  ]) {
    await nav(name).click()
    await page.waitForTimeout(250)
    check(`${name} folder shows ${n}`, (await count()) === n, String(await count()))
  }
  await nav("All Contacts").click()
  for (const [name, n] of [
    ["Lead", 7],
    ["Partner", 6],
    ["Customer", 10],
    ["Vip", 7],
    ["Freelancer", 4],
    ["Supplier", 5],
  ]) {
    await nav(name).click()
    await page.waitForTimeout(200)
    check(`label ${name} filters to ${n}`, (await count()) === n, String(await count()))
  }
  await nav("All Contacts").click()

  // Search
  const search = page.getByRole("searchbox", { name: "Search contacts" })
  await search.fill("boston")
  await page.waitForTimeout(500)
  check("search by city finds Alice", (await count()) === 1 && (await rows().first().innerText()).includes("Alice Johnson"))
  await search.fill("4567")
  await page.waitForTimeout(500)
  check("search by phone digits", (await count()) === 2)
  await search.fill("roadmap")
  await page.waitForTimeout(500)
  check("search in notes shows the note", (await count()) === 1 && (await rows().first().innerText()).includes("Note"))
  await search.fill("john")
  await page.waitForTimeout(500)
  check("matches highlighted", (await page.locator("[data-row-button] mark").count()) > 0)
  await page.getByRole("button", { name: "Clear search" }).click()
  await page.waitForTimeout(400)
  check("clear search", (await count()) === 25)
  await page.keyboard.press("/")
  check("/ focuses search", await search.evaluate((el) => el === document.activeElement))
  await search.fill("zzzz")
  await page.waitForTimeout(500)
  check("empty state with Clear search", (await page.getByRole("button", { name: "Clear search" }).count()) >= 1 && (await page.getByText("No contacts match").count()) === 1)
  await page.getByRole("main").getByRole("button", { name: "Clear search" }).last().click()
  await page.waitForTimeout(400)
  await page.locator("body").click({ position: { x: 5, y: 5 } })

  // Sort
  await page.getByRole("button", { name: /Reverse the order/ }).click()
  await page.waitForTimeout(250)
  check("Z–A puts Victor first", (await rows().first().innerText()).includes("Victor Nguyen"))
  await page.getByRole("button", { name: /Reverse the order/ }).click()
  await page.getByRole("button", { name: "Sort by" }).click()
  await page.getByRole("menuitemradio", { name: "Recently added" }).click()
  await page.keyboard.press("Escape")
  await page.waitForTimeout(250)
  check("Recently added puts Victor first (added 4 days ago)", (await rows().first().innerText()).includes("Victor Nguyen"))
  const badges = await page.locator("[data-row-button]").getByText("New", { exact: true }).count()
  check("New badge on recent contacts", badges === 4, String(badges))
  await page.getByRole("button", { name: "Sort by" }).click()
  await page.getByRole("menuitemradio", { name: "Name" }).click()
  await page.keyboard.press("Escape")

  // Filters
  await page.getByRole("button", { name: /^Filter/ }).click()
  await page.getByRole("dialog").getByRole("button", { name: "Active", exact: true }).click()
  await page.waitForTimeout(250)
  check("status filter Active → 18", (await count()) === 18, String(await count()))
  check("filter badge shows 1", (await page.getByRole("button", { name: "Filter, 1 on" }).count()) === 1)
  check("sidebar counts follow filters", (await nav("Spam").innerText()).includes("0"))
  await page.getByRole("dialog").getByRole("switch").first().click()
  await page.waitForTimeout(200)
  check("has phone → 18 minus none", (await count()) === 18)
  await page.keyboard.press("Escape")
  check("active filters bar with count", (await page.getByText(/18 of 25 contacts/).count()) === 1)
  await page.getByRole("button", { name: "Clear all" }).click()
  await page.waitForTimeout(250)
  check("clear all", (await count()) === 25)

  // Row menus by folder
  await rows().first().hover()
  await page.getByRole("button", { name: "More actions for Alice Johnson" }).click()
  const allMenu = await menuItems()
  check("All menu: Edit, Favourite, Spam, Block, Delete", ["Edit", "Favourite", "Spam", "Block", "Delete"].every((x) => allMenu.some((m) => m.startsWith(x))), allMenu.join("|"))
  await page.getByRole("menuitem", { name: "Favourite" }).click()
  check("favourite toast with Undo", await toastHas("Added Alice Johnson to Favourites"))
  check("star on the row", (await rows().first().getByLabel("Favourite").count()) === 1)
  await undo()
  check("undo removes the star", (await rows().first().getByLabel("Favourite").count()) === 0)

  await nav("Spam").click()
  await page.waitForTimeout(250)
  await rows().first().hover()
  await page.getByRole("button", { name: /^More actions for/ }).first().click()
  const spamMenu = await menuItems()
  check("Spam menu: Edit, Not spam, Block, Delete", spamMenu.join("|") === "Edit|Not spam|Block|Delete", spamMenu.join("|"))
  await page.keyboard.press("Escape")
  check("Spam banner", (await page.getByText("Contacts marked as spam").count()) === 1)
  await nav("Blocked").click()
  await page.waitForTimeout(250)
  await rows().first().hover()
  await page.getByRole("button", { name: /^More actions for/ }).first().click()
  const blockedMenu = await menuItems()
  check("Blocked menu: Unblock", blockedMenu.join("|") === "Unblock", blockedMenu.join("|"))
  await page.getByRole("menuitem", { name: "Unblock" }).click()
  check("unblock toast", await toastHas("Unblocked"))
  check("blocked now 3", (await count()) === 3)
  await undo()
  check("undo unblock", (await count()) === 4)
  await nav("All Contacts").click()
  await page.waitForTimeout(250)

  // Context menu
  await rows().nth(1).click({ button: "right" })
  check("right-click menu", (await page.getByRole("menuitem", { name: "Block" }).count()) === 1)
  await page.keyboard.press("Escape")

  // Delete with confirmation
  await rows().nth(2).hover()
  await page.getByRole("button", { name: "More actions for Benjamin White" }).click()
  await page.getByRole("menuitem", { name: "Delete" }).click()
  check("delete asks first", (await page.getByRole("alertdialog").count()) === 1)
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click()
  check("deleted toast", await toastHas("Deleted Benjamin White"))
  check("24 left", (await count()) === 24)
  await undo()
  check("undo delete", (await count()) === 25)

  // Detail
  await rows().nth(1).click()
  await page.waitForTimeout(300)
  const detail = page.getByRole("region", { name: /Aron Thompson, contact details/ })
  check("detail opens", (await detail.count()) === 1)
  check("Call is a tel: link", (await detail.getByRole("link", { name: /^Call / }).getAttribute("href")) === "tel:+18534567890")
  check("Email is mailto:", (await detail.getByRole("link", { name: "Email Aron" }).getAttribute("href"))?.startsWith("mailto:"))
  check("Message link", (await detail.getByRole("link", { name: "Message Aron" }).getAttribute("href"))?.startsWith("sms:"))
  check("Schedule makes an invite", (await detail.getByRole("link", { name: /Schedule a meeting/ }).getAttribute("href"))?.startsWith("data:text/calendar"))
  check("formatted phone", (await detail.getByText("+1 (853) 456-7890").count()) >= 1)
  check("URL keeps the contact", page.url().includes("id=aron-thompson"))
  await page.keyboard.press("j")
  await page.waitForTimeout(300)
  check("J goes to the next contact", page.url().includes("id=benjamin-white"))
  await page.keyboard.press("k")
  await page.waitForTimeout(300)
  await page.getByRole("tab", { name: /Activity/ }).click()
  check("activity timeline", (await page.getByText("Contact created").count()) >= 1)
  await page.getByRole("tab", { name: /Notes/ }).click()
  await page.getByRole("textbox", { name: "Add a note" }).fill("Called about the renewal.")
  await page.getByRole("button", { name: "Add note" }).click()
  check("note added", (await page.getByText("Called about the renewal.").count()) === 1)
  await page.getByRole("tab", { name: "Overview" }).click()

  // Edit
  await page.keyboard.press("e")
  await page.waitForTimeout(300)
  const city = page.getByRole("combobox", { name: "City" })
  await city.fill("Tampa")
  await page.getByRole("textbox", { name: /^Email/ }).fill("nope")
  await page.getByRole("textbox", { name: /^Company/ }).click()
  await page.waitForTimeout(200)
  check("invalid email shows an error", (await page.getByText("Enter a valid email").count()) === 1)
  check("Save disabled while invalid", await page.getByRole("button", { name: "Save Changes" }).isDisabled())
  await page.getByRole("textbox", { name: /^Email/ }).fill("aron.thompson@example.com")
  await page.waitForTimeout(200)
  await page.getByRole("button", { name: "Save Changes" }).click()
  await page.waitForTimeout(300)
  check("edit saved", (await detail.getByText("Tampa").count()) >= 1)

  // Unsaved changes guard
  await page.keyboard.press("e")
  await page.waitForTimeout(250)
  await page.getByRole("textbox", { name: /^Job title/ }).fill("Partner")
  await page.getByRole("button", { name: "Cancel" }).click()
  check("unsaved changes guard", (await page.getByRole("alertdialog", { name: /Discard unsaved changes/ }).count()) === 1)
  await page.getByRole("alertdialog").getByRole("button", { name: "Discard" }).click()
  await page.waitForTimeout(250)

  // New contact
  await page.keyboard.press("Escape")
  await page.keyboard.press("n")
  await page.waitForTimeout(400)
  const dialog = page.getByRole("dialog", { name: "New Contact" })
  check("New Contact dialog", (await dialog.count()) === 1)
  check("Save Contact disabled when empty", await dialog.getByRole("button", { name: "Save Contact" }).isDisabled())
  await dialog.getByRole("textbox", { name: /^First name/ }).fill("Mira")
  await dialog.getByRole("textbox", { name: /^Last name/ }).fill("Solberg")
  await dialog.getByRole("textbox", { name: /^Email/ }).fill("grace.hall@example.com")
  await page.waitForTimeout(200)
  check("duplicate email warning", (await dialog.getByText("already uses this email").count()) === 1)
  await dialog.getByRole("textbox", { name: /^Email/ }).fill("mira.solberg@example.com")
  await dialog.getByRole("textbox", { name: /^Phone/ }).pressSequentially("5035550112")
  check("phone formats as you type", (await dialog.getByRole("textbox", { name: /^Phone/ }).inputValue()) === "(503) 555-0112")
  await dialog.getByRole("button", { name: "Customer" }).click()
  await page.keyboard.press("Control+Enter")
  await page.waitForTimeout(500)
  check("Ctrl+Enter saves the new contact", (await page.getByRole("dialog", { name: "New Contact" }).count()) === 0 && (await count()) === 26)
  check("new contact opens", (await page.getByRole("region", { name: /Mira Solberg/ }).count()) === 1)

  // Selection and bulk actions
  await page.keyboard.press("Escape")
  await page.keyboard.press("x")
  await rows().nth(0).click()
  await rows().nth(2).click({ modifiers: ["Shift"] })
  check("shift+click selects a range", (await page.getByText("3 selected").count()) >= 1)
  const toolbar = page.getByRole("toolbar", { name: "3 selected" })
  check("bulk bar", (await toolbar.count()) === 1)
  await toolbar.getByRole("button", { name: "Add or remove a label" }).click()
  await page.getByRole("menuitem", { name: "Vip" }).first().click()
  check("bulk label toast", await toastHas("Label Vip added to 3 contacts"))
  await toolbar.getByRole("button", { name: "Delete 3" }).click()
  check("bulk delete names the count", (await page.getByRole("alertdialog", { name: "Delete 3 contacts?" }).count()) === 1)
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete 3" }).click()
  await page.waitForTimeout(300)
  check("bulk delete", (await count()) === 23)
  await undo()
  check("bulk undo", (await count()) === 26)
  await page.keyboard.press("Escape")

  // Keyboard
  await rows().first().focus()
  await page.keyboard.press("ArrowDown")
  check("↓ moves to the next row", await rows().nth(1).evaluate((el) => el === document.activeElement))
  await page.keyboard.press(" ")
  check("Space selects", (await page.getByText("1 selected").count()) >= 1)
  await page.keyboard.press("Escape")
  await page.locator("body").click({ position: { x: 5, y: 5 } })
  await page.keyboard.press("g")
  await page.keyboard.press("f")
  await page.waitForTimeout(250)
  check("g f opens Favourites", (await count()) === 7)
  await page.keyboard.press("g")
  await page.keyboard.press("a")
  await page.keyboard.press("2")
  await page.waitForTimeout(250)
  check("2 shows the grid", (await page.locator("ul.grid [data-row-button]").count()) === 26)
  await page.keyboard.press("3")
  await page.waitForTimeout(250)
  check("3 shows the table", (await page.locator("table tbody tr").count()) === 26)
  await page.locator("th", { hasText: "City" }).getByRole("button").click()
  await page.waitForTimeout(200)
  const firstCity = await page.locator("table tbody tr").first().innerText()
  check("table sorts by city", firstCity.includes("Atlanta"), firstCity.replace(/\s+/g, " ").slice(0, 120))
  await page.keyboard.press("1")
  await page.keyboard.press("?")
  check("? opens the cheat sheet", (await page.getByRole("dialog", { name: "Keyboard shortcuts" }).count()) === 1)
  await page.keyboard.press("Escape")

  // Labels
  await page.getByRole("button", { name: "New label" }).first().click()
  await page.getByRole("textbox", { name: "Name" }).fill("Investor")
  await page.getByRole("radio", { name: "Purple" }).click()
  await page.getByRole("button", { name: "Create label" }).click()
  await page.waitForTimeout(250)
  check("new label in the sidebar", (await nav("Investor").count()) === 1)

  // Import
  await page.getByRole("button", { name: "Import" }).click()
  await page.getByRole("button", { name: "Try it with a sample file" }).click()
  await page.getByRole("button", { name: "Continue" }).click()
  const summary = await page.getByRole("dialog").innerText()
  check("import summary", /12 new/.test(summary) && /2 duplicates skipped/.test(summary), summary.replace(/\s+/g, " ").slice(0, 160))
  await page.getByRole("button", { name: /^Import 12 contacts/ }).click()
  await page.waitForTimeout(400)
  check("imported 12", (await count()) === 38, String(await count()))

  // Export
  const [download] = await Promise.all([page.waitForEvent("download"), (async () => {
    await page.getByRole("button", { name: "Export" }).click()
    await page.getByRole("menuitem", { name: "CSV (.csv)" }).click()
  })()])
  check("CSV export downloads", download.suggestedFilename().endsWith(".csv"))
} catch (error) {
  check("script ran to the end", false, error.message.split("\n")[0])
} finally {
  check("no page errors", errors.length === 0, errors.slice(0, 3).join(" / "))
  await browser.close()
}
const failed = results.filter((r) => !r.ok).length
console.log(`\n${results.length - failed} of ${results.length} checks passed`)
process.exit(failed ? 1 : 0)

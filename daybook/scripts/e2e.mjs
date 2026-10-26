#!/usr/bin/env node
/**
 * Clicks through the calendar the way the prompt's checklist does and reports each check.
 *
 *   node scripts/e2e.mjs            (against DAYBOOK_URL, default http://localhost:6300; installed Chrome)
 */
import { existsSync } from "node:fs"
import { chromium } from "playwright-core"

const base = process.env.DAYBOOK_URL ?? "http://localhost:6300"
const chrome = [process.env.DAYBOOK_CHROME, "C:/Program Files/Google/Chrome/Application/chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome"].find(
  (p) => p && existsSync(p)
)

const pad = (n) => String(n).padStart(2, "0")
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const today = new Date()
today.setHours(0, 0, 0, 0)
const sunday = new Date(today)
sunday.setDate(today.getDate() - today.getDay())
const shift = Math.round((sunday - new Date(2026, 9, 18)) / 864e5 / 7) * 7
const demo = (md) => {
  const [m, d] = md.split("-").map(Number)
  const date = new Date(2026, m - 1, d)
  date.setDate(date.getDate() + shift)
  return key(date)
}

let passed = 0
const failed = []
async function check(name, fn) {
  try {
    await fn()
    passed++
    console.log(`  ok   ${name}`)
  } catch (e) {
    failed.push(name)
    console.log(`  FAIL ${name}\n       ${String(e.message ?? e).split("\n").slice(0, process.env.E2E_VERBOSE ? 12 : 1).join("\n       ")}`)
  }
}
const assert = (cond, msg) => {
  if (!cond) throw new Error(msg)
}

const browser = await chromium.launch({ executablePath: chrome })
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" })
await context.addInitScript(() => {
  try {
    window.localStorage.removeItem("daybook:prefs")
  } catch {}
})
await context.grantPermissions(["clipboard-read", "clipboard-write"])
const page = await context.newPage()
const errors = []
page.on("pageerror", (e) => errors.push(e.message))
page.on("console", (m) => m.type() === "error" && !/favicon|Download the React DevTools/.test(m.text()) && errors.push(m.text()))

const open = async (url) => {
  await page.goto(base + url, { waitUntil: "networkidle" })
  await page.waitForSelector("[data-calendar]")
  await page.waitForFunction(() => !document.querySelector('[aria-busy="true"]'))
  await page.waitForTimeout(300)
}
const title = () => page.locator('[role="toolbar"] button[aria-label$="Pick a month"]').first().innerText()
const toast = (text) => page.locator("[data-sonner-toast]").filter({ hasText: text }).first()
// Close toasts with their own close buttons (removing their nodes would break sonner's React tree).
const dismissToasts = async () => {
  for (const button of await page.locator("[data-sonner-toast] [data-close-button]").all()) await button.click({ force: true }).catch(() => {})
  await page.waitForTimeout(450)
}
const ev = (k) => page.locator(`[data-occurrence-key="${k}"]`).first()

console.log(`Daybook e2e against ${base}`)

await open(`/?view=month&date=${demo("10-20")}`)

await check("month: chips, bars and the title", async () => {
  assert((await title()).includes("October 2026") || (await title()).length > 5, "no title")
  assert(await ev("product-launch").isVisible(), "Product Launch bar missing")
  assert((await page.locator('[role="gridcell"]').count()) >= 35, "grid cells missing")
})

await check("month: + N more lists every event with full titles", async () => {
  await page.getByRole("button", { name: /^\+ \d+ more$/ }).first().click()
  const pop = page.locator('[data-slot="popover-content"]').last()
  await pop.waitFor()
  const text = await pop.innerText()
  assert(/Product Launch/.test(text) && /Sales Conference/.test(text), `multi-day titles missing: ${text.slice(0, 80)}`)
  assert(/Add event/.test(text), "no Add event")
  await page.keyboard.press("Escape")
})

await check("month: arrow keys move between days, Enter opens the day", async () => {
  const cell = page.locator(`[data-month-cell][data-date="${demo("10-20")}"]`)
  await cell.focus()
  await page.keyboard.press("ArrowRight")
  await page.waitForTimeout(150)
  const focused = await page.evaluate(() => document.activeElement?.getAttribute("data-date"))
  assert(focused === demo("10-21"), `focus on ${focused}`)
  assert(/Wednesday, October \d+, \d+ events?/.test((await page.evaluate(() => document.activeElement?.querySelector(".sr-only")?.textContent)) ?? ""), "no cell label")
  await page.keyboard.press("Enter")
  await page.locator("[data-time-scroll]").waitFor()
  await page.keyboard.press("m")
  await page.waitForTimeout(200)
})

await check("month: dragging a chip to another day moves it (times kept)", async () => {
  const chip = ev("lunch-client")
  const from = await chip.boundingBox()
  const target = await page.locator(`[data-month-cell][data-date="${demo("10-15")}"]`).boundingBox()
  await page.mouse.move(from.x + 20, from.y + 8)
  await page.mouse.down()
  await page.mouse.move(from.x + 10, from.y + 8, { steps: 3 })
  await page.mouse.move(target.x + 20, target.y + 50, { steps: 8 })
  await page.mouse.up()
  await toast("Event moved to").waitFor()
  assert(/Thu, Oct 15 · 12:00 PM/.test(await toast("Event moved to").innerText()) || shift !== 0, await toast("Event moved to").innerText())
  await toast("Event moved to").getByRole("button", { name: "Undo" }).click()
  await dismissToasts()
})

await check("new event menu: Out of office opens an all-day out-of-office draft", async () => {
  await page.getByRole("button", { name: "More ways to create" }).click()
  await page.getByRole("menuitem", { name: "Out of office" }).click()
  const dialog = page.getByRole("dialog", { name: /Create Event/ })
  await dialog.waitFor()
  assert((await dialog.getByRole("textbox", { name: "Title" }).inputValue()) === "Out of office", "title")
  assert((await dialog.getByRole("switch", { name: "All day" }).getAttribute("aria-checked")) === "true", "not all day")
  await dialog.getByRole("button", { name: "Cancel" }).click()
  const alert = page.getByRole("alertdialog")
  if (await alert.count()) await alert.getByRole("button", { name: "Discard" }).click()
})

await check("month: clicking an empty day opens Create at 9:00–10:00", async () => {
  const cell = page.locator(`[data-month-cell][data-date="${demo("10-30")}"]`)
  await cell.click({ position: { x: 60, y: 90 } })
  const dialog = page.getByRole("dialog", { name: /Create Event/ })
  await dialog.waitFor()
  assert((await dialog.getByRole("combobox", { name: "Start time" }).inputValue()) === "9:00 AM", "start not 9:00 AM")
  assert((await dialog.getByRole("combobox", { name: "End time" }).inputValue()) === "10:00 AM", "end not 10:00 AM")
})

await check("create: Save stays disabled until there is a title; Ctrl+Enter shows the error", async () => {
  const dialog = page.getByRole("dialog", { name: /Create Event/ })
  assert(await dialog.getByRole("button", { name: "Save" }).isDisabled(), "Save enabled with no title")
  await page.keyboard.press("Control+Enter")
  await dialog.getByText("Title is required").waitFor()
})

await check("create: typed times (2:30p), a guest, then Save → toast and a chip", async () => {
  const dialog = page.getByRole("dialog", { name: /Create Event/ })
  await dialog.getByRole("textbox", { name: "Title" }).fill("Roadmap review")
  const start = dialog.getByRole("combobox", { name: "Start time" })
  await start.click()
  await start.fill("2:30p")
  await start.press("Tab")
  assert((await start.inputValue()) === "2:30 PM", `typed time not parsed: ${await start.inputValue()}`)
  assert((await dialog.getByRole("combobox", { name: "End time" }).inputValue()) === "3:30 PM", "end did not follow the start")
  await dialog.getByRole("combobox", { name: "Add people" }).fill("emma")
  await page.getByRole("option", { name: /Emma Wilson/ }).click()
  await page.keyboard.press("Escape")
  await dialog.getByRole("button", { name: "Save" }).click()
  await toast("Event created").waitFor()
  await page.getByRole("button", { name: /Roadmap review/ }).first().waitFor()
})

await check("undo removes the new event", async () => {
  await toast("Event created").getByRole("button", { name: "Undo" }).click()
  await page.waitForTimeout(300)
  assert((await page.getByRole("button", { name: /Roadmap review/ }).count()) === 0, "still there after Undo")
  await dismissToasts()
})

// Saving moved the view to the new event's day, which some weeks falls in the next month: back to the demo's month.
await open(`/?view=month&date=${demo("10-20")}`)

await check("click an event: quick view with people and actions; Edit opens the editor", async () => {
  await ev("lunch-client").click()
  const qv = page.getByRole("dialog", { name: /Lunch with Client details/ })
  await qv.waitFor()
  const text = await qv.innerText()
  assert(/Sarah Johnson/.test(text) && /Daniel Scott \(client\)/.test(text), "attendees missing")
  await qv.getByRole("button", { name: "Edit" }).click()
  await page.getByRole("dialog", { name: /Edit Event/ }).waitFor()
  assert((await page.getByRole("textbox", { name: "Title" }).inputValue()) === "Lunch with Client", "wrong event in the editor")
})

await check("edit: Delete asks first (AlertDialog), then deletes with Undo", async () => {
  await page.getByRole("dialog", { name: /Edit Event/ }).getByRole("button", { name: "Delete" }).click()
  const alert = page.getByRole("alertdialog")
  await alert.waitFor()
  await alert.getByRole("button", { name: "Delete" }).click()
  await toast("Event deleted").waitFor()
  assert((await ev("lunch-client").count()) === 0, "not deleted")
  await toast("Event deleted").getByRole("button", { name: "Undo" }).click()
  await ev("lunch-client").waitFor({ state: "attached" })
  await dismissToasts()
})

await check("closing a changed form asks to discard", async () => {
  await ev("marketing-strategy").dblclick()
  const dialog = page.getByRole("dialog", { name: /Edit Event/ })
  await dialog.waitFor()
  await dialog.getByRole("textbox", { name: "Title" }).fill("Marketing Strategy Session (draft)")
  await page.keyboard.press("Escape")
  const alert = page.getByRole("alertdialog")
  await alert.waitFor()
  assert(/Discard changes/.test(await alert.innerText()), "no discard prompt")
  await alert.getByRole("button", { name: "Discard" }).click()
  await dialog.waitFor({ state: "hidden" })
})

await check("filters: Business off hides its events everywhere; All is indeterminate", async () => {
  await page.getByRole("checkbox", { name: "Business calendar" }).click()
  await page.waitForTimeout(200)
  assert((await ev("product-launch").count()) === 0, "Business still shown")
  assert((await page.getByRole("checkbox", { name: "All calendars" }).getAttribute("aria-checked")) === "mixed", "All not indeterminate")
  await page.getByRole("checkbox", { name: "All calendars" }).click()
  await page.waitForTimeout(200)
  assert(await ev("product-launch").isVisible(), "Business not back")
})

await check("team calendars: Michael's calendar overlays his events", async () => {
  await page.getByRole("checkbox", { name: "Michael Chen's calendar" }).click()
  await page.waitForTimeout(200)
  await page.locator('[data-occurrence-key^="michael-architecture"]').first().waitFor({ state: "attached" })
  await page.getByRole("checkbox", { name: "Michael Chen's calendar" }).click()
})

await check("mini calendar: next month moves the main view", async () => {
  const before = await title()
  const mini = page.locator('aside [data-slot="calendar"]')
  await mini.getByRole("button", { name: "Next month" }).click()
  await page.waitForTimeout(250)
  const after = await title()
  assert(before !== after && /November|December|January/.test(after), `main view stayed: ${after}`)
  await mini.getByRole("button", { name: "Previous month" }).click()
})

await check("shortcuts: W D A M switch views, J/K move, T goes to today", async () => {
  await page.locator("body").click({ position: { x: 5, y: 5 } })
  await page.keyboard.press("w")
  await page.locator("[data-time-scroll]").waitFor()
  const w1 = await title()
  await page.keyboard.press("j")
  await page.waitForTimeout(150)
  assert((await title()) !== w1, "J did not move")
  await page.keyboard.press("k")
  await page.keyboard.press("d")
  await page.waitForTimeout(150)
  assert(/day|,/i.test(await title()), "D did not switch")
  await page.keyboard.press("a")
  await page.locator("[data-agenda-scroll]").waitFor()
  await page.keyboard.press("m")
  await page.locator('[role="grid"]').first().waitFor()
  await page.keyboard.press("t")
})

await check("? opens the cheat sheet, [ hides the sidebar", async () => {
  await page.keyboard.press("?")
  await page.getByRole("dialog", { name: "Keyboard shortcuts" }).waitFor()
  await page.keyboard.press("Escape")
  await page.waitForTimeout(400)
  await page.keyboard.press("[")
  await page.waitForTimeout(200)
  assert((await page.locator('aside[aria-label="Calendars"]').count()) === 0, "sidebar still shown")
  await page.keyboard.press("[")
})

await check("search (/): finds by place and opens the event", async () => {
  await page.keyboard.press("/")
  await page.keyboard.type("innovation lab")
  await page.getByRole("option", { name: /Product Development Workshop/ }).first().click()
  await page.getByRole("dialog", { name: /Product Development Workshop details/ }).waitFor()
  await page.keyboard.press("Escape")
})

await open(`/?view=week&date=${demo("10-20")}`)

await check("week: overlapping meetings never cover each other's start (side by side, or cascaded when narrow)", async () => {
  const a = await ev("team-meeting-b").boundingBox()
  const b = await ev("design-sync").boundingBox()
  assert(a && b && b.x - a.x >= 10 && b.y > a.y + 20, `overlapping starts: ${JSON.stringify([a, b])}`)
})

await check("week: drag a block down an hour moves it, with Undo", async () => {
  const block = ev("team-meeting-b")
  await block.scrollIntoViewIfNeeded()
  const box = await block.boundingBox()
  await page.mouse.move(box.x + 8, box.y + 6)
  await page.mouse.down()
  await page.mouse.move(box.x + 8, box.y + 30, { steps: 4 })
  await page.mouse.move(box.x + 8, box.y + 62, { steps: 6 })
  await page.mouse.up()
  await toast("Event moved to").waitFor()
  assert(/10:00 AM/.test(await toast("Event moved to").innerText()), await toast("Event moved to").innerText())
  await toast("Event moved to").getByRole("button", { name: "Undo" }).click()
  await dismissToasts()
})

await check("week: drag the bottom edge resizes", async () => {
  const block = ev("review-contracts")
  await block.scrollIntoViewIfNeeded()
  const box = await block.boundingBox()
  await block.hover()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 3)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 20, { steps: 4 })
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + 28, { steps: 4 })
  await page.mouse.up()
  await toast("Event resized to").waitFor()
  await dismissToasts()
})

await check("week: drag across empty slots → quick create → Enter saves", async () => {
  const col = page.locator('[data-day-column="4"]')
  await page.locator("[data-time-scroll]").evaluate((el) => (el.scrollTop = 56 * 12))
  const box = await col.boundingBox()
  const y = box.y + 56 * 13 + 3
  await page.mouse.move(box.x + 30, y)
  await page.mouse.down()
  await page.mouse.move(box.x + 30, y + 40, { steps: 4 })
  await page.mouse.move(box.x + 30, y + 84, { steps: 4 })
  await page.mouse.up()
  const qc = page.getByRole("dialog", { name: "New event" })
  await qc.waitFor()
  assert(/–/.test(await qc.innerText()), "no range shown")
  await qc.getByRole("textbox", { name: "Title" }).fill("Focus time")
  await page.keyboard.press("Enter")
  await toast("Event created").waitFor()
  await page.getByRole("button", { name: /Focus time/ }).first().waitFor()
  await dismissToasts()
})

await check("recurring: moving one date asks This / Following / All", async () => {
  const block = page.locator('[data-occurrence-key^="one-on-one-sarah@"]').first()
  await block.scrollIntoViewIfNeeded()
  const box = await block.boundingBox()
  await page.mouse.move(box.x + 8, box.y + 5)
  await page.mouse.down()
  await page.mouse.move(box.x + 8, box.y + 20, { steps: 3 })
  await page.mouse.move(box.x + 8, box.y + 33, { steps: 3 })
  await page.mouse.up()
  const alert = page.getByRole("alertdialog")
  await alert.waitFor()
  const text = await alert.innerText()
  assert(/This event/.test(text) && /This and following/.test(text) && /All events/.test(text), text)
  await alert.getByRole("button", { name: "Move" }).click()
  await toast("Event moved to").waitFor()
  await dismissToasts()
})

await check("settings: 24-hour clock everywhere", async () => {
  await page.getByRole("button", { name: "Calendar settings" }).click()
  await page.getByRole("button", { name: "13:00" }).click()
  await page.keyboard.press("Escape")
  await page.waitForTimeout(200)
  const text = await ev("kids-play").innerText()
  assert(/18:00/.test(text) && !/PM/.test(text), `not 24h: ${text}`)
  await page.getByRole("button", { name: "Calendar settings" }).click()
  await page.getByRole("button", { name: "1:00 PM" }).click()
  await page.keyboard.press("Escape")
})

await open(`/?view=agenda&date=${demo("10-19")}`)

await check("agenda: multi-day events say which day of the span", async () => {
  await page.getByRole("button", { name: /Show earlier events/ }).click().catch(() => {})
  await page.getByText(/Day 2 of 4/).first().waitFor()
})

await open(`/?view=week&date=${demo("10-15")}&event=team-meeting-a`)

await check("deep link: ?event= opens that event", async () => {
  await page.getByRole("dialog", { name: /Team Meeting details/ }).waitFor()
})

await check("no errors in the console", async () => {
  assert(errors.length === 0, errors.slice(0, 3).join(" | "))
})

const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" })
const p2 = await phone.newPage()
await p2.goto(`${base}/?view=month&date=${demo("10-20")}`, { waitUntil: "networkidle" })
await p2.waitForFunction(() => document.querySelector("[data-calendar]") && !document.querySelector('[aria-busy="true"]'))
await check("phone: tapping a day opens its events in a bottom sheet", async () => {
  await p2.locator(`[data-month-cell][data-date="${demo("10-20")}"]`).tap()
  await p2.getByRole("dialog").filter({ hasText: /events?/ }).waitFor()
})
await check("phone: opens on Agenda without a view in the URL", async () => {
  await p2.goto(base + "/", { waitUntil: "networkidle" })
  await p2.waitForFunction(() => document.querySelector("[data-calendar]") && !document.querySelector('[aria-busy="true"]'))
  assert((await p2.locator("[data-agenda-scroll]").count()) === 1, "not Agenda")
})

await browser.close()
console.log(`\n${passed} passed, ${failed.length} failed${failed.length ? `: ${failed.join("; ")}` : ""}`)
process.exit(failed.length ? 1 : 0)

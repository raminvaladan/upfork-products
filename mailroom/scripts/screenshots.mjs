#!/usr/bin/env node
/**
 * Review screenshots in the installed Google Chrome, light and dark, at the widths the layouts switch at:
 *
 *   node scripts/screenshots.mjs [baseUrl] [scene…]
 *
 * baseUrl defaults to http://localhost:4901. Scenes: thread (default), inbox, compose, shortcuts, search, select,
 * menu. Pictures land in .review/<scene>-<width>-<theme>.png (git-ignored).
 */
import fs from "node:fs/promises"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { chromium } from "playwright-core"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..")
const out = path.join(root, ".review")
const [base = "http://localhost:4901", ...wanted] = process.argv.slice(2)
const scenes = wanted.length ? wanted : ["thread"]
const widths = (process.env.WIDTHS ?? "1440,1024,768,390").split(",").map(Number)
const themes = (process.env.THEMES ?? "light,dark").split(",")
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"

const SCENES = {
  inbox: { url: "/" },
  thread: { url: "/?id=q4-campaign-review" },
  compose: {
    url: "/",
    run: async (page) => {
      await page.keyboard.press("c")
      await page.waitForTimeout(400)
      await page.keyboard.type("sar")
      await page.waitForTimeout(300)
      await page.keyboard.press("Enter")
      await page.keyboard.type("nobody@")
      await page.keyboard.press("Enter")
      await page.getByRole("button", { name: "Add Cc recipients" }).click()
      await page.getByRole("button", { name: "Add Bcc recipients" }).click()
      await page.getByLabel("Email subject").or(page.getByPlaceholder("Email subject")).fill("Launch plan for the November release")
      await page.waitForTimeout(600)
    },
  },
  shortcuts: { url: "/?id=project-timeline", run: async (page) => (await page.keyboard.press("?"), page.waitForTimeout(400)) },
  search: {
    url: "/",
    run: async (page) => {
      await page.keyboard.press("/")
      await page.keyboard.type("budget")
      await page.waitForTimeout(600)
    },
  },
  select: {
    url: "/?id=team-lunch",
    run: async (page) => {
      await page.keyboard.press("x")
      await page.keyboard.press("j")
      await page.keyboard.press("x")
      await page.keyboard.press("j")
      await page.keyboard.press("x")
      await page.waitForTimeout(400)
    },
  },
  hover: {
    url: "/?id=q4-campaign-review",
    run: async (page) => {
      await page.locator("[data-thread-id]").nth(1).hover()
      await page.waitForTimeout(300)
    },
  },
  labels: {
    url: "/?id=profile-views",
    run: async (page) => {
      await page.keyboard.press("l")
      await page.waitForTimeout(400)
    },
  },
  snooze: {
    url: "/?id=team-building",
    run: async (page) => {
      await page.keyboard.press("h")
      await page.waitForTimeout(400)
    },
  },
  picker: {
    url: "/?id=team-building",
    run: async (page) => {
      await page.keyboard.press("h")
      await page.getByRole("menuitem", { name: "Pick date & time" }).click()
      await page.waitForTimeout(400)
    },
  },
  attachments: { url: "/?id=budget-approval" },
  image: {
    url: "/?id=budget-approval",
    run: async (page) => {
      await page
        .locator("article")
        .last()
        .evaluate((el) => el.scrollIntoView({ block: "end" }))
      await page.locator("article li").first().hover()
      await page.waitForTimeout(400)
    },
  },
  card: {
    url: "/?id=code-review",
    run: async (page) => {
      await page.locator("article header button").nth(1).hover()
      await page.waitForTimeout(800)
    },
  },
  context: {
    url: "/?id=q4-campaign-review",
    run: async (page) => {
      await page.locator("[data-thread-id] [data-row-button]").nth(2).click({ button: "right" })
      await page.waitForTimeout(300)
    },
  },
  minimized: {
    url: "/?id=project-timeline",
    run: async (page) => {
      await page.keyboard.press("c")
      await page.waitForTimeout(300)
      await page.keyboard.type("emma")
      await page.keyboard.press("Enter")
      await page.getByPlaceholder("Email subject").fill("Lunch on Friday")
      await page.getByRole("button", { name: "Minimize" }).click()
      await page.waitForTimeout(400)
    },
  },
  caughtup: {
    url: "/?folder=archive",
    run: async (page) => {
      await page
        .getByRole("group", { name: "Show" })
        .getByRole("button", { name: /^Unread/ })
        .click()
      await page.waitForTimeout(500)
    },
  },
  draft: { url: "/?folder=drafts&id=quarterly-report-draft" },
  spam: { url: "/?folder=spam&id=crypto-trick" },
  reply: {
    url: "/?id=team-lunch",
    run: async (page) => {
      await page.keyboard.press("a")
      await page.waitForTimeout(500)
      await page.keyboard.type("Thanks Emma, see you all at 12:30!")
      await page.waitForTimeout(900)
    },
  },
  rail: {
    url: "/?id=q4-campaign-review",
    run: async (page) => {
      const handle = page.locator("[data-slot=resizable-handle]").first()
      const box = await handle.boundingBox()
      await page.mouse.move(box.x + 1, box.y + box.height / 2)
      await page.mouse.down()
      await page.mouse.move(box.x - 150, box.y + box.height / 2, { steps: 8 })
      await page.mouse.up()
      await page.waitForTimeout(400)
    },
  },
  menu: {
    url: "/?id=budget-approval",
    run: async (page) => {
      await page.getByRole("button", { name: "More", exact: true }).click()
      await page.waitForTimeout(400)
    },
  },
}

await fs.mkdir(out, { recursive: true })
const browser = await chromium.launch({ executablePath: CHROME, args: ["--hide-scrollbars"] })
try {
  for (const scene of scenes) {
    const spec = SCENES[scene]
    if (!spec) throw new Error(`Unknown scene "${scene}"`)
    for (const theme of themes)
      for (const width of widths) {
        const height = width <= 480 ? 844 : width <= 800 ? 1024 : 900
        const context = await browser.newContext({
          viewport: { width, height },
          deviceScaleFactor: width <= 480 ? 2 : 1,
          colorScheme: theme,
          hasTouch: width <= 480,
          isMobile: width <= 480,
        })
        const page = await context.newPage()
        page.on("pageerror", (e) => console.error(`  page error (${scene} ${width} ${theme}):`, e.message))
        await page.goto(base + spec.url, { waitUntil: "load", timeout: 120_000 })
        await page.waitForSelector("[data-layout]", { timeout: 60_000 })
        await page.waitForTimeout(900)
        await page.mouse.move(1, 1)
        if (spec.run) await spec.run(page)
        const file = path.join(out, `${scene}-${width}-${theme}.png`)
        await page.screenshot({ path: file })
        console.log(path.relative(root, file))
        await context.close()
      }
  }
} finally {
  await browser.close()
}

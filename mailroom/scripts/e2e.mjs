#!/usr/bin/env node
/**
 * Clicks through every feature in the brief's checklist in the installed Chrome and checks the result:
 *
 *   node scripts/e2e.mjs [baseUrl]        (default http://localhost:4901; run `pnpm build && pnpm start` or `pnpm dev`)
 *
 * Exits non-zero on the first failed check, or when the page logs an error.
 */
import { chromium } from "playwright-core"

const base = process.argv[2] ?? "http://localhost:4901"
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe"
const browser = await chromium.launch({ executablePath: CHROME })
const errors = []
let passed = 0

function check(condition, message) {
  if (!condition) throw new Error(`✗ ${message}`)
  passed++
  console.log(`✓ ${message}`)
}

async function open(path = "/", viewport = { width: 1440, height: 900 }, extra = {}) {
  const context = await browser.newContext({ viewport, ...extra })
  const page = await context.newPage()
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => m.type() === "error" && !/favicon|Download the React DevTools/.test(m.text()) && errors.push(m.text()))
  await page.goto(base + path, { waitUntil: "load", timeout: 120_000 })
  await page.waitForSelector("[data-layout]")
  await page.waitForSelector("[data-thread-id]", { timeout: 30_000 })
  return { page, context }
}

const count = (page, name) =>
  page
    .getByRole("navigation", { name: "Mailboxes" })
    .getByRole("button", { name: new RegExp(`^${name}`) })
    .innerText()
    .then((t) => Number(t.replace(/\D+/g, "") || 0))
const rows = (page) => page.locator("[data-thread-id]")
/** The number of rows once exit animations and the loading skeleton have settled. */
async function rowCount(page) {
  let last = -1
  for (let i = 0; i < 20; i++) {
    await page.waitForTimeout(250)
    const n = await rows(page).count()
    if (n === last) return n
    last = n
  }
  return last
}
const toast = (page, text) => page.locator("[data-sonner-toast]").filter({ hasText: text }).first()

try {
  /* ── Desktop: layout, folders, labels ─────────────────────────────────────────────────────────────────── */
  {
    const { page, context } = await open("/")
    check((await page.getAttribute("[data-layout]", "data-layout")) === "three", "1440 px shows three panes")
    check((await page.locator("[data-slot=resizable-handle]").count()) === 2, "two drag handles")
    check((await rowCount(page)) === 10, "Inbox lists 10 conversations")
    check(
      (await count(page, "Inbox")) === 10 && (await count(page, "Drafts")) === 1 && (await count(page, "Spam")) === 2,
      "folder counts 10 / 1 / 2",
    )
    const unreadBadge = await page
      .getByRole("group", { name: "Show" })
      .getByRole("button", { name: /^Unread/ })
      .innerText()
    check(/6/.test(unreadBadge), "Unread tab counts 6")

    // Horizontal overflow in the folder pane (bug 4).
    const overflow = await page.evaluate(() =>
      [...document.querySelectorAll("[data-slot=scroll-area-viewport]")].map((v) => v.scrollWidth - v.clientWidth),
    )
    check(
      overflow.every((d) => d <= 1),
      "no pane scrolls sideways",
    )

    await page
      .getByRole("navigation", { name: "Labels" })
      .getByRole("button", { name: /^Social/ })
      .click()
    await page.waitForTimeout(500)
    check((await page.locator("h2").first().innerText()).includes("Social"), "a label becomes the list title")
    check((await rowCount(page)) === 3, "Social lists 3 conversations")

    await page
      .getByRole("navigation", { name: "Mailboxes" })
      .getByRole("button", { name: /^Inbox/ })
      .click()
    await page.waitForTimeout(500)

    // Unread tab, then all caught up.
    await page
      .getByRole("group", { name: "Show" })
      .getByRole("button", { name: /^Unread/ })
      .click()
    await page.waitForTimeout(200)
    const unreadRows = await rowCount(page)
    check(unreadRows === 6, `Unread tab shows 6 (${unreadRows})`)
    await page.getByRole("button", { name: "All mail" }).click()

    // Sort menu with a checked radio.
    await page.getByRole("button", { name: /^Sort:/ }).click()
    const radios = page.getByRole("menuitemradio")
    check((await radios.count()) === 4, "sort offers 4 orders")
    check(
      (await page.getByRole("menuitemradio", { name: "Newest first" }).getAttribute("aria-checked")) === "true",
      "the active sort is checked",
    )
    await page.getByRole("menuitemradio", { name: "Unread first" }).click()
    await page.waitForTimeout(300)
    const first = await rows(page).first().getAttribute("data-thread-id")
    const firstUnread = await page.evaluate(
      (id) => document.querySelector(`[data-thread-id="${id}"] [data-row-button]`).getAttribute("aria-label"),
      first,
    )
    check(firstUnread.startsWith("Unread"), "Unread first puts unread on top")
    await page.getByRole("button", { name: /^Sort:/ }).click()
    await page.getByRole("menuitemradio", { name: "Newest first" }).click()
    await page.waitForTimeout(600)

    // Search: highlight, no results, clear.
    await page.keyboard.press("/")
    await page.keyboard.type("budget")
    await page.waitForTimeout(800)
    check((await rowCount(page)) === 2, "search finds 2 conversations for “budget”")
    check((await page.locator("[data-thread-id] mark").count()) > 0, "matches are highlighted")
    await page.keyboard.type("zzz")
    await page.waitForTimeout(800)
    check(await page.getByText("No results for “budgetzzz”").isVisible(), "no results says so")
    await page.getByRole("button", { name: "Clear search" }).first().click()
    await page.waitForTimeout(400)
    check((await rowCount(page)) === 10, "Clear search brings the list back")
    await context.close()
  }

  /* ── Reading pane, toolbar, thread, reply ──────────────────────────────────────────────────────────────── */
  {
    const { page, context } = await open("/?id=q4-campaign-review")
    check(await page.getByRole("heading", { name: "Q4 Marketing Campaign Review" }).isVisible(), "deep link opens the conversation")
    check(await page.getByText("Reply-To:").isVisible(), "thread header shows Reply-To")
    const toolbar = page.getByRole("toolbar", { name: "Conversation actions" })
    for (const name of [
      "Archive",
      "Move to spam",
      "Move to trash",
      "Manage labels",
      "Snooze",
      "Star",
      "Reply",
      "Reply all",
      "Forward",
      "More",
    ])
      check(await toolbar.getByRole("button", { name, exact: true }).isVisible(), `Inbox toolbar has ${name}`)
    check(await page.getByText("1 of 10").isVisible(), "position counter reads 1 of 10")

    await page.getByRole("button", { name: /3 earlier messages/ }).click()
    await page.waitForTimeout(400)
    check((await page.locator("article").count()) === 4, "earlier messages expand")
    check((await page.locator("article").nth(1).getAttribute("aria-label")).startsWith("Message from You"), "your messages show as You")

    // Inline reply: Send disabled until text, mute switch labelled, one of each in the page (bug 7).
    await page.getByRole("button", { name: /Reply to Sarah Johnson/ }).click()
    const editor = page.getByRole("textbox", { name: "Reply to Sarah Johnson" })
    await editor.waitFor()
    check((await page.getByRole("textbox", { name: "Reply to Sarah Johnson" }).count()) === 1, "one reply box in the page")
    check(await page.getByLabel("Mute this thread").isVisible(), "the mute switch has a label")
    const send = page.getByRole("button", { name: /^Send/ })
    check(await send.isDisabled(), "Send is disabled while empty")
    await editor.type("Looks great, approved.")
    check(await send.isEnabled(), "Send turns on with text")
    await send.click()
    await page.waitForTimeout(500)
    check((await page.locator("article").count()) === 5, "the reply joins the conversation")
    await toast(page, "Reply sent").getByRole("button", { name: "Undo" }).click()
    await page.waitForTimeout(400)
    check((await page.locator("article").count()) === 4, "Undo takes the reply back")

    // Manage labels.
    await page.keyboard.press("Escape")
    await page
      .locator("body")
      .click({ position: { x: 900, y: 860 } })
      .catch(() => {})
    await toolbar.getByRole("button", { name: "Manage labels", exact: true }).click()
    await page.getByPlaceholder("Search labels…").fill("soc")
    await page.getByRole("option", { name: /Social/ }).click()
    await page.waitForTimeout(300)
    check(await toast(page, "Label “Social” added").isVisible(), "adding a label toasts")
    await page.keyboard.press("Escape")

    // More menu: all items.
    await toolbar.getByRole("button", { name: "More", exact: true }).click()
    for (const name of [
      "Mark as unread",
      "Unstar thread",
      "Star thread",
      "Archive",
      "Move to spam",
      "Move to trash",
      "Print",
      "Copy link to thread",
    ].filter((n) => n !== "Unstar thread"))
      check((await page.getByRole("menuitem", { name }).count()) === 1, `More has ${name}`)
    await page.keyboard.press("Escape")

    // Archive with Undo, auto-advance.
    await toolbar.getByRole("button", { name: "Archive", exact: true }).click()
    await page.waitForTimeout(500)
    check((await count(page, "Inbox")) === 9 && (await count(page, "Archive")) === 3, "Archive moves the conversation")
    check(await page.getByRole("heading", { name: "Project Timeline Update" }).isVisible(), "the next conversation opens")
    await toast(page, "Conversation archived").getByRole("button", { name: "Undo" }).click()
    await page.waitForTimeout(500)
    check((await count(page, "Inbox")) === 10, "Undo brings it back")
    await context.close()
  }

  /* ── Keyboard shortcuts ───────────────────────────────────────────────────────────────────────────────── */
  {
    const { page, context } = await open("/")
    await page.keyboard.press("j")
    await page.waitForTimeout(200)
    check(await page.getByText("1 of 10").isVisible(), "J opens the first conversation")
    await page.keyboard.press("j")
    check(await page.getByText("2 of 10").isVisible(), "J moves on")
    await page.keyboard.press("k")
    check(await page.getByText("1 of 10").isVisible(), "K moves back")
    await page.keyboard.press("s")
    await page.waitForTimeout(200)
    check(
      (await page.getByRole("toolbar", { name: "Conversation actions" }).getByRole("button", { name: "Unstar" }).count()) === 1,
      "S stars",
    )
    await page.keyboard.press("e")
    await page.waitForTimeout(400)
    check((await count(page, "Inbox")) === 9, "E archives")
    await page.keyboard.press("#")
    await page.waitForTimeout(400)
    check((await count(page, "Trash")) === 2, "# trashes")
    await page.keyboard.press("!")
    await page.waitForTimeout(400)
    check((await count(page, "Spam")) === 3, "! marks spam")
    await page.keyboard.press("g")
    await page.keyboard.press("s")
    await page.waitForTimeout(500)
    check((await page.locator("h2").first().innerText()).includes("Sent"), "G S goes to Sent")
    await page.keyboard.press("g")
    await page.keyboard.press("i")
    await page.waitForTimeout(500)
    await page.keyboard.press("?")
    check(await page.getByRole("dialog", { name: "Keyboard shortcuts" }).isVisible(), "? opens the cheat sheet")
    await page.keyboard.press("Escape")
    await page.keyboard.press("c")
    await page.waitForTimeout(300)
    check(await page.getByRole("dialog", { name: /Compose Mail/ }).isVisible(), "C opens Compose")
    await context.close()
  }

  /* ── Compose: chips, Cc/Bcc, formatting, attachments, send + undo, drafts ─────────────────────────────── */
  {
    const { page, context } = await open("/", { width: 1440, height: 640 })
    await page
      .getByRole("button", { name: /^Compose/ })
      .first()
      .click()
    const dialog = page.getByRole("dialog", { name: /Compose Mail/ })
    await dialog.waitFor()
    await page.keyboard.type("mic")
    await page.waitForTimeout(200)
    check(await page.getByRole("option", { name: /Michael Chen/ }).isVisible(), "contacts are suggested")
    await page.keyboard.press("Enter")
    await page.keyboard.type("not-an-address,")
    check(
      (await dialog.locator(".text-destructive").filter({ hasText: "not-an-address" }).count()) === 1,
      "an invalid address is a red chip",
    )
    await page.keyboard.press("Backspace")
    check((await dialog.getByText("not-an-address").count()) === 0, "Backspace removes the last chip")
    await dialog.getByRole("button", { name: "Add Cc recipients" }).click()
    await dialog.getByRole("button", { name: "Add Bcc recipients" }).click()
    const header = await dialog.locator("h2").boundingBox()
    check(header && header.y >= 0, "with Cc and Bcc open on a short screen the header stays in view")
    await dialog.getByPlaceholder("Email subject").fill("Release checklist")
    check((await dialog.locator("h2").innerText()).includes("Release checklist"), "the title follows the subject")
    for (const name of ["Bold", "Italic", "Underline", "Ordered list", "Bullet list", "Link", "Image"])
      check(await dialog.getByRole("button", { name, exact: true }).isVisible(), `toolbar has ${name}`)
    const body = dialog.getByRole("textbox", { name: "Message body" })
    await body.click()
    await dialog.getByRole("button", { name: "Bold", exact: true }).click()
    await page.keyboard.type("Ship it")
    check((await body.locator("strong").count()) === 1, "Bold formats the text")
    check((await dialog.getByRole("button", { name: "Bold", exact: true }).getAttribute("aria-pressed")) === "true", "Bold shows as active")
    await dialog
      .locator('input[type="file"]')
      .last()
      .setInputFiles({ name: "notes.txt", mimeType: "text/plain", buffer: Buffer.from("hello") })
    const chip = await dialog
      .getByText("notes.txt")
      .waitFor({ timeout: 3000 })
      .then(() => true)
      .catch(async () => {
        console.log("  dialog text:", (await dialog.innerText()).slice(0, 400))
        return false
      })
    check(chip, "an attached file shows as a chip")
    const sentBefore = await count(page, "Sent")
    await page.keyboard.press("Control+Enter")
    await page.waitForTimeout(500)
    check((await count(page, "Sent")) === sentBefore + 1, "Ctrl+Enter sends into Sent")
    await toast(page, "Message sent").getByRole("button", { name: "Undo" }).click()
    await page.waitForTimeout(500)
    check((await count(page, "Sent")) === sentBefore, "Undo takes the message back")
    check(await page.getByRole("dialog", { name: /Release checklist/ }).isVisible(), "…and reopens it in Compose")

    // Minimize, discard with confirmation.
    await page.getByRole("button", { name: "Minimize" }).click()
    check(await page.getByRole("dialog", { name: /minimized/ }).isVisible(), "Minimize docks it as a bar")
    await page
      .getByRole("dialog", { name: /minimized/ })
      .getByRole("button", { name: /Compose Mail/ })
      .click()
    await page
      .getByRole("dialog", { name: /Compose Mail/ })
      .getByRole("button", { name: "Discard", exact: true })
      .click()
    check(await page.getByRole("alertdialog").isVisible(), "Discard asks first")
    await page.getByRole("button", { name: "Discard", exact: true }).last().click()
    await page.waitForTimeout(400)
    check((await page.getByRole("dialog", { name: /Compose Mail/ }).count()) === 0, "Discard closes it")

    // A draft opens in Compose, filled in (bug 6).
    await page
      .getByRole("navigation", { name: "Mailboxes" })
      .getByRole("button", { name: /^Drafts/ })
      .click()
    await page.waitForTimeout(600)
    await rows(page).first().locator("[data-row-button]").click()
    await page.waitForTimeout(400)
    const draft = page.getByRole("dialog", { name: /Quarterly Report/ })
    if (!(await draft.isVisible()))
      console.log(
        "  drafts:",
        await page.locator("[data-row-button]").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label"))),
        "dialogs:",
        await page.getByRole("dialog").evaluateAll((els) => els.map((e) => e.getAttribute("aria-label") ?? e.textContent?.slice(0, 60))),
      )
    check(await draft.isVisible(), "a draft opens in Compose")
    check(await draft.getByText("Olivia Bennett").isVisible(), "…with its recipients")
    check((await draft.getByRole("textbox", { name: "Message body" }).innerText()).includes("6% above plan"), "…and its text")
    await context.close()
  }

  /* ── Snooze, new label, right-click menu, bulk actions, sender card, full screen ─────────────────────── */
  {
    const { page, context } = await open("/?id=team-building")
    const toolbar = page.getByRole("toolbar", { name: "Conversation actions" })
    await toolbar.getByRole("button", { name: "Snooze", exact: true }).click()
    check(await page.getByRole("menuitem", { name: /Tomorrow/ }).isVisible(), "Snooze offers Tomorrow")
    check(await page.getByRole("menuitem", { name: /Next week/ }).isVisible(), "…and Next week")
    await page.getByRole("menuitem", { name: "Pick date & time" }).click()
    check(await page.getByRole("grid").waitFor({ timeout: 5000 }).then(() => true, () => false), "…and a date picker")
    await page.getByRole("button", { name: "Back to presets" }).click()
    await page.getByRole("menuitem", { name: /Tomorrow/ }).click()
    await page.waitForTimeout(400)
    check((await count(page, "Snoozed")) === 1 && (await count(page, "Inbox")) === 9, "snoozing moves it to Snoozed")
    check(await toast(page, "snoozed until").isVisible(), "…with a toast")

    // A new label from the sidebar, limited to the five colours.
    await page.getByRole("button", { name: "New label" }).click()
    check(
      (await page.getByRole("radiogroup", { name: "Label colour" }).getByRole("radio").count()) === 5,
      "a new label picks from 5 colours",
    )
    await page.getByLabel("Label name").fill("Clients")
    await page.getByRole("button", { name: "Create label" }).click()
    await page.waitForTimeout(300)
    check(
      await page
        .getByRole("navigation", { name: "Labels" })
        .getByRole("button", { name: /^Clients/ })
        .isVisible(),
      "the label joins the sidebar",
    )

    // Right-click menu.
    await rows(page).first().locator("[data-row-button]").click({ button: "right" })
    check((await page.getByRole("menuitem", { name: "Copy link to thread" }).count()) === 1, "right-click opens the conversation menu")
    await page.keyboard.press("Escape")

    // Shift+click range and the bulk bar.
    await page.waitForTimeout(200)
    const boxes = page.locator("[data-thread-id] [role=checkbox]")
    await rows(page).nth(0).hover()
    await boxes.nth(0).click({ force: true })
    await page.keyboard.down("Shift")
    await boxes.nth(3).click({ force: true })
    await page.keyboard.up("Shift")
    check(await page.getByText("4 selected").isVisible(), "Shift+click selects a range")
    await page.getByRole("button", { name: "Archive", exact: true }).first().click()
    await page.waitForTimeout(500)
    check((await count(page, "Inbox")) === 5, "the bulk bar archives them all")
    await toast(page, "4 conversations archived").getByRole("button", { name: "Undo" }).click()
    await page.waitForTimeout(500)
    check((await count(page, "Inbox")) === 9, "…and Undo brings them back")

    // Sender card on hover.
    await rows(page).first().locator("[data-row-button]").click()
    await page.waitForTimeout(400)
    await page.locator("article header button").nth(1).hover()
    await page.waitForTimeout(700)
    check(await page.getByRole("button", { name: "Copy email" }).isVisible(), "hovering a sender shows their card")
    await page.mouse.move(5, 5)

    // Full-screen Compose is modal.
    await page.keyboard.press("c")
    await page.getByRole("button", { name: "Full screen" }).click()
    await page.waitForTimeout(300)
    check((await page.locator("body > div[inert]").count()) > 0, "full-screen Compose makes the page behind it inert")
    await page.keyboard.press("Escape")
    await page.waitForTimeout(300)
    check(await page.getByRole("button", { name: "Full screen" }).isVisible(), "Esc leaves full screen")
    await context.close()
  }

  /* ── Trash: delete forever asks ───────────────────────────────────────────────────────────────────────── */
  {
    const { page, context } = await open("/?folder=trash&id=password-reset")
    const toolbar = page.getByRole("toolbar", { name: "Conversation actions" })
    check(await toolbar.getByRole("button", { name: "Restore to inbox" }).isVisible(), "Trash toolbar has Restore to inbox")
    await toolbar.getByRole("button", { name: "Delete permanently" }).click()
    check(await page.getByRole("alertdialog").isVisible(), "Delete permanently asks first")
    await page.getByRole("button", { name: "Delete forever" }).click()
    await page.waitForTimeout(500)
    check((await count(page, "Trash")) === 0, "the conversation is gone")
    check(await page.getByText("Trash is empty").isVisible(), "the empty folder says so")
    await context.close()
  }

  /* ── Tablet and phone ─────────────────────────────────────────────────────────────────────────────────── */
  {
    const { page, context } = await open("/", { width: 768, height: 1024 })
    check((await page.getAttribute("[data-layout]", "data-layout")) === "two", "768 px shows two panes")
    await page.getByRole("button", { name: "Open folders" }).click()
    await page.waitForTimeout(400)
    check(await page.getByRole("dialog", { name: "Folders" }).isVisible(), "the folders open in a sheet")
    await context.close()
  }
  {
    const { page, context } = await open("/", { width: 390, height: 844 }, { hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
    check((await page.getAttribute("[data-layout]", "data-layout")) === "one", "390 px shows one column")
    await rows(page).first().locator("[data-row-button]").click()
    await page.waitForTimeout(500)
    check(await page.getByRole("button", { name: "Back to list" }).isVisible(), "a conversation opens full screen with Back")
    await page.getByRole("button", { name: "Back to list" }).click()
    await page.waitForTimeout(500)
    await page.getByRole("button", { name: "Compose", exact: true }).click()
    await page.waitForTimeout(400)
    const box = await page.getByRole("dialog", { name: /Compose Mail/ }).boundingBox()
    check(box && box.width >= 389 && box.height >= 840, "Compose fills the phone screen")
    const tooSmall = (min) =>
      page.evaluate(
        (min) =>
          [...document.querySelectorAll("button, a, [role=button], [role=checkbox], input")]
            .filter(
              (el) =>
                el.offsetParent &&
                el.type !== "file" &&
                !el.closest("[data-sonner-toaster], [inert]") &&
                !(Number(el.dataset.hit) >= min) &&
                getComputedStyle(el).pointerEvents !== "none",
            )
            .map((el) => ({ el, r: el.getBoundingClientRect() }))
            .filter(({ r }) => r.width > 0 && Math.min(r.width, r.height) < min)
            .map(
              ({ el, r }) =>
                `${el.getAttribute("aria-label") ?? el.textContent?.trim().slice(0, 24)} ${Math.round(r.width)}×${Math.round(r.height)}`,
            ),
        min,
      )
    const composeSmall = await tooSmall(40)
    check(composeSmall.length === 0, `Compose on the phone has no tap target under 40 px ${composeSmall.join(", ")}`)
    await page.getByRole("button", { name: "Close" }).click()
    await page.waitForTimeout(400)
    const listSmall = await tooSmall(40)
    check(listSmall.length === 0, `the phone list has no tap target under 40 px ${listSmall.join(", ")}`)
    await rows(page).nth(1).locator("[data-row-button]").click()
    await page.waitForTimeout(600)
    const threadSmall = await tooSmall(40)
    check(threadSmall.length === 0, `the phone thread has no tap target under 40 px ${threadSmall.join(", ")}`)
    await context.close()
  }

  if (errors.length) throw new Error(`✗ the page logged errors:\n  ${[...new Set(errors)].join("\n  ")}`)
  console.log(`\nAll ${passed} checks passed.`)
} catch (error) {
  console.error(`\n${error.message}\n(${passed} checks passed before this.)`)
  if (errors.length) console.error(`Page errors:\n  ${[...new Set(errors)].join("\n  ")}`)
  process.exitCode = 1
} finally {
  await browser.close()
}

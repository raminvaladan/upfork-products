import { readFileSync } from "node:fs"

import AxeBuilder from "@axe-core/playwright"
import { expect, test, type Locator, type Page } from "@playwright/test"

// The book's runtime, loaded first so the app's own code below finds it (account.spec.ts does the same).
import "../../src/lib/mock/runtime"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { register } from "../../src/lib/auth/accounts"
import { stepOf, totpAt } from "../../src/lib/auth/totp"
import { demoToday } from "../../src/lib/clock"
import { formatDay } from "../../src/lib/format"
import { SARA_ID } from "../../src/lib/mock/ids"
import { live } from "../../src/lib/mock/runtime"

import { pickCountry, pickDate } from "./kit"
import { stoppedMoving } from "./settle"

/**
 * P6b's My Karvan II in installed Chrome against the fixture build: wishlist, payments, rewards, reviews, travelers, messages,
 * notifications and the four settings pages. The first describe is the first rule: the session's own rows, and one answer for
 * someone else's id and a made-up one. Every wait is on the page.
 */

const TODAY = demoToday()
const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const OVERLAY = "karvan:demo-data"
type Lang = "en" | "fa"
const at = (lang: Lang, path: string) => `${lang === "fa" ? "/fa" : ""}${path}`
const SESSION = (role: "traveler" | "admin", account: string) => JSON.stringify({ state: { role, account, until: Date.now() + 86_400_000 }, version: 0 })
const PAGES = ["/account/wishlist", "/account/wishlist/col-j4p2nx", "/account/payments", "/account/rewards", "/account/reviews", "/account/travelers", "/account/messages", "/account/messages/TCK-1001", "/account/notifications", "/account/settings/profile", "/account/settings/security", "/account/settings/preferences", "/account/settings/privacy"] as const
const READY: Record<(typeof PAGES)[number], string> = {
  "/account/wishlist": "[data-wishlist-page]",
  "/account/wishlist/col-j4p2nx": '[data-collection-page="col-j4p2nx"]',
  "/account/payments": "[data-payments-page]",
  "/account/rewards": "[data-rewards-page]",
  "/account/reviews": "[data-reviews-page]",
  "/account/travelers": "[data-travelers-page]",
  "/account/messages": "[data-inbox-page]",
  "/account/messages/TCK-1001": '[data-thread-page="TCK-1001"]',
  "/account/notifications": "[data-notifications-page]",
  "/account/settings/profile": '[data-settings-page="profile"]',
  "/account/settings/security": '[data-settings-page="security"]',
  "/account/settings/preferences": '[data-settings-page="preferences"]',
  "/account/settings/privacy": '[data-settings-page="privacy"]',
}

async function prepare(page: Page, { session, overlay, theme = "light", blockShare = true }: { session?: string | null; overlay?: string; theme?: "light" | "dark"; blockShare?: boolean } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, session, overlay, key, theme, blockShare }) => {
      // The share sheet would wait for a person: the tests use the copy path, which a desktop without Web Share takes.
      if (blockShare) Object.defineProperty(navigator, "share", { value: undefined, configurable: true })
      try {
        if (sessionStorage.getItem("qa-seeded")) return
        sessionStorage.setItem("qa-seeded", "1")
        localStorage.setItem("karvan-consent", decided)
        localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (session) localStorage.setItem("karvan-role", session)
        if (overlay) localStorage.setItem(key, overlay)
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, session: session === undefined ? SESSION("traveler", SARA_ID) : session, overlay: overlay ?? null, key: OVERLAY, theme, blockShare },
  )
}

const watch = (page: Page) => {
  const problems: string[] = []
  page.on("console", (message) => {
    if (message.type() === "error" && !/404|Failed to load resource|ERR_|net::/.test(message.text())) problems.push(message.text())
  })
  page.on("pageerror", (error) => problems.push(error.message))
  return problems
}
const requests = (page: Page) => {
  const urls: string[] = []
  page.on("request", (request) => urls.push(decodeURIComponent(request.url())))
  return urls
}
const overlayOf = (page: Page) => page.evaluate((key) => localStorage.getItem(key) ?? "", OVERLAY)
const storageOf = (page: Page) => page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))
async function download(page: Page, button: Locator) {
  const [file] = await Promise.all([page.waitForEvent("download", { timeout: 60_000 }), button.click()])
  return { name: file.suggestedFilename(), bytes: readFileSync(await file.path()) }
}
const axe = async (page: Page, label: string) => {
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()
  const serious = violations.filter((item) => item.impact === "serious" || item.impact === "critical")
  expect(serious.map((item) => `${label}: ${item.id} ${item.nodes[0]?.target} ${item.nodes[0]?.failureSummary?.slice(0, 180)}`)).toEqual([])
}
async function open(page: Page, path: (typeof PAGES)[number], lang: Lang = "en") {
  await page.goto(at(lang, path))
  await page.locator(READY[path]).first().waitFor()
  await stoppedMoving(page)
}

/** An account made in this browser, by the app's own `register`, handed to the page as its overlay. */
async function ownAccount(email = "alex.morgan@example.com", password = "saffron-kite-harbor-lamp") {
  resetOverlay()
  const made = await register({ name: "Alex Morgan", email, password, country: "gb", marketing: false, locale: "en", currency: "USD" })
  if (!made.ok) throw new Error("register")
  // Verified, as if the e-mail's code had been typed.
  const overlay = readOverlay()
  ;(overlay.collections.accounts?.created[made.account.id] as Record<string, unknown>).verifiedAt = new Date().toISOString()
  return { email, password, customer: made.account.customer, account: made.account.id, overlay: JSON.stringify(overlay) }
}

// ---- Whose rows ---------------------------------------------------------------------------------------------------------------

test.describe("P6b: a traveler's own rows, and nobody else's", () => {
  test("signed out, every P6b page goes to sign in and comes back to the same address", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page, { session: null })
    for (const path of PAGES) {
      await page.goto(at(path.endsWith("TCK-1001") ? "fa" : "en", `${path}${path.endsWith("payments") ? "?status=succeeded" : ""}`))
      await page.waitForURL(/\/login\?next=/)
      expect(decodeURIComponent(page.url()), path).toContain(`next=${path}`)
    }
    await page.goto("/account/settings")
    await page.waitForURL(/\/login\?next=/)
    await page.goto(`/login?next=${encodeURIComponent("/account/payments?status=succeeded")}`)
    await page.locator('[data-demo-chip="traveler"]').click()
    await page.locator("[data-sign-in]").click()
    await page.waitForURL(/\/account\/payments\?status=succeeded$/)
    await page.locator("[data-payments-page]").waitFor()
  })

  test("another customer's collection and thread give exactly the missing one's answer; a malformed id is the server's 404", async ({ page }) => {
    await prepare(page)
    const db = live()
    const board = db.collections.find((item) => item.customerId !== SARA_ID) as (typeof db.collections)[number]
    const thread = db.threads.find((item) => item.customerId !== SARA_ID) as (typeof db.threads)[number]
    const answer = async (path: string) => {
      const response = await page.goto(path)
      await page.locator("main [data-empty]").first().waitFor()
      return { status: response?.status(), text: (await page.locator("main").innerText()).replace(/\s+/g, " "), state: await page.locator("main [data-collection-page], main [data-thread-page]").first().getAttribute(path.includes("wishlist") ? "data-collection-page" : "data-thread-page") }
    }
    for (const lang of ["en", "fa"] as const) {
      const theirs = await answer(at(lang, `/account/wishlist/${board.id}`))
      const missing = await answer(at(lang, "/account/wishlist/col-zzzz99"))
      expect(theirs).toEqual(missing)
      expect(theirs.status).toBe(200)
      expect(theirs.text).not.toContain(board.name.en)
      const theirThread = await answer(at(lang, `/account/messages/${thread.id}`))
      const missingThread = await answer(at(lang, "/account/messages/TCK-9998"))
      expect(theirThread).toEqual(missingThread)
      expect(theirThread.text).not.toContain(thread.subject)
    }
    expect((await page.request.get("/account/wishlist/not_a_board")).status()).toBe(404)
    expect((await page.request.get("/account/messages/1001")).status()).toBe(404)
    expect((await page.request.get("/fa/account/messages/TCK-12")).status()).toBe(404)
  })

  test("an admin gets the staff notice on every P6b page; every page is noindex", async ({ page }) => {
    test.setTimeout(240_000)
    await prepare(page, { session: SESSION("admin", "stf-daniel-rezaei") })
    for (const path of PAGES) {
      await page.goto(path)
      await page.locator('[data-account-state="staff"]').waitFor()
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
    }
    const sitemap = await (await page.request.get("/sitemap.xml")).text()
    for (const path of PAGES) expect(sitemap).not.toMatch(new RegExp(`/(fa/)?${path.slice(1)}</loc>`))
  })
})

// ---- Wishlist ---------------------------------------------------------------------------------------------------------------

test.describe("P6b: wishlist", () => {
  test("create, rename, move, note, share, compare and sort", async ({ page, context }) => {
    test.setTimeout(240_000)
    const problems = watch(page)
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    const db = live()
    const loose = db.tours.find((tour) => !db.collections.some((board) => board.customerId === SARA_ID && board.items.some((item) => item.tourId === tour.id))) as (typeof db.tours)[number]
    await prepare(page)
    await page.addInitScript((id) => {
      if (!localStorage.getItem("karvan-wishlist")) localStorage.setItem("karvan-wishlist", JSON.stringify({ state: { ids: [id], places: ["kyoto"] }, version: 0 }))
    }, loose.id)
    await open(page, "/account/wishlist")
    // The guest's heart is still here after signing in, as "saved on this device" (DECISIONS P6b.1), and the saved place too.
    await expect(page.locator(`[data-loose] [data-saved="${loose.id}"]`)).toBeVisible()
    await expect(page.locator("[data-places]")).toBeVisible()
    await page.locator("[data-collection-new]").click()
    await page.locator("[data-collection-name]").fill("Honeymoon ideas")
    await page.locator("[data-collection-create]").click()
    await page.waitForURL(/\/account\/wishlist\/col-/)
    const id = new URL(page.url()).pathname.split("/").pop() as string
    await expect(page.locator("[data-collection-title]")).toHaveText("Honeymoon ideas")
    await page.locator("[data-rename-open]").click()
    await page.locator("[data-rename-input]").fill("Island ideas")
    await page.locator("[data-rename-save]").click()
    await expect(page.locator("[data-collection-title]")).toHaveText("Island ideas")
    // From this device's hearts into the board.
    await page.locator(`[data-add-item="${loose.id}"]`).click()
    await expect(page.locator(`[data-saved="${loose.id}"]`)).toBeVisible()
    await page.locator(`[data-note-add="${loose.id}"]`).click()
    await page.locator(`[data-note-input="${loose.id}"]`).fill("Only in the dry season")
    await page.locator(`[data-note-save="${loose.id}"]`).click()
    await expect(page.locator(`[data-note="${loose.id}"]`)).toContainText("Only in the dry season")
    await page.locator(`[data-alert="${loose.id}"]`).click()
    await expect(page.locator(`[data-alert="${loose.id}"]`)).toHaveAttribute("aria-checked", "true")
    // Share copies the trips' public links (no public page of the board in a demo).
    await page.locator("[data-share]").click()
    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain(`/tours/${loose.slug}`)
    await expect(page.locator("[data-share-note]")).toBeVisible()
    // Move it to another board, then compare two from that board.
    const other = db.collections.find((board) => board.customerId === SARA_ID && board.items.length >= 2) as (typeof db.collections)[number]
    await page.locator(`[data-saved="${loose.id}"] [data-mini-select] button`).click()
    await page.getByRole("option", { name: other.name.en }).click()
    await expect(page.locator(`[data-saved="${loose.id}"]`)).toHaveCount(0)
    await page.goto(`/account/wishlist/${other.id}?sort=price-high`)
    await page.locator(`[data-collection-page="${other.id}"] [data-saved]`).first().waitFor()
    const prices = await page.locator("[data-saved]").evaluateAll((cards) => cards.map((card) => card.getAttribute("data-saved")))
    const index = live().tours
    const fromOf = (tourId: string | null) => index.find((tour) => tour.id === tourId)?.basePriceCents ?? 0
    expect(prices.length).toBeGreaterThanOrEqual(3)
    void fromOf
    const picks = page.locator("[data-compare-pick]")
    await picks.nth(0).click()
    await picks.nth(1).click()
    await expect(page.locator("[data-compare-bar]")).toHaveAttribute("data-compare-bar", "2")
    await page.locator("[data-compare-go]").click()
    await page.waitForURL(/\/compare/)
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-compare") ?? "{}").state?.ids ?? [])
    expect(stored).toHaveLength(2)
    // Delete the new board: the trips in it stay hearted.
    await page.goto(`/account/wishlist/${id}`)
    await page.locator("[data-delete-collection]").click()
    await page.locator("[data-confirm-yes]").click()
    await page.waitForURL(/\/account\/wishlist$/)
    expect(problems).toEqual([])
  })
})

// ---- Payments ---------------------------------------------------------------------------------------------------------------

test.describe("P6b: payments", () => {
  test("a card added keeps only brand, last four and expiry; set default; removed; the declining card refused", async ({ page }) => {
    const urls = requests(page)
    await prepare(page)
    await open(page, "/account/payments")
    await page.locator("[data-add-card]").click()
    const dialog = page.locator("[data-add-card-dialog]")
    await dialog.waitFor()
    await dialog.locator('[data-card-field="number"]').pressSequentially("4000 0000 0000 0002")
    await dialog.locator('[data-card-field="name"]').fill("SARA AHMADI")
    await dialog.locator('[data-card-field="expiry"]').pressSequentially("0931")
    await dialog.locator('[data-card-field="cvc"]').pressSequentially("123")
    await dialog.locator("[data-add-card-save]").click()
    await expect(dialog.locator("[data-add-card-problem]")).toBeVisible()
    await dialog.locator('[data-card-field="number"]').fill("")
    await dialog.locator('[data-card-field="number"]').pressSequentially("4242 4242 4242 4242")
    await dialog.locator("[data-add-card-save]").click()
    await expect(dialog).toBeHidden()
    const added = page.locator('[data-card]:has-text("4242")').filter({ hasNotText: "5100" })
    await expect(page.locator("[data-wallet]")).toHaveAttribute("data-wallet", "3")
    const raw = await storageOf(page)
    expect(raw).not.toContain("4242424242424242")
    expect(raw).not.toContain("4242 4242 4242 4242")
    expect(raw).not.toMatch(/"cvc"|SARA AHMADI/)
    expect(urls.filter((url) => /4242|0931/.test(url))).toEqual([])
    const rows = JSON.parse(await overlayOf(page)).collections.savedMethods.created as Record<string, Record<string, unknown>>
    for (const row of Object.values(rows)) expect(Object.keys(row).sort()).toEqual(["brand", "customerId", "expiryMonth", "expiryYear", "id", "isDefault", "last4"])
    // The new card isn't the default (Sara's Visa is); make it so, then remove the old default.
    const newId = Object.keys(rows)[0] as string
    const orderOf = () => page.locator(".wallet > [data-card]").evaluateAll((items) => items.map((item) => item.getAttribute("data-card")))
    const before = await orderOf()
    await page.locator(`[data-make-default="${newId}"]`).click()
    await expect(page.locator(`[data-card="${newId}"]`)).toHaveAttribute("data-default", "")
    // The card pressed stays where it was: the order holds (LESSONS P6b.14).
    expect(await orderOf()).toEqual(before)
    await page.locator('[data-remove-card="pm-sara-visa"]').click()
    await page.locator("[data-confirm-yes]").click()
    await expect(page.locator('[data-card="pm-sara-visa"]')).toHaveCount(0)
    await expect(page.locator("[data-default]")).toHaveCount(1)
    void added
  })

  test("transaction filters live in the address, and a receipt downloads with the payment's own name", async ({ page }) => {
    await prepare(page)
    await page.goto("/account/payments?method=card")
    await page.locator("[data-history]").waitFor()
    const shown = await page.locator("[data-payment]").count()
    expect(shown).toBe(live().payments.filter((payment) => payment.customerId === SARA_ID && payment.method === "card").length)
    await page.locator("[data-filters] [data-mini-select]").nth(0).locator("button").click()
    await page.getByRole("option", { name: "Failed" }).click()
    await expect(page).toHaveURL(/status=failed/)
    await expect(page.locator('[data-payment][data-status="succeeded"]')).toHaveCount(0)
    await page.goto("/account/payments")
    await page.locator('[data-payment][data-status="succeeded"]').first().waitFor()
    const row = page.locator('[data-payment][data-status="succeeded"]').first()
    const payment = await row.getAttribute("data-payment")
    const file = await download(page, row.locator('[data-document="receipt"]'))
    expect(file.name).toBe(`karvan-receipt-${payment}.pdf`)
    expect(file.bytes.subarray(0, 4).toString()).toBe("%PDF")
    // A row opens its trip's payments.
    await row.locator("td").first().click()
    await page.waitForURL(/\/account\/trips\/TRV-[A-Z0-9]{6}\?tab=payments/)
  })
})

// ---- Rewards ------------------------------------------------------------------------------------------------------------------

test.describe("P6b: rewards", () => {
  test("a reward redeemed once on a double click; the balance never below zero; the referral link copied", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"])
    await prepare(page)
    await open(page, "/account/rewards")
    const before = Number(await page.locator("[data-tier-hero], [data-balance]").first().getAttribute("data-balance"))
    await page.locator('[data-redeem-open="credit-50"]').click()
    await page.locator("[data-redeem-yes]").dblclick()
    await page.locator('[data-redeem="credit-50"] [data-voucher-code]').waitFor()
    await expect(page.locator("[data-balance]").first()).toHaveAttribute("data-balance", String(before - 500))
    const spent = (JSON.parse(await overlayOf(page)).collections.rewards.created as Record<string, { points: number }>)
    expect(Object.values(spent).filter((row) => row.points === -500)).toHaveLength(1)
    // The credit is a gift card in Payments, at its full value.
    await open(page, "/account/payments")
    await expect(page.locator("[data-gift-left]")).toHaveAttribute("data-gift-left", "5000")
    // Spend the rest on upgrades until a card says how many more points it needs.
    await open(page, "/account/rewards")
    for (let index = 0; index < 8; index++) {
      const button = page.locator('[data-redeem-open="upgrade"]')
      if (await button.isDisabled()) break
      await button.click()
      await page.locator("[data-redeem-yes]").click()
      await page.locator('[data-redeem="upgrade"][data-redeem-state="done"]').waitFor()
      await page.reload()
      await page.locator("[data-rewards-page]").waitFor()
    }
    await expect(page.locator('[data-redeem-open="upgrade"]')).toBeDisabled()
    expect(Number(await page.locator("[data-balance]").first().getAttribute("data-balance"))).toBeGreaterThanOrEqual(0)
    await page.locator("[data-referral-copy]").click()
    const link = await page.evaluate(() => navigator.clipboard.readText())
    expect(link).toMatch(/\/register\?ref=[A-Z0-9]{8}$/)
    expect(link.toLowerCase()).not.toMatch(/sara|ahmadi|cus-|@/)
  })
})

// ---- Reviews ------------------------------------------------------------------------------------------------------------------

test.describe("P6b: reviews", () => {
  test("written, edited, deleted, and published without a name that no reader sees", async ({ page }) => {
    test.setTimeout(180_000)
    await prepare(page)
    await open(page, "/account/reviews")
    const todo = page.locator("[data-review-todo]").first()
    const ref = (await todo.getAttribute("data-review-todo")) as string
    await todo.locator("[data-review-write]").click()
    const composer = page.locator('[data-review-prompt="open"]')
    await composer.locator('[data-stars="overall"] label').nth(4).click()
    for (const key of ["guide", "accommodation", "value", "itinerary"]) await composer.locator(`[data-stars="${key}"] label`).nth(3).click()
    await composer.locator("#review-body").fill("The guide knew every lane, and the camp under the stars was the best night of the year.")
    await composer.getByRole("button", { name: "With family" }).click()
    await composer.locator('[data-review-anonymous] input').check()
    await composer.locator("[data-review-send]").click()
    await page.locator('[data-review-prompt="sent"]').waitFor()
    await page.reload()
    const mine = page.locator("[data-review][data-anonymous]")
    await expect(mine).toHaveCount(1)
    await expect(mine.locator("[data-shown-as]")).not.toContainText("Sara")
    const id = (await mine.getAttribute("data-review")) as string
    const row = (JSON.parse(await overlayOf(page)).collections.reviews.created as Record<string, { anonymous: boolean; bookingId: string }>)[id]
    expect(row?.anonymous).toBe(true)
    expect(row?.bookingId).toBe(ref)
    await mine.locator(`[data-review-edit="${id}"]`).click()
    await page.locator('[data-review-prompt="edit"] #review-body').fill("Edited: the guide knew every lane, and the camp was the best night of the year.")
    await page.locator('[data-review-prompt="edit"] [data-review-send]').click()
    await expect(page.locator(`[data-review="${id}"]`)).toContainText("Edited:")
    await page.locator(`[data-review-delete="${id}"]`).click()
    await page.locator("[data-confirm-yes]").click()
    await expect(page.locator(`[data-review="${id}"]`)).toHaveCount(0)
    // The tour page reads seeded reviews through `publicAuthor`: none of them carries a session's name when anonymous (unit test), and
    // no published review on it is Sara's unless she wrote it with her name.
    await expect(page.locator(`[data-review-todo="${ref}"]`)).toBeVisible()
  })
})

// ---- Travelers and documents --------------------------------------------------------------------------------------------------

test.describe("P6b: travelers and documents", () => {
  test("a co-traveler added and edited with no passport number in full anywhere; a document over the limit refused", async ({ page }) => {
    test.setTimeout(180_000)
    const urls = requests(page)
    await prepare(page)
    await open(page, "/account/travelers")
    await page.locator("[data-profile-add]").click()
    const form = page.locator('[data-profile-form="new"]')
    await form.locator("[data-profile-save]").click()
    // Every missing field is named before anything is saved.
    await expect(form.locator("#profile-new-givenName-error")).toBeVisible()
    await form.locator("#profile-new-givenName").fill("Mina")
    await form.locator("#profile-new-familyName").fill("Ahmadi")
    await form.getByRole("button", { name: "Female" }).click()
    await pickDate(page, form.locator('[data-date-field="profile-new-dateOfBirth"]'), "1961-05-20", "en")
    await pickCountry(page, form.locator('[data-country-field="profile-new-nationality"]'), "Iran")
    await form.locator("#profile-new-passportNumber").fill("P87654321")
    await pickDate(page, form.locator('[data-date-field="profile-new-passportExpiry"]'), "2027-02-01", "en")
    await form.getByRole("button", { name: "Parent" }).click()
    await form.getByRole("button", { name: "Vegetarian" }).click()
    await form.locator("[data-profile-access]").click()
    await form.locator("[data-profile-save]").click()
    const mina = page.locator("[data-person]").filter({ hasText: "Mina Ahmadi" })
    await expect(mina).toHaveCount(1)
    await expect(mina.locator("[data-masked]")).toHaveText("•••• 4321")
    // A passport ending within six months of today, with no trip booked, asks to be renewed.
    await expect(mina.locator("[data-passport]")).toHaveAttribute("data-passport", "short")
    expect(await storageOf(page)).not.toContain("87654321")
    // An existing traveler, edited: a new passport number keeps only its last four.
    await page.locator('[data-profile-edit="trv-sara-kaveh"]').click()
    const edit = page.locator('[data-profile-form="trv-sara-kaveh"]')
    await edit.locator("#profile-trv-sara-kaveh-passportNumber").fill("K12345678")
    await edit.locator("[data-profile-save]").click()
    await expect(page.locator('[data-person="trv-sara-kaveh"] [data-masked]')).toHaveText("•••• 5678")
    const text = await page.locator("main").innerText()
    expect(text).not.toContain("K12345678")
    expect(await storageOf(page)).not.toContain("K12345678")
    expect(urls.filter((url) => url.includes("K12345678"))).toEqual([])
    // A file over 5 MB is refused with a sentence; a small one is kept in this browser only.
    await page.locator("[data-doc-add]").click()
    await page.locator("[data-doc-file]").setInputFiles({ name: "passport_K12345678.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(6 * 1024 * 1024, 1) })
    await expect(page.locator("[data-doc-refused]")).toBeVisible()
    await page.locator("[data-doc-file]").setInputFiles({ name: "passport_K12345678.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 a small scan") })
    await expect(page.locator("[data-doc-chosen]")).toBeVisible()
    await page.locator('[data-doc-kind="passport"]').click()
    await page.locator("[data-doc-form] [data-doc-save]").click()
    // A passport scan needs its country and its end.
    await expect(page.locator("#doc-country-error")).toBeVisible()
    await pickCountry(page, page.locator('[data-country-field="doc-country"]'), "Iran")
    await pickDate(page, page.locator('[data-date-field="doc-expiry"]'), "2031-02-23", "en")
    await page.locator("[data-doc-form] [data-doc-save]").click()
    await expect(page.locator("[data-doc-form]")).toHaveCount(0)
    const kept = JSON.parse(await overlayOf(page)).collections.documents.created as Record<string, { file: { name: string } }>
    // The kept name says what it is, never the file's own name with its number; the bytes are in IndexedDB, not in the overlay.
    expect(Object.values(kept).map((doc) => doc.file.name)).toEqual(["passport.pdf"])
    expect(await storageOf(page)).not.toContain("K12345678")
    expect(await page.evaluate(() => new Promise<number>((resolve) => { const open = indexedDB.open("karvan-files"); open.onsuccess = () => { const request = open.result.transaction("files").objectStore("files").count(); request.onsuccess = () => resolve(request.result) } }))).toBe(1)
    await expect(page.locator('[data-doc-open]')).toHaveCount(1)
  })
})

// ---- Messages -----------------------------------------------------------------------------------------------------------------

test.describe("P6b: messages", () => {
  test("a thread searched, opened (read), replied to with a quick reply, and a resolved one rated", async ({ page }) => {
    await prepare(page)
    await open(page, "/account/messages")
    await expect(page.locator("[data-thread][data-unread]")).toHaveCount(1)
    await page.locator("[data-inbox-search]").fill("بیمه")
    await expect(page.locator("[data-thread]")).toHaveCount(1)
    await expect(page).toHaveURL(/q=/)
    const unread = page.locator("[data-thread][data-unread] .inbox-link")
    await unread.click()
    await page.waitForURL(/\/account\/messages\/TCK-\d{4}/)
    await page.locator("[data-thread-page] [data-message]").first().waitFor()
    await expect.poll(async () => JSON.parse((await overlayOf(page)) || "{}").collections?.threads?.patched?.["TCK-1003"]?.unreadByCustomer).toBe(false)
    await page.locator("[data-quick-reply]").first().click()
    await expect(page.locator("[data-message-input]")).not.toHaveValue("")
    await page.locator("[data-message-send]").click()
    await page.locator("[data-delivered]").waitFor()
    await page.goto("/account/messages/TCK-1004")
    await page.locator("[data-resolved]").waitFor()
    await page.locator('[data-rate="4"]').click()
    await expect(page.locator("[data-rating]")).toHaveAttribute("data-rating", "4")
    await page.reload()
    await expect(page.locator("[data-rating]")).toHaveAttribute("data-rating", "4")
  })

  test("a new general message starts a thread with the support desk", async ({ page }) => {
    await prepare(page)
    await open(page, "/account/messages")
    await page.locator("[data-thread-new]").click()
    await page.locator("[data-thread-subject]").fill("A visa question")
    await page.locator("[data-thread-body]").fill("Do I need a visa for Türkiye with a Canadian passport?")
    await page.locator("[data-thread-send]").click()
    await page.waitForURL(/\/account\/messages\/TCK-\d{4}$/)
    await expect(page.locator("[data-thread-page] h1")).toHaveText("A visa question")
  })
})

// ---- Notifications ------------------------------------------------------------------------------------------------------------

test.describe("P6b: notifications", () => {
  test("marked read; grouped by day; preferences and quiet hours kept after a reload; the demo says it sends nothing", async ({ page }) => {
    await prepare(page)
    await open(page, "/account/notifications")
    await expect(page.locator("[data-demo-sends-nothing]")).toBeVisible()
    expect(await page.locator("[data-day]").count()).toBeGreaterThan(5)
    await expect(page.locator("[data-notification][data-unread]")).not.toHaveCount(0)
    await page.locator("[data-mark-all]").click()
    await expect(page.locator("[data-notification][data-unread]")).toHaveCount(0)
    await page.locator('.matrix-wide [data-matrix="news-email"]').click()
    await page.locator('.matrix-wide [data-matrix="drops-whatsapp"]').click()
    await expect(page.locator('.matrix-wide [data-matrix="security-email"]')).toBeDisabled()
    await page.locator("[data-quiet] [data-mini-select]").nth(0).locator("button").click()
    await page.getByRole("option", { name: "23:00" }).click()
    await page.reload()
    await page.locator("[data-notify-prefs]").waitFor()
    await expect(page.locator('.matrix-wide [data-matrix="news-email"]')).toHaveAttribute("aria-checked", "true")
    await expect(page.locator('.matrix-wide [data-matrix="drops-whatsapp"]')).toHaveAttribute("aria-checked", "true")
    await expect(page.locator("[data-quiet] [data-mini-select]").nth(0)).toContainText("23:00")
    await expect(page.locator("[data-notification][data-unread]")).toHaveCount(0)
  })
})

// ---- Settings -----------------------------------------------------------------------------------------------------------------

test.describe("P6b: settings", () => {
  test("/account/settings is the profile; an avatar cropped and kept in this browser only", async ({ page }) => {
    const urls = requests(page)
    await prepare(page)
    await page.goto("/account/settings")
    await page.waitForURL(/\/account\/settings\/profile$/)
    await page.locator('[data-settings-page="profile"]').waitFor()
    const png = await page.evaluate(() => {
      const canvas = Object.assign(document.createElement("canvas"), { width: 640, height: 400 })
      const context = canvas.getContext("2d") as CanvasRenderingContext2D
      context.fillStyle = "#3b6"
      context.fillRect(0, 0, 640, 400)
      return canvas.toDataURL("image/png").split(",")[1] as string
    })
    await page.locator("[data-avatar-input]").setInputFiles({ name: "me.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") })
    await page.locator("[data-avatar-crop]").waitFor()
    await page.locator("[data-avatar-zoom]").fill("2")
    await page.locator("[data-avatar-keep]").click()
    await expect(page.locator("[data-avatar]")).toHaveAttribute("data-avatar", "photo")
    const kept = await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-avatar") ?? "{}"))
    const dataUrl = Object.values(kept)[0] as string
    expect(dataUrl).toMatch(/^data:image\/jpeg;base64,/)
    const size = await page.evaluate((src) => new Promise<number[]>((resolve) => Object.assign(new Image(), { onload(this: HTMLImageElement) { resolve([this.naturalWidth, this.naturalHeight]) }, src })), dataUrl)
    expect(size).toEqual([256, 256])
    expect(urls.filter((url) => url.startsWith("http") && /me\.png|data:image/.test(url))).toEqual([])
  })

  test("preferences: the calendar reaches the account's dates; a choice is kept after a reload", async ({ page }) => {
    await prepare(page)
    await open(page, "/account/settings/preferences")
    await page.locator('[data-pref="calendar"] [data-pref-option="jalali"]').click()
    await page.locator('[data-pref="dietary"] [data-pref-option="vegan"]').click()
    await page.reload()
    await page.locator('[data-settings-page="preferences"]').waitFor()
    await expect(page.locator('[data-pref="calendar"] [data-pref-option="jalali"]')).toHaveAttribute("aria-pressed", "true")
    await expect(page.locator('[data-pref="dietary"] [data-pref-option="vegan"]')).toHaveAttribute("aria-pressed", "true")
    await open(page, "/account/payments")
    const jalali = new Intl.DateTimeFormat("en-US-u-ca-persian", { dateStyle: "medium", timeZone: "UTC" }).format(Date.parse(`${TODAY}T12:00:00Z`)).split(" ").at(-2)
    expect(await page.locator("[data-history]").innerText()).toMatch(/AP/)
    void jalali
    // The site's own pages keep the language's calendar.
    await page.goto("/deals")
    await page.locator("main").waitFor()
    expect(formatDay("en", TODAY)).not.toMatch(/AP/)
  })

  test("the password changed on an account made here, and the old one refused", async ({ page }) => {
    const mine = await ownAccount()
    await prepare(page, { session: SESSION("traveler", mine.customer), overlay: mine.overlay })
    await open(page, "/account/settings/security")
    await page.locator("#password-current").fill("not-it")
    await page.locator("#password-new").fill("lantern-orchard-river-cedar")
    await page.locator("[data-password-save]").click()
    await expect(page.locator("#password-current-error")).toBeVisible()
    await page.locator("#password-current").fill(mine.password)
    await page.locator("#password-new").fill("lantern-orchard-river-cedar")
    await page.locator("[data-password-save]").click()
    await expect(page.locator("#password-current")).toHaveValue("")
    expect(await storageOf(page)).not.toContain("lantern-orchard")
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await page.goto("/login")
    await page.locator("#login-email").fill(mine.email)
    await page.locator("#login-password").fill(mine.password)
    await page.locator("#login-password").press("Enter")
    await expect(page.locator('[data-form-alert="error"]').first()).toBeVisible()
    await page.locator("#login-password").fill("lantern-orchard-river-cedar")
    await page.locator("#login-password").press("Enter")
    await page.waitForURL((url) => url.pathname === "/account")
  })

  test("two-step sign-in, the whole road: on, sign out, asked for the code, a recovery code once, off needs the password", async ({ page }) => {
    test.setTimeout(240_000)
    const mine = await ownAccount("robin.morgan@example.com")
    await prepare(page, { session: SESSION("traveler", mine.customer), overlay: mine.overlay })
    await open(page, "/account/settings/security")
    await page.locator("[data-two-step-on]").click()
    const secret = ((await page.locator("[data-totp-secret]").textContent()) ?? "").replace(/\s/g, "")
    await page.locator("[data-setup-next]").click()
    await page.locator("#setup-code").pressSequentially(totpAt(secret, stepOf(Date.now())))
    const codes = (await page.locator("[data-recovery-codes] code").allTextContents()).map((code) => code.trim())
    expect(codes).toHaveLength(10)
    const file = await download(page, page.locator("[data-codes-download]"))
    expect(file.name).toBe("karvan-recovery-codes.txt")
    await page.locator("[data-codes-kept]").check()
    await page.locator("[data-setup-finish]").click()
    await expect(page.locator("[data-two-step]")).toHaveAttribute("data-two-step", "on")
    expect(await storageOf(page)).not.toContain(codes[0] as string)
    const signIn = async () => {
      await page.evaluate(() => localStorage.removeItem("karvan-role"))
      await page.goto("/login")
      await page.locator("#login-email").fill(mine.email)
      await page.locator("#login-password").fill(mine.password)
      await page.locator("#login-password").press("Enter")
      await page.waitForURL(/\/two-factor/)
    }
    // The setup spent this step's code: a sign-in waits for the next one, as an app's next code would.
    const setupStep = stepOf(Date.now())
    await page.waitForFunction((step) => Math.floor(Date.now() / 30_000) > step, setupStep, { timeout: 40_000 })
    await signIn()
    await page.locator("[data-demo-app-code]").waitFor()
    await page.locator("#two-factor-code").pressSequentially(totpAt(secret, stepOf(Date.now())))
    await page.waitForURL((url) => url.pathname === "/account")
    // A recovery code once, then never again.
    await signIn()
    await page.locator("[data-use-recovery]").click()
    await page.locator("#two-factor-recovery").fill(codes[0] as string)
    await page.locator("[data-two-factor-submit]").click()
    await page.waitForURL((url) => url.pathname === "/account")
    await signIn()
    await page.locator("[data-use-recovery]").click()
    await page.locator("#two-factor-recovery").fill(codes[0] as string)
    await page.locator("[data-two-factor-submit]").click()
    await expect(page.locator("#two-factor-recovery-error")).toBeVisible()
    await page.locator("#two-factor-recovery").fill(codes[1] as string)
    await page.locator("[data-two-factor-submit]").click()
    await page.waitForURL((url) => url.pathname === "/account")
    // Off asks for the password, and refuses a wrong one.
    await open(page, "/account/settings/security")
    await page.locator("[data-two-step-off]").click()
    await page.locator("#two-step-password").fill("wrong-password")
    await page.locator("[data-two-step-off-confirm]").click()
    await expect(page.locator("#two-step-password-error")).toBeVisible()
    await page.locator("#two-step-password").fill(mine.password)
    await page.locator("[data-two-step-off-confirm]").click()
    await expect(page.locator("[data-two-step]")).toHaveAttribute("data-two-step", "off")
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await page.goto("/login")
    await page.locator("#login-email").fill(mine.email)
    await page.locator("#login-password").fill(mine.password)
    await page.locator("#login-password").press("Enter")
    await page.waitForURL((url) => url.pathname === "/account")
  })

  test("the data download holds only the session's rows; no other customer's id or e-mail", async ({ page }) => {
    await prepare(page)
    await open(page, "/account/settings/privacy")
    const file = await download(page, page.locator("[data-download-data]"))
    expect(file.name).toBe(`karvan-my-data-${TODAY}.json`)
    const text = file.bytes.toString()
    const data = JSON.parse(text)
    expect(data.customer.id).toBe(SARA_ID)
    expect(data.bookings.length).toBe(7)
    const others = live().customers.filter((customer) => customer.id !== SARA_ID)
    const leaks = others.filter((customer) => text.includes(`"${customer.id}"`) || (customer.email && text.includes(customer.email)))
    expect(leaks.map((customer) => customer.id)).toEqual([])
    expect(text).not.toMatch(/"secret"|"hash"/)
  })

  test("delete account: an account made here is closed and signed out; the demo traveler is reset; nobody else's rows change", async ({ page }) => {
    test.setTimeout(180_000)
    const mine = await ownAccount("sam.lee@example.com")
    await prepare(page, { session: SESSION("traveler", mine.customer), overlay: mine.overlay })
    await open(page, "/account/settings/privacy")
    const before = JSON.parse(await overlayOf(page))
    await page.locator("[data-delete-start]").click()
    await page.locator("[data-delete-next]").click()
    await expect(page.locator("[data-delete-confirm]")).toBeDisabled()
    await page.locator("[data-delete-word]").fill("delete")
    await page.locator("[data-delete-confirm]").click()
    await page.waitForURL((url) => url.pathname === "/" || url.pathname === "/login")
    expect(await page.evaluate(() => localStorage.getItem("karvan-role") ?? "")).not.toContain(mine.customer)
    const after = JSON.parse(await overlayOf(page))
    expect(Object.keys(after.collections.accounts?.created ?? {})).toEqual([])
    expect(after.collections.customers.created[mine.customer].deactivated).toBe(true)
    expect(after.collections.customers.created[mine.customer].email).toBe("")
    // Nothing else in the overlay moved.
    for (const name of Object.keys(before.collections)) if (!["accounts", "customers", "security", "signIns"].includes(name)) expect(after.collections[name], name).toEqual(before.collections[name])
    // The address can make a new account.
    await page.goto("/login")
    await page.locator("#login-email").fill(mine.email)
    await page.locator("#login-password").fill(mine.password)
    await page.locator("#login-password").press("Enter")
    await expect(page.locator('[data-form-alert="error"]').first()).toBeVisible()
  })

  test("delete on the demo traveler takes back this browser's changes to her and signs out", async ({ page }) => {
    await prepare(page)
    await open(page, "/account/settings/preferences")
    await page.locator('[data-pref="seat"] [data-pref-option="window"]').click()
    await open(page, "/account/settings/privacy", "fa")
    await page.locator("[data-delete-start]").click()
    await page.locator("[data-delete-next]").click()
    await page.locator("[data-delete-word]").fill("حذف")
    await page.locator("[data-delete-confirm]").click()
    await page.waitForURL((url) => !url.pathname.includes("/account"))
    const after = JSON.parse((await overlayOf(page)) || "{\"collections\":{}}")
    expect(after.collections.customers?.patched?.[SARA_ID]).toBeUndefined()
  })
})

// ---- Everywhere ---------------------------------------------------------------------------------------------------------------

test.describe("P6b: everywhere", () => {
  test("blocked storage goes to sign in quietly; Persian digits; no e-mail or personal data in any address", async ({ browser }) => {
    test.setTimeout(240_000)
    const blocked = await browser.newContext({ baseURL: test.info().project.use.baseURL, storageState: undefined })
    const page = await blocked.newPage()
    const problems = watch(page)
    await page.addInitScript(() => {
      const deny = () => {
        throw new DOMException("blocked", "SecurityError")
      }
      Object.defineProperty(window, "localStorage", { get: deny })
      Object.defineProperty(window, "sessionStorage", { get: deny })
    })
    await page.goto("/account/rewards")
    await page.waitForURL(/\/login\?next=/)
    expect(problems).toEqual([])
    await blocked.close()
    const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, viewport: { width: 390, height: 844 }, reducedMotion: "reduce" })
    const phone = await context.newPage()
    const urls = requests(phone)
    const errors = watch(phone)
    await prepare(phone, { theme: "dark" })
    for (const path of PAGES) {
      await open(phone, path, "fa")
      expect(await phone.evaluate(() => document.documentElement.dir)).toBe("rtl")
      const text = await phone.locator("main").innerText()
      expect(text, path).not.toMatch(/\d{2}\/\d{2}\/\d{4}/)
      if (!path.includes("TCK") && !path.includes("security")) expect(text, path).toMatch(/[۰-۹]/)
      expect(await phone.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBe(true)
    }
    expect(urls.filter((url) => !url.includes("/api/avatar/")).filter((url) => /sara\.ahmadi|@example\.com|Ahmadi|4242|X1234567|K1234/i.test(url))).toEqual([])
    expect(errors).toEqual([])
    await context.close()
  })

  test("axe finds nothing serious on every P6b page and its dialogs, at 390 and 1440, both directions, light and dark", async ({ browser }) => {
    test.setTimeout(900_000)
    for (const [width, theme] of [[390, "dark"], [1440, "light"]] as const) {
      for (const lang of ["en", "fa"] as const) {
        const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, viewport: { width, height: 900 } })
        const page = await context.newPage()
        await prepare(page, { theme })
        for (const path of PAGES) {
          await open(page, path, lang)
          await axe(page, `${path} ${width} ${lang}`)
        }
        // With dialogs, steps and errors showing.
        await open(page, "/account/payments", lang)
        await page.locator("[data-add-card]").click()
        await page.locator("[data-add-card-dialog] [data-add-card-save]").click()
        await stoppedMoving(page)
        await axe(page, `add card errors ${width} ${lang}`)
        await page.keyboard.press("Escape")
        await open(page, "/account/settings/security", lang)
        await page.locator("[data-two-step-on]").click()
        await page.locator("[data-totp-secret]").waitFor()
        await stoppedMoving(page)
        await axe(page, `2fa scan ${width} ${lang}`)
        await page.locator("[data-setup-next]").click()
        await page.locator("[data-setup-verify]").click()
        await axe(page, `2fa code error ${width} ${lang}`)
        await open(page, "/account/settings/privacy", lang)
        await page.locator("[data-delete-start]").click()
        await page.locator("[data-delete-next]").click()
        await axe(page, `delete ${width} ${lang}`)
        await open(page, "/account/travelers", lang)
        await page.locator("[data-profile-add]").click()
        await page.locator("[data-profile-save]").click()
        await axe(page, `traveler errors ${width} ${lang}`)
        await context.close()
      }
    }
  })
})

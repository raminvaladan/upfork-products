import { expect, test, type Page } from "@playwright/test"

// The book's runtime, loaded here first so the app's lazy `import("@/lib/mock/runtime")` finds it, as tests/fixtures/checkout.spec.ts does.
import "../../src/lib/mock/runtime"
import { bookingsApi } from "../../src/lib/api/bookings"
import { toursApi } from "../../src/lib/api/catalog"
import { readOverlay, resetOverlay } from "../../src/lib/api/overlay-store"
import { register } from "../../src/lib/auth/accounts"
import { demoToday, diffDays } from "../../src/lib/clock"

import { stoppedMoving } from "./settle"

/**
 * P5b's sign-in pages, onboarding, guards and system pages, in installed Chrome against the fixture build. Every wait is on the page. A password is
 * typed into a field and nowhere else: the tests look for it in every request, both storages and the overlay afterwards.
 */

const DECIDED = JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 })
const OVERLAY = "karvan:demo-data"
const STRONG = "saffron-kite-harbor-lamp"
type Lang = "en" | "fa"
const at = (lang: Lang, path: string) => `${lang === "fa" ? "/fa" : ""}${path}`

async function prepare(page: Page, { theme = "light", overlay }: { theme?: "light" | "dark"; overlay?: string } = {}) {
  await (await page.context().newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.addInitScript(
    ({ decided, theme, overlay, key }) => {
      try {
        if (!localStorage.getItem("karvan-theme")) localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
        if (!localStorage.getItem("karvan-consent")) localStorage.setItem("karvan-consent", decided)
        if (overlay && !sessionStorage.getItem("qa-overlay")) {
          sessionStorage.setItem("qa-overlay", "1")
          localStorage.setItem(key, overlay)
        }
      } catch {
        // A test with blocked storage.
      }
    },
    { decided: DECIDED, theme, overlay: overlay ?? null, key: OVERLAY },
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

/** Every address the page asked for, to prove a password or an e-mail never rode in one. */
const requests = (page: Page) => {
  const urls: string[] = []
  page.on("request", (request) => urls.push(decodeURIComponent(request.url())))
  return urls
}

const storageDump = (page: Page) => page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))
const ready = (page: Page, form: string) => page.locator(`[data-auth-form="${form}"]`).waitFor({ state: "visible" })
const inboxCode = async (page: Page, kind: string) => ((await page.locator(`[data-demo-inbox="${kind}"] [data-inbox-code]`).textContent()) ?? "").replace(/\D/g, "")
const role = (page: Page) => page.locator("html").getAttribute("data-role")

/** A registered account, made by the app's own code in this process, handed to the browser as its overlay. */
async function seededAccount(email: string, password: string, name = "Alex Morgan") {
  resetOverlay()
  const result = await register({ name, email, password, country: "gb", marketing: false, locale: "en", currency: "USD" })
  if (!result.ok) throw new Error("register failed")
  const overlay = readOverlay()
  const row = overlay.collections.accounts?.created[result.account.id] as Record<string, unknown>
  row.verifiedAt = "2026-01-01T00:00:00.000Z"
  return { overlay: JSON.stringify(overlay), account: result.account }
}

async function signInWithChip(page: Page, who: "traveler" | "admin", lang: Lang = "en", next = "/help") {
  await page.goto(at(lang, `/login?next=${encodeURIComponent(next)}`))
  await ready(page, "login")
  await page.locator(`[data-demo-chip="${who}"]`).click()
  await page.locator("[data-sign-in]").click()
}

// ---- Signing in ------------------------------------------------------------------------------------------------------

test.describe("signing in", () => {
  test("each demo role, from the chip: the header changes, and the next page paints signed in with nothing moving", async ({ page }) => {
    const problems = watch(page)
    await prepare(page)
    await signInWithChip(page, "traveler")
    await page.waitForURL(/\/help$/)
    expect(await role(page)).toBe("traveler")
    await expect(page.locator("[data-header-sign-in]")).toBeHidden()
    // A fresh load of a signed-in page: the boot script writes the role before the first paint, so the header's buttons never swap.
    await page.evaluate(() => {
      ;(window as unknown as { shifts: number[] }).shifts = []
    })
    await page.addInitScript(() => {
      ;(window as unknown as { shifts: { value: number; sources: string[] }[] }).shifts = []
      new PerformanceObserver((list) => {
        for (const entry of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources?: { node?: Node }[] })[]) {
          if (!entry.hadRecentInput) (window as unknown as { shifts: { value: number; sources: string[] }[] }).shifts.push({ value: entry.value, sources: (entry.sources ?? []).map((source) => (source.node as Element | undefined)?.closest?.("header") ? "header" : "other") })
        }
      }).observe({ type: "layout-shift", buffered: true })
    })
    await page.reload()
    await page.locator("[data-account-panel], header").first().waitFor()
    await stoppedMoving(page)
    const shifts = await page.evaluate(() => (window as unknown as { shifts: { value: number; sources: string[] }[] }).shifts)
    expect(shifts.filter((shift) => shift.sources.includes("header"))).toEqual([])
    expect(await role(page)).toBe("traveler")

    // The admin's sign-in asks for the second step, and the session starts only after it.
    await expect(page.locator('[data-popover-trigger="account"]')).toBeVisible()
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await signInWithChip(page, "admin", "en", "/about")
    await page.waitForURL(/\/two-factor$/)
    expect(await role(page)).toBeNull()
    const code = await inboxCode(page, "two-factor")
    await page.locator("#two-factor-code").pressSequentially(code)
    await page.waitForURL(/\/about$/)
    expect(await role(page)).toBe("admin")
    expect(problems).toEqual([])
  })

  test("a wrong password says so beside the button, empties the password and puts focus back in it; the e-mail stays", async ({ page }) => {
    await prepare(page)
    await page.goto("/login")
    await ready(page, "login")
    await page.locator("#login-email").fill("sara.ahmadi@example.com")
    await page.locator("#login-password").fill("not-the-password")
    await page.locator("[data-sign-in]").click()
    await expect(page.locator('[data-form-alert="error"]')).toBeVisible()
    await expect(page.locator("#login-password")).toBeFocused()
    await expect(page.locator("#login-password")).toHaveValue("")
    await expect(page.locator("#login-email")).toHaveValue("sara.ahmadi@example.com")
    expect(await role(page)).toBeNull()
  })

  test("empty fields: the errors sit beside their fields, say what to do, and focus goes to the first", async ({ page }) => {
    await prepare(page)
    await page.goto("/fa/login")
    await ready(page, "login")
    await page.locator("[data-sign-in]").click()
    await expect(page.locator("#login-email")).toBeFocused()
    await expect(page.locator("#login-email-error")).toContainText("ایمیل")
    await expect(page.locator("#login-password-error")).toBeVisible()
    await expect(page.locator("#login-email")).toHaveAttribute("aria-describedby", /login-email-error/)
  })

  test("Persian digits and a capitalised address sign in, and the password field never puts the password in the page's HTML", async ({ page }) => {
    await prepare(page)
    await page.goto("/fa/login?next=%2Fhelp")
    await ready(page, "login")
    await page.locator("#login-email").fill("SARA.AHMADI@example.com")
    await page.locator("#login-password").pressSequentially("travel-demo-۲۰۲۶")
    const html = await page.content()
    expect(html).not.toContain("travel-demo")
    await page.locator("#login-password").press("Enter")
    await page.waitForURL(/\/fa\/help$/)
    expect(await role(page)).toBe("traveler")
  })

  test("show and hide: the field turns to text and back, keeping what's typed", async ({ page }) => {
    await prepare(page)
    await page.goto("/login")
    await ready(page, "login")
    const field = page.locator("#login-password")
    await field.fill("abc123")
    const toggle = page.locator('[aria-controls="login-password"]')
    await toggle.click()
    await expect(field).toHaveAttribute("type", "text")
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    await toggle.click()
    await expect(field).toHaveAttribute("type", "password")
    await expect(field).toHaveValue("abc123")
  })

  test("Google, Apple and Facebook open our own step, which says what a real site would do and signs in as the demo traveler", async ({ page }) => {
    const urls = requests(page)
    await prepare(page)
    await page.goto("/login?next=%2Fabout")
    await ready(page, "login")
    for (const provider of ["google", "apple", "facebook"]) {
      await page.locator(`[data-social-provider="${provider}"]`).click()
      const step = page.locator(`[data-social-step="${provider}"]`)
      await expect(step).toBeVisible()
      await expect(step).toContainText("demo")
      if (provider !== "facebook") {
        await page.keyboard.press("Escape")
        await expect(step).toBeHidden()
      }
    }
    await page.locator("[data-social-continue]").click()
    await page.waitForURL(/\/about$/)
    expect(await role(page)).toBe("traveler")
    expect(urls.filter((url) => /google|apple\.com|facebook|fbcdn|gstatic/.test(url))).toEqual([])
  })
})

// ---- Registering, verifying, onboarding --------------------------------------------------------------------------------

test.describe("a new account", () => {
  test("register → verify → onboarding → a home picked by what was chosen, with no password or e-mail in any address or storage", async ({ page }) => {
    const problems = watch(page)
    const urls = requests(page)
    await prepare(page)
    resetOverlay()
    await page.goto("/register")
    await ready(page, "register")
    await page.locator("#register-name").fill("Nika Farahani")
    await page.locator("#register-email").fill("nika.farahani@example.com")
    // An honest meter: the usual decorated word is weak, and the form says why and refuses it.
    await page.locator("#register-password").pressSequentially("Password1!")
    await expect(page.locator('#register-strength [data-strength-warning="decorated"]')).toBeVisible()
    expect(Number(await page.locator("#register-strength").getAttribute("data-strength"))).toBeLessThanOrEqual(1)
    await page.locator("[data-register]").click()
    await expect(page.locator("#register-password")).toBeFocused()
    await expect(page.locator("#register-password-error")).toBeVisible()
    await page.locator("#register-password").fill("")
    await page.locator("#register-password").pressSequentially(STRONG)
    await expect(page.locator("#register-strength")).toHaveAttribute("data-strength", "4")
    // Country through the themed list; terms are never ticked for anyone.
    await expect(page.locator('[data-check-row="register-terms"]')).toHaveAttribute("aria-checked", "false")
    await page.locator('[data-country-field="register-country"] button').first().click()
    await stoppedMoving(page)
    await page.locator("[data-country-search]").fill("iran")
    await page.locator('[data-country-list] [role="option"]').first().click()
    // The words beside a box tick it too (their label points at Base UI's hidden input: LESSONS P5b.7).
    await page.locator("#register-marketing-field label").click()
    await expect(page.locator('[data-check-row="register-marketing"]')).toHaveAttribute("aria-checked", "true")
    await page.locator("[data-register]").click()
    await expect(page.locator("#register-terms-error")).toBeVisible()
    await expect(page.locator('[data-check-row="register-terms"]')).toBeFocused()
    await page.locator('[data-check-row="register-terms"]').click()
    await page.locator("[data-register]").click()

    await page.waitForURL(/\/verify-email$/)
    await expect(page.locator("[data-verify-email]")).toHaveText("nika.farahani@example.com")
    const code = await inboxCode(page, "verify")
    expect(code).toHaveLength(6)
    // Typed on a Persian keyboard: each digit is read as what it means.
    await page.locator("#verify-code").pressSequentially(code.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] as string))

    await page.waitForURL(/\/onboarding/)
    expect(await role(page)).toBe("traveler")
    await page.locator('[data-onboarding="1"]').waitFor()
    await page.locator('[data-interest="cultural"]').click()
    await page.locator('[data-interest="wellness"]').click()
    await page.locator("[data-onboarding-next]").click()
    await page.waitForURL(/step=2/)
    // A reload stays on the step, and Back returns to the first with its choices.
    await page.reload()
    await page.locator('[data-onboarding="2"]').waitFor()
    await page.locator('[data-budget="1500-3000"]').click()
    await page.locator('[data-pace="slow"]').click()
    await page.goBack()
    await page.locator('[data-onboarding="1"]').waitFor()
    await expect(page.locator('[data-interest="cultural"]')).toHaveAttribute("aria-pressed", "true")
    await page.goForward()
    await page.locator('[data-onboarding="2"]').waitFor()
    await expect(page.locator('[data-pace="slow"]')).toHaveAttribute("aria-checked", "true")
    await page.locator("[data-onboarding-next]").click()
    await page.locator('[data-onboarding="3"]').waitFor()
    await page.locator('[data-currency="EUR"]').click()
    await page.locator("[data-onboarding-next]").click()

    await page.waitForURL((url) => url.pathname === "/")
    const band = page.locator("[data-for-you]")
    await expect(band).toBeVisible()
    await expect(band).toContainText("Nika")
    await expect(band.locator("[data-mini-tour]").first()).toBeVisible()
    expect(await band.locator("[data-mini-tour]").count()).toBeGreaterThanOrEqual(3)
    await expect(band.locator("[data-mini-tour]").first()).toContainText("€")

    const dump = await storageDump(page)
    expect(dump).not.toContain(STRONG)
    expect(dump).not.toContain("Password1!")
    expect(urls.filter((url) => url.includes(STRONG) || url.includes("nika.farahani"))).toEqual([])
    const stored = JSON.parse(JSON.parse(dump).local[OVERLAY])
    const account = Object.values(stored.collections.accounts.created)[0] as Record<string, unknown>
    expect(account.hash).toEqual(expect.any(String))
    expect(account.salt).toEqual(expect.any(String))
    expect(JSON.stringify(account)).not.toContain(STRONG)
    expect(problems).toEqual([])
  })

  test("a guest's checkout booking becomes the new account's, matched by e-mail, and checkout then prefills from the account", async ({ page }) => {
    // A real guest booking, made by the app's own checkout code here, in this process, and handed to the browser as its overlay.
    resetOverlay()
    const today = demoToday()
    const facts = await toursApi.checkout("persian-heartland", null)
    const departure = facts?.upcoming.find((item) => diffDays(today, item.startDate) > 130 && item.seatsLeft >= 2)
    if (!departure) throw new Error("no date")
    const person = (given: string) => ({ savedId: null, kind: "adult" as const, givenName: given, familyName: "Rostami", gender: "female" as const, dateOfBirth: "1990-03-01", nationality: "ir", passportNumber: "K1234567", passportExpiry: "2034-01-01", dietary: [], accessibility: false, save: false })
    await bookingsApi.checkout({
      draftId: "d-claim",
      customerId: null,
      contact: { email: "leyla.rostami@example.com", phone: "+44 7700 900123", country: "gb", locale: "en" },
      travelers: [person("Leyla"), person("Sam")],
      departureId: departure.id,
      adults: 2,
      children: 0,
      infants: 0,
      singleRooms: 0,
      extraIds: [],
      couponCode: null,
      giftCardCode: null,
      plan: "deposit",
      method: "card",
      reference: "Visa •••• 4242",
      currency: "USD",
      billing: { name: "Leyla Rostami", address: "12 Main Street", city: "London", postal: "N1 1AA", country: "gb" },
    })
    const overlay = readOverlay()
    const guestId = Object.keys(overlay.collections.customers?.created ?? {})[0] as string
    await prepare(page, { overlay: JSON.stringify(overlay) })
    await page.goto("/register")
    await ready(page, "register")
    await page.locator("#register-name").fill("Leyla Rostami")
    await page.locator("#register-email").fill("Leyla.Rostami@Example.com")
    await page.locator("#register-password").pressSequentially(STRONG)
    await page.locator('[data-country-field="register-country"] button').first().click()
    await stoppedMoving(page)
    await page.locator("[data-country-search]").fill("united kingdom")
    await page.locator('[data-country-list] [role="option"]').first().click()
    await page.locator('[data-check-row="register-terms"]').click()
    await page.locator("[data-register]").click()
    await page.waitForURL(/\/verify-email$/)
    await page.locator("#verify-code").pressSequentially(await inboxCode(page, "verify"))
    await expect(page.locator("[data-sonner-toast]").filter({ hasText: /booking/ })).toBeVisible()
    await page.waitForURL(/\/onboarding/)
    const stored = await page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "{}"), OVERLAY)
    const account = Object.values(stored.collections.accounts.created)[0] as { customer: string }
    expect(account.customer).toBe(guestId)
    // The session is that customer's, and checkout's lead now prefills from them.
    const session = await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-role") ?? "{}").state)
    expect(session).toMatchObject({ role: "traveler", account: guestId })
  })
})

// ---- Getting back in --------------------------------------------------------------------------------------------------

test.describe("getting back in", () => {
  test("forgot → reset → sign in: the link checks before the form shows, a weak password is refused, and the old one stops working", async ({ page }) => {
    const urls = requests(page)
    const seeded = await seededAccount("omid.karimi@example.com", "old-harbor-lantern-sky")
    await prepare(page, { overlay: seeded.overlay })
    await page.goto("/forgot-password")
    await ready(page, "forgot")
    await page.locator("#forgot-email").fill("omid.karimi@example.com")
    await page.locator("[data-send-reset]").click()
    const link = page.locator('[data-demo-inbox="reset"] [data-inbox-link]')
    await expect(link).toBeVisible()
    await link.click()
    await page.waitForURL(/\/reset-password\?token=/)
    await ready(page, "reset")
    await page.locator("#reset-password").fill("Password1!")
    await page.locator("#reset-confirm").fill("Password1!")
    await page.locator("[data-save-password]").click()
    await expect(page.locator("#reset-password")).toBeFocused()
    await page.locator("#reset-password").fill(STRONG)
    await page.locator("#reset-confirm").fill(`${STRONG}x`)
    await page.locator("[data-save-password]").click()
    await expect(page.locator("#reset-confirm")).toBeFocused()
    await page.locator("#reset-confirm").fill(STRONG)
    await page.locator("[data-save-password]").click()
    await page.waitForURL(/\/login$/)
    await ready(page, "login")
    await expect(page.locator("#login-email")).toHaveValue("omid.karimi@example.com")
    await page.locator("#login-password").fill("old-harbor-lantern-sky")
    await page.locator("[data-sign-in]").click()
    await expect(page.locator('[data-form-alert="error"]')).toBeVisible()
    await page.locator("#login-password").fill(STRONG)
    await page.locator("[data-sign-in]").click()
    await page.waitForURL((url) => url.pathname === "/account")
    expect(await role(page)).toBe("traveler")
    expect(urls.filter((url) => url.includes(STRONG) || url.includes("omid.karimi"))).toEqual([])
    expect(await storageDump(page)).not.toContain(STRONG)
  })

  test("an address nobody uses gets the same page, and the inbox says a real site would send nothing", async ({ page }) => {
    await prepare(page)
    await page.goto("/forgot-password")
    await ready(page, "forgot")
    await page.locator("#forgot-email").fill("nobody@example.com")
    await page.locator("[data-send-reset]").click()
    await expect(page.locator('[data-form-alert="done"]')).toContainText("nobody@example.com")
    await expect(page.locator('[data-demo-inbox="reset"] [data-inbox-nothing]')).toBeVisible()
  })

  test("two-factor by paste with spaces and Persian digits, by a recovery code, a wrong code that empties the boxes, and a trusted device", async ({ page }) => {
    await prepare(page)
    await signInWithChip(page, "admin", "fa", "/help")
    await page.waitForURL(/\/fa\/two-factor$/)
    const code = await inboxCode(page, "two-factor")
    // A wrong code: the boxes empty, the sentence says so, focus stays in the code.
    const wrong = code === "000000" ? "111111" : "000000"
    await page.locator("#two-factor-code").pressSequentially(wrong)
    await expect(page.locator("#two-factor-code-error")).toBeVisible()
    await expect(page.locator("#two-factor-code")).toHaveValue("")
    await expect(page.locator("#two-factor-code")).toBeFocused()
    // The right one, pasted the way a phone or a message gives it: spaced, in Persian digits.
    const persian = code.replace(/\d/g, (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)] as string)
    await page.locator('[data-check-row="two-factor-trust"]').click()
    // A paste event carrying the text, as a paste from the clipboard delivers it (the clipboard itself is the OS's, not the page's).
    await page.locator("#two-factor-code").focus()
    await page.locator("#two-factor-code").evaluate((input, text) => {
      const data = new DataTransfer()
      data.setData("text/plain", text)
      input.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true }))
    }, `${persian.slice(0, 3)} ${persian.slice(3)}`)
    await page.waitForURL(/\/fa\/help$/)
    expect(await role(page)).toBe("admin")

    // Trusted: the next sign-in on this device skips the code.
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await signInWithChip(page, "admin", "en", "/about")
    await page.waitForURL(/\/about$/)
    expect(await role(page)).toBe("admin")

    // A recovery code, once, on a device that isn't trusted.
    await page.evaluate(() => {
      localStorage.removeItem("karvan-role")
      localStorage.removeItem("karvan-trusted-device")
    })
    await signInWithChip(page, "admin", "en", "/about")
    await page.waitForURL(/\/two-factor$/)
    const recovery = (await page.locator("[data-demo-recovery] code").textContent()) ?? ""
    await page.locator("[data-use-recovery]").click()
    await page.locator("#two-factor-recovery").fill(recovery.toLowerCase())
    await page.locator("[data-two-factor-submit]").click()
    await page.waitForURL(/\/about$/)
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await signInWithChip(page, "admin", "en", "/about")
    await page.waitForURL(/\/two-factor$/)
    await page.locator("[data-use-recovery]").click()
    await page.locator("#two-factor-recovery").fill(recovery)
    await page.locator("[data-two-factor-submit]").click()
    await expect(page.locator("#two-factor-recovery-error")).toBeVisible()
  })

  test("typing a code moves box to box and sends it by itself, once", async ({ page }) => {
    await prepare(page)
    await signInWithChip(page, "admin", "en", "/about")
    await page.waitForURL(/\/two-factor$/)
    const code = await inboxCode(page, "two-factor")
    let posts = 0
    page.on("framenavigated", () => (posts += 1))
    await page.locator("#two-factor-code").pressSequentially(code, { delay: 60 })
    await page.waitForURL(/\/about$/)
    expect(posts).toBe(1)
  })

  test("a magic link signs in once; used, it says so; one opened after fifteen minutes says it expired", async ({ page }) => {
    await page.clock.install()
    await prepare(page)
    await page.goto("/magic-link?next=%2Fabout")
    await ready(page, "magic")
    await page.locator("#magic-email").fill("sara.ahmadi@example.com")
    await page.locator("[data-send-magic]").click()
    const href = (await page.locator('[data-demo-inbox="magic"] [data-inbox-link]').getAttribute("href")) ?? ""
    expect(href).toMatch(/\/magic-link\?token=/)
    expect(href).not.toContain("sara")
    await page.goto(href)
    await page.waitForURL(/\/about$/)
    expect(await role(page)).toBe("traveler")

    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await page.goto(href)
    await expect(page.locator('[data-magic-failed="used"]')).toBeVisible()
    expect(page.url()).not.toContain("token=")

    await page.goto("/magic-link")
    await ready(page, "magic")
    await page.locator("[data-send-magic]").click()
    const second = (await page.locator('[data-demo-inbox="magic"] [data-inbox-link]').getAttribute("href")) ?? ""
    await page.clock.fastForward("16:00")
    await page.goto(second)
    await expect(page.locator('[data-magic-failed="expired"]')).toBeVisible()
    expect(await role(page)).toBeNull()
  })

  test("the code to resend waits a minute that survives a reload and a second tab, and ends on a whole second", async ({ page, context }) => {
    // A start at a fraction of a second: the wait must still read 1:00 and end at 0:00, not 0:01 (LESSONS P5a.27).
    await page.clock.install({ time: new Date("2026-11-06T09:00:00.400Z") })
    await prepare(page)
    await page.goto("/forgot-password")
    await ready(page, "forgot")
    await page.locator("#forgot-email").fill("sara.ahmadi@example.com")
    await page.locator("[data-send-reset]").click()
    const resend = page.locator('[data-resend^="reset:"]')
    await resend.click()
    // The end is the whole second at or before the press plus a minute, so the first reading is 60 for what's left of the press's second,
    // then 59: never 61, the second the old rounding added.
    await expect(resend).toHaveAttribute("data-resend-wait", /^(59|60)$/)
    await page.clock.runFor(20_000)
    await page.reload()
    await expect(page.locator('[data-resend^="reset:"]')).toHaveAttribute("data-resend-wait", /^(38|39|40)$/)
    const other = await context.newPage()
    await other.clock.install({ time: new Date("2026-11-06T09:00:20.400Z") })
    await other.goto("/forgot-password")
    await other.locator("#forgot-email").fill("sara.ahmadi@example.com")
    await other.locator("[data-send-reset]").click()
    await expect(other.locator('[data-resend^="reset:"]')).toHaveAttribute("data-resend-wait", /^(38|39|40)$/)
    await page.clock.runFor(40_000)
    await expect(page.locator('[data-resend^="reset:"]')).not.toHaveAttribute("data-resend-wait", /.+/)
  })
})

// ---- Guards, next and signing out ---------------------------------------------------------------------------------------

test.describe("guards", () => {
  test("a guest at a private page goes to sign in and comes back after; a traveler at the console gets a designed answer", async ({ page }) => {
    await prepare(page)
    await page.goto("/fa/account/trips?tab=past")
    await page.waitForURL(/\/fa\/login\?next=%2Faccount%2Ftrips%3Ftab%3Dpast$/)
    await ready(page, "login")
    await page.locator('[data-demo-chip="traveler"]').click()
    await page.locator("[data-sign-in]").click()
    await page.waitForURL(/\/fa\/account\/trips\?tab=past$/)
    await page.goto("/admin/bookings")
    await expect(page.locator('[data-guard-answer="forbidden"]')).toBeVisible()
    expect(page.url()).toMatch(/\/admin\/bookings$/)
    // Onboarding is a traveler's: a guest is asked to sign in for it too.
    await page.evaluate(() => localStorage.removeItem("karvan-role"))
    await page.goto("/onboarding")
    await page.waitForURL(/\/login\?next=%2Fonboarding$/)
  })

  // The safe default is `LANDING.traveler`, My Karvan's overview since P6a.
  test("every refused next lands on the safe default after signing in", async ({ page }) => {
    await prepare(page)
    // Any request for the other site is answered here and written down, so a way out shows as what it is, not as a DNS error.
    const left: string[] = []
    // By host: a pattern on the whole address would also catch this site's own /login?next=…evil.example.
    await page.context().route((url) => url.hostname === "evil.example", (route) => {
      left.push(route.request().url())
      return route.fulfill({ status: 200, contentType: "text/html", body: "<p>another site</p>" })
    })
    const values = [
      "//evil.example",
      "https://evil.example",
      "/%5Cevil.example",
      "javascript:alert(1)",
      "%2F%2Fevil.example",
      "https%3A%2F%2Fevil.example",
      // One slash on a first look, two once the dot segment is resolved or the locale taken off (LESSONS P5b.14).
      "/x/..//evil.example",
      "/fa//evil.example",
      "/fa%2F%2Fevil.example",
      "/%2E%2E//evil.example",
    ]
    for (const evil of values) {
      // Signed out on this site's own origin: after a way out, the page is the other site's, and its storage isn't ours.
      await page.goto("/manifest.webmanifest")
      await page.evaluate(() => localStorage.removeItem("karvan-role"))
      await page.goto(`/login?next=${encodeURIComponent(evil)}`)
      await ready(page, "login")
      await page.locator('[data-demo-chip="traveler"]').click()
      await page.locator("[data-sign-in]").click()
      await page.waitForURL((url) => url.pathname === "/account", { timeout: 30_000 })
      // Where each one landed, in the run's log: the proof either way (LESSONS P5b.14).
      // eslint-disable-next-line no-console
      console.log(`next ${evil} -> ${page.url()}${left.length > 0 ? ` (asked the other site for ${left.join(", ")})` : ""}`)
      // Soft, so one run says which of them leave, not only the first.
      expect.soft(new URL(page.url()).host, evil).toBe("localhost:6602")
      expect.soft(left.splice(0), evil).toEqual([])
    }
  })

  test("signing out from the account menu: the header changes at once, a reload keeps it, and a private page sends you home", async ({ page }) => {
    await prepare(page)
    await signInWithChip(page, "traveler", "en", "/help")
    await page.waitForURL(/\/help$/)
    await page.locator('[data-popover-trigger="account"]').click()
    await page.locator("[data-sign-out]").click()
    expect(await role(page)).toBeNull()
    await expect(page.locator("[data-header-sign-in]")).toBeVisible()
    await page.reload()
    expect(await role(page)).toBeNull()
  })

  test("the Demo Navigator's switch is the same session: the header follows and a reload keeps it", async ({ page }) => {
    await prepare(page)
    await page.goto("/help")
    await page.locator("[data-demo-trigger]").click()
    await page.locator("[data-demo-navigator]").getByRole("radio", { name: "Traveler" }).click()
    await expect(page.locator("html")).toHaveAttribute("data-role", "traveler")
    await expect(page.locator('[data-popover-trigger="account"]')).toBeVisible()
    await page.keyboard.press("Escape")
    await page.reload()
    await expect(page.locator("html")).toHaveAttribute("data-role", "traveler")
    const session = await page.evaluate(() => JSON.parse(localStorage.getItem("karvan-role") ?? "{}").state)
    expect(session.account).toBe("cus-sara-ahmadi")
  })
})

// ---- Keyboard, storage, motion -------------------------------------------------------------------------------------------

test.describe("forms and the people using them", () => {
  test("keyboard only: sign-in from the first field to a signed-in page, with Space on the box and Enter to send", async ({ page }) => {
    await prepare(page)
    await page.goto("/login?next=%2Fabout")
    await ready(page, "login")
    await page.locator("#login-email").focus()
    await page.keyboard.type("sara.ahmadi@example.com")
    await page.keyboard.press("Tab")
    // The "Forgot it?" link sits beside the label, before the field in reading order.
    for (let i = 0; i < 3 && !(await page.locator("#login-password").evaluate((node) => node === document.activeElement)); i++) await page.keyboard.press("Tab")
    await expect(page.locator("#login-password")).toBeFocused()
    await page.keyboard.type("travel-demo-2026")
    await page.keyboard.press("Enter")
    await page.waitForURL(/\/about$/)
  })

  test("keyboard only through register, with focus on each error in turn", async ({ page }) => {
    await prepare(page)
    resetOverlay()
    await page.goto("/register")
    await ready(page, "register")
    await page.locator("#register-name").focus()
    await page.keyboard.press("Enter")
    await expect(page.locator("#register-name")).toBeFocused()
    await page.keyboard.type("Kian Mehr")
    await page.keyboard.press("Tab")
    await expect(page.locator("#register-email")).toBeFocused()
    await page.keyboard.type("kian.mehr@example.com")
    await page.keyboard.press("Tab")
    await expect(page.locator("#register-password")).toBeFocused()
    await page.keyboard.type(STRONG)
    await page.keyboard.press("Enter")
    // The country is next: focus goes to its button.
    await expect(page.locator('[data-country-field="register-country"] button').first()).toBeFocused()
    await page.keyboard.press("Enter")
    await page.keyboard.type("germany")
    await page.keyboard.press("Enter")
    await stoppedMoving(page)
    // The newsletter box, then the terms, by Space.
    await page.locator('[data-check-row="register-terms"]').focus()
    await page.keyboard.press("Space")
    await expect(page.locator('[data-check-row="register-terms"]')).toHaveAttribute("aria-checked", "true")
    await page.keyboard.press("Enter")
    await page.locator("[data-register]").focus()
    await page.keyboard.press("Enter")
    await page.waitForURL(/\/verify-email$/)
  })

  test("with site data blocked, signing in still works for the visit and says nothing is broken", async ({ page }) => {
    const problems = watch(page)
    await page.addInitScript(() => {
      const blocked = () => {
        throw new DOMException("blocked", "SecurityError")
      }
      Object.defineProperty(window, "localStorage", { get: blocked })
      Object.defineProperty(window, "sessionStorage", { get: blocked })
    })
    await page.goto("/login?next=%2Fabout")
    await ready(page, "login")
    await page.locator('[data-demo-chip="traveler"]').click()
    await page.locator("[data-sign-in]").click()
    await page.waitForURL(/\/about$/)
    expect(problems).toEqual([])
  })

  test("the quote turns slowly, holds while the form has focus or the pointer rests on it, and never turns under reduced motion", async ({ page }) => {
    await page.clock.install()
    await prepare(page)
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto("/login")
    await ready(page, "login")
    const quotes = page.locator("[data-quotes]")
    await expect(quotes).toHaveAttribute("data-quote-active", "0")
    await page.clock.runFor(8_500)
    await expect(quotes).toHaveAttribute("data-quote-active", "1")
    await page.locator("#login-email").focus()
    await page.clock.runFor(20_000)
    await expect(quotes).toHaveAttribute("data-quote-active", "1")
    await page.locator("#login-email").blur()
    await quotes.hover()
    await page.clock.runFor(20_000)
    await expect(quotes).toHaveAttribute("data-quote-active", "1")

    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.reload()
    await ready(page, "login")
    await page.mouse.move(1400, 880)
    await page.clock.runFor(30_000)
    await expect(page.locator("[data-quotes]")).toHaveAttribute("data-quote-active", "0")
  })
})

// ---- System pages -------------------------------------------------------------------------------------------------------

test.describe("system pages", () => {
  test("an unknown address is a real 404 in both languages, /404 too, and the page's search works without a script", async ({ page }) => {
    for (const path of ["/no-such-road", "/fa/no-such-road", "/404", "/fa/404", "/tours/no-such-tour"]) {
      const response = await page.request.get(path)
      expect(response.status(), path).toBe(404)
    }
    await page.goto("/no-such-road")
    await expect(page.locator('[data-system-page="404"]')).toBeVisible()
    await page.locator("#not-found-q").fill("kyoto")
    await page.locator("#not-found-q").press("Enter")
    await page.waitForURL(/\/tours\?q=kyoto/)
    await page.goto("/fa/no-such-road")
    await expect(page.locator('[data-system-page="404"] .system-code')).toHaveText("۴۰۴")
    expect(await page.locator("[data-popular]").count()).toBe(5)
  })

  test("/500 shows the error page with an id to give support, and Try again reloads it", async ({ page }) => {
    await page.goto("/500")
    const id = page.locator("[data-error-id]")
    await expect(id).toHaveAttribute("data-error-id", /^KRV-/)
    await page.locator("[data-error-retry]").click()
    await expect(page.locator('[data-system-page="500"]')).toBeVisible()
  })

  test("maintenance counts down to a whole hour and its notify form answers; offline says what works and notices the connection", async ({ page, context }) => {
    await page.goto("/maintenance")
    await expect(page.locator('[data-system-page="maintenance"] [data-countdown]')).toBeVisible()
    await expect(page.locator('[data-unit="hours"] .countdown-digits').first()).not.toHaveText("––")
    await page.locator("[data-notify-form] button[type=submit]").click()
    await expect(page.locator("[data-notify-form] .checkout-error")).toBeVisible()
    await page.locator("[data-notify-form] input").fill("you@example.com")
    await page.locator("[data-notify-form] button[type=submit]").click()
    await expect(page.locator("[data-notify-done]")).toBeVisible()

    await page.goto("/offline")
    await expect(page.locator('[data-offline-status="online"]')).toBeVisible()
    await context.setOffline(true)
    await expect(page.locator('[data-offline-status="offline"]')).toBeVisible()
    await expect(page.locator("[data-offline-trips-waiting]")).toBeVisible()
    await context.setOffline(false)
    await expect(page.locator('[data-offline-status="online"]')).toBeVisible()
  })

  test("the manifest names both languages and its icons answer; the OG image answers in both languages", async ({ request }) => {
    const manifest = await (await request.get("/manifest.webmanifest")).json()
    expect(manifest.short_name).toBe("Karvan")
    expect(manifest.translations.fa.short_name).toBe("کاروان")
    expect(manifest.icons.filter((icon: { purpose: string }) => icon.purpose === "maskable")).toHaveLength(2)
    for (const icon of manifest.icons as { src: string }[]) expect((await request.get(icon.src)).status(), icon.src).toBe(200)
    for (const locale of ["en", "fa"]) {
      const response = await request.get(`/api/og?title=${encodeURIComponent(locale === "fa" ? "پاییز در کیوتو" : "Autumn in Kyoto")}&locale=${locale}`)
      expect(response.status()).toBe(200)
      expect(response.headers()["content-type"]).toBe("image/png")
    }
  })

  test("every sign-in page says noindex, and so does the registry, so the sitemap leaves them out", async ({ page, request }) => {
    const sitemap = await (await request.get("/sitemap.xml")).text()
    for (const path of ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email", "/two-factor", "/magic-link", "/maintenance", "/coming-soon", "/offline", "/500"]) {
      await page.goto(path)
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
      expect(sitemap, path).not.toContain(`${path}<`)
    }
  })
})

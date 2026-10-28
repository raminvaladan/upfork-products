import { expect, test } from "@playwright/test"

import { APPEARANCE_KEY, PRIVACY_KEY, defaultAppearance, presets } from "../../src/lib/appearance"
import { collectErrors, htmlTag, setAppearance } from "./helpers"

// Theme provider, customizer state, privacy and tokens (phase 1), exercised on /dev/tokens.

test("the server renders the saved appearance, so nothing flashes on load", async ({ request }) => {
  const appearance = { ...defaultAppearance, mode: "dark", preset: "aurum", density: "compact", font: "inter", scale: "md" }
  const response = await request.get("/dev/tokens", {
    headers: { cookie: `${APPEARANCE_KEY}=${encodeURIComponent(JSON.stringify(appearance))}; ${PRIVACY_KEY}=1` },
  })
  const tag = htmlTag(await response.text())
  expect(tag).toMatch(/class="[^"]*\bdark\b/)
  expect(tag).toContain('data-preset="aurum"')
  expect(tag).toContain('data-density="compact"')
  expect(tag).toContain('data-font="inter"')
  expect(tag).toContain('data-scale="md"')
  expect(tag).toContain('data-privacy="on"')
})

test("a broken cookie falls back to the defaults field by field", async ({ request }) => {
  const response = await request.get("/dev/tokens", {
    headers: { cookie: `${APPEARANCE_KEY}=${encodeURIComponent('{"preset":"midnight","mode":"neon","scale":42}')}` },
  })
  const tag = htmlTag(await response.text())
  expect(tag).toContain('data-preset="midnight"')
  expect(tag).toContain('data-scale="lg"')
  expect(tag).not.toMatch(/class="[^"]*\bdark\b/)
})

test("system mode follows the operating system", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" })
  await page.goto("/dev/tokens")
  await expect(page.locator("html")).toHaveClass(/\bdark\b/)
})

test("customizer choices survive a reload and reach the server", async ({ page, context, baseURL }) => {
  const errors = collectErrors(page)
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.goto("/dev/tokens", { waitUntil: "networkidle" })

  const controls = page.getByTestId("appearance-controls")
  await controls.getByRole("radio", { name: "Aurum" }).click()
  await controls.getByRole("radio", { name: "Dark" }).click()
  await controls.getByRole("radiogroup", { name: "Density" }).getByRole("radio", { name: "Compact" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-preset", "aurum")
  await expect(page.locator("html")).toHaveClass(/\bdark\b/)

  const response = await page.reload({ waitUntil: "networkidle" })
  const tag = htmlTag((await response?.text()) ?? "")
  expect(tag).toContain('data-preset="aurum"')
  expect(tag).toContain('data-density="compact"')
  expect(tag).toMatch(/class="[^"]*\bdark\b/)
  expect(await page.evaluate((key) => localStorage.getItem(key), APPEARANCE_KEY)).toContain('"preset":"aurum"')
  // Compact density: 40px table rows at the 16px root
  expect(await page.locator(".h-row").first().evaluate((el) => el.getBoundingClientRect().height)).toBe(40)
  expect(errors).toEqual([])
})

test("privacy mode blurs every amount and announces it as hidden", async ({ page, context, baseURL }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.goto("/dev/tokens", { waitUntil: "networkidle" })
  const amounts = page.locator("[data-num]")
  const count = await amounts.count()
  expect(count).toBeGreaterThan(5)

  await page.getByTestId("appearance-controls").getByRole("radio", { name: "Hidden" }).click()
  await expect(page.locator("html")).toHaveAttribute("data-privacy", "on")
  await expect(page.getByText("Amount hidden")).toHaveCount(count)
  await expect(page.locator("[data-num] .privacy-blur")).toHaveCount(count)
  expect(await page.locator("[data-num] .privacy-blur").first().evaluate((el) => getComputedStyle(el).filter)).toMatch(/blur/)

  // persisted for the server: a reload renders hidden from the first byte
  const response = await page.reload()
  expect(htmlTag((await response?.text()) ?? "")).toContain('data-privacy="on"')
})

test("shadcn components merge Meridian's type tokens (the cn alias)", async ({ page, context, baseURL }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.goto("/dev/tokens")
  const button = page.getByTestId("cn-alias-check")
  await expect(button).toHaveClass(/\btext-caption\b/)
  await expect(button).toHaveClass(/\btext-primary\b/)
  await expect(button).not.toHaveClass(/\btext-sm\b/)
  await expect(button).toHaveCSS("font-size", "12px")
})

test("every measured text pair passes AA in every preset and mode", async ({ page, context, baseURL }) => {
  await setAppearance(context, baseURL!, { mode: "light" })
  await page.goto("/dev/tokens", { waitUntil: "networkidle" })
  const controls = page.getByTestId("appearance-controls")
  const rows = page.locator("table tbody tr")
  await expect(rows.first()).toContainText(":1")
  const total = await rows.count()

  for (const mode of ["Light", "Dark"]) {
    await controls.getByRole("radio", { name: mode }).click()
    for (const preset of presets) {
      await controls.getByRole("radiogroup", { name: "Theme preset" }).getByRole("radio", { name: new RegExp(preset, "i") }).click()
      await expect(page.locator("html")).toHaveAttribute("data-preset", preset)
      await expect(page.locator("table tbody").getByText("Below")).toHaveCount(0)
      await expect(page.locator("table tbody").getByText(/^(AA|≥ 3:1)$/)).toHaveCount(total)
    }
  }
})

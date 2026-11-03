import { expect, test } from "@playwright/test"

/**
 * On the plain production build, as a buyer deploys it: /track-booking prints no reference from the seeded book unless someone asks with the deliberate word in the URL. That's also how Ramin reaches a status page for each state on a plain build (DECISIONS P4c).
 */
test("no demo reference on the plain page, not in its HTML and not after it loads", async ({ page, request }) => {
  const html = await (await request.get("/track-booking")).text()
  // The placeholder's example has a 1 in it, which no reference can hold, so this can stay strict.
  expect(html).toContain("TRV-ABC123")
  expect(html).not.toMatch(/TRV-[A-HJ-NP-Z2-9]{6}/)
  await page.goto("/track-booking")
  await page.locator("[data-track-form]").waitFor()
  await page.waitForTimeout(600)
  await expect(page.locator("[data-track-samples]")).toHaveCount(0)
  expect(await page.content()).not.toMatch(/TRV-[A-HJ-NP-Z2-9]{6}/)
})

test("the deliberate word shows one sample per state, and each opens its page", async ({ page }) => {
  await page.goto("/track-booking?samples=1")
  const sample = page.locator("[data-sample]")
  await expect(sample.first()).toBeVisible()
  expect(await sample.count()).toBeGreaterThanOrEqual(6)
  await page.locator("[data-sample='cancelled_pending']").click()
  await expect(page.locator("[data-track-status='cancelled']")).toBeVisible()
  expect(new URL(page.url()).searchParams.get("samples")).toBe("1")
  expect(page.url()).not.toMatch(/ahmadi|example\.com/i)
})

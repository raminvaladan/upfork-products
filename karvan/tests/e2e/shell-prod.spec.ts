import { expect, test } from "@playwright/test"

/** The production build, where `NEXT_PUBLIC_DEMO_MODE` is off. What a buyer's visitors get. The rest of the shell is in tests/fixtures/shell.spec.ts. */
test("no Demo Navigator without NEXT_PUBLIC_DEMO_MODE, and no route labels in the page", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator("[data-site-header]")).toBeVisible()
  await expect(page.locator("[data-demo-trigger]")).toHaveCount(0)
  await expect(page.locator("[data-get-karvan]")).toHaveCount(0)
  const html = await (await page.request.get("/")).text()
  expect(html).not.toContain("adminSettingsAuditLog")
  expect(html).not.toContain("Get Karvan")
})

test("the home page wears the shell, in both languages", async ({ page }) => {
  for (const [path, dir, word] of [
    ["/", "ltr", "Destinations"],
    ["/fa", "rtl", "مقصدها"],
  ] as const) {
    await page.goto(path)
    await expect(page.locator("html")).toHaveAttribute("dir", dir)
    await expect(page.locator("[data-site-header]")).toContainText(word)
    await expect(page.locator("[data-site-footer]")).toBeVisible()
    await expect(page.locator("#main-content h1")).toBeVisible()
  }
})

test("a page outside the (site) group has no marketing shell", async ({ page }) => {
  await page.goto("/design-system")
  await expect(page.locator("[data-site-header]")).toHaveCount(0)
  await expect(page.locator("[data-site-footer]")).toHaveCount(0)
})

test("the shell's static files answer, per language", async ({ request }) => {
  for (const locale of ["en", "fa"]) {
    for (const name of ["menus", "popovers", "palette", "concierge", "demo", "customizer", "dock", "search", "index"]) {
      const response = await request.get(`/api/shell/${locale}/${name}`)
      expect(response.status(), `${locale}/${name}`).toBe(200)
    }
  }
  expect((await request.get("/api/shell/xx/menus")).status()).toBe(404)
  expect((await request.get("/api/shell/en/nothing")).status()).toBe(404)
  const demo = (await (await request.get("/api/shell/fa/demo")).json()) as { routes: Record<string, string> }
  // 129 routes to P7b, and P7c's draft preview (/admin/preview/tours/[id]).
  expect(Object.keys(demo.routes).length).toBe(130)
})

import { expect, test, type Page } from "@playwright/test";

const activeTitle = (page: Page) => page.locator(".og-title:not([data-og-leaving])").first().textContent();

test("drag, keys, open and close a card, toggle the filter, with no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("/");
  await expect(page.locator(".og-root canvas")).toBeVisible();
  // the intro: cards come out of the fog, then the title rises
  await page.waitForTimeout(2600);
  const first = await activeTitle(page);
  expect(first).toBe("Low Orbit");

  // drag the arc a card and a half to the left: the next project comes to the front
  await page.mouse.move(1000, 420);
  await page.mouse.down();
  await page.mouse.move(420, 430, { steps: 14 });
  await page.mouse.up();
  await expect.poll(() => activeTitle(page)).not.toBe(first);

  // the arrow key moves one more
  await page.waitForTimeout(1500);
  const afterDrag = await activeTitle(page);
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => activeTitle(page)).not.toBe(afterDrag);
  await page.waitForTimeout(1200);

  // click the front card: it opens; close it again
  await page.mouse.move(720, 400);
  await page.mouse.click(720, 400);
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: /close/i })).toBeFocused({ timeout: 4000 });
  await dialog.getByRole("button", { name: /close/i }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 5000 });

  // Featured / Full
  await page.getByRole("button", { name: "Full", exact: true }).click();
  await expect(page.locator(".og-count")).toContainText("/ 12");
  await page.getByRole("button", { name: "Featured", exact: true }).click();
  await expect(page.locator(".og-count")).toContainText("/ 06");

  expect(errors).toEqual([]);
});

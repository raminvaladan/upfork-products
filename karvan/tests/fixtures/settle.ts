import type { Page } from "@playwright/test"

/**
 * After a jump to the top of a page the header slides back in. Until it has landed, axe reads the logo as obscured (target-size), and on a loaded
 * machine it can sit hidden for a while before it starts and hold still between two reads, so no fixed wait or position check is enough. This waits
 * for the slide itself (LESSONS P5a.24).
 */
export async function headerLanded(page: Page) {
  await page.waitForFunction(async () => {
    const header = document.querySelector<HTMLElement>("[data-site-header]")
    if (!header) return true
    // The scroll event that ends the hiding arrives with a coming frame.
    await new Promise(requestAnimationFrame)
    await new Promise(requestAnimationFrame)
    return !header.hasAttribute("data-hidden") && header.getAnimations({ subtree: true }).every((item) => item.playState !== "running" || item.effect?.getComputedTiming().iterations === Infinity)
  })
}

/**
 * Until what's opening has finished moving. A click that finds its target still moving retries, and Playwright's third retry calls
 * `scrollIntoView({ block: "start" })` on it, which no finger does: the page moves under an open popover, the popover flips to the other side of its
 * field, and the click lands on nothing (LESSONS P5a.24).
 */
export async function stoppedMoving(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((item) => item.playState === "running" && item.effect?.getComputedTiming().iterations !== Infinity)
        .map((item) => item.finished.catch(() => undefined)),
    ),
  )
}

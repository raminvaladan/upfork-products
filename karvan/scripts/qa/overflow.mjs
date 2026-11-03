#!/usr/bin/env node
/** Who sticks out: the outermost elements past the viewport's edges that no scroller holds. `node scripts/qa/overflow.mjs <path> <width> [lang]` (BUILD-RULES: no page scrolls sideways). */
import { chromium } from "@playwright/test"

const [path = "/tours", width = "390"] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })
const context = await browser.newContext({
  viewport: { width: Number(width), height: 844 },
  isMobile: Number(width) < 768,
  hasTouch: Number(width) < 768,
})
const page = await context.newPage()
await page.goto(`http://localhost:6602${path}`)
await page.waitForLoadState("load")
await page.waitForTimeout(1200)
const report = await page.evaluate(() => {
  const vw = document.documentElement.clientWidth
  // In RTL a page that overflows sits shifted: measure against the page's own box, not the viewport.
  const base = document.querySelector("main").getBoundingClientRect()
  const out = []
  const clipped = (node) => {
    for (let parent = node.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent)
      if (style.overflowX !== "visible") return true
    }
    return false
  }
  for (const node of document.querySelectorAll("body *")) {
    const rect = node.getBoundingClientRect()
    if (rect.width === 0 || (rect.right <= base.right + 0.5 && rect.left >= base.left - 0.5)) continue
    if (clipped(node)) continue
    const parent = node.parentElement.getBoundingClientRect()
    if (parent.right > base.right + 0.5 || parent.left < base.left - 0.5) continue
    out.push(
      `${node.tagName}.${String(node.className).slice(0, 70)} [${Math.round(rect.left - base.left)}..${Math.round(rect.right - base.left)}] of ${Math.round(base.width)}`,
    )
  }
  return { extra: document.documentElement.scrollWidth - vw, out: out.slice(0, 16) }
})
console.log(report.extra, report.out)
await browser.close()

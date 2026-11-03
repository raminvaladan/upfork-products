#!/usr/bin/env node
/**
 * A document that stops halfway: a proxy in front of :6602 sends the HTML up to the page's word about the header, holds it, then sends the rest, while CSS and scripts come straight through. This is what a busy or just-woken server does on a fast line, and the one case throttling can't show, because a slow line also holds the blocking CSS back (docs/LESSONS.md, P4c.19).
 *
 *   node scripts/qa/paused-document.mjs [path...]     MSYS_NO_PATHCONV=1 in Git Bash
 *
 * Prints each layout shift's sources, at 390 and 1440. Exits 1 if any page moves more than a font swap does.
 */
import http from "node:http"

import { chromium } from "@playwright/test"

const TARGET = process.env.BASE ?? "http://localhost:6602"
const PORT = 6699
const HOLD = 1500
const LIMIT = 0.01
const paths = process.argv.slice(2)
const PAGES = paths.length > 0 ? paths : ["/", "/tours", "/tours/persian-heartland", "/destinations", "/destinations/kyoto", "/destinations/ha-long-bay", "/travel-styles/beach", "/deals", "/plan-a-trip", "/compare", "/track-booking", "/fa/destinations/kyoto", "/fa/travel-styles/beach", "/fa"]

const server = http.createServer((request, response) => {
  const upstream = http.request(TARGET + request.url, { method: request.method, headers: { ...request.headers, host: new URL(TARGET).host, "accept-encoding": "identity" } }, (answer) => {
    const isDocument = (answer.headers["content-type"] ?? "").includes("text/html") && request.headers["sec-fetch-dest"] === "document"
    const headers = { ...answer.headers }
    if (!isDocument) {
      response.writeHead(answer.statusCode, headers)
      answer.pipe(response)
      return
    }
    delete headers["content-length"]
    const parts = []
    answer.on("data", (part) => parts.push(part))
    answer.on("end", () => {
      const body = Buffer.concat(parts)
      // To just before the page's word about the header, or just inside <main> on a page with none: everything before that point paints, and then the word arrives.
      const at = body.indexOf('id="main-content"')
      const tone = body.indexOf("data-header-tone")
      const cut = tone >= 0 ? body.lastIndexOf("<", tone) : at < 0 ? body.length : body.indexOf(">", at) + 1
      response.writeHead(answer.statusCode, headers)
      response.write(body.subarray(0, cut))
      setTimeout(() => response.end(body.subarray(cut)), HOLD)
    })
  })
  upstream.on("error", () => response.destroy())
  request.pipe(upstream)
})
await new Promise((done) => server.listen(PORT, done))

const browser = await chromium.launch({ channel: "chrome" })
let failed = false
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  await page.addInitScript(() => {
    window.__shifts = []
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue
        window.__shifts.push({ value: +entry.value.toFixed(4), sources: entry.sources.slice(0, 3).map((source) => `${source.node?.nodeName ?? "?"}${source.node?.className ? "." + String(source.node.className).split(" ")[0] : ""} y${Math.round(source.previousRect.y)}->${Math.round(source.currentRect.y)} x${Math.round(source.previousRect.x)}->${Math.round(source.currentRect.x)}`) })
      }
    }).observe({ type: "layout-shift", buffered: true })
  })
  for (const path of PAGES) {
    // Once so the CSS is cached and doesn't hold first paint, then again for the reading. A new query each time, or the second document comes out of the browser's cache and never pauses.
    await page.goto(`http://localhost:${PORT}${path}?visit=1`, { waitUntil: "load", timeout: 60_000 })
    await page.waitForTimeout(300)
    await page.goto(`http://localhost:${PORT}${path}?visit=2`, { waitUntil: "load", timeout: 60_000 })
    await page.waitForTimeout(1200)
    const shifts = await page.evaluate(() => window.__shifts)
    const total = shifts.reduce((sum, shift) => sum + shift.value, 0)
    if (total > LIMIT) failed = true
    console.log(`${width} ${path}  ${total.toFixed(4)}  ${shifts.length > 0 ? JSON.stringify(shifts.flatMap((shift) => shift.sources)) : ""}`)
  }
  await context.close()
}
await browser.close()
server.close()
process.exit(failed ? 1 : 0)

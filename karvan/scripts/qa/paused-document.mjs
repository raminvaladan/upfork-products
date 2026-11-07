#!/usr/bin/env node
/**
 * Every page, with its document stopped at each place a real pause lands (./paused-proxy.mjs), against a server on :6602. `tests/fixtures/discover.spec.ts` runs the same on this phase's routes.
 *
 *   node scripts/qa/paused-document.mjs [path...]     MSYS_NO_PATHCONV=1 in Git Bash
 *
 * Prints each layout shift's sources, at 390 and 1440. Exits 1 if any page moves more than a font swap does. `QA_ACCOUNT=cus-…` signs the
 * browser in as that traveler first, for My Karvan's pages (P6a).
 */
import { chromium } from "@playwright/test"

import { CUTS, observeShifts, readPausedPage, startPausedProxy } from "./paused-proxy.mjs"

const TARGET = process.env.BASE ?? "http://localhost:6602"
const PORT = 6699
const LIMIT = 0.01
const paths = process.argv.slice(2)
const PAGES = paths.length > 0 ? paths : ["/", "/tours", "/tours/persian-heartland", "/destinations", "/destinations/kyoto", "/destinations/ha-long-bay", "/travel-styles/beach", "/deals", "/plan-a-trip", "/compare", "/track-booking", "/fa", "/fa/destinations/kyoto", "/fa/travel-styles/beach", "/fa/deals", "/fa/plan-a-trip", "/fa/compare", "/fa/track-booking"]

const proxy = await startPausedProxy({ target: TARGET, port: PORT, hold: 1500 })
const browser = await chromium.launch({ channel: "chrome" })
let failed = false
for (const [width, height] of [[390, 844], [1440, 900]]) {
  const context = await browser.newContext({ viewport: { width, height } })
  const page = await context.newPage()
  await page.addInitScript(observeShifts)
  if (process.env.QA_ACCOUNT) {
    await page.addInitScript((account) => {
      localStorage.setItem("karvan-role", JSON.stringify({ state: { role: account.startsWith("stf-") ? "admin" : "traveler", account, until: Date.now() + 86_400_000 }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    }, process.env.QA_ACCOUNT)
  }
  for (const path of PAGES) {
    for (const cut of CUTS) {
      const { total, sources } = await readPausedPage(page, { port: PORT, path, cut })
      if (total > LIMIT) failed = true
      console.log(`${width} ${cut.padEnd(8)} ${path}  ${total.toFixed(4)}  ${sources.length > 0 ? JSON.stringify(sources) : ""}`)
    }
  }
  await context.close()
}
await browser.close()
await proxy.close()
process.exit(failed ? 1 : 0)

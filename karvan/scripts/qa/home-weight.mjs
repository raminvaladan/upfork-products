#!/usr/bin/env node
/**
 * What `/` weighs on `next start` (P4a): every script and the document as the network carried them, gzipped by the server, before any
 * scrolling; then again after scrolling to the bottom; RSC requests per view; the book's chunk; LCP and CLS at 390 and 1440.
 *
 *   node scripts/qa/home-weight.mjs [base url, default http://localhost:6602]
 *
 * Measured with CDP's encodedDataLength, so a cached or compressed response is counted as what it really cost.
 */
import { chromium } from "@playwright/test"

const BASE = process.argv[2] ?? "http://localhost:6602"
const browser = await chromium.launch({ channel: "chrome" })

async function run({ path, width, height, scroll, pointerX }) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 768, isMobile: width < 768 })
  await context.addInitScript(() => {
    localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    window.__lcp = 0
    window.__cls = 0
    window.__shifts = []
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        window.__lcp = entry.startTime
        window.__lcpEl = entry.element ? `${entry.element.tagName} ${entry.url?.slice(0, 90) ?? ""}` : "?"
      }
    }).observe({ type: "largest-contentful-paint", buffered: true })
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.hadRecentInput) continue
        window.__cls += entry.value
        window.__shifts.push({ value: Number(entry.value.toFixed(5)), at: Math.round(entry.startTime), from: entry.sources?.map((source) => source.node?.nodeName + "." + String(source.node?.className ?? "").slice(0, 60)) })
      }
    }).observe({ type: "layout-shift", buffered: true })
  })
  const page = await context.newPage()
  const cdp = await context.newCDPSession(page)
  await cdp.send("Network.enable")
  await cdp.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  const requests = new Map()
  const sizes = { script: 0, document: 0, image: 0, font: 0, stylesheet: 0, fetch: 0, other: 0 }
  const scripts = []
  let rsc = 0
  const rscUrls = new Set()
  let phase = "load"
  const afterLoad = { script: 0, image: 0, fetch: 0 }
  const lateScripts = []
  cdp.on("Network.requestWillBeSent", (event) => {
    if (event.request.url.includes("_rsc=")) {
      rsc += 1
      rscUrls.add(new URL(event.request.url).pathname)
    }
  })
  cdp.on("Network.responseReceived", (event) => requests.set(event.requestId, { url: event.response.url, type: event.type.toLowerCase() }))
  cdp.on("Network.loadingFinished", (event) => {
    const request = requests.get(event.requestId)
    if (!request) return
    const bucket = request.type in sizes ? request.type : "other"
    sizes[bucket] += event.encodedDataLength
    if (bucket === "script") scripts.push({ url: request.url.split("/").pop(), bytes: event.encodedDataLength })
    if (phase === "scroll") {
      if (bucket in afterLoad) afterLoad[bucket] += event.encodedDataLength
      if (bucket === "script") lateScripts.push({ url: request.url.split("/").pop(), bytes: event.encodedDataLength })
    }
  })
  await page.goto(`${BASE}${path}`, { waitUntil: "load" })
  await page.waitForLoadState("networkidle").catch(() => undefined)
  await page.waitForTimeout(1500)
  const rscOnLoad = rsc
  const first = { ...sizes }
  const lcp = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), element: window.__lcpEl }))
  let bottom = null
  if (scroll) {
    phase = "scroll"
    await page.mouse.move(pointerX ?? 2, height / 2)
    for (let i = 0; i < 90; i++) {
      await page.mouse.wheel(0, 500)
      await page.waitForTimeout(120)
      if (await page.evaluate(() => window.scrollY + innerHeight >= document.documentElement.scrollHeight - 4)) break
    }
    await page.waitForTimeout(1500)
    bottom = { ...afterLoad, rscAfterScroll: rsc, routes: [...rscUrls], late: lateScripts }
  }
  const cls = await page.evaluate(() => ({ cls: Number(window.__cls.toFixed(5)), shifts: window.__shifts.slice(0, 8) }))
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  await context.close()
  return { path, width, first, rscOnLoad, ...lcp, ...cls, overflow, bottom, scripts: scripts.length }
}

const report = []
for (const path of ["/", "/fa"]) {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    report.push(await run({ path, width, height, scroll: true }))
    if (width > 500) report.push(await run({ path, width, height, scroll: true, pointerX: width / 2 }))
  }
}
await browser.close()
for (const row of report) {
  console.log(
    `${row.path.padEnd(4)} ${String(row.width).padEnd(5)} js ${(row.first.script / 1024).toFixed(1)} KB  doc ${(row.first.document / 1024).toFixed(1)} KB  css ${(row.first.stylesheet / 1024).toFixed(1)} KB  img ${(row.first.image / 1024).toFixed(0)} KB  font ${(row.first.font / 1024).toFixed(0)} KB  fetch ${(row.first.fetch / 1024).toFixed(1)} KB  rsc ${row.rscOnLoad}  lcp ${row.lcp} ms (${row.element})  cls ${row.cls}  overflow ${row.overflow}`,
  )
  if (row.bottom) {
    console.log(`     after scroll: js +${(row.bottom.script / 1024).toFixed(1)} KB, img +${(row.bottom.image / 1024).toFixed(0)} KB, fetch +${(row.bottom.fetch / 1024).toFixed(1)} KB, rsc ${row.bottom.rscAfterScroll} ${row.bottom.routes.join(" ")}`)
    for (const late of row.bottom.late) console.log(`        ${late.url} ${(late.bytes / 1024).toFixed(1)} KB`)
  }
  if (row.shifts?.length) console.log(`     shifts: ${JSON.stringify(row.shifts)}`)
}

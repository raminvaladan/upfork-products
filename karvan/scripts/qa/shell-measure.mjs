#!/usr/bin/env node
/**
 * The header's numbers, against the fixture build on :6602, in installed Chrome. What the lessons in docs/LESSONS.md (P3) quote.
 *
 *   1. Reversals in a Lenis glide: how far back the page moves on its own at the end of a wheel scroll. Decides the travel a hide needs.
 *   2. Frame times while wheel-scrolling a page of photographs, with the bar's backdrop-filter on and off.
 *   3. The scrim's edge: the largest brightness step between two rows of pixels under the header, eased mask against a hard edge.
 */
import { chromium } from "@playwright/test"
import sharp from "sharp"

const BASE = "http://localhost:6602"
const browser = await chromium.launch({ channel: "chrome" })

async function open(path, width = 1440, height = 900) {
  const context = await browser.newContext({ viewport: { width, height } })
  await context.addInitScript(() => {
    localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: "light" }, version: 0 }))
    localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true }, version: 0 }))
  })
  const page = await context.newPage()
  // The real glass, whatever Windows' Transparency effects setting says here (docs/LESSONS.md, P3.16).
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  await page.goto(`${BASE}${path}`)
  await page.locator("[data-dock][data-ready]").waitFor({ state: "attached" })
  await page.waitForLoadState("networkidle")
  await page.waitForTimeout(2800) // Lenis arrives when the browser is idle.
  return { context, page }
}

async function reversals() {
  const { context, page } = await open("/fixtures/long?photo=hero-2")
  await page.mouse.move(700, 450)
  await page.evaluate(() => {
    window.__ys = []
    const tick = () => {
      window.__ys.push(window.scrollY)
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
  })
  for (let run = 0; run < 12; run++) {
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, 120)
      await page.waitForTimeout(40)
    }
    await page.waitForTimeout(700)
    await page.mouse.wheel(0, -120)
    await page.waitForTimeout(700)
  }
  const ys = await page.evaluate(() => window.__ys)
  let backAfterDown = 0
  let lastDirection = 0
  let run = 0
  const reversalSizes = []
  for (let i = 1; i < ys.length; i++) {
    const delta = ys[i] - ys[i - 1]
    if (delta === 0) continue
    const direction = Math.sign(delta)
    if (direction !== lastDirection && lastDirection !== 0) {
      reversalSizes.push(Math.abs(run))
      run = 0
    }
    run += delta
    lastDirection = direction
    if (direction < 0) backAfterDown = Math.max(backAfterDown, Math.abs(delta))
  }
  const hasLenis = await page.evaluate(() => document.documentElement.classList.contains("lenis"))
  const smallest = [...reversalSizes].sort((a, b) => a - b).slice(0, 8)
  console.log(`reversals: lenis ${hasLenis}; ${ys.length} frames; runs in one direction ${reversalSizes.length}; shortest runs ${smallest.map((v) => v.toFixed(1)).join(", ")} px`)
  await context.close()
}

async function frames(label, css) {
  const { context, page } = await open("/fixtures/long?photo=hero-2")
  if (css) await page.addStyleTag({ content: css })
  await page.mouse.move(700, 450)
  // From a trace: requestAnimationFrame stays at 60 while the compositor does the work.
  await browser.startTracing(page, { categories: ["viz", "cc", "benchmark", "gpu"] })
  const started = performance.now()
  for (let i = 0; i < 40; i++) {
    await page.mouse.wheel(0, i < 20 ? 160 : -160)
    await page.waitForTimeout(90)
  }
  const seconds = (performance.now() - started) / 1000
  const events = JSON.parse((await browser.stopTracing()).toString()).traceEvents
  const draws = events.filter((event) => event.name === "Display::DrawAndSwap" && event.dur).map((event) => event.dur / 1000).sort((a, b) => a - b)
  const mean = draws.reduce((sum, value) => sum + value, 0) / draws.length
  console.log(`frames, ${label}: ${draws.length} in ${seconds.toFixed(1)} s (${(draws.length / seconds).toFixed(0)} a second), draw and swap mean ${mean.toFixed(2)} ms, p95 ${draws[Math.floor(draws.length * 0.95)].toFixed(2)} ms`)
  await context.close()
}

async function edge(label, css, photo) {
  const { context, page } = await open(`/fixtures/long?photo=${photo}&console=off`)
  await page.waitForTimeout(800)
  await page.addStyleTag({ content: `.site-header__row{visibility:hidden}.announcement{visibility:hidden}${css ?? ""}` })
  await page.waitForTimeout(300)
  const shot = await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 320 } })
  const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const rows = []
  for (let y = 0; y < info.height; y++) {
    let sum = 0
    for (let x = 0; x < info.width; x += 4) {
      const at = (y * info.width + x) * 3
      sum += 0.2126 * data[at] + 0.7152 * data[at + 1] + 0.0722 * data[at + 2]
    }
    rows.push(sum / Math.ceil(info.width / 4))
  }
  let step = 0
  let at = 0
  for (let y = 60; y < 216; y++) {
    const change = Math.abs(rows[y + 1] - rows[y])
    if (change > step) {
      step = change
      at = y
    }
  }
  console.log(`scrim edge, ${label}: largest step between rows ${step.toFixed(2)} of 255, at y=${at}`)
  await context.close()
}

const only = process.argv[2]
if (!only || only === "reversals") await reversals()
if (!only || only === "frames") {
  await frames("the bar as shipped, blur 20 px", "")
  await frames("no backdrop-filter", ".site-header__bar,.site-header__scrim,.glass{backdrop-filter:none!important}")
  await frames("the bar as shipped, blur 20 px, again", "")
}
if (!only || only === "edge") {
  for (const photo of ["dest-iceland-nature", "dest-new-york-landmark", "hero-1"]) {
    await edge(`eased mask, as shipped, ${photo}`, "", photo)
    await edge(`no mask, the box ends at 72 px, ${photo}`, ".site-header__scrim{mask-image:none;height:var(--header-h)}", photo)
  }
}
await browser.close()

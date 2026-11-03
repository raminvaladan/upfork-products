#!/usr/bin/env node
/**
 * Numbers P4a's lessons and DECISIONS quote, in installed Chrome, against a server on :6602.
 *
 *   node scripts/qa/home-measure.mjs crossfade   mean brightness mid-fade: fading only the incoming picture, against fading both
 *   node scripts/qa/home-measure.mjs globe       draw calls in view and off-screen, the canvas's backing size at DPR 1, 2 and 3, and script time per second
 *   node scripts/qa/home-measure.mjs doc         what the document is made of, per section, raw and gzipped
 */
import { chromium } from "@playwright/test"
import { gzipSync } from "node:zlib"
import sharp from "sharp"

const BASE = "http://localhost:6602"
const [mode] = process.argv.slice(2)
const browser = await chromium.launch({ channel: "chrome" })

async function open({ width = 1440, height = 900, theme = "light", dpr = 1, init } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr })
  await context.addInitScript(
    ({ theme }) => {
      localStorage.setItem("karvan-theme", JSON.stringify({ state: { mode: theme }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    },
    { theme },
  )
  if (init) await context.addInitScript(init)
  const page = await context.newPage()
  await (await context.newCDPSession(page)).send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-transparency", value: "no-preference" }] })
  return { context, page }
}

const srgb = (channel) => {
  const value = channel / 255
  return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4
}

/** Mean relative luminance of an area, and the mean sRGB value, which is closer to what the eye sees as a dip. */
async function brightness(page, clip) {
  const { data, info } = await sharp(await page.screenshot({ clip })).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  let lum = 0
  let value = 0
  for (let index = 0; index < data.length; index += info.channels) {
    lum += 0.2126 * srgb(data[index]) + 0.7152 * srgb(data[index + 1]) + 0.0722 * srgb(data[index + 2])
    value += (data[index] + data[index + 1] + data[index + 2]) / 3
  }
  const count = data.length / info.channels
  return { lum: lum / count, value: value / count }
}

async function crossfade() {
  for (const theme of ["light", "dark"]) {
    const { context, page } = await open({ theme })
    await page.goto(`${BASE}/`, { waitUntil: "load" })
    await page.waitForLoadState("networkidle")
    await page.mouse.move(2, 450)
    // Two real layers, held still by hand, measured in a clear area of the photographs with the scrim and the words out of the way.
    await page.addStyleTag({ content: ".hero-layer{transition:none!important}.hero-drift{animation:none!important;transform:none!important}.hero-scrim,.hero-content,.hero-controls{visibility:hidden!important}" })
    await page.waitForFunction(() => document.querySelectorAll("[data-hero-layer]").length >= 2 && [...document.querySelectorAll("[data-hero-layer] img")].every((img) => img.complete), undefined, { timeout: 20_000 })
    const layers = page.locator("[data-hero-layer]")
    const clip = { x: 200, y: 200, width: 1000, height: 400 }
    const set = (a, b) =>
      layers.evaluateAll(
        (elements, [a, b]) => {
          elements[0].style.opacity = String(a)
          elements[1].style.opacity = String(b)
          elements[1].style.zIndex = "2"
        },
        [a, b],
      )
    await set(1, 0)
    const from = await brightness(page, clip)
    await set(1, 1)
    const to = await brightness(page, clip)
    const rows = []
    for (const t of [0.25, 0.5, 0.75]) {
      await set(1, t)
      const only = await brightness(page, clip)
      await set(1 - t, t)
      const both = await brightness(page, clip)
      rows.push({ t, expected: Number((from.value + (to.value - from.value) * t).toFixed(1)), incomingOnly: Number(only.value.toFixed(1)), bothFade: Number(both.value.toFixed(1)) })
    }
    console.log(`${theme}: from ${from.value.toFixed(1)}, to ${to.value.toFixed(1)} of 255. ${JSON.stringify(rows)}`)
    await context.close()
  }
}

const COUNT_DRAWS = () => {
  window.__draws = 0
  for (const proto of [window.WebGL2RenderingContext?.prototype, window.WebGLRenderingContext?.prototype]) {
    if (!proto) continue
    for (const name of ["drawArrays", "drawArraysInstanced", "drawElements"]) {
      const original = proto[name]
      if (!original) continue
      proto[name] = function (...args) {
        window.__draws += 1
        return original.apply(this, args)
      }
    }
  }
}

async function globe() {
  for (const dpr of [1, 2, 3]) {
    const { context, page } = await open({ dpr, init: COUNT_DRAWS })
    await page.goto(`${BASE}/`, { waitUntil: "load" })
    await page.mouse.move(2, 450)
    await page.locator("#home-destinations").scrollIntoViewIfNeeded()
    await page.locator("[data-globe-canvas][data-ready]").waitFor({ state: "attached", timeout: 30_000 })
    const size = await page.locator("[data-globe-canvas]").evaluate((canvas) => ({ css: canvas.offsetWidth, backing: canvas.width, webgl2: Boolean(canvas.getContext("webgl2")) }))
    const window1 = async () => {
      const before = await page.evaluate(() => window.__draws)
      await page.waitForTimeout(2000)
      return ((await page.evaluate(() => window.__draws)) - before) / 2
    }
    const cdp = await context.newCDPSession(page)
    await cdp.send("Performance.enable")
    const metric = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((item) => [item.name, item.value]))
    const a = await metric()
    const inView = await window1()
    const b = await metric()
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }))
    await page.waitForTimeout(500)
    const c = await metric()
    const offScreen = await window1()
    const d = await metric()
    console.log(
      `DPR ${dpr}: canvas ${size.css} css, ${size.backing} backing; draws per second in view ${inView}, off-screen ${offScreen}; main-thread task time per second in view ${(((b.TaskDuration - a.TaskDuration) / 2) * 1000).toFixed(0)} ms, off-screen ${(((d.TaskDuration - c.TaskDuration) / 2) * 1000).toFixed(0)} ms`,
    )
    await context.close()
  }
}

/** Splits the document by section, as far as HTML goes, and reports the RSC payload as one figure. */
async function doc() {
  for (const path of ["/", "/fa"]) {
    const html = await (await fetch(`${BASE}${path}`)).text()
    const flight = [...html.matchAll(/<script>self\.__next_f\.push\(([\s\S]*?)\)<\/script>/g)].map((match) => match[1]).join("")
    const markup = html.replace(/<script[\s\S]*?<\/script>/g, "")
    console.log(`${path}: total ${(html.length / 1024).toFixed(1)} KB raw, ${(gzipSync(html).length / 1024).toFixed(1)} KB gzip; RSC ${(flight.length / 1024).toFixed(1)} raw, ${(gzipSync(flight).length / 1024).toFixed(1)} gzip; markup ${(markup.length / 1024).toFixed(1)} raw, ${(gzipSync(markup).length / 1024).toFixed(1)} gzip`)
    const ids = ["home-title", "home-discover", "home-deals", "home-destinations", "home-tours", "home-why", "home-how", "home-styles", "home-signature", "home-offers", "home-reviews", "home-journal", "home-faq", "home-app", "home-press"]
    const positions = ids.map((id) => ({ id, at: markup.search(new RegExp(`id="${id}"`)) })).filter((item) => item.at >= 0)
    const rows = []
    for (let index = 0; index < positions.length; index++) {
      const start = positions[index].at
      const end = positions[index + 1]?.at ?? markup.indexOf("data-site-footer", start)
      const part = markup.slice(start, end)
      rows.push(`${positions[index].id.replace("home-", "")} ${(part.length / 1024).toFixed(1)}/${(gzipSync(part).length / 1024).toFixed(1)}`)
    }
    console.log(`  markup raw/gzip KB: ${rows.join(", ")}`)
  }
}

if (mode === "crossfade") await crossfade()
if (mode === "globe") await globe()
if (mode === "doc") await doc()
await browser.close()

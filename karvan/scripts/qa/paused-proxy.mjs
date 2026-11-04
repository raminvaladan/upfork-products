import http from "node:http"

/**
 * A document that stops halfway: a proxy that sends the HTML up to a chosen place, holds it, then sends the rest, while CSS and scripts come straight through. This is what a busy or just-woken server does on a fast line, and the one case throttling can't show, because a slow line also holds the blocking CSS back (docs/LESSONS.md, P4c.19 and P4c.24).
 *
 * `?cut=` on the URL says where it stops:
 *   marker    just before the page's word about the header, or just inside <main> on a page with none. Everything above it paints, then the word arrives.
 *   boundary  just before the first streamed boundary's content, which is where Node's first 64 KB ends. The skeleton and the footer paint, then the real page takes the skeleton's place.
 */
export const CUTS = ["marker", "boundary"]

function cutAt(body, name) {
  if (name === "boundary") {
    const at = body.indexOf('<div hidden id="S:')
    if (at >= 0) return at
  }
  const main = body.indexOf('id="main-content"')
  const tone = body.indexOf("data-header-tone")
  return tone >= 0 ? body.lastIndexOf("<", tone) : main < 0 ? body.length : body.indexOf(">", main) + 1
}

export async function startPausedProxy({ target, port, hold }) {
  const server = http.createServer((request, response) => {
    const upstream = http.request(target + request.url, { method: request.method, headers: { ...request.headers, host: new URL(target).host, "accept-encoding": "identity" } }, (answer) => {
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
        const cut = cutAt(body, new URL(request.url, "http://x").searchParams.get("cut"))
        response.writeHead(answer.statusCode, headers)
        response.write(body.subarray(0, cut))
        setTimeout(() => response.end(body.subarray(cut)), hold)
      })
    })
    upstream.on("error", () => response.destroy())
    request.pipe(upstream)
  })
  await new Promise((done) => server.listen(port, done))
  return { close: () => new Promise((done) => server.close(done)) }
}

/** What the page's layout-shift observer needs. Goes in `addInitScript`. */
export function observeShifts() {
  window.__shifts = []
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.hadRecentInput) continue
      window.__shifts.push({
        value: entry.value,
        sources: entry.sources.slice(0, 3).map((source) => `${source.node?.nodeName ?? "?"}${source.node?.className ? "." + String(source.node.className).split(" ")[0] : ""} y${Math.round(source.previousRect.y)}->${Math.round(source.currentRect.y)} x${Math.round(source.previousRect.x)}->${Math.round(source.currentRect.x)}`),
      })
    }
  }).observe({ type: "layout-shift", buffered: true })
}

/**
 * One reading: the page once so its CSS is cached and doesn't hold first paint, then again with the document paused. A new query each time, or the second document comes out of the browser's cache and never pauses.
 */
export async function readPausedPage(page, { port, path, cut }) {
  const join = path.includes("?") ? "&" : "?"
  await page.goto(`http://localhost:${port}${path}${join}cut=${cut}&visit=1`, { waitUntil: "load", timeout: 60_000 })
  await page.waitForTimeout(300)
  await page.goto(`http://localhost:${port}${path}${join}cut=${cut}&visit=2`, { waitUntil: "load", timeout: 60_000 })
  await page.waitForTimeout(1200)
  const shifts = await page.evaluate(() => window.__shifts)
  return { total: shifts.reduce((sum, shift) => sum + shift.value, 0), sources: shifts.flatMap((shift) => shift.sources) }
}

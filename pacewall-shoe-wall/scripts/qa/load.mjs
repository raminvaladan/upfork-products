// The first view, in installed Chrome: LCP on fast 4G, and how many image bytes come over the wire
// at 1440x900, medium density. Cold cache, three runs, because this laptop is busy.
//   node scripts/qa/load.mjs [base-url] [path]
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:6700";
const route = process.argv[3] ?? "/";
const browser = await chromium.launch({ channel: "chrome", headless: false, args: ["--window-position=-2400,0", "--window-size=1440,1000", "--disable-backgrounding-occluded-windows"] });
for (let run = 0; run < 3; run++) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 60, downloadThroughput: (9 * 1024 * 1024) / 8, uploadThroughput: (1.5 * 1024 * 1024) / 8 });
  const bytes = new Map();
  cdp.on("Network.responseReceived", (e) => {
    if (e.type === "Image") bytes.set(e.requestId, { url: e.response.url.split("/").pop(), size: 0 });
  });
  cdp.on("Network.loadingFinished", (e) => {
    const row = bytes.get(e.requestId);
    if (row) row.size = e.encodedDataLength;
  });
  await page.addInitScript(() => {
    window.__lcp = 0;
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) window.__lcp = e.startTime;
    }).observe({ type: "largest-contentful-paint", buffered: true });
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: true });
  });
  await page.goto(base + route, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const result = await page.evaluate(() => ({ lcp: Math.round(window.__lcp), cls: +window.__cls.toFixed(4) }));
  const images = [...bytes.values()];
  const total = images.reduce((sum, i) => sum + i.size, 0);
  console.log(JSON.stringify({ run, ...result, images: images.length, imageKB: Math.round(total / 1024), biggest: images.sort((a, b) => b.size - a.size).slice(0, 3).map((i) => `${i.url} ${Math.round(i.size / 1024)}KB`) }));
  await context.close();
}
await browser.close();

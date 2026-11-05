// P5 proofs in installed Chrome on a production build: states, keyboard, axe, reduced motion, RTL,
// no script, touch, and no sideways scroll anywhere.
//   node scripts/qa/states.mjs [base-url] [out-dir]
import { chromium, devices } from "playwright-core";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:6700";
const out = args[1] ?? "qa-output";
mkdirSync(out, { recursive: true });

const axePath = (() => {
  const direct = "node_modules/axe-core/axe.min.js";
  if (existsSync(direct)) return direct;
  const store = readdirSync("node_modules/.pnpm").find((d) => d.startsWith("axe-core@"));
  return `node_modules/.pnpm/${store}/node_modules/axe-core/axe.min.js`;
})();
const axeSource = readFileSync(axePath, "utf8");

const browser = await chromium.launch({ channel: "chrome", headless: true });
const report = {};
const problems = [];

function watch(page, name) {
  page.on("console", (m) => {
    if (["error", "warning"].includes(m.type())) problems.push(`${name}: ${m.type()}: ${m.text().slice(0, 200)}`);
  });
  page.on("pageerror", (e) => problems.push(`${name}: pageerror: ${e.message.slice(0, 200)}`));
}

async function context(options = {}) {
  return browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, ...options });
}

async function axe(page, label, include) {
  await page.evaluate(axeSource);
  const result = await page.evaluate(async (scope) => {
    const r = await window.axe.run(scope ?? document, { resultTypes: ["violations"] });
    return r.violations.map((v) => ({ id: v.id, impact: v.impact, count: v.nodes.length, first: v.nodes[0]?.target?.join(" "), why: v.nodes[0]?.any?.[0]?.message?.slice(0, 140) }));
  }, include);
  report[`axe ${label}`] = result.length ? result : "0 violations";
}

const openFirst = async (page, index = 0) => {
  const slot = page.locator(".pw-wall > .pw-slot").nth(index);
  const box = await slot.locator(".pw-stage").boundingBox();
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(1200);
};

// ---------- Axe, on both themes, wall and detail and bag
for (const scheme of ["light", "dark"]) {
  const ctx = await context({ colorScheme: scheme });
  const page = await ctx.newPage();
  watch(page, `axe-${scheme}`);
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await axe(page, `wall ${scheme}`);
  await openFirst(page);
  await axe(page, `detail ${scheme}`);
  await page.locator('.pw-size:not([aria-disabled="true"])').nth(1).click();
  await page.locator('[data-testid="pw-add"]').click();
  await page.waitForTimeout(1100);
  await axe(page, `added ${scheme}`);
  await page.locator('[data-testid="pw-confirm"] button').click();
  await page.waitForTimeout(500);
  await axe(page, `bag ${scheme}`);
  await ctx.close();
}

// ---------- Keyboard: order follows the eye, also after a shuffle; the dialog holds focus
{
  const ctx = await context();
  const page = await ctx.newPage();
  watch(page, "keyboard");
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const domMatchesEye = () =>
    page.evaluate(() => {
      const rects = [...document.querySelectorAll(".pw-wall > .pw-slot")].map((s) => s.getBoundingClientRect());
      for (let i = 1; i < rects.length; i++) {
        const sameRow = Math.abs(rects[i].top - rects[i - 1].top) < 2;
        if (sameRow ? rects[i].left < rects[i - 1].left : rects[i].top < rects[i - 1].top) return false;
      }
      return true;
    });
  report.domOrderEqualsVisualOrder = await domMatchesEye();
  await page.getByRole("button", { name: /^shuffle/i }).click();
  await page.waitForTimeout(1100);
  report.domOrderAfterShuffle = await domMatchesEye();
  const link = page.locator(".pw-wall > .pw-slot .pw-link").first();
  const name = await page.evaluate(() => {
    const a = document.querySelector(".pw-wall > .pw-slot .pw-link");
    const alt = a.querySelector("img")?.alt ?? "";
    return `${alt} | ${a.querySelector(".pw-ticket").textContent}`;
  });
  await link.focus();
  await page.waitForTimeout(300);
  await page.screenshot({ path: join(out, "focus-ring.png") });
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1100);
  report.enterOpens = (await page.locator(".pw-detail").count()) === 1;
  report.linkReads = name;
  const seen = [];
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press("Tab");
    seen.push(await page.evaluate(() => !!document.activeElement?.closest(".pw-detail-root")));
  }
  report.focusStaysInDialog = seen.every(Boolean);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(900);
  report.focusBackOnLink = await page.evaluate(() => document.activeElement?.classList.contains("pw-link"));
  // Arrow keys inside the density group
  await page.locator(".pw-density input:checked").focus();
  const before = await page.locator(".pw-density input:checked").getAttribute("value");
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(1000);
  report.densityArrows = [before, await page.locator(".pw-density input:checked").getAttribute("value")];
  await ctx.close();
}

// ---------- Filter empties the wall, and no shoes at all
{
  const ctx = await context();
  const page = await ctx.newPage();
  watch(page, "empty");
  await page.goto(base + "/qa?count=0", { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  report.noShoes = await page.locator(".pw-empty").innerText().catch(() => "MISSING");
  await page.screenshot({ path: join(out, "no-shoes.png") });
  // Two shoes: one Court with no EU 38, one Running with it. Court plus 38 leaves nothing.
  await page.goto(base + "/qa?count=2", { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Court", exact: true }).click();
  await page.waitForTimeout(800);
  await page.getByText("Any size").click();
  await page.waitForTimeout(200);
  await page.locator(".pw-menu-item", { hasText: "38" }).click();
  await page.waitForTimeout(900);
  report.filterEmpties = await page.locator(".pw-empty").innerText().catch(() => "MISSING");
  await page.screenshot({ path: join(out, "filter-empty.png") });
  await page.locator(".pw-empty button").click();
  await page.waitForTimeout(900);
  report.filterCleared = await page.locator(".pw-wall > .pw-slot").count();
  await ctx.close();
}

// ---------- One shoe, many shoes, long names
for (const [label, path] of [
  ["one shoe", "/qa?count=1"],
  ["120 shoes", "/qa?count=120&density=s"],
  ["long names", "/qa?count=18&long=1&density=s"],
]) {
  const ctx = await context();
  const page = await ctx.newPage();
  watch(page, label);
  await page.goto(base + path, { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  report[label] = await page.evaluate(() => ({
    slots: document.querySelectorAll(".pw-wall > .pw-slot").length,
    sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ticketOverflow: [...document.querySelectorAll(".pw-ticket")].filter((t) => t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).overflow === "visible").length,
    rowHeights: [...new Set([...document.querySelectorAll(".pw-under")].map((u) => Math.round(u.getBoundingClientRect().height)))],
  }));
  await page.screenshot({ path: join(out, `${label.replace(/ /g, "-")}.png`) });
  if (label === "120 shoes") {
    await page.getByRole("button", { name: /^shuffle/i }).click();
    await page.waitForTimeout(1100);
    report[label].slotsAfterShuffle = await page.locator(".pw-wall > .pw-slot").count();
    report[label].strays = await page.locator(".pw-overlay > *").count();
  }
  await ctx.close();
}

// ---------- A failing image, and slow images
{
  const ctx = await context();
  const page = await ctx.newPage();
  // A browser logs every failed request itself; that one line is expected here.
  page.on("pageerror", (e) => problems.push(`images: pageerror: ${e.message.slice(0, 200)}`));
  await page.route(/cobalt-runner.*\.(webp|avif)/, (r) => r.abort());
  await page.goto(base + "/", { waitUntil: "load" });
  await page.waitForTimeout(1200);
  report.imageFails = await page.evaluate(() => {
    const slot = document.querySelector('.pw-slot[data-slug="vensa-tempo-runner"]');
    const img = slot.querySelector("img");
    return {
      imgError: img?.dataset.error !== undefined,
      imgVisibility: img ? getComputedStyle(img).visibility : null,
      shelf: !!slot.querySelector(".pw-shelf"),
      ticket: slot.querySelector(".pw-ticket")?.innerText.replace(/\s+/g, " ").slice(0, 60),
      link: slot.querySelector("a")?.getAttribute("href"),
    };
  });
  await page.screenshot({ path: join(out, "image-fails.png") });
  await ctx.close();

  const slow = await context();
  const p2 = await slow.newPage();
  watch(p2, "slow");
  await p2.goto(base + "/", { waitUntil: "networkidle" });
  await p2.waitForTimeout(400);
  await p2.route(/-(2000|1\d{3})\.(webp|avif)/, async (r) => {
    await new Promise((res) => setTimeout(res, 6000));
    await r.continue().catch(() => undefined);
  });
  const t0 = Date.now();
  await p2.evaluate(() => (window.__t = performance.now()));
  const slot = p2.locator(".pw-wall > .pw-slot").first();
  const box = await slot.locator(".pw-stage").boundingBox();
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await p2.waitForTimeout(900);
  report.slowLargeImage = {
    openedIn: Date.now() - t0 < 2500,
    baseImageShown: await p2.evaluate(() => {
      const i = document.querySelector(".pw-dcam .pw-img");
      return !!i && i.complete && i.naturalWidth > 0;
    }),
  };
  await p2.screenshot({ path: join(out, "slow-large.png") });
  await slow.close();

  // Loading: the placeholder holds the place, on a slow first load.
  const loading = await context();
  const p3 = await loading.newPage();
  const cdp = await loading.newCDPSession(p3);
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 300, downloadThroughput: (400 * 1024) / 8, uploadThroughput: (200 * 1024) / 8 });
  await p3.goto(base + "/", { waitUntil: "commit" });
  await p3.waitForTimeout(2500);
  await p3.screenshot({ path: join(out, "loading.png") });
  report.loading = await p3.evaluate(() => {
    const shelves = document.querySelectorAll(".pw-shelf").length;
    const lqip = [...document.querySelectorAll(".pw-lq")].filter((l) => getComputedStyle(l).display !== "none").length;
    return { shelves, lqipShowing: lqip };
  });
  await loading.close();
}

// ---------- No script
{
  const ctx = await context({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(base + "/", { waitUntil: "load" });
  await page.waitForTimeout(1500);
  report.noScript = {
    slots: await page.locator(".pw-wall > .pw-slot").count(),
    links: await page.locator(".pw-wall > .pw-slot a[href]").count(),
  };
  await page.screenshot({ path: join(out, "no-script.png") });
  await ctx.close();
}

// ---------- Reduced motion
{
  const ctx = await context({ reducedMotion: "reduce" });
  const page = await ctx.newPage();
  watch(page, "reduced");
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const sideways = () =>
    page.evaluate(() =>
      document.getAnimations().filter((a) => {
        const kf = a.effect?.getKeyframes?.() ?? [];
        return kf.some((k) => /translate/.test(k.transform ?? ""));
      }).length,
    );
  await page.getByRole("button", { name: /^shuffle/i }).click();
  await page.waitForTimeout(60);
  report.reducedShuffleTravel = await sideways();
  await page.waitForTimeout(800);
  const slot = page.locator(".pw-wall > .pw-slot").first();
  const box = await slot.locator(".pw-stage").boundingBox();
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(60);
  report.reducedOpenTravel = await sideways();
  await page.waitForTimeout(600);
  report.reducedOpened = (await page.locator(".pw-detail").count()) === 1;
  await page.locator('.pw-size:not([aria-disabled="true"])').nth(1).click();
  await page.locator('[data-testid="pw-add"]').click();
  await page.waitForTimeout(150);
  report.reducedBagFlightCopies = await page.evaluate(() => document.querySelectorAll("body > img").length);
  await page.waitForTimeout(800);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(500);
  report.reducedClosed = (await page.locator(".pw-detail").count()) === 0;
  report.reducedLight = await page.evaluate(() => {
    const l = document.querySelector(".pw-light");
    return l ? getComputedStyle(l).opacity : "none";
  });
  await ctx.close();
}

// ---------- Right to left, with Persian labels and prices
{
  const ctx = await context();
  const page = await ctx.newPage();
  watch(page, "rtl");
  await page.goto(base + "/qa?rtl=1", { waitUntil: "networkidle" });
  await page.waitForTimeout(600);
  await page.screenshot({ path: join(out, "rtl-wall.png") });
  report.rtl = await page.evaluate(() => {
    const slots = [...document.querySelectorAll(".pw-wall > .pw-slot")].map((s) => s.getBoundingClientRect());
    const edge = document.documentElement.clientWidth;
    const over = [...document.querySelectorAll("body *")].filter((el) => el.getBoundingClientRect().right > edge + 0.5 && getComputedStyle(el).position !== "fixed").slice(0, 4).map((el) => `${el.tagName}.${el.className}`);
    return { firstIsRightOfSecond: slots[0].left > slots[1].left, sideways: document.documentElement.scrollWidth - edge, over };
  });
  await axe(page, "rtl wall");
  await openFirst(page);
  await page.screenshot({ path: join(out, "rtl-detail.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
  await ctx.close();
}

// ---------- Theme: auto follows the host's class, light and dark are fixed
{
  const ctx = await context();
  const page = await ctx.newPage();
  await page.goto(base + "/qa?theme=auto", { waitUntil: "networkidle" });
  await page.waitForTimeout(300);
  const ink = () => page.evaluate(() => getComputedStyle(document.querySelector(".pw-count")).color);
  const light = await ink();
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.waitForTimeout(100);
  const dark = await ink();
  await page.goto(base + "/qa?theme=light", { waitUntil: "networkidle" });
  await page.evaluate(() => document.documentElement.classList.add("dark"));
  await page.waitForTimeout(100);
  const fixed = await ink();
  report.theme = { auto: [light, dark], lightStaysLight: fixed === light };
  await ctx.close();
}

// ---------- No sideways scroll, wall and detail, at every listed size
{
  const sizes = ["320x700", "360x740", "390x844", "753x900", "1024x768", "1280x630", "1440x900", "1920x1080", "2560x1440"];
  const rows = {};
  for (const size of sizes) {
    const [width, height] = size.split("x").map(Number);
    const ctx = await context({ viewport: { width, height } });
    const page = await ctx.newPage();
    watch(page, size);
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
    const scroll = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    const wall = await scroll();
    await openFirst(page);
    const detail = await page.evaluate(() => {
      const root = document.querySelector(".pw-detail-root");
      const img = document.querySelector(".pw-dcam .pw-img").getBoundingClientRect();
      const stage = document.querySelector(".pw-dview").getBoundingClientRect();
      return {
        sideways: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        inner: root.scrollWidth - root.clientWidth,
        shoeFits: img.top >= stage.top - 1 && img.left >= stage.left - 1 && img.right <= stage.right + 1,
      };
    });
    if (["320x700", "390x844", "753x900", "1280x630"].includes(size)) await page.screenshot({ path: join(out, `detail-${size}.png`) });
    rows[size] = { wall, ...detail };
    await ctx.close();
  }
  report.sizes = rows;
}

// ---------- Touch: a phone. Swipe down closes, double tap zooms
{
  const ctx = await browser.newContext({ ...devices["Pixel 7"], channel: undefined });
  const page = await ctx.newPage();
  watch(page, "phone");
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const slot = page.locator(".pw-wall > .pw-slot").first();
  await slot.locator(".pw-link").tap();
  await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, "phone-detail.png") });
  report.phone = await page.evaluate(() => {
    const add = document.querySelector('[data-testid="pw-add"]').getBoundingClientRect();
    return { opened: !!document.querySelector(".pw-detail"), buttonInView: add.bottom <= window.innerHeight + 1, viewport: [innerWidth, innerHeight] };
  });
  const cdp = await ctx.newCDPSession(page);
  const stage = await page.locator(".pw-dview").boundingBox();
  const swipe = async (x0, y0, x1, y1) => {
    await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: x0, y: y0 }] });
    for (let i = 1; i <= 6; i++) {
      await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x0 + ((x1 - x0) * i) / 6, y: y0 + ((y1 - y0) * i) / 6 }] });
    }
    await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  };
  const x = stage.x + stage.width / 2;
  const y = stage.y + stage.height * 0.6;
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(700);
  report.phone.doubleTapZoomed = (await page.locator('.pw-dcam[data-zoomed="true"]').count()) === 1;
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(120);
  await page.touchscreen.tap(x, y);
  await page.waitForTimeout(700);
  await swipe(x, stage.y + 40, x, stage.y + 230);
  await page.waitForTimeout(900);
  report.phone.swipeDownClosed = (await page.locator(".pw-detail").count()) === 0;
  await ctx.close();
}

report.problems = problems;
writeFileSync(join(out, "states.json"), JSON.stringify(report, null, 1));
for (const key of Object.keys(report)) console.log(key, JSON.stringify(report[key]));
await browser.close();

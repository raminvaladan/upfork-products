// P4 proofs in installed Chrome on a production build: every state of the size picker, the button and the bag.
//   node scripts/qa/buy.mjs [base-url] [out-dir]
import { chromium } from "playwright-core";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--"));
const base = args[0] ?? "http://localhost:6700";
const out = args[1] ?? "qa-output";
mkdirSync(out, { recursive: true });

const browser = await chromium.launch({ channel: "chrome", headless: !process.argv.includes("--headed") });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const problems = [];
page.on("console", (m) => {
  if (["error", "warning"].includes(m.type())) problems.push(`${m.type()}: ${m.text()}`);
});
page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));

const report = {};
const state = () => page.locator('[data-testid="pw-add"]').getAttribute("data-state");
const buttonText = () => page.locator('[data-testid="pw-add"]').innerText();
const rects = () =>
  page.evaluate(() =>
    [".pw-add", ".pw-confirm", ".pw-full-link", ".pw-size-grid", ".pw-sizes-foot"].map((s) => {
      const r = document.querySelector(s)?.getBoundingClientRect();
      return r ? [s, +r.left.toFixed(1), +r.top.toFixed(1), +r.width.toFixed(1), +r.height.toFixed(1)].join(",") : `${s} none`;
    }),
  );
const openShoe = async (name) => {
  const slot = page.locator(".pw-wall > .pw-slot", { hasText: name }).first();
  const box = await slot.locator(".pw-stage").boundingBox();
  await slot.locator(".pw-link").click({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForTimeout(1100);
};
const shifts = () =>
  page.evaluate(() => {
    window.__cls = 0;
    if (!window.__clsOn) {
      window.__clsOn = true;
      new PerformanceObserver((list) => {
        for (const e of list.getEntries()) window.__cls += e.value;
      }).observe({ type: "layout-shift" });
    }
  });

await page.goto(base + "/", { waitUntil: "networkidle" });
await page.waitForTimeout(500);
await openShoe("Korrel");
await shifts();
const before = await rects();

// ---------- needs-size: not disabled, moves focus, one soft pulse, a hint on the reserved line
{
  const add = page.locator('[data-testid="pw-add"]');
  const row = { state: await state(), text: await buttonText(), disabled: await add.isDisabled() };
  await add.click();
  await page.waitForTimeout(500);
  row.focusInSizes = await page.evaluate(() => !!document.activeElement?.closest(".pw-size-grid"));
  row.hint = await page.locator(".pw-size-note").innerText();
  row.rectsUnchanged = JSON.stringify(await rects()) === JSON.stringify(before);
  await page.screenshot({ path: join(out, "buy-needs-size.png") });
  report.needsSize = row;
}

// ---------- ready
const sizes = page.locator('.pw-size:not([aria-disabled="true"])');
{
  const cell = sizes.nth(2);
  const eu = await cell.innerText();
  await cell.click();
  await page.waitForTimeout(120);
  report.ready = {
    state: await state(),
    text: await buttonText(),
    echo: await page.locator('[data-testid="pw-size-label"]').innerText(),
    chosen: eu,
    filled: await cell.evaluate((el) => {
      const s = getComputedStyle(el);
      return { background: s.backgroundColor, color: s.color, checked: el.getAttribute("aria-checked") };
    }),
    rectsUnchanged: JSON.stringify(await rects()) === JSON.stringify(before),
  };
  await page.screenshot({ path: join(out, "buy-ready.png") });
}

// ---------- adding → added → again, with a double click that must count once
{
  const add = page.locator('[data-testid="pw-add"]');
  await page.evaluate(() => {
    const seen = (window.__states = []);
    const el = document.querySelector('[data-testid="pw-add"]');
    new MutationObserver(() => seen.push([Math.round(performance.now()), el.dataset.state])).observe(el, { attributes: true, attributeFilter: ["data-state"] });
    seen.push([Math.round(performance.now()), el.dataset.state]);
  });
  await add.dblclick();
  await page.waitForTimeout(150);
  const during = { state: await state(), text: await buttonText() };
  await page.screenshot({ path: join(out, "buy-adding.png") });
  await page.waitForTimeout(280);
  await page.screenshot({ path: join(out, "buy-flight.png") });
  await page.waitForTimeout(700);
  const added = { state: await state(), text: await buttonText(), confirm: await page.locator('[data-testid="pw-confirm"]').innerText() };
  await page.screenshot({ path: join(out, "buy-added.png") });
  await page.waitForTimeout(2600);
  const again = { state: await state(), text: await buttonText(), confirm: await page.locator('[data-testid="pw-confirm"]').innerText() };
  const seen = await page.evaluate(() => window.__states);
  const addingStart = seen.find((s) => s[1] === "adding")?.[0];
  const addedAt = seen.find((s) => s[1] === "added")?.[0];
  const againAt = seen.find((s) => s[1] === "again")?.[0];
  report.add = {
    during,
    added,
    again,
    addingMs: addedAt - addingStart,
    addedMs: againAt - addedAt,
    sequence: seen.map((s) => s[1]),
    bagCount: await page.getByRole("button", { name: /^Bag/ }).getAttribute("aria-label"),
    rectsUnchanged: JSON.stringify(await rects()) === JSON.stringify(before),
    stray: await page.evaluate(() => document.querySelectorAll("body > img").length),
  };
  await sizes.nth(3).click();
  await page.waitForTimeout(100);
  report.add.changedSizeState = await state();
  await page.locator('[data-testid="pw-add"]').click();
  await page.waitForTimeout(1000);
  report.add.secondAddBag = await page.getByRole("button", { name: /^Bag/ }).getAttribute("aria-label");
  report.add.cls = await page.evaluate(() => +window.__cls.toFixed(5));
}

// ---------- the chosen size follows to the next shoe when it is in stock
{
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(600);
  report.remembered = {
    name: await page.locator(".pw-dname").innerText(),
    echo: await page.locator('[data-testid="pw-size-label"]').innerText(),
    state: await state(),
  };
}

// ---------- keyboard: arrows move, sold-out sizes are skipped and cannot be chosen
{
  await page.keyboard.press("ArrowLeft");
  await page.waitForTimeout(600);
  const first = page.locator('.pw-size[aria-checked="true"]');
  await first.focus();
  const a = await first.innerText();
  await page.keyboard.press("ArrowRight");
  await page.waitForTimeout(80);
  const b = await page.evaluate(() => document.activeElement?.textContent);
  const soldOutCell = page.locator('.pw-size[aria-disabled="true"]').first();
  const hasSold = await soldOutCell.count();
  let afterSoldClick = null;
  if (hasSold) {
    await soldOutCell.click({ force: true });
    await page.waitForTimeout(80);
    afterSoldClick = await page.locator('.pw-size[aria-checked="true"]').innerText();
  }
  report.keyboard = { from: a, arrowTo: b, soldOutCellPresent: hasSold, afterSoldClick, role: await page.locator(".pw-size").first().getAttribute("role"), group: await page.locator(".pw-size-grid").getAttribute("role") };
}

// ---------- the bag
{
  await page.locator('[data-testid="pw-confirm"]').locator("button").click({ timeout: 800 }).catch(async () => {
    await page.getByRole("button", { name: /^Bag/ }).click();
  });
  await page.waitForTimeout(400);
  await page.screenshot({ path: join(out, "bag.png") });
  const rows = page.locator(".pw-bag-item");
  report.bag = { rows: await rows.count(), total: await page.locator(".pw-bag-total").innerText() };
  await rows.first().locator(".pw-qty button").last().click();
  await page.waitForTimeout(100);
  report.bag.totalAfterPlus = await page.locator(".pw-bag-total").innerText();
  while (await page.locator(".pw-bag-item").count()) {
    await page.locator(".pw-bag-item").first().getByRole("button", { name: /remove/i }).click();
    await page.waitForTimeout(80);
  }
  report.bag.empty = await page.locator(".pw-bag-empty").innerText();
  await page.screenshot({ path: join(out, "bag-empty.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);
  report.bag.closedByEsc = (await page.locator(".pw-bag").count()) === 0;
  report.bag.detailStillOpen = (await page.locator(".pw-detail").count()) === 1;
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
}

// ---------- sold out: still openable, the button says so
{
  await openShoe("Vensa Mesh");
  const add = page.locator('[data-testid="pw-add"]');
  report.soldOut = { state: await state(), text: await buttonText(), ariaDisabled: await add.getAttribute("aria-disabled"), nothingChosen: (await page.locator('.pw-size[aria-checked="true"]').count()) === 0 };
  await page.screenshot({ path: join(out, "buy-sold-out.png") });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(800);
}

// ---------- a rejected promise
{
  await page.goto(base + "/qa?fail=1&wait=100&count=7", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  await openShoe("Korrel");
  await shifts();
  await page.locator('.pw-size:not([aria-disabled="true"])').nth(1).click();
  await page.waitForTimeout(100);
  await page.locator('[data-testid="pw-add"]').click();
  await page.waitForTimeout(900);
  report.rejected = {
    state: await state(),
    text: await buttonText(),
    reason: await page.locator('[data-testid="pw-confirm"]').innerText(),
    sizeStays: (await page.locator('.pw-size[aria-checked="true"]').count()) === 1,
    bag: await page.locator('[data-testid="qa-bag"]').innerText(),
    cls: await page.evaluate(() => +window.__cls.toFixed(5)),
  };
  await page.screenshot({ path: join(out, "buy-error.png") });
  await page.locator('[data-testid="pw-add"]').click();
  await page.waitForTimeout(150);
  report.rejected.retry = await state();
}

report.problems = problems;
writeFileSync(join(out, "buy.json"), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close();

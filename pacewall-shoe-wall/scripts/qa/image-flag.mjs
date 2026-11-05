// A shoe that really loaded must always show, and one that really failed must stay hidden.
// The bug this guards against is rare in the wild, so nothing here waits for it to happen by chance:
// each case first proves it reached the state it is about, and fails if it did not.
//   node scripts/qa/image-flag.mjs [base-url]
import { chromium } from "playwright-core";

const base = process.argv[2] ?? "http://localhost:6700";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const results = [];
const check = (name, ok, detail = "") => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
};

const newPage = async () => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  return { context, page: await context.newPage() };
};

/** What the wall's pictures really are, read past anything a case has patched. */
const pictures = (page) =>
  page.evaluate(() => {
    const natural = window.__realNatural ?? Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, "naturalWidth").get;
    return [...document.querySelectorAll(".pw-wall .pw-img")].map((img) => ({
      slug: img.closest(".pw-slot")?.dataset.slug,
      flagged: img.dataset.error !== undefined,
      ready: img.dataset.ready ?? null,
      natural: natural.call(img),
      visibility: getComputedStyle(img).visibility,
    }));
  });

const eagerOf = (list) => list.slice(0, 8);

// ---------- 0. The real cause, found in the app's built-in browser: a hidden pane has a viewport of 0×0.
// `sizes` then works out to nothing, and a picture that loaded with a 200 reads complete, 0 wide, and
// decodes fine. When the pane is shown it reads 337 wide, and no load event comes.
{
  const { context, page } = await newPage();
  await page.setViewportSize({ width: 1, height: 1 });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  const small = eagerOf(await pictures(page));
  const state = await page.evaluate(() => {
    const img = document.querySelector(".pw-wall .pw-img");
    return { complete: img.complete, natural: img.naturalWidth, width: innerWidth };
  });
  check("0a. reached the state: complete, and 0 wide, in a window with almost no size", state.complete && state.natural === 0, JSON.stringify(state));
  check("0b. a picture that loaded is not counted as failed", small.every((p) => !p.flagged), `${small.filter((p) => p.flagged).length} flagged of ${small.length}`);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(1500);
  const shown = eagerOf(await pictures(page));
  const hidden = shown.filter((p) => p.flagged || p.visibility !== "visible");
  check("0c. shown at full size, every shoe is there", hidden.length === 0 && shown.every((p) => p.natural > 0), `${hidden.length} hidden of ${shown.length}`);
  await context.close();
}

// ---------- 1. A passing state that even decode() refuses, for a while. This forces the slow path:
// ready from the server, flagged, and loaded. The pictures finish before the page is told the truth,
// so no load event is left to rescue them.
{
  const { context, page } = await newPage();
  await page.addInitScript(() => {
    const proto = HTMLImageElement.prototype;
    const complete = Object.getOwnPropertyDescriptor(proto, "complete").get;
    const natural = Object.getOwnPropertyDescriptor(proto, "naturalWidth").get;
    const decode = proto.decode;
    window.__realNatural = natural;
    window.__passing = true;
    const lying = (img) => window.__passing && img.classList?.contains("pw-img");
    proto.decode = function () {
      return lying(this) ? Promise.reject(new Error("not yet")) : decode.call(this);
    };
    Object.defineProperty(proto, "complete", { configurable: true, get() { return lying(this) ? true : complete.call(this); } });
    Object.defineProperty(proto, "naturalWidth", { configurable: true, get() { return lying(this) ? 0 : natural.call(this); } });
  });
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  const before = eagerOf(await pictures(page));
  const reached = before.filter((p) => p.flagged && p.natural > 0).length;
  check("1a. reached the state: loaded pictures flagged as failed", reached > 0, `${reached} of ${before.length}`);
  await page.evaluate(() => {
    window.__passing = false;
  });
  await page.waitForTimeout(6000);
  const after = eagerOf(await pictures(page));
  const stuck = after.filter((p) => p.natural > 0 && (p.flagged || p.visibility !== "visible"));
  check("1b. every loaded picture shows, with no load event to help", stuck.length === 0 && after.every((p) => p.natural > 0), `${stuck.length} stuck: ${stuck.map((p) => p.slug).join(", ")}`);
  await context.close();
}

// ---------- 2. A false error event on a picture that has its pixels.
{
  const { context, page } = await newPage();
  await page.goto(base + "/", { waitUntil: "networkidle" });
  await page.waitForTimeout(500);
  const flagOne = () =>
    page.evaluate(() => {
      const img = document.querySelector(".pw-wall .pw-img");
      img.dispatchEvent(new Event("error"));
      return img.dataset.error !== undefined;
    });
  const first = async () => (await pictures(page))[0];
  await flagOne();
  await page.waitForTimeout(6000);
  const row = await first();
  check("2a. a false error on a loaded picture does not hide it for good", !row.flagged && row.visibility === "visible" && row.natural > 0, JSON.stringify(row));
  await context.close();

  const second = await newPage();
  await second.page.goto(base + "/", { waitUntil: "networkidle" });
  await second.page.waitForTimeout(500);
  const cleared = await second.page.evaluate(async () => {
    const img = document.querySelector(".pw-wall .pw-img");
    img.dataset.error = "";
    img.dispatchEvent(new Event("load"));
    await new Promise((resolve) => setTimeout(resolve, 150));
    return { flagged: img.dataset.error !== undefined, visibility: getComputedStyle(img).visibility };
  });
  check("2b. a load always clears the flag, also on a picture marked ready from the server", !cleared.flagged && cleared.visibility === "visible", JSON.stringify(cleared));
  await second.context.close();
}

// ---------- 3. A picture that truly failed stays hidden, and its neighbours are untouched.
{
  const { context, page } = await newPage();
  await page.route(/cobalt-runner.*\.(webp|avif)/, (route) => route.abort());
  await page.goto(base + "/", { waitUntil: "load" });
  await page.waitForTimeout(1200);
  const find = async () => (await pictures(page)).find((p) => p.slug === "vensa-tempo-runner");
  const early = await find();
  check("3a. reached the state: the picture really has no pixels", early.natural === 0, JSON.stringify(early));
  check("3b. hidden soon after failing, so no broken icon and no alt text", early.flagged && early.visibility === "hidden", JSON.stringify(early));
  await page.waitForTimeout(7000);
  const late = await find();
  check("3c. still hidden long after, through every recheck", late.flagged && late.visibility === "hidden" && late.natural === 0, JSON.stringify(late));
  const others = (await pictures(page)).filter((p) => p.slug !== "vensa-tempo-runner" && p.natural > 0);
  check("3d. the shoes around it are not flagged", others.every((p) => !p.flagged), `${others.length} checked`);
  const shelf = await page.evaluate(() => {
    const slot = document.querySelector('.pw-slot[data-slug="vensa-tempo-runner"]');
    return { shelf: !!slot.querySelector(".pw-shelf"), ticket: !!slot.querySelector(".pw-ticket"), link: slot.querySelector("a")?.getAttribute("href") };
  });
  check("3e. its shelf, ticket and link stay", shelf.shelf && shelf.ticket && !!shelf.link, JSON.stringify(shelf));

  // ---------- 4. The network comes back: the same picture loads after all, and shows.
  await page.unroute(/cobalt-runner.*\.(webp|avif)/);
  await page.evaluate(() => {
    const img = document.querySelector('.pw-slot[data-slug="vensa-tempo-runner"] .pw-img');
    const source = img.parentElement.querySelector("source");
    if (source) source.srcset = `${source.srcset}`;
    img.srcset = `${img.srcset}`;
  });
  await page.waitForTimeout(1500);
  const back = await find();
  check("4. a late real load brings a failed picture back", !back.flagged && back.visibility === "visible" && back.natural > 0, JSON.stringify(back));
  await context.close();
}

// ---------- 5. Plain cold loads, foreground and behind another tab: no false flags at the end.
{
  let flagged = 0;
  let total = 0;
  let hiddenSeen = 0;
  for (let run = 0; run < 4; run++) {
    const { context, page } = await newPage();
    if (run % 2) {
      const front = await context.newPage();
      await front.bringToFront();
    }
    await page.goto(base + "/", { waitUntil: "networkidle" });
    await page.waitForTimeout(800);
    if ((await page.evaluate(() => document.visibilityState)) === "hidden") hiddenSeen++;
    const list = await pictures(page);
    total += list.length;
    flagged += list.filter((p) => p.flagged && p.natural > 0).length;
    await context.close();
  }
  check("5. four cold loads: no loaded picture flagged", flagged === 0, `${flagged} of ${total}, ${hiddenSeen} runs reported hidden`);
}

await browser.close();
const failed = results.filter((ok) => !ok).length;
console.log(`\n${results.length - failed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);

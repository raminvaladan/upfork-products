// The tags shown only where a mouse points (Ramin's review of the polish round): at rest only the
// front piece's tag; with the mouse on each piece in turn, that piece's tag as well, opaque, on
// nothing else (no tag on a tag, on the words above and under the rail, or into the card), and,
// moving from a piece to its neighbour, never two pointed-at tags at once and never a frame
// without one. Then the mouse leaves and the tag must go.
//
// node hover_check.mjs <store url without size or theme> [--sizes 390x844,320x568] [--themes light,dark]
// Prints one line per run and FAIL lines; exits 1 on any failure.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('C:/Ramin/irinlayer/upfork-products/floodlit-showroom/node_modules/playwright-core');

const [base, ...rest] = process.argv.slice(2);
const opt = (k, d) => { const i = rest.indexOf(k); return i >= 0 ? rest[i + 1] : d; };
const sizes = opt('--sizes', '390x844,320x568').split(',').map((s) => s.split('x').map(Number));
const themes = opt('--themes', 'light,dark').split(',');

const browser = await chromium.launch({ executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', args: ['--hide-scrollbars'] });
let failures = 0;
const fail = (s) => { failures++; console.log(`  FAIL ${s}`); };

// Everything a tag could collide with, and the tags now on screen (opacity along the whole chain).
const measure = () => {
  const screen = document.querySelector('[data-testid="rail-screen"]');
  const texts = [...screen.querySelectorAll('[dir="auto"]')]
    .filter((e) => !e.closest('[data-testid^="tag-"]') && !e.closest('[data-testid^="card-"]') && e.textContent.trim())
    .map((e) => { const r = e.getBoundingClientRect(); let o = 1; for (let x = e; x; x = x.parentElement) o *= +getComputedStyle(x).opacity; return { text: e.textContent.trim().slice(0, 16), x: r.x, y: r.y, w: r.width, h: r.height, o }; })
    .filter((r) => r.w > 0 && r.o > 0.05);
  const card = [...document.querySelectorAll('[data-testid^="card-"]')].find((c) => +getComputedStyle(c).opacity > 0.99);
  const tags = [...document.querySelectorAll('[data-testid^="tag-"]')].map((el) => {
    const r = el.getBoundingClientRect();
    let o = 1;
    for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
    return { i: +el.dataset.testid.slice(4), x: r.x, y: r.y, w: r.width, h: r.height, o, text: el.textContent };
  }).filter((t) => t.o > 0.02 && t.w > 0);
  return { texts, cardTop: card ? card.getBoundingClientRect().top : null, tags, front: Math.round(window.__turnrail.p()), hover: window.__turnrail.hover() };
};
const cross = (a, b, pad = 0) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > pad && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > pad;

const judge = (m, want, label) => {
  const shown = [...new Set(m.tags.map((t) => t.i))].sort((a, b) => a - b);
  const expect = [...new Set(want)].sort((a, b) => a - b);
  if (shown.join() !== expect.join()) fail(`${label}: tags shown [${shown.map((i) => i + 1)}], expected [${expect.map((i) => i + 1)}]`);
  for (const t of m.tags) if (t.o < 0.99) fail(`${label}: tag ${t.i + 1} half-transparent (${t.o.toFixed(2)})`);
  for (let a = 0; a < m.tags.length; a++) {
    for (let b = a + 1; b < m.tags.length; b++) if (m.tags[a].i !== m.tags[b].i && cross(m.tags[a], m.tags[b], 0.5)) fail(`${label}: tag ${m.tags[a].i + 1} on tag ${m.tags[b].i + 1}`);
    for (const x of m.texts) if (cross(m.tags[a], x, 0.5)) fail(`${label}: tag ${m.tags[a].i + 1} on "${x.text}"`);
    if (m.cardTop != null && m.tags[a].y + m.tags[a].h > m.cardTop - 1) fail(`${label}: tag ${m.tags[a].i + 1} into the card`);
  }
  return shown;
};

for (const [w, h] of sizes) {
  for (const theme of themes) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 });
    await page.addInitScript(() => { window.__turnrailDebug = true; });
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${base}&theme=${theme}`, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForFunction(() => !!window.__turnrail, null, { timeout: 60000 });
    await page.waitForTimeout(2600);
    // Every piece mounted and every rail picture in, so their outlines are read (outline.ts): a
    // slow load left some pieces to their boxes and failed a run that passes once they are in.
    await page.waitForFunction(() => {
      const n = window.__turnrail.sample().length;
      const imgs = [...document.querySelectorAll('[data-testid^="front-"] img, [data-testid^="side-"] img')];
      return document.querySelectorAll('[data-testid^="piece-"]').length >= n && imgs.length >= n && imgs.every((i) => i.complete && i.naturalWidth > 0);
    }, null, { timeout: 30000 });
    await page.waitForTimeout(400);
    const label = `${w}x${h} ${theme}`;
    // At rest, the mouse never on the rail: the front's tag alone.
    const rest0 = await page.evaluate(measure);
    const n = await page.evaluate(() => window.__turnrail.sample().length);
    judge(rest0, [rest0.front], `${label} at rest`);
    // A point on each piece where it is the top one: the middle of its widest uncovered run, a
    // little below its hook.
    const spots = await page.evaluate(() => {
      const tr = window.__turnrail;
      const rv = document.querySelector('[data-testid="rail-view"]').getBoundingClientRect();
      const f = tr.sample();
      const out = [];
      // The rail's own hit test (the hook's `at`), over the piece's whole box: the middle of the
      // widest run where it answers this piece, at the row where that run is widest.
      for (let i = 0; i < f.length; i++) {
        let best = null;
        const lo = Math.max(Math.ceil(f[i].x - f[i].e[0]), Math.ceil(2 - rv.left));
        const hi = Math.min(f[i].x + f[i].e[1], innerWidth - 2 - rv.left);
        for (let y = f[i].y; y < rv.height; y += 4) {
          let run = null;
          for (let x = lo; x <= hi; x++) {
            if (tr.at(x, y) === i) run = run ? { a: run.a, b: x } : { a: x, b: x };
            else run = null;
            if (run && (!best || run.b - run.a > best.b - best.a)) best = { ...run, y };
          }
        }
        out.push(best ? { i, x: rv.left + (best.a + best.b) / 2, y: rv.top + best.y, width: best.b - best.a } : { i, x: null });
      }
      return out;
    });
    let ok = 0;
    let handOverBad = 0;
    let prev = null;
    for (const s of spots) {
      if (s.x == null) { console.log(`  piece ${s.i + 1}: no uncovered point on screen`); continue; }
      // Watch every frame of the move from the last piece: pointed-at tags at once, and frames with none.
      await page.evaluate(() => {
        window.__seen = [];
        const tick = () => {
          const shown = [...document.querySelectorAll('[data-testid^="tag-"]')].filter((el) => {
            let o = 1;
            for (let e = el; e; e = e.parentElement) o *= +getComputedStyle(e).opacity;
            return o > 0.02 && el.getBoundingClientRect().width > 0;
          }).map((el) => +el.dataset.testid.slice(4));
          window.__seen.push([...new Set(shown)]);
          if (window.__seen.length < 400) window.__raf = requestAnimationFrame(tick);
        };
        window.__raf = requestAnimationFrame(tick);
      });
      await page.mouse.move(s.x, s.y, { steps: prev ? 6 : 1 });
      await page.waitForTimeout(450);
      const seen = await page.evaluate(() => { cancelAnimationFrame(window.__raf); return window.__seen; });
      const m = await page.evaluate(measure);
      const want = [m.front, s.i];
      const shown = judge(m, want, `${label} piece ${s.i + 1}`);
      if (m.hover.i !== s.i && s.i !== m.front) fail(`${label} piece ${s.i + 1}: pointed at ${m.hover.i + 1}`);
      if (shown.join() === [...new Set(want)].sort((a, b) => a - b).join()) ok++;
      // The hand-over between neighbours (both bunched, not the front).
      if (prev != null && Math.abs(prev - s.i) === 1 && prev !== m.front && s.i !== m.front) {
        const others = seen.map((f) => f.filter((i) => i !== m.front));
        const two = others.filter((f) => f.length > 1).length;
        const firstOn = others.findIndex((f) => f.length > 0);
        const blank = firstOn < 0 ? 0 : others.slice(firstOn).filter((f) => f.length === 0).length;
        if (two || blank) { handOverBad++; fail(`${label} ${prev + 1}→${s.i + 1}: ${two} frames with two pointed-at tags, ${blank} with none`); }
      }
      prev = s.i;
    }
    // The mouse leaves the rail for the card: after the grace, only the front's tag.
    const away = await page.evaluate(() => { const c = [...document.querySelectorAll('[data-testid^="card-"]')].find((x) => +getComputedStyle(x).opacity > 0.99).getBoundingClientRect(); return { x: c.left + 12, y: c.bottom - 12 }; });
    await page.mouse.move(away.x, away.y, { steps: 4 });
    await page.waitForTimeout(700);
    const gone = await page.evaluate(measure);
    judge(gone, [gone.front], `${label} after leaving`);
    console.log(`${label}: at rest ${rest0.tags.length} tag(s) [${rest0.tags.map((t) => t.text).join(' ')}]; ${ok} of ${n} pieces show their own tag on hover; hand-over faults ${handOverBad}; after leaving ${gone.tags.length}; errors ${errors.length}`);
    for (const e of errors) fail(`${label}: ${e}`);
    await page.close();
  }
}
await browser.close();
console.log(failures ? `${failures} failure(s)` : 'all passed');
process.exit(failures ? 1 : 0);

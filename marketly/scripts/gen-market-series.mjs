// Generates the mock series of the Market summary block in data/market-summary.json: the big chart's trading day
// (one close every two minutes of a 6.5 hour session) and the three one-month mini charts. Deterministic per seed,
// so re-running produces the same file. Edit the control points to reshape a curve; replace the whole file with real
// data when a backend is wired (see lib/api.ts).
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const file = join(dirname(fileURLToPath(import.meta.url)), "..", "data", "market-summary.json");
const data = JSON.parse(readFileSync(file, "utf8"));

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A curve through [t, value] control points (t from 0 to 1), with mean-reverting noise that vanishes at both ends. */
function series({ count, points, noise, seed, digits }) {
  const rnd = mulberry32(seed);
  const out = [];
  let drift = 0;
  for (let i = 0; i < count; i++) {
    const t = i / (count - 1);
    let k = 0;
    while (k < points.length - 2 && t > points[k + 1][0]) k++;
    const [t0, v0] = points[k];
    const [t1, v1] = points[k + 1];
    const u = Math.min(Math.max((t - t0) / (t1 - t0), 0), 1);
    const smooth = u * u * (3 - 2 * u);
    drift = drift * 0.82 + (rnd() - 0.5) * noise;
    const envelope = Math.min(1, t * 12, (1 - t) * 12);
    out.push(Number((v0 + (v1 - v0) * smooth + (drift + (rnd() - 0.5) * noise * 0.5) * envelope).toFixed(digits)));
  }
  return out;
}

// The S&P 500's day: opens above the previous close, sells off in the second hour, ranges, rallies into the last
// third and holds near the high. Offsets are in points from the previous close.
const close = data.hero.price;
const previous = close / (1 + data.hero.changePct / 100);
const day = [
  [0, 12], [0.03, 30], [0.08, 15], [0.14, -3], [0.2, -12], [0.26, -6], [0.3, -14], [0.36, -21], [0.42, -12], [0.5, -4],
  [0.55, 3], [0.6, 0], [0.66, 14], [0.7, 35], [0.74, 21], [0.78, 5], [0.83, 22], [0.88, 31], [0.93, 26], [1, close - previous],
].map(([t, offset]) => [t, previous + offset]);
data.hero.spark = series({ count: 196, points: day, noise: 5.5, seed: 500, digits: 2 });
data.hero.spark[data.hero.spark.length - 1] = close;
data.hero.session = { start: "16:30", stepMinutes: 2 };
delete data.hero.axis;

// One month in 120 steps for each mini chart; the last value is the quote shown above the chart.
const month = {
  TOTAL: { last: 4.05, digits: 3, noise: 0.03, seed: 11, shape: [[0, 0], [0.08, 0.1], [0.2, 0.04], [0.34, -0.05], [0.47, -0.12], [0.52, 0.12], [0.6, 0.45], [0.68, 0.9], [0.74, 0.82], [0.86, 0.95], [1, 1]] },
  DXY: { last: 98.42, digits: 3, noise: 0.16, seed: 23, shape: [[0, 0], [0.1, 0.05], [0.2, -0.1], [0.32, -0.02], [0.45, 0.22], [0.55, 0.42], [0.7, 0.55], [0.8, 0.6], [0.92, 0.82], [1, 1]] },
  US10Y: { last: 4.153, digits: 3, noise: 0.022, seed: 37, shape: [[0, 0], [0.12, 0.08], [0.25, 0.02], [0.4, 0.2], [0.5, 0.3], [0.6, 0.28], [0.72, 0.62], [0.8, 0.7], [0.9, 0.92], [1, 1]] },
};
for (const symbol of data.trio) {
  const m = month[symbol.ticker];
  if (!m) continue;
  const first = m.last / (1 + symbol.changePct / 100);
  symbol.spark = series({ count: 120, points: m.shape.map(([t, f]) => [t, first + (m.last - first) * f]), noise: m.noise, seed: m.seed, digits: m.digits });
  symbol.spark[symbol.spark.length - 1] = m.last;
  symbol.price = m.last;
}

// Keep number lists on one line each so the file stays readable.
const json = JSON.stringify(data, null, 2).replace(/\[\n\s+(-?[\d.]+(?:,\n\s+-?[\d.]+)*)\n\s+\]/g, (_, list) => `[${list.replace(/\n\s+/g, " ")}]`);
writeFileSync(file, json + "\n");
console.log("wrote", file, "hero", data.hero.spark.length, "points;", data.trio.map((s) => `${s.ticker} ${s.spark.length}`).join(", "));

// Generates the abstract chart thumbnails for idea cards: public/ideas/idea-01.svg … idea-09.svg (842×474, 2× of the
// 421×237 card). Deterministic per seed, so re-running produces the same files. Rasterize with
// `node scripts/rasterize.mjs` (needs Playwright) or use the SVGs directly.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "ideas");
mkdirSync(out, { recursive: true });

const W = 842;
const H = 474;

const palettes = [
  { bg: "#0f0f0f", grid: "#1f1f1f", up: "#089981", down: "#f23645", line: ["#2962ff", "#e91e63", "#ff9800"], text: "#8c8c8c" },
  { bg: "#ffffff", grid: "#f2f2f2", up: "#089981", down: "#f23645", line: ["#2962ff", "#9c27b0"], text: "#b8b8b8" },
  { bg: "#131722", grid: "#1e222d", up: "#26a69a", down: "#ef5350", line: ["#f7931a", "#5b9cf6", "#42bda8"], text: "#787b86" },
  { bg: "#fbfbfb", grid: "#ebebeb", up: "#089981", down: "#f23645", line: ["#6b5bff"], text: "#b8b8b8" },
];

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

function candles(random, n, trend) {
  const result = [];
  let price = 100;
  for (let i = 0; i < n; i++) {
    const open = price;
    const move = (random() - 0.5 + trend) * 4;
    const close = open + move;
    const high = Math.max(open, close) + random() * 2.2;
    const low = Math.min(open, close) - random() * 2.2;
    result.push({ open, close, high, low });
    price = close;
  }
  return result;
}

function sma(values, period) {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - period + 1), i + 1);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  });
}

function svg(seed) {
  const random = mulberry32(seed);
  const palette = palettes[seed % palettes.length];
  const n = 72 + Math.floor(random() * 30);
  const trend = (random() - 0.4) * 0.4;
  const data = candles(random, n, trend);
  const lows = data.map((c) => c.low);
  const highs = data.map((c) => c.high);
  const min = Math.min(...lows);
  const max = Math.max(...highs);
  const padX = 24;
  const padY = 28;
  const plotW = W - padX * 2 - 70;
  const plotH = H - padY * 2 - 40;
  const x = (i) => padX + (i / (n - 1)) * plotW;
  const y = (v) => padY + (1 - (v - min) / (max - min)) * plotH;
  const bodyW = Math.max(3, (plotW / n) * 0.62);

  const parts = [];
  parts.push(`<rect width="${W}" height="${H}" fill="${palette.bg}"/>`);
  for (let i = 0; i <= 6; i++) {
    const gy = padY + (plotH / 6) * i;
    parts.push(`<line x1="${padX}" y1="${gy.toFixed(1)}" x2="${W - 70}" y2="${gy.toFixed(1)}" stroke="${palette.grid}" stroke-width="1"/>`);
    const price = (max - ((max - min) / 6) * i).toFixed(2);
    parts.push(`<text x="${W - 60}" y="${(gy + 4).toFixed(1)}" fill="${palette.text}" font-family="Arial, sans-serif" font-size="12">${price}</text>`);
  }
  for (let i = 0; i < n; i += 10) {
    parts.push(`<line x1="${x(i).toFixed(1)}" y1="${padY}" x2="${x(i).toFixed(1)}" y2="${padY + plotH}" stroke="${palette.grid}" stroke-width="1"/>`);
  }

  // Volume
  const volBase = H - 40;
  data.forEach((c, i) => {
    const h = 6 + random() * 30;
    const color = c.close >= c.open ? palette.up : palette.down;
    parts.push(`<rect x="${(x(i) - bodyW / 2).toFixed(1)}" y="${(volBase - h).toFixed(1)}" width="${bodyW.toFixed(1)}" height="${h.toFixed(1)}" fill="${color}" opacity="0.35"/>`);
  });

  // Moving averages
  const closes = data.map((c) => c.close);
  const periods = [8, 21, 50];
  palette.line.forEach((color, k) => {
    const avg = sma(closes, periods[k % periods.length]);
    const d = avg.map((v, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
    parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" opacity="0.9" stroke-linejoin="round"/>`);
  });

  // Candles
  data.forEach((c, i) => {
    const color = c.close >= c.open ? palette.up : palette.down;
    const top = y(Math.max(c.open, c.close));
    const bottom = y(Math.min(c.open, c.close));
    parts.push(`<line x1="${x(i).toFixed(1)}" y1="${y(c.high).toFixed(1)}" x2="${x(i).toFixed(1)}" y2="${y(c.low).toFixed(1)}" stroke="${color}" stroke-width="1.2"/>`);
    parts.push(`<rect x="${(x(i) - bodyW / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${bodyW.toFixed(1)}" height="${Math.max(1.5, bottom - top).toFixed(1)}" fill="${color}"/>`);
  });

  // A level, a zone and a trendline, like an annotated idea
  const level = y(closes[Math.floor(n * 0.7)]);
  parts.push(`<line x1="${padX}" y1="${level.toFixed(1)}" x2="${W - 70}" y2="${level.toFixed(1)}" stroke="${palette.line[0]}" stroke-width="1.5" stroke-dasharray="6 6" opacity="0.8"/>`);
  const zoneTop = y(max - (max - min) * (0.2 + random() * 0.2));
  parts.push(`<rect x="${x(Math.floor(n * 0.55)).toFixed(1)}" y="${zoneTop.toFixed(1)}" width="${(W - 70 - x(Math.floor(n * 0.55))).toFixed(1)}" height="${(26 + random() * 24).toFixed(1)}" fill="${palette.up}" opacity="0.12"/>`);
  parts.push(`<line x1="${x(4).toFixed(1)}" y1="${y(lows[4] - 1).toFixed(1)}" x2="${x(n - 6).toFixed(1)}" y2="${y(lows[n - 6] - 1 + trend * 20).toFixed(1)}" stroke="${palette.down}" stroke-width="1.5" opacity="0.7"/>`);
  parts.push(`<text x="${padX + 8}" y="${padY - 8}" fill="${palette.text}" font-family="Arial, sans-serif" font-size="13">Marketly · 1D</text>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join("")}</svg>`;
}

for (let i = 1; i <= 9; i++) {
  const file = join(out, `idea-${String(i).padStart(2, "0")}.svg`);
  writeFileSync(file, svg(i * 7919));
  console.log("wrote", file);
}

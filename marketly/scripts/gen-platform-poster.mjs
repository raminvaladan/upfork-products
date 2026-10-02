// Generates the placeholder poster for the hero's platform demo: public/hero/platform-poster.svg (2310×1300), a
// dark charting UI with a left toolbar, two panes (candles with a volume/TPO profile, candles with ribbon lines) and a
// right-hand layout picker. The page shows platform-poster.png: render the SVG at its own size with any SVG tool (a
// browser screenshot will do). Replace both with a real clip and its poster when you have one.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "public", "hero");
mkdirSync(out, { recursive: true });

const W = 2310;
const H = 1300;
const C = { bg: "#0d0d0f", panel: "#131316", border: "#262629", text: "#8c8c8c", textDim: "#4a4a4a", up: "#089981", down: "#f23645", blue: "#2962ff", orange: "#ff9800", magenta: "#e91e63", violet: "#6b5bff", cyan: "#00bcd4" };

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

const parts = [];
const rect = (x, y, w, h, fill, extra = "") => parts.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`);
const text = (x, y, s, size = 20, fill = C.text, extra = "") => parts.push(`<text x="${x}" y="${y}" font-family="Arial, sans-serif" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`);
const line = (x1, y1, x2, y2, stroke, w = 1, extra = "") => parts.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}" ${extra}/>`);

rect(0, 0, W, H, C.bg);

// Top toolbar
rect(0, 0, W, 72, C.panel);
line(0, 72, W, 72, C.border);
rect(24, 18, 36, 36, C.blue, 'rx="8"');
[["BTCUSD", 90, 150], ["15m", 270, 70], ["Indicators", 370, 150], ["Alert", 560, 90], ["Replay", 680, 110]].forEach(([label, x, w]) => {
  rect(x, 18, w, 36, "#1c1c20", 'rx="8"');
  text(x + 16, 42, label, 20, "#dbdbdb");
});
rect(W - 420, 18, 150, 36, "#1c1c20", 'rx="8"');
text(W - 404, 42, "Layout 1", 20, "#dbdbdb");
rect(W - 250, 18, 90, 36, "#1c1c20", 'rx="8"');
text(W - 232, 42, "Trade", 20, "#dbdbdb");
rect(W - 140, 18, 110, 36, "#f5f5f5", 'rx="8"');
text(W - 112, 42, "Share", 20, "#0f0f0f");

// Left toolbar
rect(0, 72, 72, H - 72, C.panel);
line(72, 72, 72, H, C.border);
for (let i = 0; i < 16; i++) rect(22, 100 + i * 66, 28, 28, i === 0 ? "#dbdbdb" : "#3d3d3d", 'rx="6"');

// Right toolbar
rect(W - 72, 72, 72, H - 72, C.panel);
line(W - 72, 72, W - 72, H, C.border);
for (let i = 0; i < 12; i++) rect(W - 50, 100 + i * 66, 28, 28, "#3d3d3d", 'rx="6"');

// Panes
const paneTop = 72;
const paneBottom = H - 60;
const split = Math.round((W - 144) * 0.47) + 72;
line(split, paneTop, split, paneBottom, C.border);
rect(72, paneBottom, W - 144, 60, C.panel);
line(72, paneBottom, W - 72, paneBottom, C.border);
[["09:30", 120], ["10:30", 420], ["11:30", 720], ["12:30", 1020], ["13:30", 1400], ["14:30", 1700], ["15:30", 2000]].forEach(([t, x]) => text(x, paneBottom + 38, t, 18, C.textDim));

function pane(x0, x1, title, seed, profile, ribbons) {
  const rnd = mulberry32(seed);
  const top = paneTop + 60;
  const bottom = paneBottom - 40;
  const priceX = x1 - 110;
  text(x0 + 24, paneTop + 36, title, 20, "#dbdbdb");
  for (let i = 0; i <= 10; i++) {
    const gy = top + ((bottom - top) / 10) * i;
    line(x0, gy, priceX, gy, "#1b1b1e");
    text(priceX + 14, gy + 6, (67200 - i * 100).toLocaleString("en-US", { minimumFractionDigits: 2 }), 17, C.textDim);
  }
  const n = 90;
  const plotW = priceX - x0 - 40;
  const bodyW = Math.max(6, (plotW / n) * 0.6);
  let price = 0.5;
  const closes = [];
  for (let i = 0; i < n; i++) {
    const open = price;
    const close = Math.min(0.95, Math.max(0.05, open + (rnd() - 0.48) * 0.08));
    const high = Math.max(open, close) + rnd() * 0.03;
    const low = Math.min(open, close) - rnd() * 0.03;
    const cx = x0 + 20 + (i / (n - 1)) * plotW;
    const y = (v) => top + (1 - v) * (bottom - top);
    const color = close >= open ? C.up : C.down;
    line(cx, y(high), cx, y(low), color, 2);
    rect(cx - bodyW / 2, y(Math.max(open, close)), bodyW, Math.max(3, y(Math.min(open, close)) - y(Math.max(open, close))), color);
    closes.push(close);
    price = close;
  }
  const y = (v) => top + (1 - v) * (bottom - top);
  if (ribbons) {
    ["#6b5bff", "#7a6bff", "#8b7cff", "#9c8dff", "#5b9cf6", "#2962ff", "#e91e63"].forEach((color, k) => {
      const period = 6 + k * 4;
      const d = closes
        .map((_, i) => {
          const slice = closes.slice(Math.max(0, i - period + 1), i + 1);
          const avg = slice.reduce((a, b) => a + b, 0) / slice.length;
          return `${i === 0 ? "M" : "L"}${(x0 + 20 + (i / (n - 1)) * plotW).toFixed(1)} ${y(avg).toFixed(1)}`;
        })
        .join(" ");
      parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="2" opacity="0.85"/>`);
    });
  }
  if (profile) {
    // Volume profile bars on the right, with a TPO-style letter block cluster in the middle.
    const rows = 26;
    for (let r = 0; r < rows; r++) {
      const w = 40 + rnd() * 240 * (1 - Math.abs(r - rows / 2) / (rows / 2)) ** 0.6;
      const yy = top + (r / rows) * (bottom - top);
      const blue = Math.round(w * (0.4 + rnd() * 0.3));
      rect(priceX - 10 - w, yy + 2, w, (bottom - top) / rows - 4, C.orange, 'opacity="0.9"');
      rect(priceX - 10 - blue, yy + 2, blue, (bottom - top) / rows - 4, C.blue, 'opacity="0.9"');
    }
    const letters = "ABCDEFGHIJKLM";
    for (let col = 0; col < 7; col++) {
      const cx = x0 + 180 + col * 46;
      const count = 4 + Math.floor(rnd() * 9);
      const start = Math.floor(rnd() * 10);
      for (let k = 0; k < count; k++) {
        const yy = top + 140 + (start + k) * 26;
        const color = rnd() > 0.5 ? "#f23645" : "#089981";
        rect(cx, yy, 40, 22, color, 'opacity="0.85" rx="3"');
        text(cx + 14, yy + 17, letters[(start + k) % letters.length], 16, "#fff");
      }
    }
    line(x0 + 20, y(0.62), priceX, y(0.62), C.down, 2);
    rect(priceX + 4, y(0.62) - 14, 100, 28, C.down, 'rx="4"');
    text(priceX + 14, y(0.62) + 7, "274.37", 18, "#fff");
  }
}

pane(72, split, "Apple Inc · 30 · NASDAQ · TPO [1, Day, 30m, 35]", 7, true, false);
pane(split, W - 72 - 300, "Bitcoin / U.S. Dollar · 15 · Coinbase", 11, false, true);

// Layout picker panel over the right pane
const px = W - 72 - 300;
rect(px, paneTop, 300, paneBottom - paneTop, C.panel, 'opacity="0.98"');
line(px, paneTop, px, paneBottom, C.border);
for (let r = 0; r < 14; r++) {
  const yy = paneTop + 40 + r * 70;
  text(px + 20, yy + 18, String(r + 1), 16, C.textDim);
  const cols = Math.min(8, 1 + Math.floor(r / 2));
  for (let c = 0; c < cols; c++) rect(px + 50 + c * 30, yy, 24, 24, r === 1 && c === 0 ? "#dbdbdb" : "#3d3d3d", 'rx="4"');
}
text(px + 20, paneBottom - 180, "SYNC IN LAYOUT", 14, C.textDim);
["Symbol", "Interval", "Crosshair", "Time", "Date range"].forEach((label, i) => {
  text(px + 20, paneBottom - 140 + i * 30, label, 16, C.text);
  rect(px + 220, paneBottom - 154 + i * 30, 44, 20, i < 2 ? C.blue : "#3d3d3d", 'rx="10"');
});

writeFileSync(join(out, "platform-poster.svg"), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${parts.join("")}</svg>`);
console.log("wrote public/hero/platform-poster.svg");

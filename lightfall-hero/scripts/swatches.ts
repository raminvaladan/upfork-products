/**
 * docs/palettes.png: the six palettes as the README shows them — each one's four stops and accent in the dark theme,
 * and the inks the light theme derives from them.
 *
 *   node --experimental-strip-types scripts/swatches.ts
 */
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { lookCss, PALETTES, resolveLook } from "../components/lightfall-hero/gl/palettes.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rowH = 64;
const stops = (cs: string[]) => cs.map((c, k) => `<stop offset="${k / (cs.length - 1)}" stop-color="${c}"/>`).join("");
let body = "";
PALETTES.forEach((p, i) => {
  const y = i * rowH;
  const light = lookCss(resolveLook(p), 1);
  body += `<linearGradient id="d${i}">${stops(p.colors)}</linearGradient><linearGradient id="l${i}">${stops(light.c)}</linearGradient>`;
  body += `<text x="24" y="${y + 38}" font-family="Segoe UI, Arial" font-size="18" font-weight="600" fill="#e8ebf2">${p.name}</text>`;
  body += `<rect x="170" y="${y + 18}" width="300" height="28" rx="14" fill="url(#d${i})"/>`;
  if (p.accent) body += `<circle cx="492" cy="${y + 32}" r="10" fill="${p.accent}"/>`;
  body += `<rect x="530" y="${y + 18}" width="300" height="28" rx="14" fill="url(#l${i})"/>`;
  body += `<circle cx="852" cy="${y + 32}" r="10" fill="${light.accent}"/>`;
});
const h = PALETTES.length * rowH + 40;
const label = (x: number, t: string) => `<text x="${x}" y="${h - 14}" font-family="Segoe UI, Arial" font-size="13" fill="#8a90a0">${t}</text>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="${h}"><rect width="100%" height="100%" fill="#0b0d12"/>${body}${label(170, "dark: the four stops + accent")}${label(530, "light: the derived inks + accent")}</svg>`;
await sharp(Buffer.from(svg)).png().toFile(path.join(root, "docs", "palettes.png"));
console.log("  docs/palettes.png");

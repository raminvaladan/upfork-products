#!/usr/bin/env node
// Renders the cover art in art.html with the installed Chrome (real GPU).
//
//   node art/render.mjs preview <outDir> [names…]   960 × 600 previews, one PNG each
//   node art/render.mjs stills <outDir> [names…]    4096 × 2560 PNGs, downsampled to 2048 × 1280 by build-media.py
//   node art/render.mjs frames <outDir> <name> <seconds> <fps> [width height]
//                                                    a seamless loop, frame by frame (2 × 2 supersampled)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME_PATH ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const [mode, outDir, ...rest] = process.argv.slice(2);
/** The animated pieces and their loop length (seconds). Their still is the loop's first frame, so poster and video match. */
const LOOPS = { halo: 10, chroma: 10 };
if (!mode || !outDir) {
  console.error("usage: node art/render.mjs preview|stills|frames <outDir> …");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu-rasterization"] });
const page = await browser.newPage();
page.on("console", (m) => m.type() === "error" && console.error(m.text()));
await page.goto(pathToFileURL(path.join(HERE, "art.html")).href);
const all = await page.evaluate(() => window.artNames);

async function save(file, args) {
  const url = await page.evaluate((a) => window.renderArt(...a), args);
  fs.writeFileSync(file, Buffer.from(url.split(",")[1], "base64"));
}

if (mode === "preview" || mode === "stills") {
  const names = rest.length ? rest : all;
  for (const name of names) {
    const t0 = Date.now();
    const [w, h, ss] = mode === "preview" ? [960, 600, 1] : [4096, 2560, 1];
    const loop = LOOPS[name] ?? 0;
    // The loops' stills drop the grain, like their frames, so the first frame and the poster are the same picture.
    await save(path.join(outDir, `${name}.png`), [name, w, h, loop ? 0 : 2.0, loop, ss, loop ? 0 : 1]);
    console.log(`${name}: ${Date.now() - t0} ms`);
  }
} else if (mode === "frames") {
  const [name, seconds, fps, width = "1600", height = "1000"] = rest;
  const total = Math.round(Number(seconds) * Number(fps));
  for (let i = 0; i < total; i++) {
    await save(path.join(outDir, `${String(i).padStart(4, "0")}.png`), [name, Number(width), Number(height), i / Number(fps), Number(seconds), 2, 0]);
    if (i % 24 === 0) console.log(`${name}: frame ${i}/${total}`);
  }
}
await browser.close();

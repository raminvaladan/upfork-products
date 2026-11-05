/**
 * What the reel scripts take from the machine they run on, so that the same scripts run on both laptops:
 *   FFMPEG  the FFMPEG environment variable, then this laptop's copy if it is there, then ffmpeg on the PATH (NARSIS)
 *   CHROME  the CHROME environment variable, then the installed Chrome
 *   chromium  playwright-core from whichever product beside this folder has its dependencies installed
 */
import { createRequire } from "node:module";
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const products = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const LOCAL_FFMPEG = "C:/Users/RAMIN/AppData/Local/Programs/Python/Python313/Lib/site-packages/imageio_ffmpeg/binaries/ffmpeg-win-x86_64-v7.1.exe";
export const FFMPEG = process.env.FFMPEG || (existsSync(LOCAL_FFMPEG) ? LOCAL_FFMPEG : "ffmpeg");
export const CHROME = process.env.CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe";

const product = readdirSync(products).find((p) => existsSync(join(products, p, "node_modules", "playwright-core")));
if (!product) throw new Error("playwright-core: install the dependencies of one of the products (the one you are filming)");
export const { chromium } = createRequire(join(products, product, "package.json"))("playwright-core");

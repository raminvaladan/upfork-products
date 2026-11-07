#!/usr/bin/env node
/**
 * Which libraries a page carries of its own: the scripts it loads beyond `/checkout/failed` (the shell with the least on it), each one's
 * gzipped size, and the libraries whose marks are found in it. Against a server on :6602 (LESSONS P5b.13).
 *
 *   node scripts/qa/page-chunks.mjs /login /register ...     MSYS_NO_PATHCONV=1 in Git Bash
 *
 * `QA_ACCOUNT=cus-…` signs each page in as that traveler first, for My Karvan's pages (P6b), as `paused-document.mjs` does; a staff id (`stf-…`) signs in as staff, for the console (P7a).
 */
import { readFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { chromium } from "@playwright/test"

const MARKS = {
  zod: /\$ZodType|ZodError|zod_/,
  "input-otp": /input-otp|data-input-otp/,
  "base-ui dialog": /DialogRoot|useDialogRoot|data-nested-dialogs/,
  "base-ui checkbox": /CheckboxRoot|useCheckboxRoot/,
  "base-ui popover/select": /SelectRoot|PopoverRoot|useSelectRoot/,
  sonner: /data-sonner-toaster|sonner/,
  floating: /floating-ui|useFloating|autoUpdate/,
  strength: /passwordShort|unleet|WORDS_BY_LENGTH|qwerty/,
  hash: /PBKDF2|pbkdf2/,
  countries: /Afghanistan|"AF"/,
  overlay: /karvan:demo-data/,
  messages: /auth\.errors|termsRequired/,
  // P6b's pieces that load on intent: none of them should be in a page's first load.
  qr: /qrcode|QRCodeSVG/,
  pdf: /@react-pdf|PDFDocument|pdfkit/,
  "card form": /data-card-field/,
  "2fa setup": /otpauth:/,
  // The console's (P7a): on the dashboard, Recharts and the table; on intent, the rest.
  recharts: /recharts-surface|recharts-wrapper/,
  "tanstack table": /getFacetedUniqueValues|columnSizingStart/,
  virtual: /scrollToIndex|measureElement/,
  cmdk: /cmdk-input|cmdk-list/,
  maplibre: /maplibregl|maplibre-gl/,
  tiptap: /ProseMirror|prosemirror/,
  dropzone: /useDropzone|file-too-large/,
  "dnd-kit": /useSortable|DndContext|dnd-kit/,
}
const pathsOf = async (page, path) => {
  const urls = []
  page.on("response", (response) => response.request().resourceType() === "script" && urls.push(new URL(response.url()).pathname))
  await page.goto(`http://localhost:6602${path}`, { waitUntil: "load" })
  await page.waitForTimeout(1500)
  return urls
}
const browser = await chromium.launch({ channel: "chrome" })
const base = new Set(await pathsOf(await browser.newPage(), "/checkout/failed"))
for (const path of process.argv.slice(2)) {
  const page = await browser.newPage()
  if (process.env.QA_ACCOUNT) {
    await page.addInitScript((account) => {
      localStorage.setItem("karvan-role", JSON.stringify({ state: { role: account.startsWith("stf-") ? "admin" : "traveler", account, until: Date.now() + 86_400_000 }, version: 0 }))
      localStorage.setItem("karvan-consent", JSON.stringify({ state: { decided: true, preferences: false, analytics: false, marketing: false }, version: 0 }))
    }, process.env.QA_ACCOUNT)
  }
  const own = (await pathsOf(page, path)).filter((url) => !base.has(url))
  let total = 0
  console.log(path)
  for (const url of own) {
    const file = ".next" + url.replace(/^\/_next/, "")
    const text = readFileSync(file, "utf8")
    const gz = gzipSync(text).length
    total += gz
    const found = Object.entries(MARKS).filter(([, mark]) => mark.test(text)).map(([name]) => name)
    console.log(`  ${url.split("/").pop()} ${(gz / 1024).toFixed(1)} KB  ${found.join(", ")}`)
  }
  console.log(`  beyond the shell page: ${(total / 1024).toFixed(1)} KB gz`)
  await page.close()
}
await browser.close()

#!/usr/bin/env node
// Makes the missing steak photographs with the GapGPT tools in C:\Ramin\Create_image, into assets/photos/raw/:
// edit_image.py for the plates (edits of assets/photos/plate-template.jpg; generate.py from text without it) and for
// five slices (edits of the medium-rare), generate.py for the medium-rare slice.
//
//   node scripts/photos/generate.mjs [--tools "C:\Ramin\Create_image"] [--only plate-ribeye,slice-rare]
//
// The API key stays in the tools' own api.txt; nothing here reads or prints it. The host is api.gapapi.com
// (api.gapgpt.app has been timing out). Each Nano Banana Pro call costs about $0.06; a call that answers
// insufficient_user_quota stops the run.

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PLATE_EDIT, PLATES, PLATE_STYLE, SLICE_BASE, SLICE_EDIT, SLICES } from "./prompts.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const rawDir = path.join(root, "assets", "photos", "raw");
const argv = process.argv;
const tools = argv.includes("--tools") ? argv[argv.indexOf("--tools") + 1] : "C:\\Ramin\\Create_image";
const only = argv.includes("--only") ? new Set(argv[argv.indexOf("--only") + 1].split(",")) : null;
const env = { ...process.env, GAPGPT_BASE_URL: process.env.GAPGPT_BASE_URL || "https://api.gapapi.com/v1" };
fs.mkdirSync(rawDir, { recursive: true });

const want = (name) => (!only || only.has(name)) && !fs.existsSync(path.join(rawDir, `${name}.png`));

function promptFile(text) {
  const f = path.join(os.tmpdir(), `maple-prompt-${process.pid}-${Math.random().toString(36).slice(2)}.txt`);
  fs.writeFileSync(f, text, "utf8");
  return f;
}

function run(args) {
  const r = spawnSync("python", args, { cwd: tools, env, encoding: "utf8" });
  const out = `${r.stdout ?? ""}${r.stderr ?? ""}`.replace(/sk-[A-Za-z0-9]+/g, "sk-***");
  if (/insufficient_user_quota/.test(out)) {
    console.error("GapGPT is out of quota: top up, then run this again (finished pictures are kept).");
    process.exit(2);
  }
  return { ok: r.status === 0, out };
}

/** generate.py writes into its own output/ folder; pick up the newest file it names. */
function generate(name, prompt) {
  const r = run(["generate.py", "--prompt-file", promptFile(prompt), "--model", "gemini-3-pro-image-preview", "--format", "wide", "--no-logo", "--name", `maple-${name}`]);
  const m = r.out.match(/→\s*(\S+\.png)/);
  if (!r.ok || !m) {
    console.error(`  ${name}: failed\n${r.out.slice(-600)}`);
    return false;
  }
  fs.copyFileSync(path.join(tools, "output", m[1]), path.join(rawDir, `${name}.png`));
  console.log(`  ${name}: ok`);
  return true;
}

function edit(name, base, prompt) {
  const out = path.join(rawDir, `${name}.png`);
  const r = run(["edit_image.py", "--image", base, "--prompt-file", promptFile(prompt), "--out", out, "--method", "chat"]);
  console.log(`  ${name}: ${r.ok && fs.existsSync(out) ? "ok" : `failed\n${r.out.slice(-600)}`}`);
}

console.log(`Pictures go to ${path.relative(root, rawDir)}`);
const template = path.join(root, "assets", "photos", "plate-template.jpg");
for (const [id, subject] of Object.entries(PLATES)) {
  if (!want(`plate-${id}`)) continue;
  if (fs.existsSync(template)) edit(`plate-${id}`, template, PLATE_EDIT.replace("{SUBJECT}", subject));
  else generate(`plate-${id}`, `${subject[0].toUpperCase()}${subject.slice(1)} ${PLATE_STYLE}`);
}
const base = path.join(rawDir, "slice-medium-rare.png");
if (want("slice-medium-rare")) generate("slice-medium-rare", SLICE_BASE);
for (const [key, x] of Object.entries(SLICES)) {
  if (!want(`slice-${key}`)) continue;
  if (!fs.existsSync(base)) {
    console.error("  The medium-rare base slice is missing: the other slices are edits of it.");
    break;
  }
  edit(`slice-${key}`, base, SLICE_EDIT.replace("{X}", x));
}
console.log("Next: look at every picture at 100%, then run `pnpm photos:build`.");

#!/usr/bin/env node
// A truly hidden tab. Playwright keeps every page "visible", so this drives installed Chrome by hand over its debug
// port: start a walk, open another tab over it, count draws, come back. Needs `next build`. Starts and closes its own
// `next start` and its own Chrome, with a throwaway profile, in a window off the screen.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const PORT = 6813;
const DEBUG = 9333;
const profile = path.join(root, ".review", "hidden-profile");
fs.mkdirSync(profile, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const next = spawn(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "start", "-p", String(PORT)], { cwd: root, stdio: "ignore" });
let chrome;
let failed = 0;
const check = (name, ok, extra = "") => {
  if (!ok) failed++;
  console.log(`${ok ? "pass" : "FAIL"}  ${name}${extra ? `: ${extra}` : ""}`);
};

try {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break;
    } catch {}
    await sleep(500);
  }
  chrome = spawn("C:/Program Files/Google/Chrome/Application/chrome.exe", [`--remote-debugging-port=${DEBUG}`, `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--window-position=-2600,0", "--window-size=1300,860", "--disable-features=CalculateNativeWinOcclusion", "--use-angle=d3d11", "--ignore-gpu-blocklist", `http://127.0.0.1:${PORT}/`], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(500);
    try {
      const list = await (await fetch(`http://127.0.0.1:${DEBUG}/json`)).json();
      target = list.find((t) => t.type === "page" && t.url.includes(String(PORT)));
    } catch {}
  }
  if (!target) throw new Error("Chrome did not open the page");
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => (socket.onopen = r));
  let id = 0;
  const waiting = new Map();
  socket.onmessage = (m) => {
    const msg = JSON.parse(m.data);
    if (msg.id && waiting.has(msg.id)) {
      waiting.get(msg.id)(msg.result);
      waiting.delete(msg.id);
    }
  };
  const run = (expression) =>
    new Promise((resolve) => {
      const n = ++id;
      waiting.set(n, (result) => resolve(result?.result?.value));
      socket.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression, returnByValue: true, awaitPromise: true } }));
    });

  // The engine binds its draw calls when it starts, so the count must be in place before the page's own code runs.
  const send = (method, params = {}) =>
    new Promise((resolve) => {
      const n = ++id;
      waiting.set(n, resolve);
      socket.send(JSON.stringify({ id: n, method, params }));
    });
  await send("Page.enable");
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `(() => {
      const Real = window.Worker;
      window.Worker = class extends Real {
        constructor(...args) {
          super(...args);
          window.__worker = this;
        }
      };
      window.__stats = () => new Promise((resolve) => {
        const w = window.__worker;
        const on = ({ data }) => {
          if (data.type !== "stats") return;
          w.removeEventListener("message", on);
          resolve(data.stats.draws);
        };
        w.addEventListener("message", on);
        w.postMessage({ type: "call", method: "stats", args: [] });
      });
    })()`,
  });
  await send("Page.reload");
  await sleep(1000);
  for (let i = 0; i < 120; i++) {
    if (await run(`!!document.querySelector('.fl-body[data-gl="ready"]')`)) break;
    await sleep(500);
  }
  await sleep(900);
  const before = await run("window.__stats()");
  await run(`document.querySelectorAll('.fl-link')[2].click()`);
  await sleep(40);
  const other = await (await fetch(`http://127.0.0.1:${DEBUG}/json/new?about:blank`, { method: "PUT" })).json();
  await sleep(250);
  const state = await run("document.visibilityState");
  check("the tab is really hidden", state === "hidden", state);
  const moving = await run("window.__stats()");
  check("the walk was under way", moving > before, `${moving - before} draws since the click`);
  const panelAtHide = await run(`!!document.querySelector('.fl-focus[data-show]')`);
  const a = await run("window.__stats()");
  await sleep(1500);
  const b = await run("window.__stats()");
  check("hidden: nothing draws", a === b, `${b - a} draws in 1.5 s`);
  const panelEarly = await run(`!!document.querySelector('.fl-focus[data-show]')`);

  await fetch(`http://127.0.0.1:${DEBUG}/json/activate/${target.id}`);
  await fetch(`http://127.0.0.1:${DEBUG}/json/close/${other.id}`);
  await sleep(120);
  check("back on show", (await run("document.visibilityState")) === "visible");
  if (panelAtHide) console.log("      the panel was in before the tab was hidden: says nothing about pausing");
  else check("the walk paused while hidden: it has not jumped to its end", !panelEarly, panelEarly ? "the panel came in while hidden" : "panel still waiting");
  await sleep(1800);
  check("the walk then finishes", await run(`!!document.querySelector('.fl-focus[data-show]')`));
  await sleep(700);
  const c = await run("window.__stats()");
  await sleep(700);
  const d = await run("window.__stats()");
  check("idle afterwards: zero draws", c === d, `${d - c} draws in 700 ms`);
  socket.close();
} finally {
  chrome?.kill();
  next.kill();
}
await sleep(800);
try {
  fs.rmSync(profile, { recursive: true, force: true });
} catch {}
if (failed) process.exitCode = 1;

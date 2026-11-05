// What UpFork's importer does with this folder, for real: planImport from the site's own code, then
// the preview builder and the code scan on what it planned. Nothing is uploaded and nothing is listed.
//   node --experimental-strip-types scripts/qa/import-check.mjs <work-dir> [--project=<folder>] [--build] [--scan]
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const site = path.resolve(here, "../../irinlayer");
const args = process.argv.slice(2);
// --project=<folder> checks another copy, such as the ZIP unpacked.
const project = path.resolve(args.find((a) => a.startsWith("--project="))?.slice(10) ?? here);
const work = path.resolve(args.find((a) => !a.startsWith("--")) ?? "import-check");
const importer = await import(pathToFileURL(path.join(site, "frontend/src/lib/project-import.ts")).href);
const { planImport, needsText, ignoredDirectory } = importer;

const name = path.basename(project);
const entries = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = `${name}/${path.relative(project, full).split(path.sep).join("/")}`;
    if (entry.isDirectory()) {
      if (ignoredDirectory(entry.name)) {
        entries.push({ path: `${rel}/`, size: 0, text: null, dir: true });
        continue;
      }
      walk(full);
      continue;
    }
    const size = statSync(full).size;
    const text = needsText(rel) ? readFileSync(full, "utf8") : null;
    const item = { path: rel, size, text };
    if (text === null) {
      const data = readFileSync(full);
      item.blob = new Blob([data]);
      item.sha256 = createHash("sha256").update(data).digest("hex");
    }
    entries.push(item);
  }
}
walk(project);

const plan = planImport(entries, { kind: "component" });
const total = plan.files.reduce((sum, f) => sum + f.content.length, 0);
const biggest = [...plan.files].sort((a, b) => b.content.length - a.content.length)[0];
console.log(
  JSON.stringify(
    {
      codeRoot: plan.codeRoot,
      files: plan.files.filter((f) => !f.demoOnly).length,
      demoFiles: plan.files.filter((f) => f.demoOnly).length,
      totalChars: total,
      biggest: [biggest?.path, biggest?.content.length],
      demos: plan.demos.map((d) => ({ name: d.name, generated: d.generated, look: d.look })),
      styles: plan.styles ? plan.styles.content.length : null,
      assets: plan.assets.length,
      assetBytes: plan.assets.reduce((sum, a) => sum + a.size, 0),
      warnings: plan.warnings,
      notes: plan.files.flatMap((f) => f.notes).slice(0, 8),
      paths: plan.files.map((f) => `${f.demoOnly ? "demo-only " : ""}${f.path} ${f.content.length}`),
      skipped: plan.skipped?.filter((s) => s.group !== "shadcn").map((s) => `${s.from}: ${s.reason}`).slice(0, 40),
      meta: { packageName: plan.meta.packageName, title: plan.meta.title, keywords: plan.meta.keywords.length, kind: plan.meta.kind },
    },
    null,
    1,
  ),
);

rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const builder = path.join(site, "builder");

if (args.includes("--scan")) {
  const job = {
    format: "shadcn",
    files: plan.files.map((f) => ({ path: f.path, content: f.content, demoOnly: f.demoOnly })),
    demos: plan.demos.map((d) => ({ name: d.name, code: d.code })),
    styles: plan.styles?.content ?? "",
    allowed: ["upfork.dev", "fonts.googleapis.com", "fonts.gstatic.com"],
    declared: [],
  };
  const jobPath = path.join(work, "scan.json");
  writeFileSync(jobPath, JSON.stringify(job));
  const run = spawnSync(process.execPath, ["scan.mjs", jobPath], { cwd: builder, encoding: "utf8", maxBuffer: 1 << 26 });
  const answer = JSON.parse(run.stdout.trim().split("\n").at(-1) || "{}");
  console.log("scan", JSON.stringify({ ok: answer.ok, files: job.files.length, demos: job.demos.length, findings: answer.findings?.map((f) => `${f.level} ${f.code} ${f.file}:${f.line} ${f.message?.slice(0, 90)}`) }, null, 1));
}

// --prepare writes the build folder and its job.json without building: run builder/build.mjs on it yourself, since a
// build started from here with spawnSync once sat for 15 minutes after it had finished (lesson 72).
if (args.includes("--build") || args.includes("--prepare")) {
  // On the site the importer points the code at the hosted copies of the pictures, on another origin. Here the same:
  // public/ is served on :6702 with the same open CORS header the hosted copies have, and the paths point there.
  // In its own process: the build below blocks this one.
  const serve = `require("node:http").createServer((q, s) => { const f = require("node:path").join(${JSON.stringify(path.join(project, "public"))}, decodeURIComponent(new URL(q.url, "http://x").pathname)); try { const b = require("node:fs").readFileSync(f); s.writeHead(200, { "content-type": f.endsWith(".png") ? "image/png" : "image/webp", "access-control-allow-origin": "*" }); s.end(b); } catch { s.writeHead(404); s.end(); } }).listen(6702);`;
  const assets = (await import("node:child_process")).spawn(process.execPath, ["-e", serve], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 600));
  process.on("exit", () => assets.kill());
  const hosted = (text) => text.replace(/(["'`])\/(shoes|wall)\//g, "$1http://localhost:6702/$2/");
  for (const f of plan.files) {
    const to = path.join(work, "src", f.path);
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, hosted(f.content));
  }
  for (const d of plan.demos) d.code = hosted(d.code);
  mkdirSync(path.join(work, "demos"), { recursive: true });
  for (const d of plan.demos) writeFileSync(path.join(work, "demos", `${d.name}.tsx`), d.code);
  const job = {
    workDir: work,
    output: path.join(work, "preview.html"),
    title: "Floodlit",
    demos: plan.demos.map((d) => ({ name: d.name, layout: d.look?.look?.layout ?? "full-page", background: d.look?.look?.background ?? "plain" })),
    dependencies: ["@fontsource-variable/archivo"],
    shadcn: [],
    layout: "centered",
    font: "",
    styles: plan.styles?.content ?? "",
    stylesSource: plan.styles?.content ?? "",
    posters: { allow: ["http://localhost:6702", "https://fonts.googleapis.com", "https://fonts.gstatic.com"] },
  };
  const jobPath = path.join(work, "job.json");
  writeFileSync(jobPath, JSON.stringify(job, null, 1));
  if (args.includes("--prepare")) process.exit(0);
  const run = spawnSync(process.execPath, ["build.mjs", jobPath], {
    cwd: builder,
    encoding: "utf8",
    maxBuffer: 1 << 26,
    env: { ...process.env, PREVIEW_CACHE_DIR: path.join(path.dirname(work), "preview-cache") },
  });
  console.log("build", run.stdout.trim().split("\n").at(-1)?.slice(0, 1500), run.stderr.slice(0, 500));
}

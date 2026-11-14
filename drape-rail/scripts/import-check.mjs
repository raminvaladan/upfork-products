// What UpFork's importer does with this folder, for real: planImport from the site's own code, then the code scan
// and the preview builder on what it planned. Nothing is uploaded and nothing is listed.
//
//   node --experimental-strip-types scripts/import-check.mjs <work-dir> [--project=<folder>] [--scan] [--prepare]
//
// --project=<folder> checks another copy, such as the ZIP unpacked. --prepare writes the build folder and its
// job.json without building: run `node build.mjs <work-dir>/job.json` in irinlayer/builder yourself, with
// PREVIEW_CACHE_DIR outside the builder (a build started from a script with spawnSync once sat for 15 minutes
// after it had finished, Floodlit's lesson 72).
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const site = path.resolve(here, "../../irinlayer");
const args = process.argv.slice(2);
const project = path.resolve(args.find((a) => a.startsWith("--project="))?.slice(10) ?? here);
const work = path.resolve(args.find((a) => !a.startsWith("--")) ?? path.join(here, ".review", "import"));
const { planImport, needsText, ignoredDirectory } = await import(pathToFileURL(path.join(site, "frontend/src/lib/project-import.ts")).href);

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

// --save-json=<file>: the plan as the editor saves it (source-editor.tsx inputOf), for the site's own save check,
// RegistryCode.Analyze, which neither this planner, the scan nor the build runs (it refused a global rule in a demo
// stylesheet that all three passed)
const saveArg = args.find((a) => a.startsWith("--save-json="));
if (saveArg) {
  const types = { webp: "image/webp", avif: "image/avif", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", svg: "image/svg+xml", gif: "image/gif", woff2: "font/woff2", woff: "font/woff", mp4: "video/mp4", webm: "video/webm" };
  writeFileSync(saveArg.slice("--save-json=".length), JSON.stringify({
    files: plan.files.map((f) => ({ path: f.path, content: f.content, demoOnly: Boolean(f.demoOnly) })),
    demos: plan.demos.map((d) => ({ name: d.name, code: d.code, layout: d.look?.look?.layout ?? null, background: d.look?.look?.background ?? null, padding: d.look?.look?.padding ?? null })),
    styles: plan.styles?.content ?? "",
    assets: plan.assets.map((a) => ({ path: a.path, sha256: a.sha256, size: a.size, kind: a.kind, contentType: types[a.path.split(".").pop().toLowerCase()] ?? "application/octet-stream" })),
  }));
}
const total = plan.files.reduce((sum, f) => sum + f.content.length, 0);
const biggest = [...plan.files].sort((a, b) => b.content.length - a.content.length)[0];
console.log(JSON.stringify({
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
  notes: plan.files.flatMap((f) => f.notes).slice(0, 12),
  paths: plan.files.map((f) => `${f.demoOnly ? "demo-only " : ""}${f.path} ${f.content.length}`),
  // the working folders (stills, photo work, the build) are left out on purpose: they never ship in the ZIP
  skipped: plan.skipped?.filter((s) => s.group !== "shadcn" && !/^(\.review|photos-work|photos-source|\.next|node_modules)\//.test(s.from)).map((s) => `${s.from}: ${s.reason}`).slice(0, 60),
  assetPaths: plan.assets.map((a) => a.path ?? a.to ?? JSON.stringify(a).slice(0, 80)).slice(0, 8),
  meta: { packageName: plan.meta.packageName, title: plan.meta.title, keywords: plan.meta.keywords.length, kind: plan.meta.kind },
}, null, 1));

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
  console.log("scan", JSON.stringify({ ok: answer.ok, files: job.files.length, demos: job.demos.length, findings: answer.findings?.map((f) => `${f.level} ${f.code} ${f.file}:${f.line} ${f.message?.slice(0, 110)}`) }, null, 1));
}

if (args.includes("--prepare")) {
  // On the site the importer points the code at the hosted copies of the pictures, on another origin. Here the
  // same: public/ is served on :6902 (scripts/serve-public.mjs) with an open CORS header, and the paths point there.
  const hosted = (text) => text.replace(/(["'`(])\/hangline\//g, "$1http://localhost:6902/hangline/");
  for (const f of plan.files) {
    const to = path.join(work, "src", f.path);
    mkdirSync(path.dirname(to), { recursive: true });
    writeFileSync(to, hosted(f.content));
  }
  for (const d of plan.demos) d.code = hosted(d.code);
  mkdirSync(path.join(work, "demos"), { recursive: true });
  for (const d of plan.demos) writeFileSync(path.join(work, "demos", `${d.name}.tsx`), d.code);
  const pkg = JSON.parse(readFileSync(path.join(project, "package.json"), "utf8"));
  const job = {
    workDir: work,
    output: path.join(work, "preview.html"),
    title: "Hangline",
    demos: plan.demos.map((d) => ({ name: d.name, layout: d.look?.look?.layout ?? "full-page", background: d.look?.look?.background ?? "plain" })),
    dependencies: Object.keys(pkg.devDependencies ?? {}).filter((d) => d.startsWith("@fontsource")),
    shadcn: [],
    layout: "centered",
    font: "",
    styles: plan.styles?.content ?? "",
    stylesSource: plan.styles?.content ?? "",
    posters: { allow: ["http://localhost:6902", "https://fonts.googleapis.com", "https://fonts.gstatic.com"] },
  };
  writeFileSync(path.join(work, "job.json"), JSON.stringify(job, null, 1));
  console.log("prepared", path.join(work, "job.json"));
}

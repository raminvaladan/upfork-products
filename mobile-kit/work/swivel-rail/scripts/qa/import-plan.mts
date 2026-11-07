// UpFork's own import planner (irinlayer frontend/src/lib/mobile-import.ts, planMobileImport) as a
// dry run on the product folder, or on the folder a ZIP unpacks to: text files as text, pictures
// and fonts as assets with their sha256, as the site's form sends them. Prints the plan's title,
// URL name, categories, tags, demos in order, files, assets, packages, warnings and problems.
//
// node --experimental-strip-types import-plan.mts <folder> [slug]
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { planMobileImport } from '../../../../../../irinlayer/frontend/src/lib/mobile-import.ts';
import { needsText, type ImportEntry } from '../../../../../../irinlayer/frontend/src/lib/project-import.ts';

const [folder, slug = 'swivel-rail'] = process.argv.slice(2);
const top = folder.replace(/[\\/]+$/, '').split(/[\\/]/).pop() as string;
const entries: ImportEntry[] = [];
const walk = (d: string) => {
  for (const name of readdirSync(d)) {
    const full = join(d, name);
    if (statSync(full).isDirectory()) { walk(full); continue; }
    const path = `${top}/${relative(folder, full).replace(/\\/g, '/')}`;
    const buf = readFileSync(full);
    if (needsText(path)) entries.push({ path, size: buf.length, text: buf.toString('utf8') });
    else entries.push({ path, size: buf.length, text: null, blob: new Blob([buf]), sha256: createHash('sha256').update(buf).digest('hex') });
  }
};
walk(folder);
const plan = planMobileImport(entries, { slug });
const out = {
  entries: entries.length,
  title: plan.meta.title,
  slug: (plan.meta as { slug?: string }).slug,
  summary: plan.meta.summary?.slice(0, 80),
  categories: (plan.meta as { categories?: string[] }).categories,
  tags: (plan.meta as { tags?: string[] }).tags ?? (plan.meta as { tagList?: string[] }).tagList,
  metaKeys: Object.keys(plan.meta),
  demos: plan.demos.map((d) => (d as { name?: string; path?: string }).name ?? (d as { path?: string }).path),
  files: plan.files.length,
  filesWithNotes: plan.files.filter((f) => f.notes.length).map((f) => [f.path, f.notes]),
  assets: plan.assets.length,
  skipped: plan.skipped.map((s) => `${s.from} (${s.reason})`),
  packages: plan.packages?.map((p) => `${p.name} ${(p as { status?: string }).status ?? ''}`.trim()),
  warnings: plan.warnings,
  problems: plan.problems,
  descriptionStart: plan.meta.description?.slice(0, 60),
  assetPaths: process.env.ASSETS ? plan.assets.map((a) => (a as { path?: string; to?: string }).to ?? (a as { path?: string }).path) : undefined,
  skippedDetail: process.env.ASSETS ? plan.skipped : undefined,
};
console.log(JSON.stringify(out, null, 1));
if (plan.warnings.length || plan.problems?.length || plan.files.some((f) => f.notes.length)) process.exitCode = 1;

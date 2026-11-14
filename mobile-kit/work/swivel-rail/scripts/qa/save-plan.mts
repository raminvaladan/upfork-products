// What UpFork's form would send to the save (POST source) for a mobile product, from UpFork's own import planner
// (irinlayer frontend/src/lib/mobile-import.ts) run on a folder or an unpacked ZIP: the files with their content and
// demoOnly, the demos with their code, and the assets with the file each came from. The backend's save checks are
// then run on it by a test in irinlayer/backend/tests (see save-check.md beside this script).
//
// node --experimental-strip-types --no-warnings save-plan.mts <folder> <out.json>
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { planMobileImport } from '../../../../../../irinlayer/frontend/src/lib/mobile-import.ts';
import { needsText, type ImportEntry } from '../../../../../../irinlayer/frontend/src/lib/project-import.ts';

const [folder, out] = process.argv.slice(2);
const top = folder.replace(/[\\/]+$/, '').split(/[\\/]/).pop() as string;
const entries: ImportEntry[] = [];
const source = new Map<string, string>();
const walk = (d: string) => {
  for (const name of readdirSync(d)) {
    const full = join(d, name);
    if (statSync(full).isDirectory()) { walk(full); continue; }
    const path = `${top}/${relative(folder, full).replace(/\\/g, '/')}`;
    source.set(path, resolve(full));
    const buf = readFileSync(full);
    if (needsText(path)) entries.push({ path, size: buf.length, text: buf.toString('utf8') });
    else entries.push({ path, size: buf.length, text: null, blob: new Blob([buf]), sha256: createHash('sha256').update(buf).digest('hex') });
  }
};
walk(folder);
const plan = planMobileImport(entries, { slug: top });
const fromFile = (from: string) => source.get(from) ?? source.get(`${top}/${from}`) ?? null;
writeFileSync(out, JSON.stringify({
  title: plan.meta.title,
  slug: (plan.meta as { slug?: string }).slug,
  plannerProblems: plan.problems ?? [],
  plannerWarnings: plan.warnings,
  files: plan.files.map((f) => ({ path: f.path, content: f.content, demoOnly: f.demoOnly })),
  demos: plan.demos.map((d) => ({ name: d.name, code: d.code })),
  assets: plan.assets.map((a) => ({ path: a.path, sha256: a.sha256, size: a.size, file: fromFile(a.from) })),
}, null, 1));
console.log(`${plan.files.length} files, ${plan.demos.length} demos, ${plan.assets.length} assets -> ${out}`);

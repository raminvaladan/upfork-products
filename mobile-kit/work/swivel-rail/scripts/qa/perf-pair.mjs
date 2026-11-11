// Before and after, measured in turns on a busy machine: perf.mjs on two builds alternately, at
// each CPU rate, `rounds` times, at 390 × 844 @3x; then each move's median p95, p50 and worst, and
// the frames over 33 ms, side by side. The load from other work is sampled before each run.
//
// node perf-pair.mjs <before url> <after url> <out dir> [--rounds 2] [--cpus 1,4]
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [before, after, dir, ...rest] = process.argv.slice(2);
const rounds = rest.includes('--rounds') ? +rest[rest.indexOf('--rounds') + 1] : 2;
const cpus = (rest.includes('--cpus') ? rest[rest.indexOf('--cpus') + 1] : '1,4').split(',').map(Number);
mkdirSync(dir, { recursive: true });
const here = new URL('.', import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1');
const load = () => {
  try {
    return +execFileSync('powershell', ['-NoProfile', '-Command', '(Get-CimInstance Win32_Processor | Measure-Object -Property LoadPercentage -Average).Average']).toString().trim();
  } catch { return null; }
};
const runs = [];
for (let r = 0; r < rounds; r++) {
  for (const cpu of cpus) {
    for (const [which, url] of [['before', before], ['after', after]]) {
      const out = join(dir, `${which}-cpu${cpu}-r${r}.json`);
      const busy = load();
      execFileSync('node', [join(here, 'perf.mjs'), url, out, '--cpu', String(cpu), '--dpr', '3'], { stdio: 'ignore', timeout: 600000 });
      const d = JSON.parse(readFileSync(out, 'utf8'));
      runs.push({ which, cpu, round: r, busy, rows: d.rows });
      console.log(`${which} cpu ${cpu} round ${r} (machine ${busy}% busy): drag p95 ${d.rows[0].p95}`);
    }
  }
}
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const table = [];
for (const cpu of cpus) {
  const names = runs[0].rows.map((r) => r.name);
  for (const name of names) {
    const row = { cpu, move: name };
    for (const which of ['before', 'after']) {
      const mine = runs.filter((x) => x.which === which && x.cpu === cpu).map((x) => x.rows.find((r) => r.name === name)).filter(Boolean);
      row[`${which}_p50`] = median(mine.map((m) => m.p50));
      row[`${which}_p95`] = median(mine.map((m) => m.p95));
      row[`${which}_worst`] = median(mine.map((m) => m.worst));
      row[`${which}_over33`] = median(mine.map((m) => m.over33 ?? null).filter((v) => v !== null)) ?? null;
    }
    table.push(row);
  }
}
writeFileSync(join(dir, 'pair.json'), JSON.stringify({ runs: runs.map(({ which, cpu, round, busy }) => ({ which, cpu, round, busy })), table }, null, 1));
for (const t of table) console.log(`cpu ${t.cpu} ${t.move.padEnd(30)} p95 ${t.before_p95} -> ${t.after_p95}   p50 ${t.before_p50} -> ${t.after_p50}   worst ${t.before_worst} -> ${t.after_worst}`);

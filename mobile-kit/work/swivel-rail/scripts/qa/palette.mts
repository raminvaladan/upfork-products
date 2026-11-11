// Every text and control pair of the three looks, light and dark, with its WCAG contrast:
// 4.5:1 for text, 3:1 for large text and the parts of a control. A row under its line fails.
//
// node --experimental-strip-types palette.mts
import { LOOKS } from '../../../../products/swivel-rail/lib/looks.ts';

const lin = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const rgb = (c: string, under?: string): number[] => {
  const m = /rgba?\(([^)]+)\)/.exec(c);
  if (m) {
    const [r, g, b, a = 1] = m[1].split(',').map(Number);
    const base = under ? rgb(under) : [255, 255, 255];
    return [r, g, b].map((v, i) => v * a + base[i] * (1 - a));
  }
  const h = c.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const lum = (c: number[]) => 0.2126 * lin(c[0] / 255) + 0.7152 * lin(c[1] / 255) + 0.0722 * lin(c[2] / 255);
const ratio = (a: number[], b: number[]) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const pairs: [string, string, string, number][] = [
  ['ink on wall', 'ink', 'surface', 4.5],
  ['ink on the pool of light', 'ink', 'pool', 4.5],
  ['muted text on wall', 'muted', 'surface', 4.5],
  ['muted text on the pool', 'muted', 'pool', 4.5],
  ['ink on a sheet', 'ink', 'card', 4.5],
  ['muted text on a sheet', 'muted', 'card', 4.5],
  ['button label on the accent', 'onAccent', 'accent', 4.5],
  ['accent button against the wall', 'accent', 'surface', 3],
  ['accent button against a sheet', 'accent', 'card', 3],
  ['price on a tag', 'tagInk', 'tag', 4.5],
  ['tag against the wall', 'tag', 'surface', 1],
];
let fails = 0;
for (const [key, look] of Object.entries(LOOKS)) {
  for (const scheme of ['light', 'dark'] as const) {
    const c = look.colours[scheme] as Record<string, string>;
    const rows = pairs.map(([what, fg, bg, need]) => {
      const r = ratio(rgb(c[fg], c[bg]), rgb(c[bg]));
      if (r < need) fails++;
      return `  ${what.padEnd(32)} ${r.toFixed(2).padStart(6)}:1  (needs ${need})${r < need ? '  FAIL' : ''}`;
    });
    console.log(`${key} ${look.name}, ${scheme}\n${rows.join('\n')}`);
  }
}
console.log(fails ? `${fails} pairs under their line` : 'Every pair passes.');
process.exitCode = fails ? 1 : 0;

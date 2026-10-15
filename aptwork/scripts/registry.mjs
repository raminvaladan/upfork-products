#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists for Aptwork ("Code & live preview"), laid out the way its importer reads a
 * dropped project. The app stays as it is; this is the same landing page, made to install into any shadcn/ui project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/aptwork/…, registry/lib/aptwork/…  the code, under folders of its own so nothing meets a buyer's
 *   files (components/ui/Button.tsx would meet shadcn's button.tsx on Windows and macOS).
 * - registry/components/aptwork/layout/AptworkShell.tsx  what app/layout.tsx and the page base gave the page: its two
 *   fonts, the dark background and the text colour.
 * - registry/app/page.tsx  the landing page inside the shell (a landing page product installs it as the home page).
 * - registry/app/globals.css  the Styles: app/globals.css with lenis.css in it, the base only inside the shell, and the
 *   theme names a buyer's Tailwind already has (font-sans, font-mono, text-xs/sm/lg/xl, rose-500) given names of their
 *   own, so they keep Aptwork's values without changing the buyer's site.
 * - registry/demos/default.tsx  the live preview: the whole page.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "registry");
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").split("\r\n").join("\n");
function write(file, text) {
  fs.mkdirSync(path.dirname(path.join(OUT, file)), { recursive: true });
  fs.writeFileSync(path.join(OUT, file), text);
}
function swap(text, from, to, where) {
  if (!(typeof from === "string" ? text.includes(from) : from.test(text))) throw new Error(`${where}: "${String(from).slice(0, 60)}" isn't where the script expects it`);
  return text.replace(from, to);
}

const SPECIFIERS = /(\bfrom\s+|\bimport\s*\(\s*|^import\s+)(["'])([^"']+)\2/gm;
function resolve(spec, from) {
  let base;
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith(".")) base = path.posix.join(path.posix.dirname(from), spec);
  else return null;
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`])
    if (fs.existsSync(path.join(ROOT, c)) && fs.statSync(path.join(ROOT, c)).isFile()) return c;
  throw new Error(`${from}: "${spec}" doesn't resolve`);
}
function target(file) {
  if (file === "app/page.tsx") return file;
  if (file.startsWith("components/")) return `components/aptwork/${file.slice("components/".length)}`;
  if (file.startsWith("lib/")) return `lib/aptwork/${file.slice("lib/".length)}`;
  if (file.startsWith("data/")) return `lib/aptwork/data/${file.slice("data/".length)}`;
  throw new Error(`${file}: no place for it in registry/`);
}

// Theme names a buyer's Tailwind already has, and Aptwork's own names for them.
const RENAMED_CLASS = [
  [/(?<=^|[\s"'`:!])((?:[\w-]+:)*)font-mono(?=$|[\s"'`])/gm, "$1font-code"],
  [/(?<=^|[\s"'`:!])((?:[\w-]+:)*)font-sans(?=$|[\s"'`])/gm, "$1font-body"],
  [/(?<=^|[\s"'`:!])((?:[\w-]+:)*)text-(xs|sm|lg|xl)(?=$|[\s"'`/])/gm, "$1text-ap-$2"],
  [/(?<=^|[\s"'`:!-])((?:[\w-]+:)*(?:bg|text|border|ring|from|via|to|fill|stroke|outline|shadow|decoration|divide)-)rose-500(?=$|[\s"'`/])/gm, "$1ap-rose-500"],
  [/var\(--font-sans\)/g, "var(--font-body)"],
  [/var\(--font-mono\)/g, "var(--font-code)"],
  [/var\(--color-rose-500\)/g, "var(--color-ap-rose-500)"],
  [/var\(--text-(xs|sm|lg|xl)\)/g, "var(--text-ap-$1)"],
];
const renameClasses = (text) => RENAMED_CLASS.reduce((t, [re, to]) => t.replace(re, to), text);

function convert(file) {
  const here = target(file);
  const text = read(file).replace(SPECIFIERS, (whole, lead, quote, spec) => {
    const to = resolve(spec, file);
    if (!to) return whole;
    const dest = target(to).replace(/\.tsx?$/, "");
    if (!spec.startsWith(".")) return `${lead}${quote}@/${dest}${quote}`;
    let relative = path.posix.relative(path.posix.dirname(here), dest);
    if (!relative.startsWith(".")) relative = `./${relative}`;
    return `${lead}${quote}${relative}${quote}`;
  });
  return renameClasses(text);
}

const sources = new Set();
const pending = ["app/page.tsx"];
while (pending.length) {
  const file = pending.pop();
  if (sources.has(file)) continue;
  sources.add(file);
  for (const m of read(file).matchAll(SPECIFIERS)) {
    const to = resolve(m[3], file);
    if (to) pending.push(to);
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
for (const file of sources) {
  if (file === "app/page.tsx") {
    let page = convert(file);
    page = swap(page, "export default function Home() {", "function HomeContent() {", "app/page.tsx");
    page = page.replace(/^(import [^\n]+\n)(?!import )/m, `$1import { AptworkShell } from "@/components/aptwork/layout/AptworkShell";\n`);
    page += `\n/** The landing page inside Aptwork's shell: its fonts, the dark background and the text colour. */\nexport default function Home() {\n  return (\n    <AptworkShell>\n      <HomeContent />\n    </AptworkShell>\n  );\n}\n`;
    write(file, page);
  } else write(target(file), convert(file));
}

write(
  "components/aptwork/layout/AptworkShell.tsx",
  `import { Geist_Mono, Host_Grotesk } from "next/font/google";

const hostGrotesk = Host_Grotesk({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
  variable: "--font-host-grotesk",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
  variable: "--font-geist-mono",
});

/**
 * What the template's app/layout.tsx and page base give the landing page: Host Grotesk and Geist Mono, the dark ink
 * background and the soft white text. The page renders inside it, so it looks the same whatever your layout does.
 */
export function AptworkShell({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={\`ap-root min-h-dvh overflow-x-clip bg-ink font-body font-normal text-fg-soft antialiased [text-rendering:optimizeLegibility] \${hostGrotesk.variable} \${geistMono.variable} \${className}\`}
    >
      {children}
    </div>
  );
}
`,
);

// Styles
let css = read("app/globals.css");
const lenis = fs.readFileSync(path.join(ROOT, "node_modules", "lenis", "dist", "lenis.css"), "utf8").split("\r\n").join("\n").trim();
css = swap(css, `@import "lenis/dist/lenis.css";\n`, `\n/* lenis/dist/lenis.css: the smooth scroll's own rules */\n${lenis}\n`, "globals.css");
css = swap(css, "  --font-sans: ", "  --font-body: ", "globals.css");
css = swap(css, "  --font-mono: ", "  --font-code: ", "globals.css");
css = swap(css, "  --color-rose-500: ", "  --color-ap-rose-500: ", "globals.css");
css = css.replace(/^  --text-(xs|sm|lg|xl)(--line-height)?: /gm, "  --text-ap-$1$2: ");
css = css.replace(/var\(--font-sans\)/g, "var(--font-body)").replace(/var\(--font-mono\)/g, "var(--font-code)").replace(/var\(--color-rose-500\)/g, "var(--color-ap-rose-500)").replace(/var\(--text-(xs|sm|lg|xl)\)/g, "var(--text-ap-$1)");
// the page base: html and body are AptworkShell's classes now; the rest only inside it
css = swap(css, /\nhtml \{\n[^}]*\}\nbody \{\n[^}]*\}\n/, "\n", "globals.css");
css = swap(css, "\n::selection {", "\n.ap-root ::selection {", "globals.css");
css = swap(css, "\na { color: inherit;", "\n.ap-root a { color: inherit;", "globals.css");
css = swap(css, "\n:focus-visible {", "\n.ap-root :focus-visible {", "globals.css");
css = renameClasses(css);
if (/--font-(sans|mono)\b|--text-(xs|sm|lg|xl)\b|--color-rose-500/.test(css)) throw new Error("globals.css: a name a buyer's Tailwind has was left");
write("app/globals.css", css);

write(
  "demos/default.tsx",
  `// @upfork layout=full-page background=plain
import Home from "@/app/page";

// The whole landing page, as the template's home page shows it.
export default function AptworkDemo() {
  return <Home />;
}
`,
);

let count = 0;
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : count++));
walk(OUT);
console.log(`  registry/: ${count - 2} files, 1 demo, app/globals.css (Styles)`);

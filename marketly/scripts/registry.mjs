#!/usr/bin/env node
/**
 * Writes registry/: what UpFork lists for Marketly ("Code & live preview"), laid out the way its importer reads a
 * dropped project. The app in app/ stays as it is; this is the same template, made to install into any shadcn/ui
 * project.
 *
 *   node scripts/registry.mjs        (or: pnpm registry)
 *
 * - registry/components/marketly/…  every component the pages use, under a folder of its own so nothing meets a
 *   buyer's files (components/ui/Card.tsx would meet shadcn's card.tsx on Windows and macOS). The shadcn/ui parts
 *   Marketly uses (accordion, button, dialog, popover, sheet, switch) come along as its own files: they're the Base UI
 *   ones, and a buyer's project may have the Radix ones.
 * - registry/components/marketly/routes/…  each page's content, as the app has it, and layout/MarketlyShell.tsx, what
 *   app/layout.tsx gives the pages in the app (the theme, the header, the footer, the type and colours).
 * - registry/lib/marketly/…  the data layer (api.ts), its mock data (data/, the JSON as modules), the hooks and formats.
 * - registry/app/<route>/page.tsx  the pages, each its route's content inside the shell; app/page.tsx is the landing
 *   page, which a landing page product installs as the home page.
 * - registry/app/globals.css  the Styles: styles/globals.css with themes.css in it, the dark theme on the `dark` class
 *   (as every shadcn site has it), shadcn's own roles left to the buyer, and the page base only inside the shell.
 * - registry/demos/…  the live preview's demos: the whole template with its links working inside the preview, opened
 *   at a different page each (components/marketly/demo/PreviewSite.tsx, which only the demos use).
 *
 * Classes that use shadcn's roles (bg-popover, text-muted-foreground…) become the Marketly tokens themes.css set those
 * roles to, and Tailwind's own text sizes (text-sm…), which Marketly's theme switches off, are dropped: Marketly looks
 * the same in a project with another theme. The pictures stay in public/ (the code names their paths, which is how
 * UpFork finds and hosts them); public/flags/ is written here, the round flags the data uses, in place of flag-icons'
 * stylesheet.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "registry");

/** A file's text, with Unix line ends whatever the checkout uses. */
const read = (file) => fs.readFileSync(path.join(ROOT, file), "utf8").split("\r\n").join("\n");
function write(file, text) {
  const abs = path.join(OUT, file);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, text);
}
/** `text` with `from` replaced, which must be there. */
function swap(text, from, to, where) {
  if (!text.includes(from)) throw new Error(`${where}: "${from.slice(0, 60)}" isn't where the script expects it`);
  return text.replace(from, to);
}

// ── What goes in ─────────────────────────────────────────────────────────────────────────────────────────────

/** The app's pages: the routes/ module each one's content becomes, and the route it's installed at (null: none). */
const PAGES = [
  { from: "app/page.tsx", name: "home", route: "" },
  { from: "app/markets/page.tsx", name: "markets", route: "markets" },
  { from: "app/ideas/page.tsx", name: "ideas", route: "ideas" },
  { from: "app/brokers/page.tsx", name: "brokers", route: "brokers" },
  { from: "app/features/page.tsx", name: "features", route: "features" },
  { from: "app/news/page.tsx", name: "news", route: "news" },
  { from: "app/pricing/page.tsx", name: "pricing", route: "pricing" },
  { from: "app/(auth)/signin/page.tsx", name: "signin", route: "signin" },
  // app/not-found.tsx stays the buyer's: its content is there to render from it
  { from: "app/not-found.tsx", name: "not-found", route: null },
];
/** What app/layout.tsx renders round every page, which MarketlyShell takes over. */
const SHELL = ["components/layout/Header.tsx", "components/layout/Footer.tsx", "components/layout/ThemeProvider.tsx"];
/** shadcn's cn(): every shadcn project has @/lib/utils (Marketly's two are the same `cn` package). */
const SHARED = new Set(["lib/cn.ts", "lib/utils.ts"]);

const SPECIFIERS = /(\bfrom\s+|\bimport\s*\(\s*|^import\s+)(["'])([^"']+)\2/gm;

/** The source file a module specifier points at (from `from`), or null for a package. */
function resolve(spec, from) {
  let base;
  if (spec.startsWith("@/")) base = spec.slice(2);
  else if (spec.startsWith(".")) base = path.posix.join(path.posix.dirname(from), spec);
  else return null;
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, `${base}/index.ts`, `${base}/index.tsx`]) {
    const abs = path.join(ROOT, candidate);
    if (fs.existsSync(abs) && fs.statSync(abs).isFile()) {
      if (/\.css$/.test(candidate)) throw new Error(`${from}: imports ${candidate}; stylesheets go in the Styles`);
      return candidate;
    }
  }
  throw new Error(`${from}: "${spec}" doesn't resolve`);
}

/** Where a source file goes in registry/. */
function target(file) {
  if (SHARED.has(file)) return "lib/utils.ts";
  const page = PAGES.find((p) => p.from === file);
  if (page) return `components/marketly/routes/${page.name}.tsx`;
  if (file.startsWith("components/")) return `components/marketly/${file.slice("components/".length)}`;
  if (file.startsWith("lib/")) return `lib/marketly/${file.slice("lib/".length)}`;
  if (file.endsWith(".json")) return MOCK;
  if (file.startsWith("data/")) return `lib/marketly/data/${file.slice("data/".length)}`;
  throw new Error(`${file}: the script has no place for it in registry/`);
}
const moduleOf = (file) => file.replace(/\.(tsx?|json)$/, "");
/** The mock data (data/*.json) as one module: twelve files fewer, under the importer's 100. */
const MOCK = "lib/marketly/data/mock.ts";
/** "data/markets/us-stocks.json" → "usStocks", what mock.ts exports it as. */
const mockName = (file) => path.posix.basename(file, ".json").replace(/-(\w)/g, (whole, letter) => letter.toUpperCase());

// Every file the pages and the shell reach, following their imports.
const sources = new Set();
const pending = [...PAGES.map((p) => p.from), ...SHELL];
while (pending.length) {
  const file = pending.pop();
  if (sources.has(file)) continue;
  sources.add(file);
  if (file.endsWith(".json")) continue;
  for (const match of read(file).matchAll(SPECIFIERS)) {
    const to = resolve(match[3], file);
    if (to) pending.push(to);
  }
}

// ── Class names ──────────────────────────────────────────────────────────────────────────────────────────────

/** shadcn's roles, and the Marketly token themes.css sets each to (in both themes). */
const ROLES = {
  background: "page",
  foreground: "fg-primary",
  card: "elevated",
  "card-foreground": "fg-primary",
  popover: "elevated",
  "popover-foreground": "fg-primary",
  primary: "link",
  "primary-foreground": "white",
  secondary: "chip",
  "secondary-foreground": "fg-primary",
  muted: "chip",
  "muted-foreground": "fg-secondary",
  accent: "chip",
  "accent-foreground": "fg-primary",
  destructive: "down",
  border: "border-subtle",
  input: "field-line",
  ring: "link",
};
const VARIABLES = {
  "--background": "--bg-page",
  "--foreground": "--fg-primary",
  "--card": "--bg-elevated",
  "--card-foreground": "--fg-primary",
  "--popover": "--bg-elevated",
  "--popover-foreground": "--fg-primary",
  "--primary": "--link",
  "--primary-foreground": "--color-white",
  "--secondary": "--chip-bg",
  "--secondary-foreground": "--fg-primary",
  "--muted": "--chip-bg",
  "--muted-foreground": "--fg-secondary",
  "--accent": "--chip-bg",
  "--accent-foreground": "--fg-primary",
  "--destructive": "--color-ripe-red-500",
  "--border": "--border-subtle",
  "--input": "--field-line",
  "--ring": "--link",
};
const longestFirst = (names) => names.sort((a, b) => b.length - a.length).join("|");
const ROLE_CLASS = new RegExp(
  `(?<=^|[\\s"'\`:!(])(bg|text|border(?:-[xytblrse])?|ring-offset|ring|inset-ring|outline|fill|stroke|from|via|to|divide|placeholder|caret|accent|decoration|shadow)-(${longestFirst(Object.keys(ROLES))})(?=$|[\\s"'\`/)\\]])`,
  "gm",
);
const ROLE_VARIABLE = new RegExp(`var\\((${longestFirst(Object.keys(VARIABLES))})\\)`, "g");
/** Marketly's 4px corner, which a buyer's project would read as Tailwind's own rounded-xs (2px): a name of its own. */
const BADGE_RADIUS = /(?<=^|[\s"'`:!])(rounded(?:-(?:t|r|b|l|s|e|tl|tr|br|bl|ss|se|es|ee))?)-xs(?=$|[\s"'`])/gm;
/** Tailwind's own text sizes, which Marketly's theme switches off (--text-*: initial): in Marketly they do nothing. */
const DEFAULT_SIZE = /(^|[\s"'`])(?:[^\s"'`]*:)?text-(?:xs|sm|base|lg|xl|[2-9]xl)(?:\/[\w.[\]-]+)?(?=$|[\s"'`])/gm;

function ownTokens(text, where) {
  const out = text
    .replace(ROLE_CLASS, (whole, prefix, role) => `${prefix}-${ROLES[role]}`)
    .replace(ROLE_VARIABLE, (whole, name) => `var(${VARIABLES[name]})`)
    .replace(BADGE_RADIUS, "$1-badge")
    .split("\n")
    .map((line) => {
      const dropped = line.replace(DEFAULT_SIZE, (whole, lead) => (/\s/.test(lead) ? "" : lead));
      // only the class strings a size left: no space at their ends
      return dropped === line ? line : dropped.replace(/(["'`]) +(?=\S)/g, "$1").replace(/(\S) +(["'`])(?=[,)\s]|$)/g, "$1$2");
    })
    .join("\n");
  if (ROLE_CLASS.test(out) || ROLE_VARIABLE.test(out)) throw new Error(`${where}: a shadcn role was left`);
  return out;
}

// ── Code ─────────────────────────────────────────────────────────────────────────────────────────────────────

/** A source file as it goes in: its imports pointing at the files' new places, its classes on Marketly's tokens. */
function convert(file) {
  const here = target(file);
  // the JSON's default imports become one import from mock.ts
  const mock = [];
  const source = read(file)
    // the shadcn/ui parts import the `cn` package itself: every shadcn project has it as @/lib/utils
    .replace(/^import \{ cn \} from "cn"$/m, 'import { cn } from "@/lib/utils"')
    .replace(/^import (\w+) from "([^"]+\.json)";\n/gm, (whole, local, spec) => {
    const to = resolve(spec, file);
    if (!to) return whole;
    const name = mockName(to);
    mock.push(name === local ? name : `${name} as ${local}`);
    return mock.length === 1 ? "@@mock\n" : "";
  });
  const text = source.replace(SPECIFIERS, (whole, lead, quote, spec) => {
    const to = resolve(spec, file);
    if (!to) return whole;
    const dest = moduleOf(target(to));
    if (!spec.startsWith(".")) return `${lead}${quote}@/${dest}${quote}`;
    let relative = path.posix.relative(path.posix.dirname(here), dest);
    if (!relative.startsWith(".")) relative = `./${relative}`;
    return `${lead}${quote}${relative}${quote}`;
  });
  return ownTokens(text.replace("@@mock", `import { ${mock.join(", ")} } from "@/${moduleOf(MOCK)}";`), file);
}

/** Changes a few files need beyond convert(). */
const EDITS = {
  // Portalled into <body>, outside the shell: they carry Marketly's face themselves.
  "components/ui/dialog.tsx": (t) => swap(t, `data-slot="dialog-content"\n        className={cn(\n          "`, `data-slot="dialog-content"\n        className={cn(\n          "font-body `, "dialog.tsx"),
  "components/ui/sheet.tsx": (t) => swap(t, `data-slot="sheet-content"\n        data-side={side}\n        className={cn(\n          "`, `data-slot="sheet-content"\n        data-side={side}\n        className={cn(\n          "font-body `, "sheet.tsx"),
  "components/ui/popover.tsx": (t) => swap(t, `data-slot="popover-content"\n          className={cn(\n            "`, `data-slot="popover-content"\n          className={cn(\n            "font-body `, "popover.tsx"),
  "lib/api.ts": (t) => swap(t, "returns the typed mock JSON from\n * `/data`;", "returns the typed mock data from\n * lib/marketly/data/mock.ts;", "api.ts"),
  "components/layout/MegaMenu.tsx": (t) => swap(t, `className="fixed z-[1000] min-w-[268px] `, `className="fixed z-[1000] min-w-[268px] font-body `, "MegaMenu.tsx"),
};

/** Files written whole: what changes is how they work, not where they are. */
const REPLACED = {
  "components/layout/ThemeProvider.tsx": {
    exports: ["ThemeProvider", "useTheme", "themeScript", "Theme"],
    text: `"use client";

import { createContext, useCallback, useContext, useSyncExternalStore } from "react";

export type Theme = "light" | "dark";
/** Where the choice is kept: next-themes' key, so a site that uses next-themes keeps one choice. */
const STORAGE_KEY = "theme";

/**
 * For a site where nothing else sets the theme before the page paints: inline it in <head> (app/layout.tsx) and a
 * visitor who chose dark never sees a white flash. Sites with next-themes don't need it.
 */
export const themeScript = \`(function(){try{if(localStorage.getItem("\${STORAGE_KEY}")==="dark"){var h=document.documentElement;h.classList.add("dark");h.style.colorScheme="dark"}}catch(e){}})();\`;

/*
 * The truth is the \`dark\` class on <html>, as on every shadcn/ui site: whoever sets it (next-themes, your own toggle,
 * the switch in Marketly's menus), Marketly follows.
 */
function subscribe(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => observer.disconnect();
}
function getTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}
function getServerTheme(): Theme {
  return "light";
}
function applyTheme(next: Theme) {
  const html = document.documentElement;
  html.classList.toggle("dark", next === "dark");
  html.style.colorScheme = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* private mode: the choice lasts for the page only */
  }
}

const ThemeContext = createContext<{ theme: Theme; setTheme: (theme: Theme) => void }>({ theme: "light", setTheme: () => {} });

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const theme = useSyncExternalStore(subscribe, getTheme, getServerTheme);
  const setTheme = useCallback((next: Theme) => applyTheme(next), []);
  return <ThemeContext.Provider value={{ theme, setTheme }}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  return useContext(ThemeContext);
}
`,
  },
  "components/ui/Flag.tsx": {
    exports: ["Flag", "FlagPair"],
    text: `import { cn } from "@/lib/utils";

/**
 * Where a country's round flag is: the square SVGs in public/flags/ (from flag-icons, MIT), named by ISO 3166-1
 * alpha-2 code in lowercase ("eu" for the euro). Add a country by adding its file.
 */
const flagSrc = (country: string) => \`/flags/\${country.toLowerCase()}.svg\`;

/** A round country flag. */
export function Flag({ country, size = 36, className, title }: { country: string; size?: number; className?: string; title?: string }) {
  return (
    <span
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      className={cn("relative inline-block shrink-0 rounded-full bg-cover bg-center", className)}
      style={{ width: size, height: size, lineHeight: \`\${size}px\`, backgroundImage: \`url("\${flagSrc(country)}")\` }}
    >
      {/* a line of text, so the flag sits on the baseline the way a letter does */}
      {"\\u00a0"}
    </span>
  );
}

/** Two flags, the second overlapping the first by a third: a currency pair. */
export function FlagPair({ countries, size = 36, className }: { countries: [string, string]; size?: number; className?: string }) {
  const small = Math.round(size * 0.68);
  return (
    <span className={cn("relative inline-block shrink-0", className)} style={{ width: size, height: size }} aria-hidden>
      <Flag country={countries[0]} size={small} className="absolute top-0 start-0" />
      <Flag country={countries[1]} size={small} className="absolute bottom-0 end-0 ring-2 ring-elevated" />
    </span>
  );
}
`,
  },
};

/** A page's content as a routes/ module: its default export a named one, its metadata left to the page file. */
function routeModule(page) {
  let text = convert(page.from);
  const metadata = /^export const metadata: Metadata = [^\n]+;\n/m.exec(text)?.[0] ?? null;
  if (metadata) text = text.replace(metadata, "").replace(/^import type \{ Metadata \} from "next";\n/m, "");
  const fn = /^export default (async )?function (\w+)\(\)/m.exec(text);
  if (!fn) throw new Error(`${page.from}: no "export default function X()" to make the route's component`);
  text = text.replace(fn[0], `export ${fn[1] ?? ""}function ${fn[2]}()`).replace(/\n{3,}/g, "\n\n");
  return { text, component: fn[2], metadata };
}

function pageFile(page, route) {
  return [
    ...(route.metadata ? ['import type { Metadata } from "next";'] : []),
    'import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";',
    `import { ${route.component} } from "@/components/marketly/routes/${page.name}";`,
    'import { getSearchData } from "@/lib/marketly/api";',
    "",
    ...(route.metadata ? [route.metadata.trim(), ""] : []),
    "export default async function Page() {",
    "  return (",
    "    <MarketlyShell searchData={await getSearchData()}>",
    `      <${route.component} />`,
    "    </MarketlyShell>",
    "  );",
    "}",
    "",
  ].join("\n");
}

const SHELL_FILE = `import { Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "./Footer";
import { Header } from "./Header";
import type { SearchData } from "./SearchDialog";
import { ThemeProvider } from "./ThemeProvider";

/** Marketly's display face (headlines, prices): the pages load it themselves, so they bring it into any layout. */
const display = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

/**
 * What the template's app/layout.tsx gives every Marketly page: the light and dark themes, the sticky header (its search
 * fed with \`searchData\`, from getSearchData() in lib/marketly/api.ts), the footer, and Marketly's type and colours
 * (the Styles). Every page in app/ renders inside it, so the pages look the same whatever your own layout does.
 */
export function MarketlyShell({ searchData, children, className = "" }: { searchData: SearchData; children: React.ReactNode; className?: string }) {
  return (
    <ThemeProvider>
      <div
        className={\`mk-root flex min-h-svh flex-col bg-page font-body text-body text-fg-primary antialiased [text-rendering:optimizeLegibility] \${display.variable} \${className}\`}
      >
        <Header searchData={searchData} />
        <main className="flex-1">{children}</main>
        <Footer />
      </div>
    </ThemeProvider>
  );
}
`;

// ── Styles ───────────────────────────────────────────────────────────────────────────────────────────────────

function stylesFile() {
  let themes = read("styles/themes.css");
  themes = swap(
    themes,
    `/*
 * Semantic aliases: what each role looks like in the light theme, and how the dark theme ([data-theme="dark"] on
 * <html>) overrides it.`,
    `/*
 * Semantic aliases: what each role looks like in the light theme, and how the dark theme (the \`dark\` class on <html>)
 * overrides it.`,
    "themes.css",
  );
  themes = themes.replaceAll('[data-theme="dark"]', ".dark").replaceAll("  --input: ", "  --field-line: ");
  // shadcn's roles stay the buyer's (Marketly's classes no longer use them); the form fields' border stays Marketly's.
  const roles = /\n  \/\* shadcn\/ui's roles, on the same tokens \*\/\n([\s\S]*?  --radius: [^\n]+\n)/.exec(themes);
  if (!roles) throw new Error("themes.css: shadcn's roles aren't where the script expects them");
  const field = roles[1].split("\n").filter((line) => line.startsWith("  --field-line: "));
  if (field.length !== 1) throw new Error("themes.css: no --input among shadcn's roles");
  themes = themes.replace(roles[0], `\n  /* Form fields' borders */\n${field[0]}\n`);

  let css = read("styles/globals.css");
  css = swap(css, `@import "./themes.css";\n`, "", "globals.css");
  css = swap(css, `/* Country flags (round, see components/ui/Flag.tsx), kept below the utilities layer so classes can position them. */\n@import "flag-icons/css/flag-icons.min.css" layer(base);\n`, "", "globals.css");
  css = swap(css, `/* Dark theme follows \`data-theme\` on <html> (persisted by ThemeProvider), not the system setting. */\n@custom-variant dark (&:where([data-theme="dark"], [data-theme="dark"] *));\n\n`, "", "globals.css");
  css = swap(css, "  --color-*: initial;\n\n", "", "globals.css");
  css = swap(css, "  --text-*: initial;\n", "", "globals.css");
  css = swap(css, "  --radius-xs: 4px;\n", "  --radius-badge: 4px;\n", "globals.css");
  css = swap(css, "  --font-sans: var(--font-body);\n  --font-heading: var(--font-display);\n", "", "globals.css");
  css = swap(css, "the values live in themes.css and switch with data-theme */", "the values are below and switch with the dark class */", "globals.css");
  const mapped = /\n  \/\* shadcn\/ui's names, mapped onto the same tokens so its components match the rest \*\/\n[\s\S]*?  --radius-4xl: [^\n]+\n/.exec(css);
  if (!mapped) throw new Error("globals.css: shadcn's names in @theme inline aren't where the script expects them");
  css = css.replace(mapped[0], "  --color-field-line: var(--field-line);\n");
  const base = /\/\* ---- Base -+ \*\/\n@layer base \{[\s\S]*?\n\}\n\n(?=\/\* ---- Utilities)/.exec(css);
  if (!base) throw new Error("globals.css: the base layer isn't where the script expects it");
  css = css.replace(
    base[0],
    `/* ---- Base: inside Marketly's pages only (MarketlyShell's .mk-root); the rest of your site keeps its own --------- */
@layer base {
  .mk-root,
  .mk-root * {
    border-color: var(--border-subtle);
  }
  .mk-root :focus-visible {
    outline: 2px solid var(--link);
    outline-offset: 2px;
  }
  @media (prefers-reduced-motion: reduce) {
    .mk-root *,
    .mk-root *::before,
    .mk-root *::after {
      animation-duration: 0.01ms !important;
      animation-iteration-count: 1 !important;
      transition-duration: 0.01ms !important;
    }
  }
}

/* While a page that starts dark is open (DarkTop), the area above it when the browser overscrolls is black too. */
html[data-dark-top] {
  background: var(--bg-page-dark-hero);
}

`,
  );
  css = css.replaceAll('[data-theme="dark"]', ".dark");
  // the semantic aliases right after the palette and the theme, where the import was
  css = swap(css, "\n@theme {", `\n${themes.trimEnd()}\n\n@theme {`, "globals.css");
  if (/data-theme|--input\b|var\(--radius\)/.test(css)) throw new Error("globals.css: something of the old theme was left");
  return css;
}

// ── The live preview ─────────────────────────────────────────────────────────────────────────────────────────

function previewSite(routes) {
  const imports = routes.map((r) => `import { ${r.component} } from "@/components/marketly/routes/${r.name}";`).join("\n");
  const table = routes.filter((r) => r.route !== null).map((r) => `  "/${r.route}": ${r.component},`).join("\n");
  const notFound = routes.find((r) => r.name === "not-found").component;
  return `"use client";

import { Suspense, use, useEffect, useState, type ReactNode } from "react";
import { MarketlyShell } from "@/components/marketly/layout/MarketlyShell";
${imports}
import { getSearchData } from "@/lib/marketly/api";

/*
 * The whole template in UpFork's live preview, which isn't a Next.js app: the pages are the routes' own components,
 * rendered once each as the server would render them (they await the data layer), and the template's links open them
 * here instead of leaving the preview. Only the demos use it.
 */
const ROUTES: Record<string, () => ReactNode | Promise<ReactNode>> = {
${table}
};

const search = getSearchData();
const pages = new Map<string, Promise<ReactNode>>();
function page(path: string) {
  let found = pages.get(path);
  if (!found) {
    found = Promise.resolve((ROUTES[path] ?? ${notFound})());
    pages.set(path, found);
  }
  return found;
}

function Page({ path }: { path: string }) {
  return <>{use(page(path))}</>;
}

export function PreviewSite({ start = "/" }: { start?: string }) {
  const [path, setPath] = useState(start);
  const searchData = use(search);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element | null)?.closest?.("a[href]");
      const href = link?.getAttribute("href");
      if (!href || !href.startsWith("/") || href.startsWith("//")) return;
      event.preventDefault();
      const [route, hash] = href.split("#");
      const next = route.split("?")[0] || path;
      if (next !== path) {
        setPath(next);
        window.scrollTo(0, 0);
      }
      // the header reads where the page's sheet is on scroll: a new page moves it without one
      requestAnimationFrame(() => {
        if (hash) document.getElementById(hash)?.scrollIntoView();
        window.dispatchEvent(new Event("scroll"));
      });
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [path]);

  return (
    <MarketlyShell searchData={searchData}>
      <Suspense key={path} fallback={<div className="min-h-svh bg-hero" />}>
        <Page path={path} />
      </Suspense>
    </MarketlyShell>
  );
}
`;
}

/** The demos: the template opened at one page each (the first is the card's cover). */
const DEMOS = [
  { name: "default", start: "/", says: "The landing page; its links open the template's other pages here too." },
  { name: "markets", start: "/markets", says: "The markets page: region tabs, the market blocks and the economy." },
  { name: "pricing", start: "/pricing", says: "Pricing: four plans, the comparison table and the questions." },
  { name: "brokers", start: "/brokers", says: "Brokers: the featured cards with their layered logos, then the list." },
  { name: "ideas", start: "/ideas", says: "Community ideas: the chart cards with their filters." },
  { name: "features", start: "/features", says: "Features: media and text rows, then the black band with the platform." },
];

function demoFile(demo) {
  const name = `Marketly${demo.name === "default" ? "" : demo.name[0].toUpperCase() + demo.name.slice(1)}Demo`;
  return `// @upfork layout=full-page background=plain
import { PreviewSite } from "@/components/marketly/demo/PreviewSite";

// ${demo.says}
export default function ${name}() {
  return <PreviewSite start="${demo.start}" />;
}
`;
}

// ── Flags ────────────────────────────────────────────────────────────────────────────────────────────────────

/** The flags the data names, and the ones a market site is likely to add. */
function flags() {
  const named = new Set(["us", "eu", "gb", "jp", "cn", "de", "fr", "it", "es", "ca", "au", "nz", "ch", "in", "br", "kr", "mx", "hk", "sg", "se", "no", "za", "tr", "sa", "ae"]);
  for (const file of [...sources].filter((f) => f.endsWith(".json"))) {
    const text = read(file);
    for (const m of text.matchAll(/"country": "([a-z]{2})"/g)) named.add(m[1]);
    for (const m of text.matchAll(/"countries": \["([a-z]{2})", "([a-z]{2})"\]/g)) named.add(m[1]).add(m[2]);
  }
  const from = path.join(ROOT, "node_modules", "flag-icons", "flags", "1x1");
  const to = path.join(ROOT, "public", "flags");
  fs.rmSync(to, { recursive: true, force: true });
  fs.mkdirSync(to, { recursive: true });
  for (const code of named) fs.copyFileSync(path.join(from, `${code}.svg`), path.join(to, `${code}.svg`));
  return named.size;
}

// ── Write ────────────────────────────────────────────────────────────────────────────────────────────────────

fs.rmSync(OUT, { recursive: true, force: true });

const routes = [];
for (const file of [...sources].sort()) {
  if (SHARED.has(file)) continue;
  const page = PAGES.find((p) => p.from === file);
  if (page) {
    const route = routeModule(page);
    write(target(file), route.text);
    if (page.route !== null) write(`app/${page.route ? `${page.route}/` : ""}page.tsx`, pageFile(page, route));
    routes.push({ ...page, component: route.component });
    continue;
  }
  if (file.endsWith(".json")) continue;
  const replaced = REPLACED[file];
  if (replaced) {
    const source = read(file);
    for (const name of replaced.exports)
      if (!new RegExp(`export (?:const|function|type) ${name}\\b`).test(source)) throw new Error(`${file} no longer exports ${name}: update its registry version`);
    write(target(file), replaced.text);
    continue;
  }
  const edit = EDITS[file];
  write(target(file), edit ? edit(convert(file)) : convert(file));
}
write(
  MOCK,
  [
    "// The mock data the data layer (lib/marketly/api.ts) serves, one export per file of the template's data/ folder.",
    "// Swap the data layer's function bodies for fetches and this file can go.",
    ...[...sources]
      .filter((f) => f.endsWith(".json"))
      .sort()
      .map((f) => (JSON.parse(read(f)), `\n// ${f}\nexport const ${mockName(f)} = ${read(f).trim()};`)),
    "",
  ].join("\n"),
);
write("components/marketly/layout/MarketlyShell.tsx", SHELL_FILE);
write("components/marketly/demo/PreviewSite.tsx", previewSite(routes));
for (const demo of DEMOS) write(`demos/${demo.name}.tsx`, demoFile(demo));
write("app/globals.css", stylesFile());
const flagCount = flags();

// The importer's limits: 100 files, 100,000 characters each, 400,000 in all, 6 demos.
const all = [];
const walk = (dir) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(abs);
    else all.push({ file: path.relative(OUT, abs).split(path.sep).join("/"), size: fs.readFileSync(abs, "utf8").length });
  }
};
walk(OUT);
const code = all.filter((f) => !f.file.startsWith("demos/") && f.file !== "app/globals.css");
const total = all.reduce((sum, f) => sum + f.size, 0);
const biggest = all.reduce((a, b) => (b.size > a.size ? b : a));
console.log(
  `  registry/: ${code.length} files, ${DEMOS.length} demos, app/globals.css (Styles); ${total.toLocaleString("en-US")} characters in all, the biggest ${biggest.file} (${biggest.size.toLocaleString("en-US")}); public/flags/: ${flagCount} flags`,
);
if (code.length > 100 || biggest.size > 100_000 || total > 400_000 || DEMOS.length > 6) {
  console.error("  over UpFork's limits (100 files, 100,000 characters each, 400,000 in all, 6 demos)");
  process.exitCode = 1;
}

// `pnpm size`: the component's own JavaScript, minified and gzipped, without React. Budget 22 KB.
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { readFileSync } from "node:fs";

const result = await build({
  entryPoints: ["src/components/shoe-wall/index.ts"],
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime", "react-dom/client"],
  loader: { ".css": "empty" },
  logLevel: "silent",
});
const js = result.outputFiles[0].contents;
const css = readFileSync("src/components/shoe-wall/styles.css");
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const gz = gzipSync(js, { level: 9 }).length;
console.log(`shoe-wall: JS ${kb(js.length)} minified, ${kb(gz)} gzipped (budget 22 KB); CSS ${kb(gzipSync(css, { level: 9 }).length)} gzipped`);
if (gz > 22 * 1024) process.exit(1);

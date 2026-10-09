// `pnpm size`: the component's own JavaScript, minified and gzipped, without React, ReactDOM or motion.
import { build } from "esbuild";
import { gzipSync } from "node:zlib";

const result = await build({
  entryPoints: ["components/dynamic-carousel/index.ts"],
  bundle: true,
  minify: true,
  format: "esm",
  write: false,
  jsx: "automatic",
  external: ["react", "react-dom", "react/jsx-runtime", "motion", "motion/react"],
  loader: { ".css": "empty" },
  logLevel: "silent",
});
const js = result.outputFiles[0].contents;
const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
console.log(`dynamic-carousel: ${kb(js.length)} minified, ${kb(gzipSync(js, { level: 9 }).length)} gzipped (budget 14 kB)`);

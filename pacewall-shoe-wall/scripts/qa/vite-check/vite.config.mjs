// Builds the check page with the Vite this project already has through its test tools.
//   node_modules/.pnpm/vite@*/node_modules/vite/bin/vite.js build --config scripts/qa/vite-check/vite.config.mjs
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const project = path.resolve(here, "../../..");

const config = {
  root: here,
  publicDir: path.join(project, "public"),
  esbuild: { jsx: "automatic" },
  resolve: { alias: { "@": path.join(project, "src") } },
  build: { outDir: process.env.VITE_OUT ?? path.join(project, ".next/vite-check"), emptyOutDir: true },
  preview: { port: 6703, strictPort: true },
};

export default config;

import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    // Photos and renders go through next/image; the plain <img> tags left are SVG art, icons and
    // decorative layers, which next/image would not optimize anyway.
    rules: { "@next/next/no-img-element": "off" },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // the listing's files, written for a buyer's project (scripts/registry.mjs)
    "registry/**",
  ]),
]);

export default eslintConfig;

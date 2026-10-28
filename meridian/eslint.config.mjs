import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"
import tailwind from "eslint-plugin-tailwindcss"

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      "no-console": ["error", { allow: ["warn", "error"] }],
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/ban-ts-comment": "error",
    },
  },
  {
    // Tailwind CSS v4 rules for our own code; shadcn's generated primitives in components/ui keep upstream's class order.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/ui/**"],
    extends: [tailwind.configs.recommended],
    settings: { tailwindcss: { cssConfigPath: "./src/app/globals.css" } },
  },
  {
    // Command-line helpers report what they did on stdout.
    files: ["scripts/**"],
    rules: { "no-console": "off" },
  },
  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    "docs/**",
    "qa/**",
    "test-results/**",
    "playwright-report/**",
  ]),
])

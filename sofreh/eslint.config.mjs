import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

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
    // Dish art builds SVG fragments with small draw functions, not components.
    files: ["src/components/media/dish-art/**"],
    rules: { "react/display-name": "off" },
  },
  {
    // Command-line helpers report what they did on stdout.
    files: ["scripts/**"],
    rules: { "no-console": "off", "@typescript-eslint/no-unused-expressions": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "dist/**", "next-env.d.ts", "docs/**", ".review/**", "coverage/**"]),
]);

import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"
import nextTs from "eslint-config-next/typescript"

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
    // Zero hard-coded UI text (brief §13): JSX text comes from messages. Punctuation and separators are allowed.
    files: ["src/**/*.tsx"],
    ignores: ["src/components/ui/**", "src/app/global-error.tsx"],
    rules: {
      "react/jsx-no-literals": [
        "error",
        {
          noStrings: false,
          ignoreProps: true,
          allowedStrings: ["·", "—", "–", "/", "×", "+", "%", ":", "•", " ", "…", "-", "→", "←"],
        },
      ],
    },
  },
  {
    // Command-line helpers report what they did on stdout.
    files: ["scripts/**"],
    rules: { "no-console": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "docs/**", "public/**", "test-results/**", "playwright-report/**", ".cache/**"]),
])

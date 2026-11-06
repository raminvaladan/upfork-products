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
    ignores: ["src/components/ui/**", "src/app/global-error.tsx", "src/app/**/fixtures/**"],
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
    // One "today" (DECISIONS P2a.1). A date from the machine's clock differs between the server's HTML and the browser.
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/lib/clock.ts", "src/lib/clock-react.tsx", "src/app/global-error.tsx", "src/components/ui/**"],
    rules: {
      "no-restricted-syntax": [
        "error",
        {
          selector: "NewExpression[callee.name='Date'][arguments.length=0]",
          message: "Use demoToday() or nowInstant() from lib/clock, or useToday() in a component.",
        },
        {
          selector: "CallExpression[callee.object.name='Date'][callee.property.name='now']",
          message: "Use nowInstant() from lib/clock, or useNow() in a component.",
        },
        // Not about the clock: this rule's list can only be set once for these files.
        {
          selector: "NewExpression[callee.name='IntersectionObserver'] > ArrowFunctionExpression > ArrayPattern",
          message: "A delivery holds every change since the last, oldest first, so ([entry]) reads one that's over. entries.some(...) for 'has it been in view', entries.at(-1) for 'is it now' (docs/LESSONS.md, P4c.32).",
        },
      ],
    },
  },
  {
    // The book stays out of client bundles (DECISIONS P2a.3): the only door is lib/api, which loads it on demand.
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}", "src/stores/**/*.{ts,tsx}"],
    ignores: ["src/app/**/fixtures/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/mock/*", "!@/lib/mock/photos"],
              message: "Pages never touch the db: use a service from @/lib/api (brief §0.1).",
            },
          ],
        },
      ],
    },
  },
  {
    // Zod stays out of the book and the services: types only, and lists from vocabulary.ts (DECISIONS P2a.3).
    files: ["src/lib/mock/**/*.ts", "src/lib/api/**/*.{ts,tsx}", "src/lib/*.{ts,tsx}", "src/lib/currency/**/*.ts", "src/lib/format/**/*.ts", "src/stores/**/*.ts"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/schemas/*", "!@/lib/schemas/vocabulary"],
              allowTypeImports: true,
              message: "This would ship zod in the client's bundle: import type, or take the list from @/lib/schemas/vocabulary.",
            },
          ],
        },
      ],
    },
  },
  {
    // Code that reaches the browser: zod only as zod/mini, the schema files only for their types (DECISIONS P5b.16, LESSONS P2a.5, P5b.13).
    files: ["src/components/**/*.{ts,tsx}", "src/app/**/*.{ts,tsx}", "src/features/**/*.{ts,tsx}", "src/lib/auth/**/*.{ts,tsx}", "src/lib/site/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/no-restricted-imports": [
        "error",
        {
          paths: [{ name: "zod", message: "In code that reaches the browser, use zod/mini (DECISIONS P5b.16): zod's classic API can't be tree-shaken." }],
          patterns: [
            {
              group: ["@/lib/schemas/*", "!@/lib/schemas/vocabulary"],
              allowTypeImports: true,
              message: "This would ship zod in the client's bundle: import type, or take the list from @/lib/schemas/vocabulary.",
            },
          ],
        },
      ],
    },
  },
  {
    // The book is the same on every run, in every zone (DECISIONS P2a.2).
    files: ["src/lib/mock/gen/**/*.ts", "src/lib/mock/rng.ts", "src/lib/mock/db.ts"],
    rules: {
      "no-restricted-properties": ["error", { object: "Math", property: "random", message: "Draw from a named stream: createRng() in lib/mock/rng.ts." }],
    },
  },
  {
    // Command-line helpers report what they did on stdout.
    files: ["scripts/**"],
    rules: { "no-console": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "docs/**", "public/**", "test-results/**", "playwright-report/**", ".cache/**", ".next-fixtures/**"]),
])

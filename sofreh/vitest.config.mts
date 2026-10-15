import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src/", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**"],
    // The seed-backed suites build a full dataset; on a busy machine (dev server, screenshots) 5 s is too tight.
    testTimeout: 20_000,
    coverage: { include: ["src/lib/pricing.ts"], thresholds: { lines: 100, functions: 100, branches: 100, statements: 100 } },
  },
});

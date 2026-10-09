import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.dirname(fileURLToPath(import.meta.url)) } },
  test: {
    environment: "jsdom",
    include: ["components/**/__tests__/**/*.test.{ts,tsx}"],
    css: false,
    // Springs run in real time here; a busy machine needs the room.
    testTimeout: 20000,
  },
});

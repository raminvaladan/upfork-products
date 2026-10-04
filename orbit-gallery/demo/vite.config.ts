import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The demo imports the component from its source, so edits to package/src show up without a library build.
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "orbit-gallery": fileURLToPath(new URL("../package/src/index.ts", import.meta.url)) },
    dedupe: ["react", "react-dom", "three", "@react-three/fiber"],
  },
  build: { target: "es2020", chunkSizeWarningLimit: 1200 },
  preview: { port: 4100 },
});

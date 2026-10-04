import { defineConfig } from "tsup";

export default defineConfig({
  entry: { index: "src/index.ts" },
  format: ["esm", "cjs"],
  dts: true,
  sourcemap: true,
  clean: true,
  // esbuild tree-shakes on its own; tsup's extra rollup pass would strip the "use client" banner below.
  treeshake: false,
  splitting: true,
  target: "es2020",
  // Every file of the package is client code; Next.js needs the directive at the top of each output chunk.
  banner: { js: '"use client";' },
  external: [
    "react",
    "react-dom",
    "react/jsx-runtime",
    "three",
    /^three\//,
    "@react-three/fiber",
    "@react-three/drei",
    "@react-three/postprocessing",
    "postprocessing",
    "gsap",
    "lenis",
  ],
});

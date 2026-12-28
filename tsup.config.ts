import { defineConfig } from "tsup";

export default defineConfig([
  {
    entry: { index: "src/modules.ts" },
    format: ["esm"],
    dts: true,
    splitting: false,
    sourcemap: false,
    clean: true,
    outDir: "lib",
  },
  {
    entry: { bundle: "src/modules.ts" },
    format: ["iife"],
    globalName: "fasJs",
    minify: true,
    sourcemap: false,
    clean: false,
    outDir: "lib",
  },
]);

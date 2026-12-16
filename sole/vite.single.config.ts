import { defineConfig, mergeConfig } from "vite";
import base from "./vite.config";

// Build for the standalone sole.html: one JS chunk, no public/ copy, CSS not split.
export default mergeConfig(
  base,
  defineConfig({
    publicDir: false,
    build: {
      outDir: "dist-single",
      cssCodeSplit: false,
      assetsInlineLimit: 100_000_000,
      rollupOptions: { output: { inlineDynamicImports: true } },
    },
  }),
);

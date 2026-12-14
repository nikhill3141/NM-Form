
import { defineConfig } from "tsup";

export default defineConfig({
  entry: ["./src/index.ts"],
  bundle: true,

  noExternal: ["@repo/trpc", "@repo/logger", "@repo/services"],

  splitting: false,
  outDir: "./dist",
  clean: true,

  env: {
    IS_SERVER_BUILD: "true",
  },

  minify: false,
  sourcemap: false,
  format: ["cjs"],
  platform: "node",
  target: "node22",
});

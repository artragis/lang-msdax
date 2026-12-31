import {defineConfig} from "tsdown"

export default defineConfig({
  entry: ["src/index.ts"],
  format: ["esm", "cjs"],
  outDir: "dist",
  platform: "neutral",
  target: "es2022",
  dts: {
    typecheck: true,
    generator: "tsgo",
    tsgo: {moduleUrl: import.meta.resolve("@typescript/native")}
  },
  // Bare module imports stay external, except tslib which is bundled.
  // Relative imports, including the generated parser, are bundled.
  deps: {
    neverBundle: true,
    alwaysBundle: ["tslib"]
  },
  outExtensions: ({format}) => ({
    js: format === "cjs" ? ".cjs" : ".js",
    dts: format === "cjs" ? ".d.cts" : ".d.ts"
  })
})

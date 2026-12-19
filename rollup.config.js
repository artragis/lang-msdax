import typescript from "@rollup/plugin-typescript"
import {nodeResolve} from "@rollup/plugin-node-resolve"
import dts from "rollup-plugin-dts"

// Bare module imports (@codemirror/*, @lezer/*) stay external, except
// tslib which is bundled. Relative imports (the generated parser, the
// token specializer) are bundled into dist.
const external = id => id != "tslib" && !/^(\.?\/|\w:)/.test(id)

const resolve = () => nodeResolve({extensions: [".ts", ".js", ".mjs", ".json"]})

export default [
  {
    input: "src/index.ts",
    external,
    output: [
      {file: "dist/index.cjs", format: "cjs"},
      {file: "dist/index.js", format: "es"}
    ],
    plugins: [
      resolve(),
      typescript({tsconfig: "./tsconfig.json"})
    ]
  },
  {
    input: "src/index.ts",
    external,
    output: [{file: "dist/index.d.ts", format: "es"}],
    plugins: [
      resolve(),
      dts()
    ]
  }
]

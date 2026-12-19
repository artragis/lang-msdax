import {describe, it} from "vitest"
import {readFileSync} from "node:fs"
import {fileURLToPath} from "node:url"
import {dirname, join} from "node:path"
import {fileTests} from "@lezer/generator/dist/test"
import {MsDaxLanguage} from "../src/index"

const caseFile = join(dirname(fileURLToPath(import.meta.url)), "cases.txt")

describe("grammar cases", () => {
  for (const {name, run} of fileTests(readFileSync(caseFile, "utf8"), "cases.txt")) {
    it(name, () => run(MsDaxLanguage.parser))
  }
})

import {describe, expect, it} from "vitest"
import {LanguageSupport} from "@codemirror/language"
// Smoke test against the built artifact (the "test" script builds first),
// proving that what we ship actually works.
import {MsDaxLanguage, msdax} from "../dist/index.js"

describe("built package (dist/)", () => {
  it("parses a complete DAX query without errors", () => {
    const tree = MsDaxLanguage.parser.parse(
      "DEFINE MEASURE Sales[Total] = SUM(Sales[Amount])\nEVALUATE FILTER(Sales, [Amount] > 0) ORDER BY [Total] DESC"
    )
    expect(tree.toString()).not.toContain("⚠")
    expect(tree.toString()).toContain("DefineMeasure")
  })

  it("exposes the language support", () => {
    expect(msdax()).toBeInstanceOf(LanguageSupport)
    expect(MsDaxLanguage.name).toBe("msdax")
  })
})

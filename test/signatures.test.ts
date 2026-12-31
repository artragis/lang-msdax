import {describe, expect, it} from "vitest"
import {
  daxSignatures,
  daxSignatureIndex,
  getDaxSignature,
  DAX_SIGNATURES_EXTRACTION_DATE,
  getSignatureExtractionDate
} from "../src/dax-signatures"
import {daxFunctions} from "../src/dax-functions"

describe("extraction date", () => {
  it("exposes a stable extraction date in ISO format", () => {
    expect(DAX_SIGNATURES_EXTRACTION_DATE).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it("getSignatureExtractionDate returns the same constant value", () => {
    expect(getSignatureExtractionDate()).toBe(DAX_SIGNATURES_EXTRACTION_DATE)
    // Always returns the same value (baked in at generation time)
    expect(getSignatureExtractionDate()).toBe(getSignatureExtractionDate())
  })
})

describe("dax-signatures data module", () => {
  it("covers (nearly) all built-in functions", () => {
    const functionNames = new Set(daxFunctions.map((f) => f.name))
    const signatureNames = new Set(daxSignatures.map((s) => s.name))
    // Every function should have a signature (INFO.VIEW.* were added manually)
    const missing = [...functionNames].filter((n) => !signatureNames.has(n))
    expect(missing).toEqual([])
  })

  it("has a case-insensitive lookup index", () => {
    expect(getDaxSignature("sum")?.name).toBe("SUM")
    expect(getDaxSignature("Sum")?.name).toBe("SUM")
    expect(getDaxSignature("SUM")?.name).toBe("SUM")
    expect(getDaxSignature("info.columns")?.name).toBe("INFO.COLUMNS")
    expect(getDaxSignature("nonexistent")).toBeUndefined()
  })

  it("generates correct snippets for common functions", () => {
    expect(getDaxSignature("SUM")?.snippet).toBe("SUM(${column})")
    expect(getDaxSignature("FILTER")?.snippet).toBe("FILTER(${table}, ${filter})")
    expect(getDaxSignature("CALCULATE")?.snippet).toBe("CALCULATE(${expression})")
    expect(getDaxSignature("IF")?.snippet).toBe("IF(${logical_test}, ${value_if_true})")
    expect(getDaxSignature("PI")?.snippet).toBe("PI()")
    expect(getDaxSignature("NOW")?.snippet).toBe("NOW()")
    expect(getDaxSignature("RELATED")?.snippet).toBe("RELATED(${column})")
    expect(getDaxSignature("SUMX")?.snippet).toBe("SUMX(${table}, ${expression})")
  })

  it("handles duplicate required parameter names (CROSSJOIN, COALESCE)", () => {
    expect(getDaxSignature("CROSSJOIN")?.snippet).toBe("CROSSJOIN(${table}, ${table})")
    expect(getDaxSignature("COALESCE")?.snippet).toBe("COALESCE(${expression}, ${expression})")
  })

  it("merges 'or' alternatives into a single parameter", () => {
    const dateadd = getDaxSignature("DATEADD")
    expect(dateadd).toBeDefined()
    expect(dateadd!.snippet).toBe("DATEADD(${dates}, ${number_of_intervals}, ${interval})")
    const firstParam = dateadd!.parameters[0]
    expect(firstParam.name).toBe("dates")
    expect(firstParam.alternatives).toContain("calendar")
  })

  it("includes interleaved optional params between required ones (SELECTCOLUMNS)", () => {
    const sig = getDaxSignature("SELECTCOLUMNS")
    expect(sig).toBeDefined()
    // <Table>, [<Name>], <Expression> → Name is included because it sits
    // between two required params.
    expect(sig!.snippet).toBe("SELECTCOLUMNS(${Table}, ${Name}, ${Expression})")
  })

  it("handles Excel-legacy style signatures without angle brackets", () => {
    const sig = getDaxSignature("BETA.DIST")
    expect(sig).toBeDefined()
    expect(sig!.snippet).toBe("BETA.DIST(${x}, ${alpha}, ${beta}, ${cumulative})")
  })

  it("handles multi-line signatures (LOOKUPVALUE)", () => {
    const sig = getDaxSignature("LOOKUPVALUE")
    expect(sig).toBeDefined()
    expect(sig!.snippet).toBe("LOOKUPVALUE(${result_columnName}, ${search_columnName}, ${search_value})")
  })

  it("marks optional and repeated parameters correctly", () => {
    const switchSig = getDaxSignature("SWITCH")
    expect(switchSig).toBeDefined()
    const params = switchSig!.parameters
    // expression, value, result are required
    expect(params[0].optional).toBe(false)
    expect(params[1].optional).toBe(false)
    expect(params[2].optional).toBe(false)
    // The repeated value/result pair is optional + repeated
    const repeatedValue = params.find((p) => p.name === "value" && p.optional)
    expect(repeatedValue?.repeated).toBe(true)
    // else is optional, not repeated
    const elseParam = params.find((p) => p.name === "else")
    expect(elseParam?.optional).toBe(true)
    expect(elseParam?.repeated).toBe(false)
  })

  it("has raw signature strings from the documentation", () => {
    expect(getDaxSignature("SUM")?.raw).toBe("SUM(<column>)")
    expect(getDaxSignature("PI")?.raw).toBe("PI()")
    expect(getDaxSignature("CALCULATE")?.raw).toContain("<expression>")
  })

  it("assigns a category to every signature", () => {
    for (const sig of daxSignatures) {
      expect(sig.category).toBeTruthy()
    }
  })

  it("has no duplicate function names", () => {
    const seen = new Set<string>()
    for (const sig of daxSignatures) {
      expect(seen.has(sig.name)).toBe(false)
      seen.add(sig.name)
    }
  })

  it("index map is consistent with the array", () => {
    expect(daxSignatureIndex.size).toBe(daxSignatures.length)
    for (const sig of daxSignatures) {
      expect(daxSignatureIndex.get(sig.name.toLowerCase())).toBe(sig)
    }
  })
})

import {describe, expect, it} from "vitest"
import {EditorState} from "@codemirror/state"
import {CompletionContext, CompletionResult} from "@codemirror/autocomplete"
import {MsDaxLanguage, daxFunctionCompletion} from "../src/index"
import {
  daxFunctions,
  daxFunctionNames,
  daxFunctionIndex,
  daxCategoryLabels,
  lookupDaxFunction
} from "../src/dax-functions"

// Build an editor state with the DAX language and return a completion
// context at the given cursor position.
function completionContext(doc: string, pos: number, explicit = false): CompletionContext {
  const state = EditorState.create({doc, extensions: [MsDaxLanguage]})
  return new CompletionContext(state, pos, explicit)
}

describe("dax-functions data module", () => {
  it("exposes a substantial list of built-in functions", () => {
    expect(daxFunctions.length).toBeGreaterThan(400)
    expect(daxFunctionNames.length).toBe(daxFunctions.length)
  })

  it("includes well-known functions from every major category", () => {
    const names = new Set(daxFunctionNames)
    // Aggregation
    expect(names.has("SUM")).toBe(true)
    expect(names.has("AVERAGEX")).toBe(true)
    expect(names.has("DISTINCTCOUNT")).toBe(true)
    // Filter
    expect(names.has("CALCULATE")).toBe(true)
    expect(names.has("FILTER")).toBe(true)
    expect(names.has("ALL")).toBe(true)
    // Time intelligence
    expect(names.has("TOTALYTD")).toBe(true)
    expect(names.has("SAMEPERIODLASTYEAR")).toBe(true)
    expect(names.has("DATESBETWEEN")).toBe(true)
    // Table manipulation
    expect(names.has("SUMMARIZECOLUMNS")).toBe(true)
    expect(names.has("TOPN")).toBe(true)
    expect(names.has("SELECTCOLUMNS")).toBe(true)
    // Logical
    expect(names.has("IF")).toBe(true)
    expect(names.has("SWITCH")).toBe(true)
    expect(names.has("COALESCE")).toBe(true)
    // Text
    expect(names.has("CONCATENATEX")).toBe(true)
    expect(names.has("FORMAT")).toBe(true)
    // Statistical (dotted names)
    expect(names.has("STDEV.P")).toBe(true)
    expect(names.has("BETA.DIST")).toBe(true)
    // Info (dotted names)
    expect(names.has("INFO.COLUMNS")).toBe(true)
    expect(names.has("INFO.MEASURES")).toBe(true)
  })

  it("assigns a valid category to every function", () => {
    for (const fn of daxFunctions) {
      expect(daxCategoryLabels[fn.category]).toBeDefined()
    }
  })

  it("has a case-insensitive lookup index", () => {
    expect(daxFunctionIndex.get("sum")?.name).toBe("SUM")
    expect(lookupDaxFunction("sum")?.name).toBe("SUM")
    expect(lookupDaxFunction("Sum")?.name).toBe("SUM")
    expect(lookupDaxFunction("SUM")?.name).toBe("SUM")
    expect(lookupDaxFunction("calculate")?.category).toBe("filter")
    expect(lookupDaxFunction("info.columns")?.name).toBe("INFO.COLUMNS")
    expect(lookupDaxFunction("Info.Columns")?.name).toBe("INFO.COLUMNS")
    expect(lookupDaxFunction("nonexistent")).toBeUndefined()
  })

  it("has no duplicate function names", () => {
    const seen = new Set<string>()
    for (const name of daxFunctionNames) {
      expect(seen.has(name)).toBe(false)
      seen.add(name)
    }
  })
})

describe("daxFunctionCompletion source", () => {
  it("returns function completions after a partial identifier", () => {
    const doc = "EVALUATE SU"
    const ctx = completionContext(doc, doc.length)
    const result = daxFunctionCompletion(ctx) as CompletionResult
    expect(result).not.toBeNull()
    expect(result!.from).toBe(9) // start of "SU"
    const labels = result!.options.map((o) => o.label)
    expect(labels).toContain("SUM")
    expect(labels).toContain("SUMX")
  })

  it("returns completions for explicit invocation without a partial word", () => {
    const doc = "EVALUATE "
    const ctx = completionContext(doc, doc.length, true)
    const result = daxFunctionCompletion(ctx) as CompletionResult
    expect(result).not.toBeNull()
    expect(result!.options.length).toBe(daxFunctions.length)
  })

  it("returns null on implicit invocation without a partial word", () => {
    const doc = "EVALUATE "
    const ctx = completionContext(doc, doc.length, false)
    const result = daxFunctionCompletion(ctx)
    expect(result).toBeNull()
  })

  it("matches dotted function names (INFO.*, statistical)", () => {
    const doc = "EVALUATE INFO."
    const ctx = completionContext(doc, doc.length)
    const result = daxFunctionCompletion(ctx) as CompletionResult
    expect(result).not.toBeNull()
    const labels = result!.options.map((o) => o.label)
    expect(labels).toContain("INFO.COLUMNS")
    expect(labels).toContain("INFO.MEASURES")
  })

  it("offers all options (filtering is done by the autocomplete system, case-insensitively)", () => {
    const doc = "EVALUATE sum"
    const ctx = completionContext(doc, doc.length)
    const result = daxFunctionCompletion(ctx) as CompletionResult
    expect(result).not.toBeNull()
    // The source returns all options; the autocomplete system filters
    // case-insensitively against the text between `from` and the cursor.
    expect(result!.options.length).toBe(daxFunctions.length)
    expect(result!.from).toBe(9)
  })

  it("does not fire inside a string literal", () => {
    // Cursor inside the terminated string "SUM" (between U and M).
    const doc = 'EVALUATE "SUM"'
    const ctx = completionContext(doc, 12)
    const result = daxFunctionCompletion(ctx)
    expect(result).toBeNull()
  })

  it("does not fire inside a line comment", () => {
    const doc = "EVALUATE 1 // SU"
    const ctx = completionContext(doc, doc.length)
    const result = daxFunctionCompletion(ctx)
    expect(result).toBeNull()
  })

  it("does not fire inside a bracketed column reference", () => {
    // Cursor inside the terminated bracket [SUM] (between U and M).
    const doc = "EVALUATE Sales[SUM]"
    const ctx = completionContext(doc, 17)
    const result = daxFunctionCompletion(ctx)
    expect(result).toBeNull()
  })

  it("does not fire inside a quoted table name", () => {
    // Cursor inside the terminated quoted name 'SUM' (between U and M).
    const doc = "EVALUATE 'SUM'"
    const ctx = completionContext(doc, 12)
    const result = daxFunctionCompletion(ctx)
    expect(result).toBeNull()
  })

  it("tags every option with type 'function' and a category section", () => {
    const doc = "EVALUATE SU"
    const ctx = completionContext(doc, doc.length)
    const result = daxFunctionCompletion(ctx)
    expect(result).not.toBeNull()
    for (const opt of (result as CompletionResult)!.options) {
      expect(opt.type).toBe("function")
      expect(opt.section).toBeDefined()
    }
  })
})

import {describe, expect, it} from "vitest"
import {highlightTree, tagHighlighter, tags as t} from "@lezer/highlight"
import {MsDaxLanguage} from "../src/index"

// Records the (from, to, classes) spans produced by highlighting a tree.
function highlight(src: string): {from: number, to: number, classes: string}[] {
  const highlighter = tagHighlighter([
    {tag: t.keyword, class: "kw"},
    {tag: t.definitionKeyword, class: "defkw"},
    {tag: t.operatorKeyword, class: "opkw"},
    {tag: t.function(t.variableName), class: "fn"},
    {tag: t.namespace, class: "ns"},
    {tag: t.propertyName, class: "prop"},
    {tag: t.variableName, class: "var"},
    {tag: t.string, class: "str"},
    {tag: t.number, class: "num"},
    {tag: t.lineComment, class: "cmt"},
    {tag: t.arithmeticOperator, class: "arith"},
    {tag: t.logicOperator, class: "logic"},
    {tag: t.compareOperator, class: "cmp"},
    {tag: t.operator, class: "op"},
    {tag: t.paren, class: "paren"},
    {tag: t.brace, class: "brace"},
    {tag: t.separator, class: "sep"}
  ])
  const spans: {from: number, to: number, classes: string}[] = []
  highlightTree(MsDaxLanguage.parser.parse(src), highlighter,
    (from, to, classes) => spans.push({from, to, classes}))
  return spans
}

function classesFor(spans: {from: number, to: number, classes: string}[], from: number, to: number): string {
  const span = spans.find(s => s.from === from && s.to === to)
  return span ? span.classes : ""
}

describe("syntax highlighting tags", () => {
  it("styles query keywords", () => {
    const spans = highlight("EVALUATE Sales")
    expect(classesFor(spans, 0, 8)).toContain("kw")
    expect(classesFor(spans, 9, 14)).toContain("var")
  })

  it("styles definition keywords", () => {
    const spans = highlight("DEFINE MEASURE Sales[Total] = 1\nEVALUATE Sales")
    expect(classesFor(spans, 0, 6)).toContain("defkw") // DEFINE
    expect(classesFor(spans, 7, 14)).toContain("defkw") // MEASURE
  })

  it("styles function names, column refs and operators", () => {
    const src = "EVALUATE FILTER(Sales, [Amount] > 0)"
    const spans = highlight(src)
    expect(classesFor(spans, 9, 15)).toContain("fn")     // FILTER
    expect(classesFor(spans, 23, 31)).toContain("prop")  // [Amount]
    expect(classesFor(spans, 32, 33)).toContain("cmp")   // >
    expect(classesFor(spans, 34, 35)).toContain("num")   // 0
    expect(classesFor(spans, 15, 16)).toContain("paren") // (
  })

  it("styles strings, numbers and comments", () => {
    const src = "// note\nEVALUATE {\"a\", 1.5}"
    const spans = highlight(src)
    expect(classesFor(spans, 0, 7)).toContain("cmt")
    expect(classesFor(spans, 18, 21)).toContain("str")
    expect(classesFor(spans, 23, 26)).toContain("num")
    expect(classesFor(spans, 17, 18)).toContain("brace")
  })

  it("styles operator keywords (IN, NOT) and logic operators", () => {
    const src = "EVALUATE FILTER(Sales, [A] IN {1} && NOT [B])"
    const spans = highlight(src)
    expect(classesFor(spans, 27, 29)).toContain("opkw")  // IN
    expect(classesFor(spans, 34, 36)).toContain("logic") // &&
    expect(classesFor(spans, 37, 40)).toContain("opkw")  // NOT
  })

  it("styles quoted table names as namespaces", () => {
    const spans = highlight("EVALUATE 'Sales Order'")
    expect(classesFor(spans, 9, 22)).toContain("ns")
  })

  it("styles arithmetic and concatenation operators", () => {
    const src = "EVALUATE {[A] + [B] * 2 & \"x\"}"
    const spans = highlight(src)
    expect(classesFor(spans, 14, 15)).toContain("arith") // +
    expect(classesFor(spans, 20, 21)).toContain("arith") // *
    expect(classesFor(spans, 24, 25)).toContain("op")    // &
  })
})

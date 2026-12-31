// @vitest-environment jsdom
// @vitest-environment-options {"pretendToBeVisual": true}
import {describe, expect, it} from "vitest"
import {EditorView, basicSetup} from "codemirror"
import {syntaxHighlighting} from "@codemirror/language"
import {tagHighlighter, tags as t} from "@lezer/highlight"
import {msdax} from "../src/index"

// End-to-end check: a real EditorView, driven by the msdax language
// support, must render the query with highlighting classes applied.
describe("EditorView integration (jsdom)", () => {
  it("renders a DAX query with syntax highlighting", async () => {
    const highlighter = tagHighlighter([
      {tag: t.keyword, class: "kw"},
      {tag: t.definitionKeyword, class: "defkw"},
      {tag: t.function(t.variableName), class: "fn"},
      {tag: t.propertyName, class: "prop"},
      {tag: t.string, class: "str"},
      {tag: t.number, class: "num"},
      {tag: t.lineComment, class: "cmt"}
    ])
    const view = new EditorView({
      parent: document.body,
      doc: "// c\nDEFINE MEASURE Sales[T] = SUM(Sales[Amount])\nEVALUATE FILTER(Sales, [Amount] > 0)",
      extensions: [basicSetup, msdax(), syntaxHighlighting(highlighter)]
    })
    try {
      // Highlighting is applied during view update cycles; give the
      // view a few frames to settle.
      for (let i = 0; i < 20 && !view.dom.querySelector(".kw"); i++) {
        await new Promise((resolve) => setTimeout(resolve, 10))
      }
      const text = view.dom.textContent || ""
      expect(text).toContain("EVALUATE")
      const kw = [...view.dom.querySelectorAll(".kw")].map((e) => e.textContent)
      expect(kw).toContain("EVALUATE")
      const defkw = [...view.dom.querySelectorAll(".defkw")].map((e) => e.textContent)
      expect(defkw).toContain("DEFINE")
      expect(defkw).toContain("MEASURE")
      const fn = [...view.dom.querySelectorAll(".fn")].map((e) => e.textContent)
      expect(fn).toContain("FILTER")
      expect(fn).toContain("SUM")
      const prop = [...view.dom.querySelectorAll(".prop")].map((e) => e.textContent)
      expect(prop).toContain("[Amount]")
      const cmt = [...view.dom.querySelectorAll(".cmt")].map((e) => e.textContent)
      expect(cmt).toContain("// c")
    } finally {
      view.destroy()
    }
  })
})

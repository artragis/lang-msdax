// @vitest-environment jsdom
// @vitest-environment-options {"pretendToBeVisual": true}
import {describe, expect, it} from "vitest"
import {EditorView, basicSetup} from "codemirror"
import {CompletionContext, CompletionResult, pickedCompletion} from "@codemirror/autocomplete"
import {MsDaxLanguage, daxFunctionCompletion} from "../src/index"

// Test the `apply` behavior of function completions in a real EditorView:
// selecting a completion must insert NAME() with the cursor between the
function applyAutoCompletion(view: EditorView) {
  const ctx = new CompletionContext(view.state, 12, false)
  const result = daxFunctionCompletion(ctx) as CompletionResult
  expect(result).not.toBeNull()
  const sumOption = result!.options.find(o => o.label === "SUM")!
  const applyFn = sumOption.apply as (
      view: EditorView, completion: any, from: number, to: number
  ) => void
  return {result, sumOption, applyFn};
}

// parentheses, unless the opening parenthesis was already typed.
describe("completion apply behavior (jsdom)", () => {
  function setup(doc: string, cursorPos: number) {
    const view = new EditorView({
      parent: document.body,
      doc,
      extensions: [basicSetup, MsDaxLanguage],
      selection: {anchor: cursorPos}
    })
    return view
  }

  it("inserts NAME() with cursor between parentheses", () => {
    const view = setup("EVALUATE SU", 11)
    try {
      const ctx = new CompletionContext(view.state, 11, false)
      const result = daxFunctionCompletion(ctx) as CompletionResult
      expect(result).not.toBeNull()
      const sumOption = result!.options.find(o => o.label === "SUM")!
      expect(sumOption.apply).toBeDefined()
      // Simulate accepting the completion: replace [from, to) range.
      const applyFn = sumOption.apply as (
        view: EditorView, completion: any, from: number, to: number
      ) => void
      applyFn(view, sumOption, result!.from, 11)
      expect(view.state.doc.toString()).toBe("EVALUATE SUM()")
      expect(view.state.selection.main.anchor).toBe(13) // between ( and )
    } finally {
      view.destroy()
    }
  })

  it("does not duplicate the parenthesis when already typed", () => {
    const view = setup("EVALUATE SUM(", 13)
    try {
      // Cursor is after "SUM(" — matchBefore finds "SUM" before the "(".
      // Actually the cursor is after "(", so matchBefore returns null.
      // Let's place the cursor right after "SUM" but before "(".
      view.dispatch({selection: {anchor: 12}})
      const {result, sumOption, applyFn} = applyAutoCompletion(view);
      // The range to replace is "SUM" (from=9, to=12), and the next char
      // after `to` is "(", so only the name should be inserted.
      applyFn(view, sumOption, result!.from, 12)
      expect(view.state.doc.toString()).toBe("EVALUATE SUM(")
      expect(view.state.selection.main.anchor).toBe(12)
    } finally {
      view.destroy()
    }
  })

  it("completes a lowercase partial name to the uppercase canonical form", () => {
    const view = setup("EVALUATE sum", 12)
    try {
      const ctx = new CompletionContext(view.state, 12, false)
      const result = daxFunctionCompletion(ctx) as CompletionResult
      expect(result).not.toBeNull()
      const sumOption = result!.options.find(o => o.label === "SUM")!
      const applyFn = sumOption.apply as (
        view: EditorView, completion: any, from: number, to: number
      ) => void
      applyFn(view, sumOption, result!.from, 12)
      expect(view.state.doc.toString()).toBe("EVALUATE SUM()")
      // Cursor between ( and ): "EVALUATE SUM(|)"
      expect(view.state.selection.main.anchor).toBe(13)
    } finally {
      view.destroy()
    }
  })

  it("completes dotted INFO function names", () => {
    const doc = "EVALUATE INFO.COL"
    const view = setup(doc, doc.length)
    try {
      const ctx = new CompletionContext(view.state, doc.length, false)
      const result = daxFunctionCompletion(ctx) as CompletionResult
      expect(result).not.toBeNull()
      expect(result!.from).toBe(9) // start of "INFO.COL"
      const infoOption = result!.options.find(o => o.label === "INFO.COLUMNS")!
      const applyFn = infoOption.apply as (
        view: EditorView, completion: any, from: number, to: number
      ) => void
      applyFn(view, infoOption, result!.from, doc.length)
      expect(view.state.doc.toString()).toBe("EVALUATE INFO.COLUMNS()")
    } finally {
      view.destroy()
    }
  })
})

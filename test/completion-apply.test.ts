// @vitest-environment jsdom
// @vitest-environment-options {"pretendToBeVisual": true}
import {describe, expect, it} from "vitest"
import {EditorView, basicSetup} from "codemirror"
import {CompletionContext} from "@codemirror/autocomplete"
import type {Completion} from "@codemirror/autocomplete"
import {MsDaxLanguage, daxFunctionCompletion} from "../src/index"

// Test the snippet-based `apply` behavior of function completions in a real
// EditorView: accepting a completion inserts a snippet with navigable
// placeholders for required parameters (e.g. SUM(${column})), consuming any
// already-typed parentheses to avoid duplication.
describe("completion apply behavior — snippets (jsdom)", () => {
  function setup(doc: string, cursorPos: number) {
    return new EditorView({
      parent: document.body,
      doc,
      extensions: [basicSetup, MsDaxLanguage],
      selection: {anchor: cursorPos}
    })
  }

  function getOption(view: EditorView, pos: number, label: string) {
    const ctx = new CompletionContext(view.state, pos, false)
    const result = daxFunctionCompletion(ctx)
    expect(result).not.toBeNull()
    const option = result!.options.find((o) => o.label === label)
    expect(option).toBeDefined()
    return {option: option!, from: result!.from}
  }

  function selectedText(view: EditorView): string {
    const sel = view.state.selection.main
    return view.state.sliceDoc(sel.from, sel.to)
  }

  it("inserts a snippet with the required parameter as a selected placeholder", () => {
    const view = setup("EVALUATE SU", 11)
    try {
      const {option, from} = getOption(view, 11, "SUM")
      expect(option.detail).toBe("SUM(<column>)")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 11)
      expect(view.state.doc.toString()).toBe("EVALUATE SUM(column)")
      // The placeholder "column" is selected, ready to be typed over.
      expect(selectedText(view)).toBe("column")
    } finally {
      view.destroy()
    }
  })

  it("consumes an already-typed opening parenthesis", () => {
    const view = setup("EVALUATE SUM(", 12)
    try {
      const {option, from} = getOption(view, 12, "SUM")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 12)
      // The existing "(" is consumed; the snippet provides its own parens.
      expect(view.state.doc.toString()).toBe("EVALUATE SUM(column)")
      expect(selectedText(view)).toBe("column")
    } finally {
      view.destroy()
    }
  })

  it("consumes an already-typed parenthesis pair", () => {
    const view = setup("EVALUATE SUM()", 12)
    try {
      const {option, from} = getOption(view, 12, "SUM")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 12)
      expect(view.state.doc.toString()).toBe("EVALUATE SUM(column)")
      expect(selectedText(view)).toBe("column")
    } finally {
      view.destroy()
    }
  })

  it("completes a lowercase partial name to the uppercase canonical form", () => {
    const view = setup("EVALUATE sum", 12)
    try {
      const {option, from} = getOption(view, 12, "SUM")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 12)
      expect(view.state.doc.toString()).toBe("EVALUATE SUM(column)")
      expect(selectedText(view)).toBe("column")
    } finally {
      view.destroy()
    }
  })

  it("inserts multiple placeholders for multi-parameter functions", () => {
    const view = setup("EVALUATE FILT", 13)
    try {
      const {option, from} = getOption(view, 13, "FILTER")
      expect(option.detail).toBe("FILTER(<table>,<filter>)")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 13)
      expect(view.state.doc.toString()).toBe("EVALUATE FILTER(table, filter)")
      // First placeholder is selected; Tab would move to "filter".
      expect(selectedText(view)).toBe("table")
    } finally {
      view.destroy()
    }
  })

  it("inserts only required parameters (IF omits the optional third)", () => {
    const view = setup("EVALUATE I", 10)
    try {
      const {option, from} = getOption(view, 10, "IF")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 10)
      expect(view.state.doc.toString()).toBe("EVALUATE IF(logical_test, value_if_true)")
      expect(selectedText(view)).toBe("logical_test")
    } finally {
      view.destroy()
    }
  })

  it("inserts plain parens for functions with no required parameters", () => {
    const view = setup("EVALUATE P", 10)
    try {
      const {option, from} = getOption(view, 10, "PI")
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, 10)
      expect(view.state.doc.toString()).toBe("EVALUATE PI()")
      // Cursor after the closing paren (no placeholder to select).
      expect(view.state.selection.main.anchor).toBe(13)
    } finally {
      view.destroy()
    }
  })

  it("completes dotted INFO function names with their snippet", () => {
    const doc = "EVALUATE INFO.COL"
    const view = setup(doc, doc.length)
    try {
      const {option, from} = getOption(view, doc.length, "INFO.COLUMNS")
      expect(from).toBe(9)
      const applyFn = option.apply as (v: EditorView, c: Completion, f: number, t: number) => void
      applyFn(view, option, from, doc.length)
      // INFO.COLUMNS has only optional params → plain parens.
      expect(view.state.doc.toString()).toBe("EVALUATE INFO.COLUMNS()")
    } finally {
      view.destroy()
    }
  })

  it("shows the documented signature as completion detail", () => {
    const view = setup("EVALUATE SU", 11)
    try {
      const {option} = getOption(view, 11, "SUM")
      expect(option.detail).toBe("SUM(<column>)")
      const {option: calcOption} = getOption(view, 11, "CALCULATE")
      expect(calcOption.detail).toBe("CALCULATE(<expression>[, <filter1> [, <filter2> [, …]]])")
    } finally {
      view.destroy()
    }
  })
})

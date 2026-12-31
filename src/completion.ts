import {
  Completion,
  CompletionContext,
  CompletionResult,
  CompletionSection,
  CompletionSource,
  ifNotIn,
  pickedCompletion,
  snippet
} from "@codemirror/autocomplete"
import type {EditorView} from "@codemirror/view"
import {DaxFunctionCategory, daxCategoryLabels, daxFunctions} from "./dax-functions"
import {getDaxSignature} from "./dax-signatures"

// Syntax nodes inside which function-name completion must not fire:
// string literals, comments, bracketed column/measure references,
// quoted table names and XMLA parameters.
const NO_COMPLETION_NODES = ["String", "LineComment", "BracketName", "QuotedName", "Parameter"]

// Categories ordered from most to least commonly used, which drives
// the section ordering in the completion picker.
const categoryOrder: readonly DaxFunctionCategory[] = [
  "aggregation",
  "filter",
  "time-intelligence",
  "table-manipulation",
  "logical",
  "text",
  "date-and-time",
  "math-and-trig",
  "statistical",
  "information",
  "relationship",
  "parent-and-child",
  "financial",
  "info",
  "other"
]

const sections = Object.fromEntries(
  categoryOrder.map((cat, i) => [cat, {name: daxCategoryLabels[cat], rank: i * 10} as CompletionSection])
) as Record<DaxFunctionCategory, CompletionSection>

// Fallback apply for functions without a known signature: insert the name
// followed by a pair of parentheses, cursor placed between them.
// This is especially usefull when the user wants to use User Defined Functions
// (https://learn.microsoft.com/en-us/dax/best-practices/dax-user-defined-functions)
// When the user has already typed the opening parenthesis, only the name is inserted.
function applyPlainParens(view: EditorView, completion: Completion, from: number, to: number): void {
  const name = completion.label
  const nextChar = view.state.sliceDoc(to, to + 1)
  const hasOpenParen = nextChar === "("
  const insert = hasOpenParen ? name : `${name}()`
  const cursor = hasOpenParen ? from + name.length : from + name.length + 1
  view.dispatch({
    changes: {from, to, insert},
    selection: {anchor: cursor},
    annotations: [pickedCompletion.of(completion)]
  })
}

/**
 * Build an apply function for a function completion. When a signature is
 * known, the apply inserts a snippet with navigable placeholders for the
 * required parameters (e.g. "SUM(${column})"). Any opening parenthesis
 * already typed by the user is consumed to avoid duplication.
 *
 * When no signature is available, falls back to plain "NAME()" insertion.
 */
function buildApply(name: string): Completion["apply"] {
  const sig = getDaxSignature(name)
  if (!sig) return applyPlainParens

  const snippetApply = snippet(sig.snippet)
  return (view: EditorView, completion: Completion, from: number, to: number) => {
    let effectiveTo = to
    // Consume an already-typed opening parenthesis (and its closing match)
    // so the snippet's own parens don't duplicate them.
    if (view.state.sliceDoc(effectiveTo, effectiveTo + 1) === "(") {
      effectiveTo++
      if (view.state.sliceDoc(effectiveTo, effectiveTo + 1) === ")") {
        effectiveTo++
      }
    }
    snippetApply(view, completion, from, effectiveTo)
  }
}

// Pre-built completion options: one per built-in function, grouped into
// per-category sections. Built once at module load since the data is static.
// The `detail` shows the documented signature when available.
const functionOptions: readonly Completion[] = daxFunctions.map((fn) => {
  const daxSignature = getDaxSignature(fn.name)
  return {
    label: fn.name,
    type: "function",
    section: sections[fn.category],
    detail: daxSignature?.raw,
    apply: buildApply(fn.name)
  }
})

/**
 * Actual auto comple function, assumes the current identifier is a keyword or a function.
 * @param context the completion context as per codemirror API
 */
function completeDaxFunctions(context: CompletionContext): CompletionResult | null {
  // DAX identifiers may contain dots (INFO.COLUMNS, BETA.DIST, STDEV.P...),
  // so the match pattern includes them.
  const potentialDotedIdentifier = context.matchBefore(/[A-Za-z_][A-Za-z0-9_.]*/)
  if (!potentialDotedIdentifier) {
    // No identifier character before the cursor: only fire on explicit
    // invocation (Ctrl+Space), completing at the cursor position.
    if (!context.explicit) return null
    return {from: context.pos, options: functionOptions}
  }
  return {
    from: potentialDotedIdentifier.from,
    options: functionOptions
  }
}

/// Autocompletion source for built-in DAX functions.
///
/// Wired into the language data of `MsDaxLanguage`, so the standard
/// `autocompletion()` extension (from `@codemirror/autocomplete`, usually
/// included via `basicSetup`) picks it up automatically in DAX documents.
/// Matching is case-insensitive, as DAX function names are.
export const daxFunctionCompletion: CompletionSource = ifNotIn(NO_COMPLETION_NODES, completeDaxFunctions)

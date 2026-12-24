import {
  Completion, CompletionContext, CompletionResult, CompletionSection,
  CompletionSource, ifNotIn, pickedCompletion
} from "@codemirror/autocomplete"
import type {EditorView} from "@codemirror/view"
import {
  DaxFunctionCategory, daxCategoryLabels, daxFunctions
} from "./dax-functions"

// Syntax nodes inside which function-name completion must not fire:
// string literals, comments, bracketed column/measure references,
// quoted table names and XMLA parameters.
const NO_COMPLETION_NODES = [
  "String", "LineComment", "BracketName", "QuotedName", "Parameter"
]

// Categories ordered from most to least commonly used, which drives
// the section ordering in the completion picker.
const categoryOrder: readonly DaxFunctionCategory[] = [
  "aggregation", "filter", "time-intelligence", "table-manipulation",
  "logical", "text", "date-and-time", "math-and-trig", "statistical",
  "information", "relationship", "parent-and-child", "financial",
  "info", "other"
]

const sections = Object.fromEntries(
  categoryOrder.map((cat, i) =>
    [cat, {name: daxCategoryLabels[cat], rank: i * 10} as CompletionSection]
  )
) as Record<DaxFunctionCategory, CompletionSection>

// Insert the function name followed by a pair of parentheses, with the
// cursor placed between them. When the user has already typed the
// opening parenthesis, only the name is inserted to avoid a duplicate.
function applyFunction(view: EditorView, completion: Completion, from: number, to: number): void {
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

// Pre-built completion options: one per built-in function, grouped into
// per-category sections. Built once at module load since the data is static.
const functionOptions: readonly Completion[] = daxFunctions.map(fn => ({
  label: fn.name,
  type: "function",
  section: sections[fn.category],
  apply: applyFunction
}))

function completeDaxFunctions(context: CompletionContext): CompletionResult | null {
  // DAX identifiers may contain dots (INFO.COLUMNS, BETA.DIST, STDEV.P...),
  // so the match pattern includes them.
  const word = context.matchBefore(/[A-Za-z_][A-Za-z0-9_.]*/)
  if (!word) {
    // No identifier character before the cursor: only fire on explicit
    // invocation (Ctrl+Space), completing at the cursor position.
    if (!context.explicit) return null
    return {from: context.pos, options: functionOptions}
  }
  return {
    from: word.from,
    options: functionOptions
  }
}

/// Autocompletion source for built-in DAX functions.
///
/// Wired into the language data of `MsDaxLanguage`, so the standard
/// `autocompletion()` extension (from `@codemirror/autocomplete`, usually
/// included via `basicSetup`) picks it up automatically in DAX documents.
/// Matching is case-insensitive, as DAX function names are.
export const daxFunctionCompletion: CompletionSource = ifNotIn(
  NO_COMPLETION_NODES,
  completeDaxFunctions
)

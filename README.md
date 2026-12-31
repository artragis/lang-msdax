# codemirror-lang-msdax

[![CI](https://github.com/artragis/lang-msdax/actions/workflows/ci.yml/badge.svg)](https://github.com/artragis/lang-msdax/actions/workflows/ci.yml)

[DAX](https://learn.microsoft.com/en-us/dax/) (Data Analysis Expressions) language support for [CodeMirror 6](https://codemirror.net), built on a [Lezer](https://lezer.codemirror.net) grammar. DAX is the query and formula language used in Power BI and Analysis Services tabular models.

**Demo: [artragis.github.io/lang-msdax](https://artragis.github.io/lang-msdax/)**

## Features

- Syntax hightlighting
- Auto complete of built-in functions

## Supported syntax

- Query structure: `DEFINE` blocks (`MEASURE`, `VAR`, `TABLE`, `COLUMN`), `EVALUATE` statements (multiple per query), `ORDER BY` with `ASC`/`DESC`, `START AT` (including `@parameters`)
- `VAR ... RETURN ...` expressions, chained and nested, in any expression position
- Full expression grammar with DAX operator precedence: `^`, unary `-`/`+`, `*` `/`, `+` `-`, `&`, comparisons (`=`, `==`, `<>`, `<`, `>`, `<=`, `>=`, `IN`), `NOT`, `&&`, `||`
- Function calls (including dotted names such as `INFO.COLUMNS()`), table constructors `{...}` with row tuples `(...)`, parenthesized expressions
- References: `'Quoted Table'[Column]`, `Table[Column]`, `[Measure]`, `'Quoted Table'`, unquoted identifiers, `@parameters`
- Literals: strings with `""` escapes, numbers (decimals, `.5`, scientific notation), quoted names with `''` escapes, bracketed names with `]]` escapes
- Line comments `//` and `--`
- Case-insensitive keywords (`EVALUATE`, `evaluate`, `Evaluate` are equivalent) without breaking identifiers that start with a keyword (`VARIABLE`, `OrderDetails`, ...)

## Autocompletion

The package provides a completion source for **all built-in DAX functions** (extracted from the [Microsoft Learn DAX function reference](https://learn.microsoft.com/en-us/dax/dax-function-reference)).
It is wired into the language data, so the standard `autocompletion()` extension (included in `basicSetup`) picks it up automatically:

- **Case-insensitive matching**: typing `sum` suggests `SUM`, `SUMX`, ... (DAX function names are case-insensitive)
- **Dotted names supported**: `INFO.COLUMNS`, `BETA.DIST`, `STDEV.P`, ...
- **Categorized sections**: completions are grouped by Microsoft category (Aggregation, Filter, Time intelligence, ...)
- **Signature snippets**: accepting a completion inserts a snippet with navigable placeholders for the required parameters — e.g.
  `SUM(`**`column`**`)` or `FILTER(`**`table`**`, `**`filter`**`)`. Tab moves between placeholders.
  Optional parameters are omitted (they can be added manually). Already-typed parentheses are consumed to avoid duplication.
- **Signature display**: the documented signature (e.g. `SUM(<column>)`) is shown as the completion detail.
- **Context-aware**: does not fire inside string literals, comments, bracketed column references (`[...]`), quoted table names (`'...'`), or `@parameters`

The data modules (`src/dax-functions.ts` and `src/dax-signatures.ts`) are pure data with no CodeMirror imports, and can be reused for hover tooltips, documentation panels, etc. The package also exports `daxFunctions`, `daxFunctionNames`, `daxFunctionIndex`, `lookupDaxFunction()`, `daxCategoryLabels`, `daxSignatures`, `daxSignatureIndex` and `getDaxSignature()` for consumers who want to build their own UI on top of the function data.

Signatures are extracted from the Microsoft Learn documentation by `scripts/extract-signatures.mjs` (re-runnable to refresh from live docs). 
The signature parser handles the documentation's mini-language: `<param>` required parameters, `[...]` optional groups, `…` repetition, `<a> or <b>` alternatives, and Excel-legacy bare-word styles.
The extraction date is baked into the data — check `getSignatureExtractionDate()` (or the `DAX_SIGNATURES_EXTRACTION_DATE` constant) to know how fresh the reference is.
Updating the extracted signatures leads to new "minor" versions in the semantic versioning (major.minor.fix).

## Usage
Just install the package and import the extension:
```bash
npm install codemirror-lang-msdax
```

Then import the extension and use it in your EditorView constructor:
```ts
import {EditorView, basicSetup} from "codemirror"
import {msdax} from "codemirror-lang-msdax"

new EditorView({
  parent: document.body,
  doc: "EVALUATE FILTER(Sales, [Amount] > 0)",
  extensions: [basicSetup, msdax()]
})
```

The package exports `msdax()` (a `LanguageSupport`) and `MsDaxLanguage` (the `LRLanguage`),
as well as the completion source `daxFunctionCompletion`, the function data
(`daxFunctions`, `daxFunctionNames`, `daxFunctionIndex`, `lookupDaxFunction`, `daxCategoryLabels`),
and the signature data (`daxSignatures`, `daxSignatureIndex`, `getDaxSignature`, `getSignatureExtractionDate`).
Highlighting uses the standard [Lezer highlighting tags](https://lezer.codemirror.net/docs/ref/#highlight.tags),
so any CodeMirror theme work.

## Development

```sh
npm install        # installs deps and builds dist/ (prepare script)
npm run generate   # compile src/syntax.grammar to src/parser.ts (+ parser.terms.ts)
npm run build      # generate + bundle dist/ (ESM, CJS, d.ts) with rollup
npm test           # build + run the vitest suite
npm run typecheck  # tsc --noEmit on src/
npm run lint       # ESLint checks
npm run format     # check formatting with Prettier
npm run format:write # apply Prettier formatting
npm run demo:dev   # serve the demo site (http://localhost:5173)
npm run demo:build # build the demo site to demo/dist/
```

TypeScript 7 is run through `@typescript/native` (`tsc`). The `typescript` dependency is aliased to `@typescript/typescript6` because `@rollup/plugin-typescript` and `typescript-eslint` still require the TypeScript 6 JavaScript API; `tsc6` remains available for that compatibility compiler.

### Project layout

```
src/syntax.grammar     Lezer grammar for DAX
src/tokens.ts          external token specializer: case-insensitive keywords
src/index.ts           LRLanguage definition, styleTags, msdax()
src/dax-functions.ts   built-in DAX function data (pure data, no CodeMirror imports)
src/dax-signatures.ts  function signatures + snippet templates (generated, pure data)
src/completion.ts      autocompletion source with signature snippets
src/parser.ts          generated by `npm run generate` (git-ignored)
scripts/               build-time tools (signature extraction, parser)
test/                  vitest suite (grammar, queries, highlighting, completion, signatures, EditorView)
demo/                  Vite demo site (CodeMirror + this plugin), deployed to GitHub Pages
```

### How the grammar handles keywords

DAX keywords are case-insensitive, which plain Lezer tokens cannot express .
Instead, the grammar declares a single `Identifier` token and an `@external specialize` hook: every identifier read by the tokenizer is passed 
to `specializeIdent` in `src/tokens.ts`, which returns the term id of the matching keyword token when the lowercased 
text is a keyword, or `-1` to keep a plain identifier. 
Keyword term ids are imported from the generated `src/parser.terms.ts`.

### Tests

- `test/cases.txt` + `test/grammar.test.ts`: exact parse-tree cases (Lezer `fileTests`, run in strict mode)
- `test/queries.test.ts`: a battery of complete, realistic DAX queries (including examples from the Microsoft docs) that must parse without error nodes, plus structural assertions (case-insensitivity, keyword-prefix identifiers, comments, operators)
- `test/highlight.test.ts`: verifies the `styleTags` mapping by running the highlighting pipeline and checking the tags produced for each construct
- `test/completion.test.ts`: unit tests for the function data module and the completion source (matching, context detection, case-insensitivity)
- `test/completion-apply.test.ts`: end-to-end tests (jsdom) for the snippet `apply` behavior 
   (placeholder insertion, parenthesis consumption, multi-field snippets, dotted names)
- `test/signatures.test.ts`: validates the generated signature data (snippet templates, parameter parsing, alternatives, edge cases)
- `test/editor.test.ts`: end-to-end check that a real `EditorView` (jsdom) renders a query with highlighting classes
- `test/dist.test.ts`: smoke test against the built `dist/` artifact

## License

MIT

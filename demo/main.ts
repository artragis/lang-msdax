import {EditorView, basicSetup} from "codemirror"
import {HighlightStyle, syntaxHighlighting} from "@codemirror/language"
import {tags as t} from "@lezer/highlight"
import {msdax} from "../src/index"

// A dark, One Dark–inspired theme that maps the standard Lezer tags
// produced by the msdax language package.
const daxHighlight = HighlightStyle.define([
  {tag: [t.keyword, t.definitionKeyword, t.operatorKeyword, t.controlKeyword], color: "#c678dd"},
  {tag: t.function(t.variableName), color: "#61afef"},
  {tag: t.namespace, color: "#e5c07b"},
  {tag: t.propertyName, color: "#56b6c2"},
  {tag: t.variableName, color: "#d19a66"},
  {tag: t.string, color: "#98c379"},
  {tag: t.number, color: "#d19a66"},
  {tag: t.lineComment, color: "#5c6370", fontStyle: "italic"},
  {tag: [t.arithmeticOperator, t.logicOperator, t.compareOperator, t.operator], color: "#56b6c2"},
  {tag: [t.paren, t.brace, t.separator, t.punctuation], color: "#abb2bf"}
])

const editorTheme = EditorView.theme({
  "&": {backgroundColor: "#282c34", color: "#abb2bf", fontSize: "14px"},
  ".cm-content": {fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", padding: "12px 0"},
  ".cm-gutters": {backgroundColor: "#282c34", color: "#5c6370", border: "none"},
  ".cm-activeLine": {backgroundColor: "#2c313a"},
  ".cm-activeLineGutter": {backgroundColor: "#2c313a", color: "#abb2bf"},
  "&.cm-focused": {outline: "none"},
  ".cm-cursor": {borderLeftColor: "#528bff"},
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": {backgroundColor: "#3e4451"}
}, {dark: true})

const sampleQuery = `// Welcome! This query is parsed by the msdax Lezer grammar.
// Keywords are case-insensitive: try typing "evaluate" in lowercase.
DEFINE
    VAR _minYear = MIN('Date'[Fiscal Year])
    MEASURE 'Sales'[Total Sales] = SUM('Sales'[Amount])
    MEASURE 'Sales'[Avg Per Customer] =
        DIVIDE([Total Sales], DISTINCTCOUNT('Sales'[CustomerKey]), 0)

EVALUATE
    SUMMARIZECOLUMNS(
        'Date'[Fiscal Year],
        'Product'[Category],
        // Table constructors and the IN operator
        FILTER(VALUES('Product'[Color]), 'Product'[Color] IN {"Red", "Blue"}),
        "Total Sales", [Total Sales],
        "Avg / Customer", [Avg Per Customer]
    )
    ORDER BY 'Date'[Fiscal Year] DESC, [Total Sales] DESC

-- Variables, operators and functions
EVALUATE
    VAR TopProducts = TOPN(10, 'Product', [Total Sales], DESC)
    RETURN
        SELECTCOLUMNS(
            FILTER(TopProducts, [Total Sales] > 1000 && NOT [Discontinued]),
            "Product", 'Product'[ProductName],
            "Sales", [Total Sales] * 1.5,
            "Label", "Top ""seller"""
        )
`

new EditorView({
  parent: document.getElementById("editor")!,
  doc: sampleQuery,
  extensions: [
    basicSetup,
    msdax(),
    syntaxHighlighting(daxHighlight),
    editorTheme,
    EditorView.lineWrapping
  ]
})

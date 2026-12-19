import {describe, expect, it} from "vitest"
import type {Tree} from "@lezer/common"
import {LanguageSupport} from "@codemirror/language"
import {MsDaxLanguage, msdax} from "../src/index"

const parser = MsDaxLanguage.parser

function nodeNames(tree: Tree): string[] {
  const names: string[] = []
  tree.iterate({enter: node => { names.push(node.name) }})
  return names
}

function parse(src: string): Tree {
  return parser.parse(src)
}

// Complete, realistic DAX queries. Each must parse without any error
// node (⚠) in the tree.
const queries: {[name: string]: string} = {
  "simple table": "EVALUATE Sales",
  "quoted table": "EVALUATE 'Sales Order'",
  "lowercase keywords": "evaluate sales",
  "mixed case keywords": "Evaluate SALES",
  "filter": "EVALUATE FILTER(Sales, [Amount] > 0)",
  "identifiers starting with a keyword": "EVALUATE VARIABLE\nEVALUATE VarTotal\nEVALUATE OrderDetails\nEVALUATE Orders",
  "INFO functions": "EVALUATE INFO.COLUMNS()\nEVALUATE INFO.VIEW()",
  "var return": "EVALUATE VAR x = 1 RETURN {x}",
  "var return chain": "EVALUATE VAR a = 1 VAR b = 2 RETURN {a + b}",
  "nested var": "EVALUATE VAR a = VAR b = 1 RETURN b RETURN {a}",
  "var in function argument": "EVALUATE SUMX(VAR t = FILTER(Sales, [Amount] > 0) RETURN t, [Amount])",
  "define measure": "DEFINE MEASURE 'Sales'[Total] = SUM('Sales'[Amount])\nEVALUATE 'Sales'",
  "define var": "DEFINE VAR _firstyear = MIN('Date'[Fiscal Year])\nEVALUATE 'Date'",
  "define var table column measure": [
    "DEFINE",
    "\tVAR _firstyear = MIN('Date'[Fiscal Year])",
    "\tVAR _lastyear = MAX('Date'[Fiscal Year])",
    "\tTABLE 'Unbought products' = FILTER('Product', [Orders] + 0 = 0)",
    "\tCOLUMN 'Unbought products'[Year Range] = _firstyear & \" - \" & _lastyear",
    "\tMEASURE 'Unbought products'[Unbought products] = COUNTROWS('Unbought products')",
    "EVALUATE 'Unbought products'",
    "EVALUATE {[Unbought products]}"
  ].join("\n"),
  "multiple measures": [
    "DEFINE",
    "\tMEASURE 'Pick a sales measure'[Orders] = DISTINCTCOUNT('Sales Order'[Sales Order])",
    "\tMEASURE 'Pick a sales measure'[Customers] = CALCULATE(COUNTROWS(Customer), FILTER('Sales', [Orders] > 0))",
    "\tMEASURE 'Pick a sales measure'[Orders per Customer] = DIVIDE([Orders], [Customers], 0)",
    "EVALUATE SUMMARIZECOLUMNS('Date'[Fiscal Year], \"Orders\", [Orders], \"Customers\", [Customers])"
  ].join("\n"),
  "order by": "EVALUATE 'Sales Order' ORDER BY 'Sales Order'[Sales Order] ASC",
  "order by multiple columns": "EVALUATE 'Sales Order' ORDER BY 'Sales Order'[A] ASC, 'Sales Order'[B] DESC",
  "order by start at": "EVALUATE 'Sales Order' ORDER BY 'Sales Order'[Sales Order] ASC START AT \"SO43661\"",
  "order by start at parameters": "EVALUATE 'Sales Order' ORDER BY [X] START AT @p1, @p2",
  "multiple evaluate statements": "EVALUATE Sales\nEVALUATE 'Product'",
  "table constructor with measure": "EVALUATE {[Total Sales]}",
  "table constructor with function": "EVALUATE {COUNTROWS('Sales')}",
  "table constructor with tuples": "EVALUATE {(\"A\", 1), (\"B\", 2)}",
  "in operator": "EVALUATE FILTER('Product', 'Product'[Color] IN {\"Red\", \"Blue\", \"Black\"})",
  "not as function": "EVALUATE FILTER('Product', NOT([Discontinued]))",
  "not as operator": "EVALUATE FILTER('Product', NOT [Discontinued] = TRUE())",
  "logical operators": "EVALUATE FILTER(Sales, ([Region] = \"France\") && ([BikeBuyer] = \"yes\") || [Amount] > 100)",
  "strict equal": "EVALUATE FILTER(Sales, [Region] == \"USA\")",
  "not equal": "EVALUATE FILTER(Sales, [Region] <> \"USA\")",
  "comparison operators": "EVALUATE FILTER(Sales, [Amount] >= 20000 && [Amount] <= 100)",
  "arithmetic precedence": "EVALUATE {1 + 2 * 3}",
  "power and unary minus": "EVALUATE {-2^2}\nEVALUATE {2^-1}\nEVALUATE {(-2)^2}",
  "concatenation": "EVALUATE {[Region] & \", \" & [City]}",
  "topn with asc": "EVALUATE TOPN(100, 'Sales Order', 'Sales Order'[SalesOrderLineKey], ASC)",
  "topn with desc": "EVALUATE TOPN(10, Sales, [Amount], DESC)",
  "line comments": "// line comment\n-- another comment\nEVALUATE Sales // trailing\nEVALUATE 'Product' -- trailing too",
  "comment between tokens": "EVALUATE -- comment\nSales",
  "division": "EVALUATE {10 / 2}",
  "division followed by comment": "EVALUATE {10 / 2} // done",
  "minus and unary minus": "EVALUATE {10 - 2}\nEVALUATE {10 - -2}",
  "string with escaped quote": "EVALUATE {\"a\"\"b\"}",
  "quoted name with escaped quote": "EVALUATE 'it''s'",
  "bracket name with escaped bracket": "EVALUATE [a]]b]",
  "numbers": "EVALUATE {1.5}\nEVALUATE {.5}\nEVALUATE {1.}\nEVALUATE {1e10}\nEVALUATE {1.5E-5}\nEVALUATE {42}",
  "column refs": "EVALUATE SUMX(Sales, Sales[Amount] * 'Tax Rate'[Pct] * [Multiplier])",
  "parenthesized expression": "EVALUATE {(5+2)*3}",
  "empty argument list": "EVALUATE {PI()}",
  "nested functions": "EVALUATE ADDCOLUMNS(FILTER(VALUES('Product'[Category]), [Category] = \"Clothing\"), \"Orders\", [Orders])",
  "summarizecolumns from MS docs": [
    "EVALUATE",
    "\tSUMMARIZECOLUMNS(",
    "\t\t// Group by columns",
    "\t\t'Date'[Month Name],",
    "\t\t'Date'[Month of Year],",
    "\t\t'Product'[Category],",
    "",
    "\t\t// Optional filters",
    "\t\tFILTER(",
    "\t\t\tVALUES('Product'[Category]),",
    "\t\t\t[Category] = \"Clothing\"",
    "\t\t),",
    "",
    "\t\t// Measures or explicit DAX formulas",
    "\t\t\"Orders\", [Orders],",
    "\t\t\"Avg Profit per Order\", DIVIDE(",
    "\t\t\t[Total Sales Profit],",
    "\t\t\t[Orders]",
    "\t\t)",
    "\t)",
    "\t// sort",
    "\tORDER BY 'Date'[Month of Year] ASC"
  ].join("\n"),
  "datatable": "EVALUATE DATATABLE(\"Name\", STRING, \"Age\", INTEGER, {{\"Alice\", 30}, {\"Bob\", 25}})",
  "row": "EVALUATE ROW(\"A\", 1, \"B\", 2)",
  "union": "EVALUATE UNION(ROW(\"x\", 1), ROW(\"y\", 2))",
  "calculate in measure": "DEFINE MEASURE Sales[Total] = CALCULATE(SUM(Sales[Amount]), 'Date'[Year] = 2024)\nEVALUATE {Sales[Total]}",
  "var in measure body": "DEFINE MEASURE Sales[YoY] = VAR Sales = SUM(Sales[Amount]) VAR SalesLastYear = CALCULATE(SUM(Sales[Amount]), SAMEPERIODLASTYEAR('Date'[Date])) RETURN IF(Sales && SalesLastYear, DIVIDE(Sales - SalesLastYear, SalesLastYear))\nEVALUATE {Sales[YoY]}",
  "blank and true": "EVALUATE FILTER(Sales, [Amount] > BLANK() && [Flag] = TRUE())",
  "deeply nested": "EVALUATE FILTER(FILTER(FILTER(Sales, [A] > 1), [B] < 2), [C] = 3)"
}

describe("complete DAX queries", () => {
  for (const [name, src] of Object.entries(queries)) {
    it(name, () => {
      const tree = parse(src)
      expect(tree.toString(), `unexpected error node while parsing:\n${src}`).not.toContain("⚠")
    })
  }
})

describe("language structure", () => {
  it("exposes a named language and a language support", () => {
    expect(MsDaxLanguage.name).toBe("msdax")
    expect(msdax()).toBeInstanceOf(LanguageSupport)
  })

  it("recognizes keywords case-insensitively", () => {
    for (const kw of ["EVALUATE", "evaluate", "Evaluate", "eVaLuAtE"]) {
      expect(nodeNames(parse(`${kw} Sales`))).toContain("KwEvaluate")
    }
    for (const kw of ["VAR", "var", "Var"]) {
      expect(nodeNames(parse(`EVALUATE ${kw} x = 1 RETURN {x}`))).toContain("KwVar")
    }
  })

  it("keeps identifiers that start with a keyword as identifiers", () => {
    for (const name of ["VARIABLE", "VarTotal", "OrderDetails", "Orders", "RETURNING", "INVOICE"]) {
      const names = nodeNames(parse(`EVALUATE ${name}`))
      expect(names).toContain("Identifier")
      expect(names).not.toContain("KwVar")
      expect(names).not.toContain("KwOrder")
      expect(names).not.toContain("KwReturn")
      expect(names).not.toContain("KwIn")
    }
  })

  it("produces comment nodes for // and -- comments", () => {
    const names = nodeNames(parse("// a\nEVALUATE Sales -- b"))
    expect(names.filter(n => n === "LineComment")).toHaveLength(2)
  })

  it("parses operators with the DAX precedence levels", () => {
    // ^ binds tighter than unary minus: -2^2 is -(2^2)
    expect(nodeNames(parse("EVALUATE {-2^2}"))).toEqual(
      expect.arrayContaining(["KwEvaluate", "Number", "Power", "Minus"])
    )
    expect(nodeNames(parse("EVALUATE {[A] = 1 && [B] = 2 || [C] = 3}"))).toEqual(
      expect.arrayContaining(["AndOp", "OrOp", "Equal"])
    )
  })

  it("parses ASC/DESC both as order direction and as function argument", () => {
    expect(nodeNames(parse("EVALUATE Sales ORDER BY [X] ASC"))).toContain("KwAsc")
    expect(nodeNames(parse("EVALUATE TOPN(10, Sales, [X], DESC)"))).toContain("KwDesc")
  })
})

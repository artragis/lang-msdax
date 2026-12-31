import type {Stack} from "@lezer/lr"
import {
  KwEvaluate,
  KwDefine,
  KwMeasure,
  KwVar,
  KwReturn,
  KwTable,
  KwColumn,
  KwOrder,
  KwBy,
  KwAsc,
  KwDesc,
  KwStart,
  KwAt,
  KwIn,
  KwNot
} from "./parser.terms"

// DAX keywords are case-insensitive ("EVALUATE", "evaluate" and
// "Evaluate" are equivalent). The grammar declares a single Identifier
// token and routes every identifier through this specializer, which
// returns the term id of the matching keyword token, or -1 to keep the
// plain Identifier token. Matching on the lowercased text means
// identifiers that merely *start* with a keyword ( "VARIABLE",
// "OrderDetails"...) are left untouched.
const keywordIds: {[key: string]: number} = {
  evaluate: KwEvaluate,
  define: KwDefine,
  measure: KwMeasure,
  var: KwVar,
  return: KwReturn,
  table: KwTable,
  column: KwColumn,
  order: KwOrder,
  by: KwBy,
  asc: KwAsc,
  desc: KwDesc,
  start: KwStart,
  at: KwAt,
  in: KwIn,
  not: KwNot
}

export function specializeIdent(value: string, _stack: Stack): number {
  const id = keywordIds[value.toLowerCase()]
  return id === undefined ? -1 : id
}

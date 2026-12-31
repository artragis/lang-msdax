import {parser} from "./parser"
import {
  LRLanguage,
  LanguageSupport,
  indentNodeProp,
  foldNodeProp,
  foldInside,
  delimitedIndent
} from "@codemirror/language"
import {styleTags, tags as t} from "@lezer/highlight"
import {daxFunctionCompletion} from "./completion"

export const MsDaxLanguage = LRLanguage.define({
  name: "msdax",
  parser: parser.configure({
    props: [
      indentNodeProp.add({
        FunctionCall: delimitedIndent({closing: ")", align: false}),
        ParenExpr: delimitedIndent({closing: ")", align: false}),
        TableConstructor: delimitedIndent({closing: "}", align: false})
      }),
      foldNodeProp.add({
        FunctionCall: foldInside,
        ParenExpr: foldInside,
        TableConstructor: foldInside
      }),
      styleTags({
        "KwEvaluate KwOrder KwBy KwStart KwAt KwAsc KwDesc": t.keyword,
        "KwDefine KwMeasure KwVar KwReturn KwTable KwColumn": t.definitionKeyword,
        "KwIn KwNot": t.operatorKeyword,
        "FunctionCall/Identifier": t.function(t.variableName),
        "ColumnRef/Identifier ColumnRef/QuotedName": t.namespace,
        Identifier: t.variableName,
        QuotedName: t.namespace,
        BracketName: t.propertyName,
        Parameter: t.variableName,
        String: t.string,
        Number: t.number,
        LineComment: t.lineComment,
        "Plus Minus Times Divide Power": t.arithmeticOperator,
        ConcatOp: t.operator,
        "AndOp OrOp": t.logicOperator,
        "Equal StrictEqual NotEqual Less Greater LessEqual GreaterEqual": t.compareOperator,
        "( )": t.paren,
        "{ }": t.brace,
        ",": t.separator
      })
    ]
  }),
  languageData: {
    commentTokens: {line: "//"},
    autocomplete: daxFunctionCompletion
  }
})

/// DAX language support for CodeMirror 6.
export function msdax(): LanguageSupport {
  return new LanguageSupport(MsDaxLanguage)
}

export {daxFunctionCompletion} from "./completion"
export {daxFunctions, daxFunctionNames, daxFunctionIndex, daxCategoryLabels, lookupDaxFunction} from "./dax-functions"
export type {DaxFunctionInfo, DaxFunctionCategory} from "./dax-functions"
export {
  daxSignatures,
  daxSignatureIndex,
  getDaxSignature,
  DAX_SIGNATURES_EXTRACTION_DATE,
  getSignatureExtractionDate
} from "./dax-signatures"
export type {DaxSignatureInfo, DaxParameterInfo} from "./dax-signatures"

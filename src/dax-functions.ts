// DAX built-in function data, extracted from the Microsoft Learn
// DAX function reference (https://learn.microsoft.com/en-us/dax/dax-function-reference).
// Pure data module: no CodeMirror imports, so it can be reused by
// completion, hover tooltips, documentation panels, etc.

export type DaxFunctionCategory =
  | "aggregation"
  | "filter"
  | "time-intelligence"
  | "table-manipulation"
  | "logical"
  | "text"
  | "date-and-time"
  | "math-and-trig"
  | "statistical"
  | "information"
  | "relationship"
  | "parent-and-child"
  | "financial"
  | "info"
  | "other"

export interface DaxFunctionInfo {
  /** Canonical function name, uppercase (DAX convention). */
  name: string
  /** Microsoft Learn category this function belongs to. */
  category: DaxFunctionCategory
}

/** Human-readable label for each category. */
export const daxCategoryLabels: Record<DaxFunctionCategory, string> = {
  "aggregation": "Aggregation",
  "filter": "Filter",
  "time-intelligence": "Time intelligence",
  "table-manipulation": "Table manipulation",
  "logical": "Logical",
  "text": "Text",
  "date-and-time": "Date and time",
  "math-and-trig": "Math and trig",
  "statistical": "Statistical",
  "information": "Information",
  "relationship": "Relationship",
  "parent-and-child": "Parent and child",
  "financial": "Financial",
  "info": "Info (model metadata)",
  "other": "Other",
}

const aggregation: readonly string[] = [
  "APPROXIMATEDISTINCTCOUNT", "AVERAGE", "AVERAGEA", "AVERAGEX", "COUNT", "COUNTA",
  "COUNTAX", "COUNTBLANK", "COUNTROWS", "COUNTX", "DISTINCTCOUNT", "DISTINCTCOUNTNOBLANK",
  "MAX", "MAXA", "MAXX", "MIN", "MINA", "MINX",
  "PRODUCT", "PRODUCTX", "SUM", "SUMX",
]

const filter: readonly string[] = [
  "ALL", "ALLCROSSFILTERED", "ALLEXCEPT", "ALLNOBLANKROW", "ALLSELECTED", "CALCULATE",
  "CALCULATETABLE", "EARLIER", "EARLIEST", "FILTER", "FIRST", "INDEX",
  "KEEPFILTERS", "LAST", "LOOKUP", "LOOKUPWITHTOTALS", "LOOKUPVALUE", "MATCHBY",
  "MOVINGAVERAGE", "NEXT", "OFFSET", "ORDERBY", "PARTITIONBY", "PREVIOUS",
  "RANGE", "RANK", "REMOVEFILTERS", "ROWNUMBER", "RUNNINGSUM", "SELECTEDVALUE",
  "WINDOW",
]

const time_intelligence: readonly string[] = [
  "CLOSINGBALANCEWEEK", "CLOSINGBALANCEMONTH", "CLOSINGBALANCEQUARTER", "CLOSINGBALANCEYEAR", "DATEADD", "DATESBETWEEN",
  "DATESINPERIOD", "DATESWTD", "DATESMTD", "DATESQTD", "DATESYTD", "ENDOFWEEK",
  "ENDOFMONTH", "ENDOFQUARTER", "ENDOFYEAR", "FIRSTDATE", "LASTDATE", "NEXTDAY",
  "NEXTWEEK", "NEXTMONTH", "NEXTQUARTER", "NEXTYEAR", "OPENINGBALANCEWEEK", "OPENINGBALANCEMONTH",
  "OPENINGBALANCEQUARTER", "OPENINGBALANCEYEAR", "PARALLELPERIOD", "PREVIOUSDAY", "PREVIOUSWEEK", "PREVIOUSMONTH",
  "PREVIOUSQUARTER", "PREVIOUSYEAR", "SAMEPERIODLASTYEAR", "STARTOFWEEK", "STARTOFMONTH", "STARTOFQUARTER",
  "STARTOFYEAR", "TOTALWTD", "TOTALMTD", "TOTALQTD", "TOTALYTD",
]

const table_manipulation: readonly string[] = [
  "ADDCOLUMNS", "ADDMISSINGITEMS", "CROSSJOIN", "CURRENTGROUP", "DATATABLE", "DETAILROWS",
  "DISTINCT", "EXCEPT", "FILTERS", "GENERATE", "GENERATEALL", "GENERATESERIES",
  "GROUPBY", "IGNORE", "INTERSECT", "NATURALINNERJOIN", "NATURALLEFTOUTERJOIN", "ROLLUP",
  "ROLLUPADDISSUBTOTAL", "ROLLUPISSUBTOTAL", "ROLLUPGROUP", "ROW", "SELECTCOLUMNS", "SUBSTITUTEWITHINDEX",
  "SUMMARIZE", "SUMMARIZECOLUMNS", "TOPN", "TREATAS", "UNION", "VALUES",
]

const logical: readonly string[] = [
  "AND", "BITAND", "BITLSHIFT", "BITOR", "BITRSHIFT", "BITXOR",
  "COALESCE", "FALSE", "IF", "IF.EAGER", "IFERROR", "NOT",
  "OR", "SWITCH", "TRUE",
]

const text: readonly string[] = [
  "COMBINEVALUES", "CONCATENATE", "CONCATENATEX", "EXACT", "FIND", "FIXED",
  "FORMAT", "LEFT", "LEN", "LOWER", "MID", "REPLACE",
  "REPT", "RIGHT", "SEARCH", "SUBSTITUTE", "TRIM", "UNICHAR",
  "UNICODE", "UPPER", "VALUE",
]

const date_and_time: readonly string[] = [
  "CALENDAR", "CALENDARAUTO", "DATE", "DATEDIFF", "DATEVALUE", "DAY",
  "EDATE", "EOMONTH", "HOUR", "MINUTE", "MONTH", "NETWORKDAYS",
  "NOW", "QUARTER", "SECOND", "TIME", "TIMEVALUE", "TODAY",
  "UTCNOW", "UTCTODAY", "WEEKDAY", "WEEKNUM", "YEAR", "YEARFRAC",
]

const math_and_trig: readonly string[] = [
  "ABS", "ACOS", "ACOSH", "ACOT", "ACOTH", "ASIN",
  "ASINH", "ATAN", "ATANH", "CEILING", "CONVERT", "COS",
  "COSH", "COT", "COTH", "CURRENCY", "DEGREES", "DIVIDE",
  "EVEN", "EXP", "FACT", "FLOOR", "GCD", "INT",
  "ISO.CEILING", "LCM", "LN", "LOG", "LOG10", "MOD",
  "MROUND", "ODD", "PI", "POWER", "QUOTIENT", "RADIANS",
  "RAND", "RANDBETWEEN", "ROUND", "ROUNDDOWN", "ROUNDUP", "SIGN",
  "SIN", "SINH", "SQRT", "SQRTPI", "TAN", "TANH",
  "TRUNC",
]

const statistical: readonly string[] = [
  "BETA.DIST", "BETA.INV", "CHISQ.DIST", "CHISQ.DIST.RT", "CHISQ.INV", "CHISQ.INV.RT",
  "COMBIN", "COMBINA", "CONFIDENCE.NORM", "CONFIDENCE.T", "EXPON.DIST", "GEOMEAN",
  "GEOMEANX", "LINEST", "LINESTX", "MEDIAN", "MEDIANX", "NORM.DIST",
  "NORM.INV", "NORM.S.DIST", "NORM.S.INV", "PERCENTILE.EXC", "PERCENTILE.INC", "PERCENTILEX.EXC",
  "PERCENTILEX.INC", "PERMUT", "POISSON.DIST", "RANK.EQ", "RANKX", "SAMPLE",
  "STDEV.P", "STDEV.S", "STDEVX.P", "STDEVX.S", "T.DIST", "T.DIST.2T",
  "T.DIST.RT", "T.INV", "T.INV.2t", "VAR.P", "VAR.S", "VARX.P",
  "VARX.S",
]

const information: readonly string[] = [
  "COLUMNSTATISTICS", "CONTAINS", "CONTAINSROW", "CONTAINSSTRING", "CONTAINSSTRINGEXACT", "CUSTOMDATA",
  "HASONEFILTER", "HASONEVALUE", "ISAFTER", "ISBLANK", "ISBOOLEAN", "ISLOGICAL",
  "ISCROSSFILTERED", "ISCURRENCY", "ISDECIMAL", "ISDATETIME", "ISDOUBLE", "ISEMPTY",
  "ISERROR", "ISEVEN", "ISFILTERED", "ISINSCOPE", "ISINT64", "ISINTEGER",
  "ISNONTEXT", "ISNUMBER", "ISNUMERIC", "ISODD", "ISONORAFTER", "ISSELECTEDMEASURE",
  "ISSTRING", "ISTEXT", "ISSUBTOTAL", "NAMEOF", "NONVISUAL", "SELECTEDMEASURE",
  "SELECTEDMEASUREFORMATSTRING", "SELECTEDMEASURENAME", "TABLEOF", "TEXTCONTAINS", "TEXTSIMILARITY", "USERCULTURE",
  "USERNAME", "USEROBJECTID", "USERPRINCIPALNAME",
]

const relationship: readonly string[] = [
  "CROSSFILTER", "RELATED", "RELATEDTABLE", "USERELATIONSHIP",
]

const parent_and_child: readonly string[] = [
  "PATH", "PATHCONTAINS", "PATHITEM", "PATHITEMREVERSE", "PATHLENGTH",
]

const financial: readonly string[] = [
  "ACCRINT", "ACCRINTM", "AMORDEGRC", "AMORLINC", "COUPDAYBS", "COUPDAYS",
  "COUPDAYSNC", "COUPNCD", "COUPNUM", "COUPPCD", "CUMIPMT", "CUMPRINC",
  "DB", "DDB", "DISC", "DOLLARDE", "DOLLARFR", "DURATION",
  "EFFECT", "FV", "INTRATE", "IPMT", "ISPMT", "MDURATION",
  "NOMINAL", "NPER", "ODDFPRICE", "ODDFYIELD", "ODDLPRICE", "ODDLYIELD",
  "PDURATION", "PMT", "PPMT", "PRICE", "PRICEDISC", "PRICEMAT",
  "PV", "RATE", "RECEIVED", "RRI", "SLN", "SYD",
  "TBILLEQ", "TBILLPRICE", "TBILLYIELD", "VDB", "XIRR", "XNPV",
  "YIELD", "YIELDDISC", "YIELDMAT",
]

const info: readonly string[] = [
  "INFO.ALTERNATEOFDEFINITIONS", "INFO.ANNOTATIONS", "INFO.ATTRIBUTEHIERARCHIES", "INFO.ATTRIBUTEHIERARCHYSTORAGES", "INFO.CALCDEPENDENCY", "INFO.CALCULATIONGROUPS",
  "INFO.CALCULATIONITEMS", "INFO.CALENDARCOLUMNGROUPS", "INFO.CALENDARCOLUMNREFERENCES", "INFO.CALENDARS", "INFO.CATALOGS", "INFO.CHANGEDPROPERTIES",
  "INFO.COLUMNPARTITIONSTORAGES", "INFO.COLUMNPERMISSIONS", "INFO.COLUMNS", "INFO.COLUMNSTORAGES", "INFO.CSDLMETADATA", "INFO.CULTURES",
  "INFO.DATACOVERAGEDEFINITIONS", "INFO.DATASOURCES", "INFO.DELTATABLEMETADATASTORAGES", "INFO.DEPENDENCIES", "INFO.DETAILROWSDEFINITIONS", "INFO.DICTIONARYSTORAGES",
  "INFO.EXCLUDEDARTIFACTS", "INFO.EXPRESSIONS", "INFO.EXTENDEDPROPERTIES", "INFO.FORMATSTRINGDEFINITIONS", "INFO.FUNCTIONS", "INFO.GENERALSEGMENTMAPSEGMENTMETADATASTORAGES",
  "INFO.GROUPBYCOLUMNS", "INFO.HIERARCHIES", "INFO.HIERARCHYSTORAGES", "INFO.KPIS", "INFO.LEVELS", "INFO.LINGUISTICMETADATA",
  "INFO.MEASURES", "INFO.MODEL", "INFO.OBJECTTRANSLATIONS", "INFO.PARQUETFILESTORAGES", "INFO.PARTITIONS", "INFO.PARTITIONSTORAGES",
  "INFO.PERSPECTIVECOLUMNS", "INFO.PERSPECTIVEHIERARCHIES", "INFO.PERSPECTIVEMEASURES", "INFO.PERSPECTIVES", "INFO.PERSPECTIVETABLES", "INFO.PROPERTIES",
  "INFO.QUERYGROUPS", "INFO.REFRESHPOLICIES", "INFO.RELATEDCOLUMNDETAILS", "INFO.RELATIONSHIPINDEXSTORAGES", "INFO.RELATIONSHIPS", "INFO.RELATIONSHIPSTORAGES",
  "INFO.ROLEMEMBERSHIPS", "INFO.ROLES", "INFO.SEGMENTMAPSTORAGES", "INFO.SEGMENTSTORAGES", "INFO.STORAGEFILES", "INFO.STORAGEFOLDERS",
  "INFO.STORAGETABLECOLUMNS", "INFO.STORAGETABLECOLUMNSEGMENTS", "INFO.STORAGETABLES", "INFO.TABLEPERMISSIONS", "INFO.TABLES", "INFO.TABLESTORAGES",
  "INFO.USERDEFINEDFUNCTIONS", "INFO.VARIATIONS",
  "INFO.VIEW.COLUMNS", "INFO.VIEW.MEASURES", "INFO.VIEW.RELATIONSHIPS", "INFO.VIEW.TABLES",
]

const other: readonly string[] = [
  "BLANK", "ERROR", "EVALUATEANDLOG", "EXTERNALMEASURE", "TOCSV", "TOJSON",
]

/** All built-in DAX functions, grouped by category. */
export const daxFunctions: readonly DaxFunctionInfo[] = [
  ...aggregation.map(name => ({name, category: "aggregation" as DaxFunctionCategory})),
  ...filter.map(name => ({name, category: "filter" as DaxFunctionCategory})),
  ...time_intelligence.map(name => ({name, category: "time-intelligence" as DaxFunctionCategory})),
  ...table_manipulation.map(name => ({name, category: "table-manipulation" as DaxFunctionCategory})),
  ...logical.map(name => ({name, category: "logical" as DaxFunctionCategory})),
  ...text.map(name => ({name, category: "text" as DaxFunctionCategory})),
  ...date_and_time.map(name => ({name, category: "date-and-time" as DaxFunctionCategory})),
  ...math_and_trig.map(name => ({name, category: "math-and-trig" as DaxFunctionCategory})),
  ...statistical.map(name => ({name, category: "statistical" as DaxFunctionCategory})),
  ...information.map(name => ({name, category: "information" as DaxFunctionCategory})),
  ...relationship.map(name => ({name, category: "relationship" as DaxFunctionCategory})),
  ...parent_and_child.map(name => ({name, category: "parent-and-child" as DaxFunctionCategory})),
  ...financial.map(name => ({name, category: "financial" as DaxFunctionCategory})),
  ...info.map(name => ({name, category: "info" as DaxFunctionCategory})),
  ...other.map(name => ({name, category: "other" as DaxFunctionCategory})),
]

/** Flat list of all built-in DAX function names (uppercase). */
export const daxFunctionNames: readonly string[] = daxFunctions.map(f => f.name)

/** Case-insensitive lookup index: lowercased name -> function info. */
export const daxFunctionIndex: ReadonlyMap<string, DaxFunctionInfo> = new Map(
  daxFunctions.map(f => [f.name.toLowerCase(), f])
)

/** Look up a built-in function by name, case-insensitively. */
export function lookupDaxFunction(name: string): DaxFunctionInfo | undefined {
  return daxFunctionIndex.get(name.toLowerCase())
}


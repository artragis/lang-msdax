#!/usr/bin/env node
// Extract DAX function signatures from Microsoft Learn and generate
// src/dax-signatures.ts. Re-runnable: fetches live pages, parses the
// signature mini-language, and emits a TypeScript data module.
//
// Usage: node scripts/extract-signatures.mjs [--cache-dir .local/dax-cache]
//
// HTML cache lives in .local/dax-signature-cache/ (git-ignored) by default.
//
// The script:
//   1. Fetches the category pages to build the function list + URL slugs
//   2. Fetches each function's doc page and extracts the Syntax code block
//   3. Parses signatures with signature-parser.mjs
//   4. Generates src/dax-signatures.ts
//
// Cached HTML is stored in the cache dir to make re-runs fast.

import {parseSignature, signatureToSnippet} from "./signature-parser.mjs"
import {mkdirSync, readFileSync, writeFileSync, existsSync} from "node:fs"
import {join} from "node:path"

const CACHE_DIR = process.argv.includes("--cache-dir")
  ? process.argv[process.argv.indexOf("--cache-dir") + 1]
  : new URL("../.local/dax-signature-cache", import.meta.url).pathname

const BASE = "https://learn.microsoft.com/en-us/dax"

const CATEGORIES = [
  ["aggregation", "aggregation-functions-dax"],
  ["date-and-time", "date-and-time-functions-dax"],
  ["filter", "filter-functions-dax"],
  ["financial", "financial-functions-dax"],
  ["information", "information-functions-dax"],
  ["logical", "logical-functions-dax"],
  ["math-and-trig", "math-and-trig-functions-dax"],
  ["other", "other-functions-dax"],
  ["parent-and-child", "parent-and-child-functions-dax"],
  ["relationship", "relationship-functions-dax"],
  ["statistical", "statistical-functions-dax"],
  ["table-manipulation", "table-manipulation-functions-dax"],
  ["text", "text-functions-dax"],
  ["time-intelligence", "time-intelligence-functions-dax"]
]

mkdirSync(CACHE_DIR, {recursive: true})

/**
 * Fetch a URL with caching. Returns the HTML content.
 */
async function fetchCached(url, cacheKey) {
  const cachePath = join(CACHE_DIR, cacheKey)
  if (existsSync(cachePath)) {
    return readFileSync(cachePath, "utf-8")
  }
  const resp = await fetch(url, {
    headers: {"User-Agent": "Mozilla/5.0 (compatible; dax-signature-extractor/1.0)"},
    redirect: "follow"
  })
  if (!resp.ok) {
    throw new Error(`HTTP ${resp.status} for ${url}`)
  }
  const html = await resp.text()
  writeFileSync(cachePath, html)
  return html
}

/**
 * Extract the Syntax code block from a function doc page.
 * Returns the raw signature string, or null if not found.
 */
function extractSyntax(html) {
  // Find the Syntax section
  const syntaxMatch = html.match(/Syntax<\/h2>([\s\S]*?)(?=<h2|<!--|$)/i)
  if (!syntaxMatch) return null

  const section = syntaxMatch[1]
  // First <pre><code> block in the section
  const codeMatch = section.match(/<pre[^>]*><code[^>]*>([\s\S]*?)<\/code><\/pre>/i)
  if (!codeMatch) return null

  return codeMatch[1]
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim()
}

/**
 * Extract function name → URL slug mappings from a category page.
 * Returns array of {name, slug}.
 */
function extractCategoryFunctions(html) {
  const mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)
  if (!mainMatch) return []

  const main = mainMatch[1]
  const results = []
  const linkRe = /<a\s+[^>]*href="([a-z0-9-]+-function-dax)"[^>]*>([\s\S]*?)<\/a>/g
  let m
  while ((m = linkRe.exec(main)) !== null) {
    const slug = m[1]
    const rawName = m[2].replace(/<[^>]+>/g, "").trim()
    // Handle "DISTINCT column" / "DISTINCT table" → "DISTINCT"
    const name = rawName.split(" ")[0]
    if (name && !results.some((r) => r.name === name)) {
      results.push({name, slug})
    }
  }
  return results
}

/**
 * Extract INFO.* function names from the info-functions page.
 * These are listed as plain text, not links.
 *
 * Note: "INFO.VIEW" is a namespace, not a function. It is replaced by its
 * four concrete members (INFO.VIEW.TABLES, INFO.VIEW.MEASURES,
 * INFO.VIEW.COLUMNS, INFO.VIEW.RELATIONSHIPS), which are documented on the
 * shared info-functions page and take no required parameters.
 */
function extractInfoFunctions(html) {
  const matches = html.match(/INFO\.[A-Z]+/g) || []
  const names = [...new Set(matches)]
  const result = []
  for (const name of names) {
    if (name === "INFO.VIEW") {
      for (const member of ["TABLES", "MEASURES", "COLUMNS", "RELATIONSHIPS"]) {
        result.push({
          name: `INFO.VIEW.${member}`,
          slug: `info-view-${member.toLowerCase()}-function-dax`,
          // These have no individual doc page; signature is added as override.
          noPage: true
        })
      }
    } else {
      result.push({
        name,
        slug: name.toLowerCase().replace(/\./g, "-") + "-function-dax"
      })
    }
  }
  return result
}

/**
 * Manual signature overrides for functions whose doc pages are missing,
 * shared, or non-standard. Applied after automatic extraction.
 * Keys are uppercase function names.
 */
const SIGNATURE_OVERRIDES = {
  "INFO.VIEW.TABLES": {raw: "INFO.VIEW.TABLES()", snippet: "INFO.VIEW.TABLES()", parameters: []},
  "INFO.VIEW.MEASURES": {raw: "INFO.VIEW.MEASURES()", snippet: "INFO.VIEW.MEASURES()", parameters: []},
  "INFO.VIEW.COLUMNS": {raw: "INFO.VIEW.COLUMNS()", snippet: "INFO.VIEW.COLUMNS()", parameters: []},
  "INFO.VIEW.RELATIONSHIPS": {raw: "INFO.VIEW.RELATIONSHIPS()", snippet: "INFO.VIEW.RELATIONSHIPS()", parameters: []}
}

async function main() {
  console.log("=== DAX Signature Extractor ===\n")

  // Step 1: Build function list from category pages
  console.log("Step 1: Fetching category pages...")
  const allFunctions = [] // {name, slug, category}

  for (const [category, page] of CATEGORIES) {
    try {
      const html = await fetchCached(`${BASE}/${page}`, `category-${page}.html`)
      const funcs = extractCategoryFunctions(html)
      for (const f of funcs) {
        if (!allFunctions.some((af) => af.name === f.name)) {
          allFunctions.push({...f, category})
        }
      }
      console.log(`  ${category}: ${funcs.length} functions`)
    } catch (e) {
      console.log(`  ${category}: ERROR ${e.message}`)
    }
  }

  // INFO.* functions from the dedicated page
  try {
    const html = await fetchCached(`${BASE}/info-functions-dax`, "category-info-functions-dax.html")
    const infoFuncs = extractInfoFunctions(html)
    for (const f of infoFuncs) {
      if (!allFunctions.some((af) => af.name === f.name)) {
        allFunctions.push({...f, category: "info"})
      }
    }
    console.log(`  info: ${infoFuncs.length} functions`)
  } catch (e) {
    console.log(`  info: ERROR ${e.message}`)
  }

  console.log(`\nTotal functions: ${allFunctions.length}\n`)

  // Step 2: Fetch each function page and extract syntax (batched concurrency)
  console.log("Step 2: Fetching function pages and extracting signatures...")
  const signatures = []
  const failures = []
  const CONCURRENCY = 6

  for (let batchStart = 0; batchStart < allFunctions.length; batchStart += CONCURRENCY) {
    const batch = allFunctions.slice(batchStart, batchStart + CONCURRENCY)
    await Promise.all(
      batch.map(async (fn, idx) => {
        const i = batchStart + idx
        const progress = `[${i + 1}/${allFunctions.length}]`
        try {
          // Functions without a doc page use their manual override directly.
          if (fn.noPage && SIGNATURE_OVERRIDES[fn.name]) {
            const override = SIGNATURE_OVERRIDES[fn.name]
            signatures.push({
              name: fn.name,
              category: fn.category,
              raw: override.raw,
              snippet: override.snippet,
              parameters: override.parameters
            })
            return
          }

          const html = await fetchCached(`${BASE}/${fn.slug}`, `fn-${fn.slug}.html`)

          if (html.includes("notfound") || html.length < 5000) {
            failures.push({name: fn.name, slug: fn.slug, reason: "404 or empty page"})
            console.log(`  ${progress} ${fn.name}: 404`)
            return
          }

          const rawSyntax = extractSyntax(html)
          if (!rawSyntax) {
            failures.push({name: fn.name, slug: fn.slug, reason: "no syntax block found"})
            console.log(`  ${progress} ${fn.name}: no syntax block`)
            return
          }

          const parsed = parseSignature(rawSyntax)
          const snippet = signatureToSnippet(parsed)

          signatures.push({
            name: fn.name,
            category: fn.category,
            raw: rawSyntax.replace(/\s+/g, " ").trim(),
            snippet,
            parameters: parsed.parameters.map((p) => ({
              name: p.name,
              optional: p.optional,
              repeated: p.repeated,
              alternatives: p.alternatives
            }))
          })
        } catch (e) {
          failures.push({name: fn.name, slug: fn.slug, reason: e.message})
          console.log(`  ${progress} ${fn.name}: ERROR ${e.message}`)
        }
      })
    )
  }

  console.log(`\nExtracted: ${signatures.length}/${allFunctions.length}`)
  console.log(`Failures: ${failures.length}`)

  // Step 3: Generate src/dax-signatures.ts
  console.log("\nStep 3: Generating src/dax-signatures.ts...")

  const extractionDate = new Date().toISOString().slice(0, 10) // YYYY-MM-DD

  let output = `// DAX function signatures, extracted from Microsoft Learn
// (https://learn.microsoft.com/en-us/dax/dax-function-reference).
// GENERATED by scripts/extract-signatures.mjs — do not edit by hand.
// Re-run the script to refresh from the live documentation.
//
// Each signature contains the raw syntax string from the documentation,
// a pre-generated CM6 snippet template (required parameters as placeholders),
// and the structured parameter list.

/** ISO date (YYYY-MM-DD) when this data was extracted from Microsoft Learn. */
export const DAX_SIGNATURES_EXTRACTION_DATE = ${JSON.stringify(extractionDate)}

/** Returns the ISO date when the signature data was last extracted. */
export function getSignatureExtractionDate(): string {
  return DAX_SIGNATURES_EXTRACTION_DATE
}

export interface DaxParameterInfo {
  /** Parameter name as documented (e.g. "column", "table", "expression"). */
  name: string
  /** Whether the parameter is inside a [...] optional group. */
  optional: boolean
  /** Whether the parameter can be repeated (group followed by …). */
  repeated: boolean
  /** Alternative parameter names for "<a> or <b>" signatures. */
  alternatives: string[]
}

export interface DaxSignatureInfo {
  /** Canonical function name (uppercase). */
  name: string
  /** Microsoft Learn category. */
  category: string
  /** Raw syntax string from the documentation. */
  raw: string
  /** CM6 snippet template with \${placeholder} fields for required params. */
  snippet: string
  /** Structured parameter list. */
  parameters: DaxParameterInfo[]
}

`

  // Group by category for readability
  const byCategory = new Map()
  for (const sig of signatures) {
    if (!byCategory.has(sig.category)) byCategory.set(sig.category, [])
    byCategory.get(sig.category).push(sig)
  }

  output += "export const daxSignatures: readonly DaxSignatureInfo[] = [\n"
  for (const [category, sigs] of byCategory) {
    output += `  // ── ${category} ──\n`
    for (const sig of sigs) {
      const paramsStr =
        sig.parameters.length === 0
          ? "[]"
          : `[\n${sig.parameters
              .map(
                (p) =>
                  `      {name: ${JSON.stringify(p.name)}, optional: ${p.optional}, repeated: ${p.repeated}, alternatives: ${JSON.stringify(p.alternatives)}}`
              )
              .join(",\n")}\n    ]`
      output += `  {\n`
      output += `    name: ${JSON.stringify(sig.name)},\n`
      output += `    category: ${JSON.stringify(sig.category)},\n`
      output += `    raw: ${JSON.stringify(sig.raw)},\n`
      output += `    snippet: ${JSON.stringify(sig.snippet)},\n`
      output += `    parameters: ${paramsStr}\n`
      output += `  },\n`
    }
  }
  output += "]\n\n"

  output += `/** Lookup map: lowercase function name → signature info. */\n`
  output += `export const daxSignatureIndex: ReadonlyMap<string, DaxSignatureInfo> = new Map(\n`
  output += `  daxSignatures.map(s => [s.name.toLowerCase(), s])\n`
  output += `)\n\n`

  output += `/** Look up a function signature by name, case-insensitively. */\n`
  output += `export function getDaxSignature(name: string): DaxSignatureInfo | undefined {\n`
  output += `  return daxSignatureIndex.get(name.toLowerCase())\n`
  output += `}\n`

  const outPath = new URL("../src/dax-signatures.ts", import.meta.url).pathname
  writeFileSync(outPath, output)
  console.log(`  Written: ${outPath}`)
  console.log(`  Signatures: ${signatures.length}`)

  // Report failures
  if (failures.length > 0) {
    console.log("\n=== Failures (need manual review) ===")
    for (const f of failures) {
      console.log(`  ${f.name} (${f.slug}): ${f.reason}`)
    }

    // Write failures to a file for tracking
    const failPath = new URL("../scripts/signature-failures.json", import.meta.url).pathname
    writeFileSync(failPath, JSON.stringify(failures, null, 2))
    console.log(`\n  Failure list written to: ${failPath}`)
  }
}

main().catch((e) => {
  console.error("Fatal:", e)
  process.exit(1)
})

// Parser for DAX function signature strings extracted from Microsoft Learn.
// Build-time tool: used by scripts/extract-signatures.mjs to generate
// src/dax-signatures.ts. Not part of the runtime bundle.
//
// Handles the signature mini-language:
//   <param>                    required parameter (DAX style)
//   bareWord                   required parameter (Excel legacy style, e.g. BETA.DIST)
//   [<param>]                  optional parameter
//   [, <param>]                optional parameter (comma inside brackets)
//   [<param>]… or [...]...     repeated group
//   <a> or <b>                 alternative parameter types (two <> groups joined by "or")
//   FUNCTION ( ... )           space before paren, multi-line allowed
//
// The parser flattens nested optional groups: a parameter inside ANY [...]
// is marked optional.

/**
 * @typedef {Object} ParsedParameter
 * @property {string} name
 * @property {boolean} optional
 * @property {boolean} repeated
 * @property {string[]} alternatives
 * @property {number} depth
 */

/**
 * @typedef {Object} ParsedSignature
 * @property {string} functionName
 * @property {ParsedParameter[]} parameters
 * @property {string} raw
 */

/**
 * Parse a raw signature string like "SUM(<column>)" or
 * "IF(<logical_test>, <value_if_true>[, <value_if_false>])".
 * @param {string} raw
 * @returns {ParsedSignature}
 */
export function parseSignature(raw) {
  const normalized = raw.replace(/\s+/g, " ").trim()

  const parenMatch = normalized.match(/^([A-Za-z_][A-Za-z0-9_.]*)\s*\((.*)\)$/)
  if (!parenMatch) {
    return {functionName: normalized, parameters: [], raw}
  }

  const functionName = parenMatch[1]
  const inner = parenMatch[2]

  const parameters = []
  let depth = 0
  let i = 0
  let pendingOr = false

  while (i < inner.length) {
    const c = inner[i]

    if (c === "[") {
      depth++
      i++
      continue
    }

    if (c === "]") {
      const closedDepth = depth
      depth = Math.max(0, depth - 1)
      i++
      const rest = inner.slice(i)
      if (rest.startsWith("…") || rest.startsWith("...")) {
        markGroupRepeated(parameters, closedDepth)
        i += rest.startsWith("…") ? 1 : 3
      }
      pendingOr = false
      continue
    }

    if (c === "<") {
      const closeIdx = inner.indexOf(">", i)
      if (closeIdx === -1) {
        i++
        continue
      }
      const content = inner.slice(i + 1, closeIdx).trim()
      addParameter(parameters, content, depth > 0, depth, pendingOr)
      pendingOr = false
      i = closeIdx + 1
      continue
    }

    if (c === "…" || (c === "." && inner.slice(i, i + 3) === "...")) {
      markGroupRepeated(parameters, depth)
      i += c === "…" ? 1 : 3
      continue
    }

    if (c === ",") {
      pendingOr = false
      i++
      continue
    }

    if (c === " " || c === "\t" || c === "\n") {
      i++
      continue
    }

    if (/[A-Za-z_]/.test(c)) {
      const wordMatch = inner.slice(i).match(/^[A-Za-z_][A-Za-z0-9_.]*/)
      if (wordMatch) {
        const word = wordMatch[0]
        if (word.toLowerCase() === "or") {
          pendingOr = true
        } else {
          addParameter(parameters, word, depth > 0, depth, pendingOr)
          pendingOr = false
        }
        i += word.length
        continue
      }
    }

    i++
  }

  return {functionName, parameters, raw}
}

/**
 * @param {ParsedParameter[]} params
 * @param {string} content
 * @param {boolean} optional
 * @param {number} depth
 * @param {boolean} asAlternative
 */
function addParameter(params, content, optional, depth, asAlternative) {
  const orParts = content
    .split(/\s+or\s+/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
  if (orParts.length === 0) return

  const name = cleanParamName(orParts[0])
  if (!name) return

  const alternatives = orParts
    .slice(1)
    .map(cleanParamName)
    .filter((s) => s.length > 0)

  // If "or" preceded this param, merge as alternative of the previous param
  // (same depth). Example: "<dates> or <calendar>" → one param "dates" with
  // alternative "calendar".
  if (asAlternative && params.length > 0) {
    const prev = params[params.length - 1]
    if (prev.depth === depth && prev.optional === optional) {
      prev.alternatives.push(name, ...alternatives)
      return
    }
  }

  params.push({name, optional, repeated: false, alternatives, depth})
}

/**
 * @param {string} name
 * @returns {string}
 */
function cleanParamName(name) {
  return name
    .replace(/[<>[\],…]/g, "")
    .trim()
    .replace(/\s+/g, "_")
}

/**
 * @param {ParsedParameter[]} params
 * @param {number} groupDepth
 */
function markGroupRepeated(params, groupDepth) {
  for (const p of params) {
    if (p.depth === groupDepth && p.optional) {
      p.repeated = true
    }
  }
}

/**
 * Extract required parameter names (depth 0, not inside any [...]).
 * @param {ParsedSignature} sig
 * @returns {string[]}
 */
export function getRequiredParams(sig) {
  return sig.parameters.filter((p) => !p.optional).map((p) => p.name)
}

/**
 * Generate a CM6 snippet template from a parsed signature.
 *
 * Includes all parameters from position 0 up to the LAST required parameter
 * (inclusive). Optional parameters interleaved between required ones are
 * included (e.g. SELECTCOLUMNS → "SELECTCOLUMNS(${Table}, ${Name}, ${Expression})"),
 * while trailing optional parameters are omitted (e.g. IF → "IF(${logical_test}, ${value_if_true})").
 *
 * @param {ParsedSignature} sig
 * @returns {string}
 */
export function signatureToSnippet(sig) {
  const params = sig.parameters
  if (params.length === 0) {
    return sig.functionName + "()"
  }

  let lastRequiredIdx = -1
  for (let i = 0; i < params.length; i++) {
    if (!params[i].optional) lastRequiredIdx = i
  }

  if (lastRequiredIdx === -1) {
    return sig.functionName + "()"
  }

  const placeholders = params
    .slice(0, lastRequiredIdx + 1)
    .map((p) => "${" + sanitizeSnippetField(p.name) + "}")
    .join(", ")

  return sig.functionName + "(" + placeholders + ")"
}

/**
 * @param {string} name
 * @returns {string}
 */
function sanitizeSnippetField(name) {
  return name.replace(/[}\\$]/g, "").replace(/\s+/g, "_")
}

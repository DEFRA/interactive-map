#!/usr/bin/env node
// Generates the reference parts of docs/**/*.md(x) from the JSDoc comments in the source.
//
// Generated content sits between markers, and everything outside them is hand-written:
//
//   <!-- jsdoc property Dataset.label -->    ### heading, Type, Default or Required, description
//   <!-- jsdoc table Sublayer -->            Property | Type | Description table of a typedef
//   <!-- jsdoc method setOpacity -->         ### signature, description, Returns, Argument table
//   <!-- jsdoc summary addFeature,newPolygon -->  Method | Description table of functions
//   <!-- jsdoc description Dataset -->       A typedef's or function's description only
//   <!-- /jsdoc -->                          Ends a generated block
//
// Options follow the reference as key=value: `level=4` sets a heading's level, and
// `exclude=a,b` leaves properties out of a table.
//
// References are looked up in the directories named by the page's `<!-- jsdoc-source dir -->`
// comments first, then everywhere. A reference can name its file, e.g. `src/types.js#PluginContext`.
//
// Pages are kept complete: when a typedef has `property` blocks, a block is added for each of its
// other properties, after the last of them. List any to leave out in `<!-- jsdoc-ignore A.b C.d -->`.
//
// In JSDoc text, `{@link Name}`, `{@link Name.member}` or `{@link Name text}` links to where that
// typedef, property or function is documented.
//
// Usage: node scripts/generate-docs.mjs [--check]
//   --check  Change nothing; exit 1 if any page is out of date or is missing a property.

import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import * as prettier from 'prettier'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const SOURCE_ROOTS = ['src', 'plugins', 'providers']
const DOCS_ROOT = 'docs'
const SKIP_DIRS = new Set(['node_modules', 'dist', 'build', '__mocks__'])

/**
 * @typedef {{name: string, type: string, optional: boolean, defaultValue?: string, description: string, file?: string}} DocParameter
 * @typedef {{kind: 'typedef', file: string, name: string, type: string, description: string, properties: DocParameter[], templates: string[]}} TypedefSymbol
 * @typedef {{kind: 'function', file: string, name: string, description: string, params: DocParameter[], returns?: {type: string, description: string}}} FunctionSymbol
 * @typedef {TypedefSymbol | FunctionSymbol} DocSymbol
 * @typedef {{file: string, typedefs: Map<string, TypedefSymbol>, functions: Map<string, FunctionSymbol>, geojson: Set<string>}} SourceFile
 * @typedef {'property' | 'table' | 'method' | 'summary' | 'description'} BlockKind
 * @typedef {{kind: BlockKind, ref: string, opts: Record<string, string>, line: number, output: string, symbol?: DocSymbol, property?: DocParameter, symbols?: FunctionSymbol[]}} BlockPart
 * @typedef {{hand: string} | BlockPart} PagePart
 * @typedef {{file: string, text: string, parts: PagePart[], scopes: string[], ignore: Set<string>}} Page
 * @typedef {{index: number, level: number, slug: string}} HeadingSlug
 * @typedef {{text: string, code: boolean, slug: string}} PageHeading
 * @typedef {{type: 'code', lines: string[]} | {type: 'list', items: string[]} | {type: 'paragraph', text: string}} ProseBlock
 * @typedef {{page: string, anchor?: string}} SymbolTarget
 * @typedef {{symbols: Map<string, SymbolTarget>, headings: Map<string, PageHeading[]>}} TargetIndex
 * @typedef {{lookup: Lookup, linkify: (text: string) => string}} RenderContext
 * @typedef {{symbol: DocSymbol, property?: DocParameter, symbols?: FunctionSymbol[]}} RenderArgs
 * @typedef {{kinds: Array<'typedefs' | 'functions'>, render: (resolved: RenderArgs, opts: Record<string, string>, ctx: RenderContext) => string}} Renderer
 */

/** @param {string} p */
const toPosix = (p) => p.split(path.sep).join('/')
/** @param {string} abs */
const rel = (abs) => toPosix(path.relative(ROOT, abs))

/**
 * @param {string} dir
 * @param {(name: string) => boolean} test
 * @param {string[]} [out]
 * @returns {string[]}
 */
const walk = (dir, test, out = []) => {
  if (!fs.existsSync(dir)) {
    return out
  }
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) {
        walk(abs, test, out)
      }
    } else if (test(entry.name)) {
      out.push(abs)
    }
  }
  return out
}

// ---------------------------------------------------------------------------------------------
// JSDoc parsing
// ---------------------------------------------------------------------------------------------

// Reads a balanced {...} or [...] from the start of `text`. Returns [inner, rest] or null.
/**
 * @param {string} text
 * @param {string} open
 * @param {string} close
 * @returns {[string, string] | null}
 */
const readBalanced = (text, open, close) => {
  if (text[0] !== open) {
    return null
  }
  let depth = 0
  let quote = null
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (quote) {
      if (ch === quote && text[i - 1] !== '\\') {
        quote = null
      }
    } else if (ch === "'" || ch === '"' || ch === '`') {
      quote = ch
    } else if (
      ch === open ||
      (open === '[' && ch === '{') ||
      (open === '{' && ch === '[')
    ) {
      depth++
    } else if (
      ch === close ||
      (open === '[' && ch === '}') ||
      (open === '{' && ch === ']')
    ) {
      depth--
      if (depth === 0) {
        return [text.slice(1, i), text.slice(i + 1)]
      }
    }
  }
  return null
}

/** @param {string} text */
const collapse = (text) => text.replace(/\s*\n\s*/g, ' ').trim()

// Parses the text of a @param or @property tag: {type} [name=default] - description
/** @param {string} text @returns {DocParameter} */
const parseNamedTag = (text) => {
  let rest = text.trimStart()
  let type = ''
  const braced = readBalanced(rest, '{', '}')
  if (braced) {
    type = collapse(braced[0])
    rest = braced[1].trimStart()
  }
  let name
  let optional = false
  let defaultValue
  const bracketed = readBalanced(rest, '[', ']')
  if (bracketed) {
    optional = true
    const inner = bracketed[0]
    const eq = inner.indexOf('=')
    name = (eq === -1 ? inner : inner.slice(0, eq)).trim()
    defaultValue = eq === -1 ? undefined : collapse(inner.slice(eq + 1))
    rest = bracketed[1]
  } else {
    const match = /^(\S+)/.exec(rest)
    name = match ? match[1] : ''
    rest = rest.slice(name.length)
  }
  const description = rest.replace(/^[ \t]*-?[ \t]*/, '').replace(/^\n/, '')
  return { name, type, optional, defaultValue, description: description.trim() }
}

// Splits a comment into its description and tags.
/** @param {string} body @returns {{description: string, tags: Array<{tag: string, text: string}>}} */
const parseComment = (body) => {
  const lines = body.split('\n').map((line, i) => {
    const stripped = i === 0 ? line : line.replace(/^\s*\*(?: |$)?/, '')
    return stripped.replace(/\s+$/, '')
  })
  /** @type {string[]} */
  const description = []
  /** @type {Array<{tag: string, lines: string[]}>} */
  const tags = []
  let inFence = false
  for (const line of lines) {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
    }
    const tag = !inFence && /^\s*@(\w+)\s?(.*)$/.exec(line)
    if (tag) {
      tags.push({ tag: tag[1], lines: [tag[2]] })
    } else if (tags.length) {
      tags[tags.length - 1].lines.push(line)
    } else {
      description.push(line)
    }
  }
  return {
    description: description.join('\n').trim(),
    tags: tags.map(({ tag, lines }) => ({ tag, text: lines.join('\n').trim() }))
  }
}

const CODE_NAME_PATTERNS = [
  /^\s*export\s+default\s+(?:async\s+)?function\s*\*?\s*(\w+)?/,
  /^\s*export\s+(?:async\s+)?function\s*\*?\s*(\w+)/,
  /^\s*(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=/,
  /^\s*(?:async\s+)?function\s*\*?\s*(\w+)/,
  /^\s*(?:static\s+)?(?:async\s+)?(?!if\b|for\b|while\b|switch\b|return\b)(\w+)\s*\(/
]

/** @param {string} after @returns {{name: string, isDefault: boolean} | null} */
const codeName = (after) => {
  const firstLine = after.replace(/^\s*\n/, '').split('\n')[0]
  for (const pattern of CODE_NAME_PATTERNS) {
    const match = pattern.exec(firstLine)
    if (match) {
      return {
        name: match[1] || 'default',
        isDefault: /export\s+default/.test(firstLine)
      }
    }
  }
  return null
}

// A function type written as a method, `{ bivarianceHack(a: A): R }['bivarianceHack']`, so that
// TypeScript checks its parameters bivariantly. Shown as the plain function type `(a: A) => R`.
/** @param {string} type @returns {string} */
const methodTypeAsFunction = (type) => {
  const match = /^\{\s*(\w+)\((.*)\):\s*(.*?)\s*\}\[['"](\w+)['"]\]$/.exec(type)
  return match && match[1] === match[4] ? `(${match[2]}) => ${match[3]}` : type
}

// Symbols by file: { typedefs: Map<name, typedef>, functions: Map<name, fn>, geojson: Set<name> }
/** @param {string} abs @returns {SourceFile} */
const parseSource = (abs) => {
  const text = fs.readFileSync(abs, 'utf8')
  const file = rel(abs)
  /** @type {Map<string, TypedefSymbol>} */
  const typedefs = new Map()
  /** @type {Map<string, FunctionSymbol>} */
  const functions = new Map()
  /** @type {Set<string>} */
  const geojson = new Set()
  for (const match of text.matchAll(
    /@import\s*\{([^}]*)\}\s*from\s*['"]geojson['"]/g
  )) {
    match[1]
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((n) => geojson.add(n))
  }
  for (const match of text.matchAll(/\/\*\*([\s\S]*?)\*\//g)) {
    const { description, tags } = parseComment(match[1])
    const typedefTag = tags.find((t) => t.tag === 'typedef')
    if (typedefTag) {
      const braced = readBalanced(typedefTag.text, '{', '}')
      const type = braced ? methodTypeAsFunction(collapse(braced[0])) : 'Object'
      const name = (braced ? braced[1] : typedefTag.text).trim().split(/\s+/)[0]
      const properties = tags
        .filter((t) => t.tag === 'property' || t.tag === 'prop')
        .map((t) => parseNamedTag(t.text))
      const templates = tags
        .filter((t) => t.tag === 'template')
        .flatMap((t) =>
          t.text
            .split(',')
            .map((n) => n.trim().split(/\s+/)[0])
            .filter(Boolean)
        )
      typedefs.set(name, {
        kind: 'typedef',
        file,
        name,
        type,
        description,
        properties,
        templates
      })
      continue
    }
    if (
      !tags.some((t) => ['param', 'returns', 'return'].includes(t.tag)) &&
      !description
    ) {
      continue
    }
    const found = codeName(text.slice(match.index + match[0].length))
    if (!found) {
      continue
    }
    const params = tags
      .filter((t) => t.tag === 'param')
      .map((t) => parseNamedTag(t.text))
    const returnsTag = tags.find(
      (t) => t.tag === 'returns' || t.tag === 'return'
    )
    let returns
    if (returnsTag) {
      const braced = readBalanced(returnsTag.text.trimStart(), '{', '}')
      returns = braced
        ? {
            type: collapse(braced[0]),
            description: braced[1].replace(/^\s*-?\s*/, '').trim()
          }
        : { type: '', description: returnsTag.text }
    }
    /** @type {FunctionSymbol} */
    const fn = {
      kind: 'function',
      file,
      name: found.name,
      description,
      params,
      returns
    }
    functions.set(found.name, fn)
    if (found.isDefault) {
      functions.set('default', fn)
    }
  }
  return { file, typedefs, functions, geojson }
}

/** @returns {Map<string, SourceFile>} */
const loadSources = () => {
  const files = SOURCE_ROOTS.flatMap((dir) =>
    walk(
      path.join(ROOT, dir),
      (name) => /\.(m?js|jsx)$/.test(name) && !/\.test\./.test(name)
    )
  )
  /** @type {Map<string, SourceFile>} */
  const sources = new Map()
  for (const abs of files) {
    if (fs.readFileSync(abs, 'utf8').includes('/**')) {
      const parsed = parseSource(abs)
      if (parsed.typedefs.size || parsed.functions.size) {
        sources.set(parsed.file, parsed)
      }
    }
  }
  return sources
}

// ---------------------------------------------------------------------------------------------
// Symbol lookup
// ---------------------------------------------------------------------------------------------

class Lookup {
  /** @param {Map<string, SourceFile>} sources */
  constructor(sources) {
    this.sources = sources
  }

  // Finds a typedef or function by name, preferring the given directories. Returns the symbol.
  /**
   * @param {string} name
   * @param {Array<'typedefs' | 'functions'>} kinds
   * @param {string[]} scopes
   * @param {string | null} [explicitFile]
   * @returns {DocSymbol | undefined}
   */
  find(name, kinds, scopes, explicitFile) {
    /** @type {DocSymbol[]} */
    const candidates = []
    for (const [file, source] of this.sources) {
      if (
        explicitFile &&
        file !== explicitFile &&
        !file.endsWith('/' + explicitFile)
      ) {
        continue
      }
      for (const kind of kinds) {
        const symbol = source[kind].get(name)
        if (symbol) {
          candidates.push(symbol)
        }
      }
    }
    if (candidates.length <= 1) {
      return candidates[0]
    }
    for (const scope of scopes) {
      const scoped = candidates.filter(
        (c) => c.file === scope || c.file.startsWith(scope + '/')
      )
      if (scoped.length === 1) {
        return scoped[0]
      }
      if (scoped.length > 1) {
        // Prefer a public API file for a function, then the file nearest the scope root
        /** @param {DocSymbol} s */
        const rank = (s) =>
          (s.kind === 'function' && /\/api\//.test(s.file) ? 0 : 100) +
          s.file.split('/').length
        return scoped.slice().sort((a, b) => rank(a) - rank(b))[0]
      }
    }
    throw new Error(
      `"${name}" is ambiguous: ${candidates.map((c) => c.file).join(', ')}. Name its file.`
    )
  }

  // Resolves a marker reference, e.g. "Dataset.label", "setOpacity" or "src/types.js#PluginContext".
  /**
   * @param {string} ref
   * @param {Array<'typedefs' | 'functions'>} kinds
   * @param {string[]} scopes
   * @returns {{symbol: DocSymbol, property?: DocParameter}}
   */
  resolve(ref, kinds, scopes) {
    const [explicitFile, name] = ref.includes('#')
      ? ref.split('#')
      : [null, ref]
    const [symbolName, member] =
      kinds.includes('functions') && !kinds.includes('typedefs')
        ? [name, undefined]
        : splitMember(name)
    const symbol = this.find(symbolName, kinds, scopes, explicitFile)
    if (!symbol) {
      throw new Error(`Can't find "${ref}" in the JSDoc`)
    }
    if (member === undefined) {
      return { symbol }
    }
    if (symbol.kind !== 'typedef') {
      throw new Error(
        `${symbol.name} (${symbol.file}) has no property "${member}"`
      )
    }
    const property = symbol.properties?.find((p) => p.name === member)
    if (!property) {
      throw new Error(
        `${symbol.name} (${symbol.file}) has no property "${member}"`
      )
    }
    return { symbol, property }
  }

  /** @param {string} file */
  geojsonNames(file) {
    return this.sources.get(file)?.geojson ?? new Set()
  }
}

/** @param {string} name @returns {[string, string | undefined]} */
const splitMember = (name) => {
  const dot = name.indexOf('.')
  return dot === -1
    ? [name, undefined]
    : [name.slice(0, dot), name.slice(dot + 1)]
}

// ---------------------------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------------------------

// GitHub-style heading slug, as Docusaurus makes them.
/** @param {string} heading */
const slug = (heading) =>
  heading
    .toLowerCase()
    .replace(/[<>]/g, '')
    .replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .replace(/\s/g, '-')

/** @param {string} markdown @returns {HeadingSlug[]} */
const headingSlugs = (markdown) => {
  /** @type {Map<string, number>} */
  const counts = new Map()
  /** @type {HeadingSlug[]} */
  const slugs = []
  let inFence = false
  markdown.split('\n').forEach((line, index) => {
    if (/^\s*```/.test(line)) {
      inFence = !inFence
    }
    const match =
      !inFence && /^(#{1,6})\s+(.*?)\s*(?:<!--.*-->)?\s*$/.exec(line)
    if (match) {
      const base = slug(match[2])
      const count = counts.get(base) ?? 0
      counts.set(base, count + 1)
      slugs.push({
        index,
        level: match[1].length,
        slug: count ? `${base}-${count}` : base
      })
    }
  })
  return slugs
}

// Replaces type names outside quoted strings.
/**
 * @param {string} type
 * @param {(name: string, offset: number, chunk: string) => string} replacer
 */
const replaceNames = (type, replacer) =>
  type
    .split(/('[^']*'|"[^"]*")/)
    .map((chunk, i) =>
      i % 2
        ? chunk
        : chunk.replace(/\b[A-Z]\w*\b/g, (name, offset) =>
            replacer(name, offset, chunk)
          )
    )
    .join('')

// Union aliases such as `StyleColor` are shown as what they stand for, which readers can use
// without looking it up.
/**
 * @param {string} type
 * @param {string} symbolFile
 * @param {Lookup} lookup
 * @returns {string}
 */
const expandAliases = (type, symbolFile, lookup) =>
  replaceNames(type, (name, offset, chunk) => {
    if (chunk[offset - 1] === '.') {
      return name
    }
    let alias
    try {
      alias = lookup.find(name, ['typedefs'], [path.dirname(symbolFile)])
    } catch {
      return name
    }
    if (
      !alias ||
      alias.kind !== 'typedef' ||
      alias.properties.length ||
      !alias.type.includes('|') ||
      /^Object$/i.test(alias.type)
    ) {
      return name
    }
    const expanded = formatType(alias.type, alias.file, lookup)
    const bare = chunk.trim() === name
    const next = chunk[offset + name.length]
    const prev = chunk.slice(0, offset).trimEnd().slice(-1)
    return bare ||
      !(
        next === '[' ||
        prev === '&' ||
        (next === ' ' &&
          chunk.slice(offset + name.length).trimStart()[0] === '&')
      )
      ? expanded
      : `(${expanded})`
  })

// Function type aliases such as `ContextCallback<boolean>` are shown as their signature, e.g.
// `(context: CallbackContext) => boolean`, with any type arguments put in place. Aliases inside type
// arguments, as in `Record<string, PluginApiMethod>`, are expanded too.
/**
 * @param {string} type
 * @param {string} symbolFile
 * @param {Lookup} lookup
 */
const expandFunctionAliases = (type, symbolFile, lookup) => {
  let out = ''
  let i = 0
  while (i < type.length) {
    const match = /^[A-Z]\w*/.exec(type.slice(i))
    const prev = type[i - 1]
    if (!match || (prev && /[\w.'"]/.test(prev))) {
      out += type[i]
      i++
      continue
    }
    const name = match[0]
    let end = i + name.length
    /** @type {string[]} */
    let args = []
    if (type[end] === '<') {
      const angled = readBalanced(type.slice(end), '<', '>')
      if (angled) {
        args = splitTopLevel(angled[0], ',')
        end = type.length - angled[1].length
      }
    }
    let alias
    try {
      // A name found in more than one place is taken from the documented file's top-level folder
      alias = lookup.find(
        name,
        ['typedefs'],
        [path.dirname(symbolFile), symbolFile.split('/')[0]]
      )
    } catch {
      alias = null
    }
    // Component types keep their name: a props signature is harder to read than `ComponentType`.
    if (
      !alias ||
      alias.kind !== 'typedef' ||
      alias.properties.length ||
      !/^\(.*\)\s*=>/.test(alias.type) ||
      /=>\s*ReactNode$/.test(alias.type)
    ) {
      out += name
      i += name.length
      continue
    }
    let signature = alias.type
    alias.templates.forEach((template, index) => {
      signature = signature.replace(
        new RegExp(`\\b${template}\\b`, 'g'),
        args[index] ?? 'unknown'
      )
    })
    signature = formatType(signature, alias.file, lookup)
    // Parenthesised where it is part of a union, an intersection or an array type
    const before = out.trimEnd().slice(-1)
    const after = type.slice(end).trimStart()[0]
    out +=
      '|&'.includes(before || ' ') || '|&['.includes(after || ' ')
        ? `(${signature})`
        : signature
    i = end
  }
  return out
}

/**
 * @param {string} type
 * @param {string} symbolFile
 * @param {Lookup} lookup
 * @returns {string}
 */
const formatType = (type, symbolFile, lookup) => {
  const geojson = lookup.geojsonNames(symbolFile)
  const out = replaceNames(
    type
      .replace(/import\(['"]geojson['"]\)\./g, 'GeoJSON.')
      .replace(/import\(['"][^'"]+['"]\)\./g, ''),
    (name, offset, chunk) =>
      geojson.has(name) && chunk[offset - 1] !== '.' ? `GeoJSON.${name}` : name
  )
  return expandAliases(
    expandFunctionAliases(out, symbolFile, lookup),
    symbolFile,
    lookup
  )
}

/** @param {string} text */
const escapeCell = (text) => text.replace(/[\\|]/g, '\\$&')

/** @param {string} text */
const stripPeriod = (text) => text.replace(/(?<!\.)\.$/, '')

// Turns JSDoc prose into markdown blocks, joining wrapped lines.
/** @param {string} text @returns {ProseBlock[]} */
const proseBlocks = (text) => {
  /** @type {ProseBlock[]} */
  const blocks = []
  /** @type {ProseBlock | null} */
  let current = null
  let inFence = false
  for (const line of text.split('\n')) {
    if (/^\s*```/.test(line)) {
      if (!inFence) {
        current = { type: 'code', lines: [] }
        blocks.push(current)
      }
      if (current?.type !== 'code') {
        throw new Error('Code fence has no current code block')
      }
      current.lines.push(line.trim())
      inFence = !inFence
      if (!inFence) {
        current = null
      }
      continue
    }
    if (inFence) {
      if (current?.type !== 'code') {
        throw new Error('Code fence has no current code block')
      }
      current.lines.push(line)
      continue
    }
    const item = /^(\s*)[-*]\s+(.*)$/.exec(line)
    if (!line.trim()) {
      current = null
    } else if (item) {
      if (current?.type !== 'list') {
        current = { type: 'list', items: [] }
        blocks.push(current)
      }
      if (current.type !== 'list') {
        throw new Error('List item has no current list block')
      }
      current.items.push(item[2].trim())
    } else if (current?.type === 'list') {
      current.items[current.items.length - 1] += ' ' + line.trim()
    } else if (current?.type === 'paragraph') {
      current.text += ' ' + line.trim()
    } else {
      current = { type: 'paragraph', text: line.trim() }
      blocks.push(current)
    }
  }
  return blocks
}

/** @param {string} text @param {(text: string) => string} linkify */
const renderProse = (text, linkify) =>
  proseBlocks(text)
    .map((block) => {
      if (block.type === 'code') {
        return block.lines.join('\n')
      }
      if (block.type === 'list') {
        return block.items.map((item) => `- ${linkify(item)}`).join('\n')
      }
      return linkify(block.text)
    })
    .join('\n\n')

/** @param {string} text @param {(text: string) => string} linkify */
const renderInline = (text, linkify) =>
  proseBlocks(text)
    .map((block) => {
      if (block.type === 'code') {
        return block.lines
          .slice(1, -1)
          .map((l) => l.trim())
          .join(' ')
      }
      if (block.type === 'list') {
        return block.items.map((item) => stripPeriod(linkify(item))).join('; ')
      }
      return linkify(block.text)
    })
    .join(' ')

/** @param {DocParameter} property */
const required = (property) =>
  !property.optional && property.defaultValue === undefined

/**
 * @param {TypedefSymbol} typedef
 * @param {{include?: string, exclude?: string}} options
 * @param {RenderContext} ctx
 */
const propertyRows = (typedef, { include, exclude }, ctx) => {
  const header =
    '| Property | Type | Description |\n|----------|------|-------------|'
  const listed = include ? include.split(',') : null
  const excluded = exclude ? exclude.split(',') : []
  const rows = typedef.properties
    .filter(
      (p) => (!listed || listed.includes(p.name)) && !excluded.includes(p.name)
    )
    .map((p) => {
      const parts = []
      if (required(p)) {
        parts.push('**Required.**')
      }
      if (p.description) {
        parts.push(renderInline(p.description, ctx.linkify))
      }
      if (p.defaultValue !== undefined) {
        parts.push(`**Default:** \`${p.defaultValue}\``)
      }
      return `| \`${p.name}\` | \`${escapeCell(formatType(p.type, typedef.file, ctx.lookup))}\` | ${escapeCell(stripPeriod(parts.join(' ')))} |`
    })
  return [header, ...rows].join('\n')
}

/**
 * @param {{symbol: DocSymbol, property: DocParameter}} resolved
 * @param {Record<string, string>} opts
 * @param {RenderContext} ctx
 */
const renderProperty = ({ symbol, property }, opts, ctx) => {
  const hashes = '#'.repeat(Number(opts.level ?? 3))
  const lines = [`${hashes} \`${property.name}\``]
  if (property.type) {
    lines.push(
      `**Type:** \`${formatType(property.type, symbol.file, ctx.lookup)}\``
    )
  }
  if (property.defaultValue !== undefined) {
    lines.push(`**Default:** \`${property.defaultValue}\``)
  } else if (required(property)) {
    lines.push('**Required**')
  }
  const description = renderProse(property.description, ctx.linkify)
  return description
    ? `${lines.join('\n')}\n\n${description}`
    : lines.join('\n')
}

// Splits a type at its top-level occurrences of `separator`.
/** @param {string} type @param {string} separator @returns {string[]} */
const splitTopLevel = (type, separator) => {
  const parts = []
  let depth = 0
  let start = 0
  for (let i = 0; i < type.length; i++) {
    const ch = type[i]
    if ('{[(<'.includes(ch)) {
      depth++
    } else if ('}])>'.includes(ch) && type[i - 1] !== '=') {
      depth--
    } else if (ch === separator && depth === 0) {
      parts.push(type.slice(start, i).trim())
      start = i + 1
    }
  }
  parts.push(type.slice(start).trim())
  return parts.filter(Boolean)
}

// A property named in more than one part of an intersection is one property: required if any part
// requires it, with the first description given for it.
/** @param {DocParameter[]} properties @returns {DocParameter[]} */
const mergeProperties = (properties) => {
  /** @type {Map<string, DocParameter>} */
  const merged = new Map()
  properties.forEach((property) => {
    const existing = merged.get(property.name)
    merged.set(
      property.name,
      existing
        ? {
            ...existing,
            optional: existing.optional && property.optional,
            description: existing.description || property.description
          }
        : property
    )
  })
  return [...merged.values()]
}

// The properties of an object type: named typedefs, inline `{ a?: T }` objects, and intersections of
// them. Inline properties have no description.
/**
 * @param {string} type
 * @param {string} file
 * @param {Lookup} lookup
 * @returns {DocParameter[]}
 */
const typeProperties = (type, file, lookup) =>
  mergeProperties(
    splitTopLevel(type.replace(/import\(['"][^'"]+['"]\)\./g, ''), '&').flatMap(
      (part) => {
        if (part.startsWith('{')) {
          return splitTopLevel(part.slice(1, -1), ',')
            .map((member) => {
              const match = /^(\w+)(\?)?\s*:\s*([\s\S]+)$/.exec(member)
              return (
                match && {
                  name: match[1],
                  optional: !!match[2],
                  type: match[3].trim(),
                  description: ''
                }
              )
            })
            .filter((property) => property !== null)
        }
        const typedef = lookup.find(part, ['typedefs'], [path.dirname(file)])
        if (!typedef || typedef.kind !== 'typedef') {
          throw new Error(`Can't expand type "${part}"`)
        }
        return typedef.properties.length
          ? typedef.properties.map((p) => ({ ...p, file: typedef.file }))
          : typeProperties(typedef.type, typedef.file, lookup)
      }
    )
  )

/** @param {DocParameter} param @param {number} index */
const isContextParam = (param, index) =>
  index === 0 &&
  (/\bPluginContext\b/.test(param.type) || param.name === 'context')

// Top-level parameters, with their nested `name.member` parameters.
/** @param {FunctionSymbol} fn @returns {Array<{param: DocParameter, children: DocParameter[]}>} */
const topLevelParams = (fn) => {
  /** @type {Array<{param: DocParameter, children: DocParameter[]}>} */
  const top = []
  fn.params.forEach((param, index) => {
    if (isContextParam(param, index)) {
      return
    }
    const parent = top.find((t) => param.name.startsWith(t.param.name + '.'))
    if (parent) {
      parent.children.push(param)
    } else {
      top.push({ param, children: [] })
    }
  })
  return top
}

/** @param {string} name @param {FunctionSymbol} fn */
const signature = (name, fn) =>
  `${name}(${topLevelParams(fn)
    .map(({ param }) => param.name + (param.optional ? '?' : ''))
    .join(', ')})`

/**
 * @param {DocParameter} param
 * @param {boolean} optional
 * @param {FunctionSymbol} fn
 * @param {RenderContext} ctx
 */
const argumentRow = (param, optional, fn, ctx) => {
  const parts = []
  if (optional) {
    parts.push('Optional.')
  }
  if (param.description) {
    parts.push(renderInline(param.description, ctx.linkify))
  }
  if (param.defaultValue !== undefined) {
    parts.push(`**Default:** \`${param.defaultValue}\``)
  }
  return `| \`${param.name}\` | \`${escapeCell(formatType(param.type, param.file ?? fn.file, ctx.lookup))}\` | ${escapeCell(stripPeriod(parts.join(' ')))} |`
}

// `expand=a,b` documents those object arguments by their properties, as `a.x` rows.
/**
 * @param {FunctionSymbol} fn
 * @param {Record<string, string>} opts
 * @param {RenderContext} ctx
 * @returns {Array<{param: DocParameter, children: DocParameter[]}>}
 */
const expandParams = (fn, opts, ctx) => {
  const expand = opts.expand ? opts.expand.split(',') : []
  return topLevelParams(fn).map(({ param, children }) => {
    if (!expand.includes(param.name) || children.length) {
      return { param, children }
    }
    const properties = typeProperties(param.type, fn.file, ctx.lookup)
    return {
      param,
      children: properties.map((p) => ({
        ...p,
        name: `${param.name}.${p.name}`,
        optional: p.optional || p.defaultValue !== undefined
      }))
    }
  })
}

/**
 * @param {{symbol: FunctionSymbol}} resolved
 * @param {Record<string, string>} opts
 * @param {RenderContext} ctx
 */
const renderMethod = ({ symbol: fn }, opts, ctx) => {
  const hashes = '#'.repeat(Number(opts.level ?? 3))
  const name = opts.name ?? fn.name
  const out = [`${hashes} \`${signature(name, fn)}\``]
  if (fn.description) {
    out.push(renderProse(fn.description, ctx.linkify))
  }
  if (fn.returns && !/^(void|undefined|Promise<void>)$/.test(fn.returns.type)) {
    const description = fn.returns.description
      ? ` ${renderInline(fn.returns.description, ctx.linkify)}`
      : ''
    out.push(
      `**Returns:** \`${formatType(fn.returns.type, fn.file, ctx.lookup)}\`.${description}`
    )
  }
  const params = expandParams(fn, opts, ctx)
  if (params.length) {
    const rows = params.flatMap(({ param, children }) =>
      children.length
        ? children.map((child) =>
            argumentRow(child, param.optional || child.optional, fn, ctx)
          )
        : [argumentRow(param, param.optional, fn, ctx)]
    )
    out.push(
      [
        '| Argument | Type | Description |',
        '|----------|------|-------------|',
        ...rows
      ].join('\n')
    )
  }
  return out.join('\n\n')
}

/** @type {Record<BlockKind, Renderer>} */
const RENDERERS = {
  property: {
    kinds: ['typedefs'],
    render: (resolved, opts, ctx) => {
      if (!resolved.property) {
        throw new Error('A property block needs Typedef.property')
      }
      return renderProperty(
        { symbol: resolved.symbol, property: resolved.property },
        opts,
        ctx
      )
    }
  },
  table: {
    kinds: ['typedefs'],
    render: ({ symbol }, opts, ctx) => {
      if (symbol.kind !== 'typedef') {
        throw new Error('A table block needs a typedef')
      }
      return propertyRows(symbol, opts, ctx)
    }
  },
  method: {
    kinds: ['functions'],
    render: (resolved, opts, ctx) => {
      if (resolved.symbol.kind !== 'function') {
        throw new Error('A method block needs a function')
      }
      return renderMethod({ symbol: resolved.symbol }, opts, ctx)
    }
  },
  summary: {
    kinds: ['functions'],
    render: ({ symbols }, opts, ctx) => {
      if (!symbols) {
        throw new Error('A summary block needs functions')
      }
      const rows = symbols.map((fn) => {
        const parts = [renderInline(fn.description, ctx.linkify)]
        if (
          fn.returns &&
          !/^(void|undefined|Promise<void>)$/.test(fn.returns.type)
        ) {
          const description = fn.returns.description
            ? `: ${stripPeriod(renderInline(fn.returns.description, ctx.linkify))}`
            : ''
          parts.push(
            `Returns \`${formatType(fn.returns.type, fn.file, ctx.lookup)}\`${description}`
          )
        }
        return `| \`${signature(fn.name, fn)}\` | ${escapeCell(stripPeriod(parts.join(' ')))} |`
      })
      return [
        '| Method | Description |',
        '|--------|-------------|',
        ...rows
      ].join('\n')
    }
  },
  description: {
    kinds: ['typedefs', 'functions'],
    render: ({ symbol, property }, opts, ctx) =>
      renderProse(property?.description ?? symbol.description, ctx.linkify)
  }
}

// ---------------------------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------------------------

const START = /^<!-- jsdoc (\w+) (\S+)((?: \w+=\S+)*) -->$/
const END = '<!-- /jsdoc -->'

/** @param {string} text @returns {Record<string, string>} */
const parseOpts = (text) =>
  Object.fromEntries(
    text
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((pair) => pair.split('='))
  )

/** @param {string} kind @returns {kind is BlockKind} */
const isBlockKind = (kind) => Object.hasOwn(RENDERERS, kind)

/** @param {BlockPart} part @returns {DocSymbol} */
const symbolFor = (part) => {
  if (!part.symbol) {
    throw new Error(`JSDoc block "${part.ref}" has not been resolved`)
  }
  return part.symbol
}

/** @param {BlockPart} part @returns {TypedefSymbol} */
const typedefFor = (part) => {
  const symbol = symbolFor(part)
  if (symbol.kind !== 'typedef') {
    throw new Error(`JSDoc block "${part.ref}" needs a typedef`)
  }
  return symbol
}

/** @param {BlockPart} part @returns {DocParameter} */
const propertyFor = (part) => {
  if (!part.property) {
    throw new Error(`JSDoc block "${part.ref}" has no property`)
  }
  return part.property
}

// Splits a page into hand-written text and generated blocks.
/** @param {string} file @returns {Page} */
const parsePage = (file) => {
  const text = fs.readFileSync(file, 'utf8')
  const lines = text.split('\n')
  /** @type {PagePart[]} */
  const parts = []
  /** @type {string[]} */
  let hand = []
  /** @type {BlockPart | null} */
  let block = null
  for (const [i, line] of lines.entries()) {
    const start = START.exec(line)
    if (block) {
      if (line === END) {
        parts.push(block)
        block = null
      } else if (start) {
        throw new Error(
          `${rel(file)}:${i + 1}: block starts before the last one ended`
        )
      }
      continue
    }
    if (start) {
      if (!isBlockKind(start[1])) {
        throw new Error(
          `${rel(file)}:${i + 1}: unknown block kind "${start[1]}"`
        )
      }
      parts.push({ hand: hand.join('\n') })
      hand = []
      block = {
        kind: start[1],
        ref: start[2],
        opts: parseOpts(start[3]),
        line: i + 1,
        output: ''
      }
    } else {
      hand.push(line)
    }
  }
  if (block) {
    throw new Error(`${rel(file)}:${block.line}: block isn't ended with ${END}`)
  }
  parts.push({ hand: hand.join('\n') })
  const scopes = [...text.matchAll(/<!-- jsdoc-source (.+?) -->/g)].flatMap(
    (m) => m[1].trim().split(/[\s,]+/)
  )
  const ignore = new Set(
    [...text.matchAll(/<!-- jsdoc-ignore (.+?) -->/g)].flatMap((m) =>
      m[1].trim().split(/[\s,]+/)
    )
  )
  return { file, text, parts, scopes, ignore }
}

/** @param {BlockPart} block */
const markerLine = (block) => {
  const opts = Object.entries(block.opts)
    .map(([k, v]) => ` ${k}=${v}`)
    .join('')
  return `<!-- jsdoc ${block.kind} ${block.ref}${opts} -->`
}

/** @param {Page} page */
const assemble = (page) =>
  page.parts
    .map((part) =>
      'hand' in part ? part.hand : `${markerLine(part)}\n${part.output}\n${END}`
    )
    .join('\n')

// Adds blocks for the properties of each typedef that has property blocks but not all of them.
/** @param {Page[]} pages @param {Lookup} lookup @returns {string[]} */
const completeTypedefs = (pages, lookup) => {
  /** @type {Map<string, {symbol: TypedefSymbol, names: Set<string>, last: {page: Page, part: BlockPart} | null}>} */
  const documented = new Map()
  /** @type {Map<string, Set<string>>} */
  const tabled = new Map()
  for (const page of pages) {
    for (const part of page.parts) {
      if (
        'hand' in part ||
        (part.kind !== 'table' && part.kind !== 'property')
      ) {
        continue
      }
      const symbol = typedefFor(part)
      const key = `${symbol.file}#${symbol.name}`
      if (part.kind === 'table') {
        const names = tabled.get(key) ?? new Set()
        const listed = part.opts.include
          ? part.opts.include.split(',')
          : symbol.properties.map((p) => p.name)
        listed.forEach((name) => names.add(name))
        tabled.set(key, names)
      } else {
        const entry = documented.get(key) ?? {
          symbol,
          names: new Set(),
          last: null
        }
        entry.names.add(propertyFor(part).name)
        entry.last = { page, part }
        documented.set(key, entry)
      }
    }
  }
  /** @type {string[]} */
  const added = []
  for (const [key, { symbol, names, last }] of documented) {
    tabled.get(key)?.forEach((name) => names.add(name))
    if (!last) {
      throw new Error(`No property block found for ${symbol.name}`)
    }
    /** @param {string} name */
    const ignored = (name) =>
      [...pages].some((p) => p.ignore.has(`${symbol.name}.${name}`))
    const missing = symbol.properties.filter(
      (p) => !names.has(p.name) && !ignored(p.name)
    )
    if (!missing.length) {
      continue
    }
    const { page, part } = last
    const ref = part.ref.includes('#') ? part.ref.split('#')[0] + '#' : ''
    /** @param {DocParameter} property @returns {BlockPart} */
    const newBlock = (property) => {
      added.push(`${rel(page.file)}: ${symbol.name}.${property.name}`)
      return {
        kind: 'property',
        ref: `${ref}${symbol.name}.${property.name}`,
        opts: { ...part.opts },
        line: part.line,
        output: '',
        symbol,
        property
      }
    }
    // Where the page lists the properties alphabetically, each new one goes in its place
    const siblings = page.parts.filter(
      /** @param {PagePart} p @returns {p is BlockPart} */
      (p) => !('hand' in p) && p.kind === 'property' && p.symbol === symbol
    )
    const order = siblings.map((p) => propertyFor(p).name.toLowerCase())
    if (
      siblings.length > 1 &&
      order.every((name, i) => i === 0 || order[i - 1] <= name)
    ) {
      const later = []
      const sorted = missing
        .slice()
        .sort((a, b) =>
          a.name.toLowerCase().localeCompare(b.name.toLowerCase())
        )
      for (const property of sorted) {
        const next = siblings.find(
          (p) => propertyFor(p).name.toLowerCase() > property.name.toLowerCase()
        )
        if (next) {
          page.parts.splice(page.parts.indexOf(next), 0, newBlock(property), {
            hand: '\n---\n'
          })
        } else {
          later.push(property)
        }
      }
      missing.splice(0, missing.length, ...later)
      if (!missing.length) {
        continue
      }
    }
    const index = page.parts.indexOf(part)
    const newParts = []
    for (const property of missing) {
      newParts.push({ hand: '\n---\n' })
      newParts.push(newBlock(property))
    }
    // After the hand-written text that follows the last block, up to its next --- separator
    const after = page.parts[index + 1]
    if (after && 'hand' in after) {
      const sep = after.hand.search(/\n---\n/)
      if (sep !== -1) {
        const head = after.hand.slice(0, sep)
        const tail = after.hand.slice(sep)
        page.parts.splice(index + 1, 1, { hand: head }, ...newParts, {
          hand: tail
        })
        continue
      }
    }
    page.parts.splice(index + 1, 0, ...newParts, { hand: '' })
  }
  return added
}

/**
 * @param {string} fromFile
 * @param {string} toFile
 * @param {string | undefined} anchor
 */
const relativeLink = (fromFile, toFile, anchor) => {
  const target =
    fromFile === toFile
      ? ''
      : toPosix(path.relative(path.dirname(fromFile), toFile)).replace(
          /^(?!\.)/,
          './'
        )
  return `${target}${anchor ? '#' + anchor : ''}`
}

// Where each symbol is documented: "file#Name" or "file#Name.member" -> { page, anchor }
/** @param {Page[]} pages @returns {TargetIndex} */
const buildTargets = (pages) => {
  /** @type {TargetIndex} */
  const targets = { symbols: new Map(), headings: new Map() }
  for (const page of pages) {
    const markdown = assemble(page)
    const slugs = headingSlugs(markdown)
    const markdownLines = markdown.split('\n')
    const pageTitle = /^# (.*)$/m.exec(markdown)?.[1].trim()
    targets.headings.set(
      page.file,
      slugs.map((s) => {
        const raw = markdownLines[s.index].replace(/^#+\s+/, '').trim()
        return {
          text: raw.replace(/`/g, ''),
          code: raw.includes('`'),
          slug: s.slug
        }
      })
    )
    let line = 0
    /** @type {Map<PagePart, number>} */
    const lineOf = new Map()
    for (const part of page.parts) {
      lineOf.set(part, line + ('hand' in part ? 0 : 1))
      line += ('hand' in part ? part.hand : `x\n${part.output}\nx`).split(
        '\n'
      ).length
    }
    /** @param {number} index */
    const headingAt = (index) => slugs.filter((s) => s.index <= index).pop()
    for (const part of page.parts) {
      if ('hand' in part) {
        continue
      }
      const start = lineOf.get(part)
      if (start === undefined) {
        throw new Error(`No line found for JSDoc block "${part.ref}"`)
      }
      const own = slugs.find((s) => s.index === start)
      const symbol = symbolFor(part)
      const key = `${symbol.file}#${symbol.name}`
      /** @param {string} k @param {string | undefined} anchor */
      const set = (k, anchor) => {
        if (!targets.symbols.has(k)) {
          targets.symbols.set(k, { page: page.file, anchor })
        }
      }
      if (part.kind === 'property') {
        set(`${key}.${propertyFor(part).name}`, own?.slug)
        // The typedef itself: its page, when the page is named after it, else the heading above its
        // first property
        const above = slugs
          .filter((s) => s.index < start && s.level < (own?.level ?? 7))
          .pop()
        set(key, pageTitle === symbol.name ? undefined : above?.slug)
      } else if (part.kind === 'method') {
        set(key, own?.slug)
      } else if (part.kind === 'summary') {
        if (!part.symbols) {
          throw new Error(
            `Summary block "${part.ref}" has no resolved functions`
          )
        }
        part.symbols.forEach((fn) =>
          set(`${fn.file}#${fn.name}`, headingAt(start - 1)?.slug)
        )
      } else {
        set(key, headingAt(start - 1)?.slug)
      }
    }
  }
  return targets
}

/**
 * @param {Page} page
 * @param {string} symbolFile
 * @param {Lookup} lookup
 * @param {TargetIndex} targets
 * @param {Set<string>} warnings
 * @returns {(text: string) => string}
 */
const makeLinkify = (page, symbolFile, lookup, targets, warnings) => (text) =>
  text.replace(
    /\{@link\s+([^\s}|]+)(?:[\s|]+([^}]*))?\}/g,
    (all, target, label) => {
      if (/^https?:/.test(target)) {
        return `[${label ?? target}](${target})`
      }
      const [explicitFile, name] = target.includes('#')
        ? target.split('#')
        : [null, target]
      const trimmed = label?.trim()
      let text = !trimmed
        ? `\`${name}\``
        : /^[\w.:]+$/.test(trimmed)
          ? `\`${trimmed}\``
          : trimmed
      let symbol
      let member
      try {
        const [symbolName, m] = splitMember(name)
        symbol = lookup.find(
          symbolName,
          ['typedefs', 'functions'],
          [path.dirname(symbolFile), ...page.scopes],
          explicitFile
        )
        member = m
      } catch {}
      let found =
        symbol &&
        targets.symbols.get(
          `${symbol.file}#${symbol.name}${member ? '.' + member : ''}`
        )
      if (!found && !explicitFile) {
        // A heading on this page, such as an event's or a method's
        const headings = targets.headings.get(page.file) ?? []
        const heading =
          headings.find((h) => h.text.startsWith(name + '(')) ??
          headings.find((h) => h.text === name || h.slug === name)
        found = heading && { page: page.file, anchor: heading.slug }
        if (heading && !trimmed && !heading.code) {
          text = name
        }
      }
      if (!found) {
        warnings.add(`${rel(page.file)}: no docs to link {@link ${target}} to`)
        return text
      }
      return `[${text}](${relativeLink(page.file, found.page, found.anchor)})`
    }
  )

/** @param {Page[]} pages @param {Lookup} lookup @param {TargetIndex} targets @param {Set<string>} warnings */
const render = (pages, lookup, targets, warnings) => {
  for (const page of pages) {
    for (const part of page.parts) {
      if ('hand' in part) {
        continue
      }
      const linkify = makeLinkify(
        page,
        symbolFor(part).file,
        lookup,
        targets,
        warnings
      )
      part.output = RENDERERS[part.kind].render(
        {
          symbol: symbolFor(part),
          property: part.property,
          symbols: part.symbols
        },
        part.opts,
        { lookup, linkify }
      )
    }
  }
}

const main = async () => {
  const check = process.argv.includes('--check')
  const lookup = new Lookup(loadSources())
  const files = walk(path.join(ROOT, DOCS_ROOT), (name) => /\.mdx?$/.test(name))
  const pages = files.map(parsePage).filter((page) => page.parts.length > 1)
  /** @type {string[]} */
  const errors = []

  for (const page of pages) {
    for (const part of page.parts) {
      if ('hand' in part) {
        continue
      }
      try {
        if (part.kind === 'summary') {
          part.symbols = part.ref.split(',').map((ref) => {
            const { symbol } = lookup.resolve(ref, ['functions'], page.scopes)
            if (symbol.kind !== 'function') {
              throw new Error(`Summary reference "${ref}" is not a function`)
            }
            return symbol
          })
          part.symbol = part.symbols[0]
        } else {
          Object.assign(
            part,
            lookup.resolve(part.ref, RENDERERS[part.kind].kinds, page.scopes)
          )
        }
      } catch (error) {
        errors.push(
          `${rel(page.file)}:${part.line}: ${error instanceof Error ? error.message : String(error)}`
        )
      }
    }
  }
  if (errors.length) {
    console.error(errors.join('\n'))
    process.exit(1)
  }

  const added = completeTypedefs(pages, lookup)
  const warnings = new Set()
  // Render once to find each block's heading, then again with the links resolved
  render(pages, lookup, { symbols: new Map(), headings: new Map() }, new Set())
  render(pages, lookup, buildTargets(pages), warnings)

  const stale = []
  for (const page of pages) {
    const prettierOptions = (await prettier.resolveConfig(page.file)) ?? {}
    const output = await prettier.format(assemble(page), {
      ...prettierOptions,
      filepath: page.file
    })
    if (output !== page.text) {
      stale.push(rel(page.file))
      if (!check) {
        fs.writeFileSync(page.file, output)
      }
    }
  }

  warnings.forEach((w) => console.warn(`warning: ${w}`))
  if (check) {
    added.forEach((a) => console.error(`undocumented: ${a}`))
    stale.forEach((s) => console.error(`out of date: ${s}`))
    if (stale.length) {
      console.error(
        '\nRun `npm run docs:generate` to update the docs from the JSDoc.'
      )
      process.exit(1)
    }
    console.log(`Docs are up to date with the JSDoc (${pages.length} pages).`)
  } else {
    added.forEach((a) => console.log(`added: ${a}`))
    console.log(
      stale.length
        ? `Updated ${stale.join(', ')}`
        : `No changes (${pages.length} pages).`
    )
  }
}

await main()

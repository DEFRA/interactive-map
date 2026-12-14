// Copies each engine package's type declarations into it. `tsc -p tsconfig.types.json` first emits
// declarations for the whole source into dist/types; this copies into packages/<engine>/dist/types
// only the files that the package's entries use, and writes an index.d.ts beside each entry's
// dist/esm/index.js that re-exports its entry's declarations. ENGINE=<name> does just that engine.
//
// The declarations are changed to suit the packages, which run on Preact, not React: React types
// become their preact/compat equivalents, and stylesheet imports are removed. The build fails if
// a declaration still refers to a package that the engine's package doesn't depend on.
import fs from 'node:fs'
import path, { dirname } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

import { ALL_BUILDS } from '../rollup.esm.mjs'
import { enginesToBuild, buildsForEngine, packageOutDir } from '../engines.mjs'

const ROOT = path.resolve(dirname(fileURLToPath(import.meta.url)), '..') // NOSONAR - Standard Node.js convention in scripts
const EMITTED = path.join(ROOT, 'dist/types')

// Each replaced statement must match exactly: a statement that doesn't is left to the dependency check
const REWRITES = [
  // Stylesheets are imported for their side effects, and aren't modules a consumer's TypeScript can resolve
  { find: /^import ['"][^'"]+\.s?css['"];\n/gm, replace: '' },
  // preact/compat has no Root type: this is the type of what its createRoot returns
  {
    find: /^import type \{ Root \} from 'react-dom\/client';$/gm,
    replace:
      "type Root = ReturnType<typeof import('preact/compat/client').createRoot>;"
  },
  {
    find: /(\bfrom\s*|\bimport\s*\(\s*)(['"])react\2/g,
    replace: '$1$2preact/compat$2'
  }
]

// Module specifiers in import and export statements and in import() types
const SPECIFIER =
  /(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)(['"])([^'"]+)\1/gm

/**
 * Removes block comments, which repeat the source's JSDoc, including its `@import` tags.
 *
 * @param {string} source - Declaration file contents.
 * @returns {string} The contents without block comments.
 */
const withoutComments = (source) => source.replace(/\/\*[\s\S]*?\*\//g, '')

/**
 * The package a bare module specifier imports from, e.g. `ol` for `ol/Map.js`.
 *
 * @param {string} specifier - A bare module specifier.
 * @returns {string} The package name.
 */
const packageName = (specifier) =>
  specifier
    .split('/')
    .slice(0, specifier.startsWith('@') ? 2 : 1)
    .join('/')

/**
 * The packages that a package's declarations can refer to: its dependencies, with each `@types/x`
 * dependency standing for `x`.
 *
 * @param {string} engineName - Engine name.
 * @returns {Set<string>} Package names.
 */
const allowedPackages = (engineName) => {
  const manifest = JSON.parse(
    fs.readFileSync(
      path.join(ROOT, 'packages', engineName, 'package.json'),
      'utf8'
    )
  )
  return new Set(
    Object.keys(manifest.dependencies ?? {}).map((name) =>
      name.replace(/^@types\//, '')
    )
  )
}

/**
 * Reads an emitted declaration file and applies the rewrites.
 *
 * @param {string} file - Path of the file in dist/types.
 * @returns {string} The rewritten contents.
 */
const readDeclaration = (file) =>
  REWRITES.reduce(
    (source, { find, replace }) => source.replace(find, replace),
    fs.readFileSync(file, 'utf8')
  )

/**
 * Collects the declaration files an entry's declarations use, following relative imports.
 *
 * @param {string} entry - Path of the entry's declaration file in dist/types.
 * @param {Map<string, string>} files - Rewritten contents keyed by path, added to.
 * @param {string[]} problems - Problems found, added to.
 * @param {Set<string>} allowed - Packages the declarations can refer to.
 * @returns {void}
 */
const collect = (entry, files, problems, allowed) => {
  if (files.has(entry)) {
    return
  }
  if (!fs.existsSync(entry)) {
    problems.push(`no declaration file ${path.relative(ROOT, entry)}`)
    return
  }
  const source = readDeclaration(entry)
  files.set(entry, source)
  for (const [, , specifier] of withoutComments(source).matchAll(SPECIFIER)) {
    if (specifier.startsWith('.')) {
      collect(
        path.resolve(dirname(entry), specifier.replace(/\.jsx?$/, '.d.ts')),
        files,
        problems,
        allowed
      )
    } else if (!allowed.has(packageName(specifier))) {
      problems.push(
        `${path.relative(EMITTED, entry)} refers to '${specifier}', which the package doesn't depend on`
      )
    }
  }
}

/**
 * The declarations that re-export an entry's declarations, written beside its dist/esm/index.js.
 *
 * @param {string} indexFile - Where the file is written.
 * @param {string} entry - Path of the entry's declaration file in the package.
 * @param {string} entrySource - The entry's declarations.
 * @returns {string} The file contents.
 */
const indexDeclaration = (indexFile, entry, entrySource) => {
  const specifier = path
    .relative(dirname(indexFile), entry)
    .split(path.sep)
    .join('/')
    .replace(/\.d\.ts$/, '.js')
  const hasDefault =
    /^export default\b|^export \{[^}]*\bdefault\b[^}]*\}/m.test(
      withoutComments(entrySource)
    )
  return [
    `export * from '${specifier}'`,
    ...(hasDefault ? [`export { default } from '${specifier}'`] : []),
    ''
  ].join('\n')
}

/** @type {string[]} */
const problems = []

for (const [engineName, engine] of enginesToBuild()) {
  const packageDir = path.join(ROOT, 'packages', engineName)
  const typesDir = path.join(packageDir, 'dist/types')
  const allowed = allowedPackages(engineName)
  /** @type {Map<string, string>} */
  const files = new Map()
  /** @type {Array<{ indexFile: string, entry: string }>} */
  const indexes = []

  for (const build of buildsForEngine(engine, ALL_BUILDS)) {
    const source = path.normalize(build.entryPath)
    const entry = path.join(
      EMITTED,
      (engine.replace[source] ?? source).replace(/\.jsx?$/, '.d.ts')
    )
    collect(entry, files, problems, allowed)
    indexes.push({
      indexFile: path.join(
        ROOT,
        packageOutDir(engineName, engine, build.outDir),
        'index.d.ts'
      ),
      entry: path.join(typesDir, path.relative(EMITTED, entry))
    })
  }

  fs.rmSync(typesDir, { recursive: true, force: true })
  for (const [file, source] of files) {
    const to = path.join(typesDir, path.relative(EMITTED, file))
    fs.mkdirSync(dirname(to), { recursive: true })
    fs.writeFileSync(to, source)
  }
  for (const { indexFile, entry } of indexes) {
    fs.mkdirSync(dirname(indexFile), { recursive: true })
    fs.writeFileSync(
      indexFile,
      indexDeclaration(
        indexFile,
        entry,
        files.get(path.join(EMITTED, path.relative(typesDir, entry))) ?? ''
      )
    )
  }
  console.log(
    `${engineName}: ${files.size} declaration files, ${indexes.length} entries`
  )
}

if (problems.length) {
  console.error(
    `\nThe packages' declarations have problems:\n  ${[...new Set(problems)].join('\n  ')}`
  )
  process.exit(1)
}

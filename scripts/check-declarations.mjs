// Checks the hand-written declaration files in types/ for the `any` type and for `@ts-` directive
// comments, which the JSDoc lint (eslint.types.config.mjs) cannot check because ESLint cannot parse
// TypeScript here. Exits with status 1 and lists each occurrence if any are found.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'

const DIRECTORY = 'types'

// Blanks out comments and string literals, keeping line breaks so that line numbers still match.
/** @param {string} text */
const blank = (text) => text.replace(/[^\n]/g, ' ')

/** @param {string} source */
const stripCommentsAndStrings = (source) =>
  source.replace(
    /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g,
    blank
  )

/** @type {string[]} */
const problems = []

for (const name of readdirSync(DIRECTORY)
  .filter((file) => file.endsWith('.d.ts'))
  .sort()) {
  const path = join(DIRECTORY, name)
  const source = readFileSync(path, 'utf8')
  const lines = source.split('\n')
  const code = stripCommentsAndStrings(source).split('\n')

  lines.forEach((line, index) => {
    if (/@ts-(ignore|expect-error|nocheck)\b/.test(line)) {
      problems.push(
        `${path}:${index + 1}: '@ts-' directive comments are not allowed`
      )
    }
    if (/\bany\b/.test(code[index])) {
      problems.push(
        `${path}:${index + 1}: the 'any' type is not allowed; use a specific type or 'unknown'`
      )
    }
  })
}

if (problems.length) {
  console.error(problems.join('\n'))
  process.exit(1)
}

// Rules for the JSDoc types, run by `npm run lint:types` after the type check (`tsc`). Tests are
// left out: they can use `any` and suppress type errors.
//
// The script runs ESLint with `--no-inline-config`, so `eslint-disable` comments in the source cannot
// switch these rules off. (The `noInlineConfig` linter option in this file would do the same, but
// would also print a warning for every existing disable comment that names a rule from the main lint.)
// The declaration files in types/ are checked by scripts/check-declarations.mjs instead.
import { defineConfig, globalIgnores } from 'eslint/config'
import jsdoc from 'eslint-plugin-jsdoc'

export default defineConfig([
  globalIgnores([
    '**/dist/**',
    '**/node_modules/**',
    '**/*.test.js',
    '**/*.test.jsx',
    '**/__helpers__/**',
    '**/__mocks__/**',
    '**/__data__/**',
    'src/test-utils.js'
  ]),
  {
    files: ['**/*.js', '**/*.jsx'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      parserOptions: {
        ecmaFeatures: { jsx: true }
      }
    },
    plugins: { jsdoc },
    settings: {
      jsdoc: { mode: 'typescript' }
    },
    rules: {
      // `any` and `*` turn type checking off for everything they touch
      'jsdoc/reject-any-type': 'error',
      // Fix the type error rather than hide it
      'jsdoc/ts-ban-ts-comment': [
        'error',
        {
          'ts-expect-error': true,
          'ts-ignore': true,
          'ts-nocheck': true
        }
      ]
    }
  }
])

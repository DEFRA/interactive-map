import { defineConfig, globalIgnores } from 'eslint/config'
import { neostandard, resolveIgnoresFromGitignore } from 'neostandard'

export default defineConfig([
  globalIgnores([
    ...resolveIgnoresFromGitignore(),
    'demo/**',
    '**/dist/**'
  ]),
  ...neostandard({
    env: ['browser', 'jest'],
    // Some .js files contain JSX, as standard allowed
    files: ['**/*.js']
  })
])

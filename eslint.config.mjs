import { defineConfig, globalIgnores } from 'eslint/config'
import { neostandard, resolveIgnoresFromGitignore } from 'neostandard'
import storybook from 'eslint-plugin-storybook'
import prettierConfig from 'eslint-config-prettier'

export default defineConfig([
  globalIgnores([...resolveIgnoresFromGitignore(), 'demo/**', '**/dist/**']),
  ...neostandard({
    env: ['browser', 'jest'],
    // Some .js files contain JSX, as standard allowed
    files: ['**/*.js']
  }),
  // The end-to-end tests in test/e2e are Storybook stories
  ...storybook.configs['flat/recommended'],

  // Prettier must be last
  prettierConfig
])

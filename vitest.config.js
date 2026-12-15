// Runs the Storybook stories in test/e2e as end-to-end tests in Chromium. Unit tests use Jest.
import path, { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin'
import { playwright } from '@vitest/browser-playwright'

const __dirname = dirname(fileURLToPath(import.meta.url)) // NOSONAR - Standard Node.js convention in bundler configs

export default defineConfig({
  test: {
    projects: [
      {
        extends: true,
        plugins: [
          storybookTest({ configDir: path.join(__dirname, '.storybook') })
        ],
        test: {
          name: 'storybook',
          testTimeout: 30000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [
              { browser: 'chromium', viewport: { width: 1280, height: 800 } }
            ]
          }
        }
      }
    ]
  }
})

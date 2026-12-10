// Storybook builds the map from source with Vite. The stories in test/e2e double as end-to-end
// tests: `npm run test:e2e` runs each story's play function in Chromium through Vitest.
import { existsSync, readFileSync } from 'node:fs'
import path, { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { transformWithOxc } from 'vite'

const __dirname = dirname(fileURLToPath(import.meta.url)) // NOSONAR - Standard Node.js convention in bundler configs
const ROOT = path.resolve(__dirname, '..')
const nodeModule = (name) => path.join(ROOT, 'node_modules', name)

// The variables in .env, as in webpack.dev.mjs, so a story can read process.env.OS_NAMES_URL and
// the like. Secrets are left out: they'd be in the built Storybook for anyone to read. Without a
// .env file, as in CI, there are none.
const ENV_PATH = path.join(ROOT, '.env')
const envFile = existsSync(ENV_PATH) ? dotenv.parse(readFileSync(ENV_PATH)) : {}
const ENV_DEFINES = Object.fromEntries(Object.entries(envFile)
  .filter(([name]) => !name.endsWith('_SECRET'))
  .map(([name, value]) => [`process.env.${name}`, JSON.stringify(value)]))

// As in webpack.dev.mjs: the app runs on preact
const JSX_OPTIONS = { runtime: 'automatic', importSource: 'preact' }

// The source puts JSX in some .js files, which Vite only expects in .jsx, so this compiles it first
const SOURCE_JS = /\/(src|plugins|providers)\/[^?]*\.js$/
const jsxInJsPlugin = {
  name: 'interactive-map:jsx-in-js',
  enforce: 'pre',
  transform (code, id) {
    if (!SOURCE_JS.test(id) || id.includes('/node_modules/')) {
      return null
    }
    return transformWithOxc(code, id, { lang: 'jsx', jsx: JSX_OPTIONS })
  }
}

/** @type {StorybookConfig} */
export default {
  framework: {
    name: '@storybook/html-vite',
    options: { builder: { viteConfigPath: '.storybook/vite.config.js' } }
  },
  stories: ['../test/e2e/**/*.stories.js'],
  addons: ['@storybook/addon-vitest', '@storybook/addon-a11y'],
  // The offline map style the engine package checks use, so no story needs network access
  staticDirs: [
    { from: '../test/engine-packages/fixture', to: '/fixture' },
    // Canned API responses, such as OS Names search results
    { from: '../test/e2e/fixtures', to: '/e2e-fixtures' },
    // GOV.UK Frontend's fonts, at the path its stylesheet loads them from (see preview.js)
    { from: '../node_modules/govuk-frontend/dist/govuk/assets/fonts', to: '/assets/fonts' }
  ],
  core: { disableTelemetry: true },
  viteFinal: async (config) => ({
    ...config,
    plugins: [...(config.plugins ?? []), jsxInJsPlugin],
    resolve: {
      ...config.resolve,
      // The app runs on preact, so react imports go to preact/compat
      alias: [
        ...[config.resolve?.alias ?? []].flat(),
        { find: /^react$/, replacement: nodeModule('preact/compat') },
        { find: /^react-dom\/client$/, replacement: nodeModule('preact/compat/client') },
        { find: /^react-dom$/, replacement: nodeModule('preact/compat') },
        { find: /^react\/jsx-runtime$/, replacement: nodeModule('preact/jsx-runtime') }
      ]
    },
    // Keeps the app's development-only warnings about misconfigured buttons and panels
    define: {
      ...config.define,
      ...ENV_DEFINES,
      'process.env.NODE_ENV': JSON.stringify('development')
    },
    optimizeDeps: {
      ...config.optimizeDeps,
      // Imported by the JSX transform and dynamic imports, which the scan can't see. Found late,
      // they make Vite reload a running test.
      include: [
        ...(config.optimizeDeps?.include ?? []),
        'preact/jsx-runtime',
        'preact/jsx-dev-runtime',
        'maplibre-gl',
        // The draw plugin's MapLibre adapter, loaded when the map is ready
        '@mapbox/mapbox-gl-draw',
        '@turf/area',
        '@turf/bbox',
        '@turf/helpers',
        '@turf/union',
        'mapbox-gl-snap/dist/esm/MapboxSnap.js',
        'polygon-splitter'
      ],
      // So the dependency scan can read the source's .js files that contain JSX
      rolldownOptions: { ...config.optimizeDeps?.rolldownOptions, moduleTypes: { '.js': 'jsx' } }
    },
    oxc: { ...config.oxc, jsx: JSX_OPTIONS }
  })
}

/**
 * @import {StorybookConfig} from '@storybook/html-vite'
 */

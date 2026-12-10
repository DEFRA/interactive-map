// GOV.UK Frontend's styles, which the map's components use (e.g. the Layers panel's checkboxes), as
// the demo pages load them. Its fonts are served from /assets/fonts (see staticDirs in main.js).
import 'govuk-frontend/dist/govuk/govuk-frontend.min.css'
import { destroyMaps } from '../test/e2e/support/mountMap.js'

/** @type {Preview} */
export default {
  parameters: {
    layout: 'fullscreen',
    // Fail the test run on accessibility violations, not just report them
    a11y: { test: 'error' }
  },
  // Each story gets fresh maps: the ones the last story made are destroyed after it
  beforeEach: () => destroyMaps
}

/**
 * @import {Preview} from '@storybook/html-vite'
 */

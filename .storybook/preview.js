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

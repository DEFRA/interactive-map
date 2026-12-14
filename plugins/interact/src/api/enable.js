import { DEFAULTS } from '../defaults.js'

/**
 * @import { InteractApiContext } from '../types.js'
 * @import { InteractPluginOptions } from '../index.js'
 */

/**
 * Enable interaction. Shows the action buttons and turns on feature selection or marker placement.
 * Any options given override the factory options for this session.
 *
 * @param {InteractApiContext} context - Supplied by the map: callers don't pass it.
 * @param {InteractPluginOptions} [options] - Factory options to override for this session.
 */
export const enable = ({ pluginState, pluginConfig }, options) => {
  pluginState.dispatch({
    type: 'ENABLE',
    payload: {
      ...DEFAULTS,
      ...pluginConfig,
      ...options
    }
  })
}

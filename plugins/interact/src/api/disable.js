/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Disable interaction. Hides the action buttons and turns interactions off.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 */
export const disable = ({ pluginState }) => {
  pluginState.dispatch({ type: 'DISABLE' })
}

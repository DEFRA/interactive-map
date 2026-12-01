/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Select a marker. Has no effect if it's already selected. Without `multiSelect`, it clears any
 * selected features and replaces the marker selection; with it, the marker is added to the selection.
 *
 * Dispatches straight to the reducer, so it works immediately after `enable()` without waiting
 * for a re-render.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string} markerId - The ID of the marker to select.
 */
export const selectMarker = ({ pluginState }, markerId) => {
  pluginState.dispatch({
    type: 'SELECT_MARKER',
    payload: { markerId, multiSelect: pluginState.multiSelect }
  })
}

/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Unselect a marker. Has no effect if it isn't selected.
 *
 * Dispatches straight to the reducer, so it works immediately after `enable()` without waiting
 * for a re-render.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {string} markerId - The ID of the marker to unselect.
 */
export const unselectMarker = ({ pluginState }, markerId) => {
  pluginState.dispatch({
    type: 'UNSELECT_MARKER',
    payload: { markerId }
  })
}

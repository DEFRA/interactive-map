/**
 * @import { InteractApiContext } from '../types.js'
 */

/**
 * Clear all selected features and markers, and remove the location marker.
 *
 * @param {InteractApiContext} context - Supplied by the map: callers don't pass it.
 */
export const clear = ({ pluginState, mapState }) => {
  pluginState.dispatch({ type: 'CLEAR_SELECTED_FEATURES' })
  mapState.markers.remove('location')
}

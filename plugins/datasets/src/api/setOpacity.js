/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DatasetScope } from '../index.js'
 */

/**
 * Set the opacity of a dataset or sublayer, or the global opacity without a scope. Safe to call
 * on every change of a slider: it doesn't remove and re-add layers.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {number} opacity - From `0` (transparent) to `1` (fully opaque).
 * @param {DatasetScope} [options] - The dataset or sublayer. Leave it out to set the global opacity.
 */
export const setOpacity = ({ pluginState: { dispatch } }, opacity, options = {}) => {
  const { datasetId, sublayerId } = options
  const fullId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  if (fullId) {
    dispatch({ type: 'SET_OPACITY', payload: { datasetId: fullId, opacity } })
  } else {
    // Global update
    dispatch({ type: 'SET_GLOBAL_OPACITY', payload: { opacity } })
  }
}

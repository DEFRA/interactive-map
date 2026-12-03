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
 * @param {DatasetScope} [scope] - The dataset or sublayer. Leave it out to set the global opacity.
 * @param {string} [scope.datasetId] - ID of the dataset. Leave it out to set the global opacity.
 * @param {string} [scope.sublayerId] - ID of a sublayer of the dataset, to target only that sublayer.
 */
export const setOpacity = ({ pluginState: { dispatch } }, opacity, scope = {}) => {
  const { datasetId, sublayerId } = scope
  const fullId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  if (fullId) {
    dispatch({ type: 'SET_OPACITY', payload: { datasetId: fullId, opacity } })
  } else {
    // Global update
    dispatch({ type: 'SET_GLOBAL_OPACITY', payload: { opacity } })
  }
}

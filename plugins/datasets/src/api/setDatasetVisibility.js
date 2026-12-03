/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DatasetScope } from '../index.js'
 */

/**
 * Show or hide datasets, a dataset or a sublayer. Without a scope, it applies to all datasets.
 *
 * Showing a dataset with sublayers keeps hidden any sublayers that were hidden on their own before the
 * dataset was hidden.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {boolean} visible - `true` to show, `false` to hide.
 * @param {DatasetScope} [scope] - The dataset or sublayer. Leave it out to apply to all datasets.
 * @param {string} [scope.datasetId] - ID of the dataset. Leaving it out applies the method to all datasets.
 * @param {string} [scope.sublayerId] - ID of a sublayer of the dataset, to target only that sublayer.
 */
export const setDatasetVisibility = ({ pluginState: { dispatch } }, visible, scope = {}) => {
  const { datasetId: datasetToUpdate, sublayerId } = scope
  const datasetId = sublayerId ? `${datasetToUpdate}-${sublayerId}` : datasetToUpdate

  if (datasetId) {
    dispatch({ type: 'SET_DATASET_VISIBILITY', payload: { datasetId, visible } })
    return
  }

  // Global
  dispatch({ type: 'SET_GLOBAL_VISIBILITY', payload: { visible } })
}

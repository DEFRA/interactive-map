import { logger } from '../../../../src/services/logger.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 */

/**
 * Show or hide features in a dataset without removing them from its source. The IDs are matched
 * against the dataset's `idProperty` values, or the features' own `id` when it has none.
 *
 * The dataset needs `idProperty` or `generateIds: true` for features to be matched. A warning is
 * logged if it has neither.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {boolean} visible - `true` to show, `false` to hide.
 * @param {Array<string | number>} featureIds - IDs of the features to show or hide.
 * @param {{ datasetId: string }} scope - The dataset the features are in.
 * @param {string} scope.datasetId - ID of the dataset the features are in.
 */
export const setFeatureVisibility = ({ pluginState: { dispatch, datasetRegistry } }, visible, featureIds, { datasetId = null } = {}) => {
  if (datasetId) {
    const dataset = datasetRegistry.getDataset(datasetId)
    if (dataset && !dataset.idProperty && !dataset.generateIds) {
      logger.warn(`setFeatureVisibility: Dataset "${datasetId}" has no idProperty or generateIds configured. Features may not be matched correctly. Add idProperty to match by a feature property, or add generateIds: true to use auto-generated IDs.`)
    }
  }
  const type = visible ? 'SHOW_FEATURES' : 'HIDE_FEATURES'
  dispatch({ type, payload: { datasetId, featureIds } })
}

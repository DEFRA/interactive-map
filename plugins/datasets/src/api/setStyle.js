/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DatasetScope, DatasetStyle } from '../index.js'
 */

/**
 * Change the style of a dataset or sublayer. Only the properties given are changed. A sublayer
 * keeps inheriting every other property from its dataset.
 *
 * For symbol datasets, pass `symbol` or any other `symbol*` property to change the symbol.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {DatasetStyle} style - Style properties to change. Accepts the same properties as a dataset's `style`.
 * @param {DatasetScope & { datasetId: string }} scope - The dataset, or sublayer, to change.
 * @param {string} scope.datasetId - ID of the dataset.
 * @param {string} [scope.sublayerId] - ID of a sublayer of the dataset, to target only that sublayer.
 */
export const setStyle = ({ pluginState: { dispatch }, mapState }, style, { datasetId, sublayerId } = {}) => {
  datasetId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  const mapStyle = mapState.mapStyle
  const payload = { datasetId, styleChanges: style, mapStyle }
  dispatch({ type: 'SET_DATASET_STYLE', payload })
}

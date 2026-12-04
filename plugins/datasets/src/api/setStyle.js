/**
 * @import { DatasetsApiContext } from '../types.js'
 * @import { DatasetScope, DatasetStyle } from '../index.js'
 */

/**
 * Change the style of a dataset or sublayer. Only the properties given are changed. A sublayer
 * keeps inheriting every other property from its dataset.
 *
 * For symbol datasets, pass `symbol` or any other `symbol*` property to change the symbol.
 *
 * @param {DatasetsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {DatasetStyle} style - Style properties to change. Accepts the same properties as a dataset's `style`.
 * @param {Object} scope - The dataset, or sublayer, to change.
 * @param {string} scope.datasetId - ID of the dataset.
 * @param {string} [scope.sublayerId] - ID of a sublayer of the dataset, to target only that sublayer.
 */
export const setStyle = ({ pluginState: { dispatch }, mapState }, style,
  { datasetId, sublayerId } = /** @type {{ datasetId: string }} */ ({})) => {
  // The scope is required: its default only stops a call without one from throwing (the dataset is
  // then not found, and a warning or error is logged)
  datasetId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  const mapStyle = mapState.mapStyle
  const payload = { datasetId, styleChanges: style, mapStyle }
  dispatch({ type: 'SET_DATASET_STYLE', payload })
}

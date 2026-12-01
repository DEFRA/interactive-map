/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DatasetScope, DatasetStyle } from '../index.js'
 */

/**
 * Change the style of a dataset or sublayer. Only the properties given are changed. A sublayer
 * keeps inheriting every other property from its dataset.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {DatasetStyle} styleChanges - Style properties to change. Accepts the same properties as a dataset's `style`.
 * @param {DatasetScope & { datasetId: string }} scope - The dataset, or sublayer, to change.
 */
export const setStyle = ({ pluginState: { dispatch }, mapState }, styleChanges, { datasetId, sublayerId } = {}) => {
  datasetId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  const mapStyle = mapState.mapStyle
  const payload = { datasetId, styleChanges, mapStyle }
  dispatch({ type: 'SET_DATASET_STYLE', payload })
}

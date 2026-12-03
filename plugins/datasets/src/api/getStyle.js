import { logger } from '../../../../src/services/logger.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DatasetScope, DatasetStyle } from '../index.js'
 */

/**
 * Get the current style of a dataset or sublayer.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {DatasetScope & { datasetId: string }} scope - The dataset, or sublayer, to get the style of.
 * @param {string} scope.datasetId - ID of the dataset.
 * @param {string} [scope.sublayerId] - ID of a sublayer of the dataset, to target only that sublayer.
 * @returns {DatasetStyle | null} The style, or `null` if the dataset or sublayer isn't found.
 */
export const getStyle = ({ pluginState: { datasetRegistry } }, { datasetId, sublayerId } = {}) => {
  datasetId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  const registryDataset = datasetRegistry.getDataset(datasetId)
  if (!registryDataset) {
    logger.warn(`getStyle: Dataset with id ${datasetId} not found`)
    return null
  }
  return registryDataset.style
}

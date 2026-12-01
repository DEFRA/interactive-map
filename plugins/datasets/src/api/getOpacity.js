import { logger } from '../../../../src/services/logger.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DatasetScope } from '../index.js'
 */

/**
 * Get the opacity of a dataset or sublayer, or the global opacity without a scope, e.g. to set
 * a slider's starting value.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {DatasetScope} [options] - The dataset or sublayer. Leave it out to get the global opacity.
 * @returns {number | null} The opacity, or `null` if the dataset or sublayer isn't found.
 */
export const getOpacity = ({ pluginState: { globals, datasetRegistry } }, options = {}) => {
  const { datasetId, sublayerId } = options
  const fullId = sublayerId ? `${datasetId}-${sublayerId}` : datasetId
  if (fullId) {
    const registryDataset = datasetRegistry.getDataset(fullId)
    if (!registryDataset) {
      logger.warn(`getOpacity: Dataset with id ${fullId} not found`)
      return null
    }
    return registryDataset.opacity ?? null
  }
  // Global
  return globals.opacity ?? null
}

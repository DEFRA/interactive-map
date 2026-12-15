import { logger } from '../../../../src/services/logger.js'

/**
 * @import { DatasetsApiContext } from '../types.js'
 * @import { DatasetScope } from '../index.js'
 */

/**
 * Get the opacity of a dataset or sublayer, or the global opacity without a scope, e.g. to set
 * a slider's starting value. The global opacity is `1` until it's set.
 *
 * @param {DatasetsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {DatasetScope} [scope] - The dataset or sublayer. Leave it out to get the global opacity.
 * @returns {number | null} The opacity, or `null` if the dataset or sublayer isn't found.
 */
export const getOpacity = (
  { pluginState: { globals, datasetRegistry } },
  scope = {}
) => {
  const { datasetId, sublayerId } = scope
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

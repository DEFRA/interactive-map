import { logger } from '../../../../src/services/logger.js'

/**
 * @import { DatasetsApiContext } from '../types.js'
 */

/**
 * Reload a `dynamicGeoJSON` dataset: clear the features it holds and fetch the current viewport
 * again. Use it when the data behind the API has changed, as features already held aren't replaced by
 * later fetches. Has no effect on other datasets.
 *
 * @param {DatasetsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string} datasetId - ID of the dataset to reload.
 */
export const refreshDataset = ({ mapProvider }, datasetId) => {
  const dynamicSource = mapProvider.datasets?.dynamicSources?.get(datasetId)
  if (!dynamicSource) {
    logger.warn(
      `refreshDataset: no dynamic GeoJSON dataset "${datasetId}" — has no effect`
    )
    return
  }
  dynamicSource.refresh()
}

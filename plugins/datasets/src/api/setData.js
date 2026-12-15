import { logger } from '../../../../src/services/logger.js'

/**
 * @import { FeatureCollection } from 'geojson'
 * @import { DatasetsApiContext } from '../types.js'
 */

/**
 * Replace the GeoJSON data of a dataset. Has no effect on vector tile or `dynamicGeoJSON`
 * datasets: use {@link refreshDataset} to reload a `dynamicGeoJSON` one.
 *
 * @param {DatasetsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {FeatureCollection} geojson - The new data.
 * @param {Object} scope - The dataset to replace the data of.
 * @param {string} scope.datasetId - ID of the dataset to replace the data of.
 */
export const setData = (
  { pluginState: { datasetRegistry }, mapProvider },
  geojson,
  { datasetId }
) => {
  const registryDataset = datasetRegistry.getDataset(datasetId)
  if (!registryDataset) {
    logger.warn(`setData: Dataset with id ${datasetId} not found`)
    return
  }
  if (registryDataset?.tiles) {
    logger.warn(
      `setData called on vector tile dataset "${datasetId}" — has no effect`
    )
    return
  }
  if (registryDataset.hasDynamicGeoJSON) {
    logger.warn(
      `setData called on dynamic GeoJSON dataset "${datasetId}" — has no effect, use refreshDataset to reload it`
    )
    return
  }
  mapProvider.datasets?.setData(datasetId, geojson)
}

import { Dataset } from './dataset.js'

/** @import { DatasetDefinition, DatasetRegistry } from '../types.js' */

/**
 * @param {DatasetDefinition} datasetDefinition
 * @param {DatasetRegistry} datasetRegistry
 * @returns {Dataset}
 */
export const createDataset = (datasetDefinition, datasetRegistry) => {
  return new Dataset(datasetDefinition, datasetRegistry)
}

// the local _datasetRegistry will only be initialised if the datasets plugin is in use,
// otherwise it will remain null.
/**
 * @typedef {ReturnType<typeof import('../../../datasets/src/registry/datasetRegistry.js').createDatasetRegistry>}
 *   DatasetRegistry
 */

/** @type {DatasetRegistry | null} */
let _datasetRegistry = null

/** @returns {DatasetRegistry | null} */
export const getDatasetRegistry = () => _datasetRegistry

/** @param {DatasetRegistry} datasetRegistry */
export const setDatasetRegistry = (datasetRegistry) => {
  _datasetRegistry = datasetRegistry
}

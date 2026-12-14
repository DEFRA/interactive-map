/**
 * @import { DatasetDefinition } from '../types.js'
 * @import { Dataset } from './dataset.js'
 */

// Caches each registry dataset against its definition, so a dataset is created again only when its
// definition in the plugin state changes
export class DatasetDefinitionCache {
  constructor() {
    /** @type {Map<string, DatasetDefinition>} */
    this.idToDefinitionMap = new Map()
    /** @type {Map<DatasetDefinition, Dataset>} */
    this.definitionToInstanceMap = new Map()
  }

  /** @param {Dataset} registryDataset */
  add(registryDataset) {
    this.idToDefinitionMap.set(
      registryDataset.id,
      registryDataset._datasetDefinition
    )
    this.definitionToInstanceMap.set(
      registryDataset._datasetDefinition,
      registryDataset
    )
  }

  /** @param {Dataset} registryDataset - a dataset in the cache */
  invalidateDataset(registryDataset) {
    // The dataset is in the cache, so its definition is too
    const existingDefinition = /** @type {DatasetDefinition} */ (
      this.idToDefinitionMap.get(registryDataset.id)
    )
    const allIds = [
      existingDefinition.id,
      ...(existingDefinition?.sublayerIds || [])
    ]
    allIds.forEach((id) => {
      const definition = this.idToDefinitionMap.get(id)
      // A sublayer that has not been read is not in the cache; deleting a missing key does nothing
      this.definitionToInstanceMap.delete(
        /** @type {DatasetDefinition} */ (definition)
      )
      this.idToDefinitionMap.delete(id)
    })
  }

  /** @param {DatasetDefinition[]} newDatasets */
  invalidateChangedDatasets(newDatasets) {
    newDatasets.forEach((datasetDefinition) => {
      const existingDefinition = this.idToDefinitionMap.get(
        datasetDefinition.id
      )
      if (existingDefinition && existingDefinition !== datasetDefinition) {
        // add and invalidateDataset keep the two maps in step
        const instance = /** @type {Dataset} */ (
          this.definitionToInstanceMap.get(existingDefinition)
        )
        this.invalidateDataset(
          instance.isSublayer && instance.parent ? instance.parent : instance
        )
      }
    })
  }

  /** @param {DatasetDefinition} datasetDefinition */
  getByDefinition(datasetDefinition) {
    return this.definitionToInstanceMap.get(datasetDefinition)
  }
}

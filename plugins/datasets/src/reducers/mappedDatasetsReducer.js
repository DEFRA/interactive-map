import { applyDatasetDefaultsWithoutFlattening } from '../initialise/defaults.js'

/**
 * @import { Sublayer } from '../index.js'
 * @import { DatasetDefinition } from '../types.js'
 */

/**
 * The datasets and sublayers flattened so far, keyed by full id, with their ids in order under
 * `orderedDatasets` (which mappedDatasetsReducer removes at the end).
 *
 * @typedef {{ orderedDatasets: string[], [id: string]: DatasetDefinition | string[] }} MappedDatasetsAccumulator
 */

/**
 * @param {string} parentId
 * @param {Sublayer & { visibility?: string }} sublayer
 * @returns {DatasetDefinition}
 */
const flattenSublayer = (parentId, sublayer) => {
  const id = `${parentId}-${sublayer.id}`
  const sublayerId = sublayer.id
  if (sublayer.visibility !== 'hidden') {
    sublayer.visibility = 'visible'
  }
  return { ...sublayer, id, parentId, sublayerId }
}

/**
 * @param {MappedDatasetsAccumulator} acc
 * @param {DatasetDefinition} dataset
 * @returns {MappedDatasetsAccumulator}
 */
const reduceDatasets = (acc, dataset) => {
  const { id } = dataset
  const processed = applyDatasetDefaultsWithoutFlattening(dataset)
  // For sublayers, don't let defaults override the absence of showInKey/showInMenu —
  // the Dataset class inherits these from the parent when not explicitly set by the user
  if (dataset.parentId) {
    if (!('showInKey' in dataset)) {
      delete processed.showInKey
    }
    if (!('showInMenu' in dataset)) {
      delete processed.showInMenu
    }
  }
  acc[id] = processed
  const { orderedDatasets } = acc
  orderedDatasets.push(id)
  const flattenedSublayers = dataset.sublayers?.map((sublayer) =>
    flattenSublayer(id, sublayer)
  )
  if (flattenedSublayers?.length) {
    const sublayerIds = flattenedSublayers?.map((sublayer) => sublayer.id)
    const sublayers = flattenedSublayers?.reduce(
      (sublayerAcc, sublayer) => reduceDatasets(sublayerAcc, sublayer),
      { orderedDatasets }
    )
    // Set just above
    const datasetDefinition = /** @type {DatasetDefinition} */ (acc[id])
    datasetDefinition.sublayerIds = sublayerIds
    delete datasetDefinition.sublayers
    return { ...acc, ...sublayers, orderedDatasets }
  }
  return { ...acc, orderedDatasets }
}

/**
 * Flattens the datasets and their sublayers into definitions keyed by full id, with the defaults applied.
 *
 * @param {{ datasets?: DatasetDefinition[] }} state
 * @returns {{ datasets?: DatasetDefinition[], mappedDatasets: Record<string, DatasetDefinition>, orderedDatasets: string[] }}
 */
export const mappedDatasetsReducer = (state) => {
  const datasets = state.datasets || []
  /** @type {MappedDatasetsAccumulator} */
  const initial = { orderedDatasets: [] }
  /** @type {Partial<MappedDatasetsAccumulator>} */
  const mappedDatasets = datasets.reduce(
    (acc, dataset) => reduceDatasets(acc, dataset),
    initial
  )
  const { orderedDatasets } = mappedDatasets
  delete mappedDatasets.orderedDatasets
  // reduceDatasets always sets orderedDatasets, and with it removed only the datasets are left
  return /** @type {ReturnType<typeof mappedDatasetsReducer>} */ ({
    ...state,
    mappedDatasets,
    orderedDatasets
  })
}

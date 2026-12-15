/**
 * @import { DatasetsApiContext } from '../types.js'
 * @import { Dataset } from '../index.js'
 */

/**
 * Add a dataset to the map. Call it after the `datasets:ready` event.
 *
 * @param {DatasetsApiContext} context - Supplied by the map: callers don't pass it.
 * @param {Dataset} dataset - The dataset to add. Accepts the same properties as the `datasets` option's entries.
 */
export const addDataset = (
  { pluginState: { dispatch }, mapState },
  dataset
) => {
  dispatch({
    type: 'ADD_DATASET',
    payload: { dataset, mapStyle: mapState.mapStyle }
  })
}

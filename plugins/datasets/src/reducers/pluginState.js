import { addDatasetToMenu, removeDatasetsFromMenu } from './datasetsToMenu.js'
import { mappedDatasetsReducer } from './mappedDatasetsReducer.js'
import { logger } from '../../../../src/services/logger.js'

/**
 * @import { MapStyleConfig } from '../../../../src/types.js'
 * @import { Dataset, DatasetStyle } from '../index.js'
 * @import {
 *   AdapterMethodName, DatasetDefinition, DatasetsGlobals, DatasetsMenuGroup, DatasetsPluginStateValues
 * } from '../types.js'
 */

/**
 * The reducer's state. The dataset registry is added to the initial state by manifest.js.
 *
 * @typedef {Omit<DatasetsPluginStateValues, 'datasetRegistry'>
 *   & Partial<Pick<DatasetsPluginStateValues, 'datasetRegistry'>>} DatasetsReducerState
 */

/**
 * Which dataset's features to show or hide. A call without a scope gives a null id, which is not found.
 *
 * @typedef {{ datasetId: string | null, featureIds: Array<string | number> }} FeatureVisibilityPayload
 */

/** @type {DatasetsReducerState} */
const initialState = {
  globals: {
    visible: true,
    opacity: 1,
    opacityMode: 'dataset'
    // 'dataset': registryDataset opacity is used instead if set;
    // 'global': registryDataset opacity is ignored
    // 'multiply': registryDataset opacity is multiplied by parent opacity and global opacity
  },
  key: {
    items: [],
    hasGroups: false
  },
  mappedDatasets: {},
  orderedDatasets: [],
  actionsArray: [],
  menu: [],
  menuInitialised: false
}

/**
 * Logs an error when the dataset is not in the state.
 *
 * @param {DatasetsReducerState} state
 * @param {string | null} datasetId
 * @param {string} prefix - the start of the error message
 * @param {string} [suffix] - the end of the error message
 * @returns {datasetId is string} whether the dataset is in the state (a null id is not)
 */
const validateDatasetExists = (
  state,
  datasetId,
  prefix,
  suffix = 'not found'
) => {
  // A null id is looked up as the key 'null', so is not found
  if (!state.mappedDatasets[/** @type {string} */ (datasetId)]) {
    logger.error(`${prefix}: Dataset with id '${datasetId}' ${suffix}`)
    return false
  }
  return true
}

/**
 * Queues a layer adapter method call, for DatasetsInit to run.
 *
 * @param {AdapterMethodName} method
 * @param {unknown[]} parameters
 * @param {DatasetsReducerState} state
 * @returns {DatasetsReducerState}
 */
const addAction = (method, parameters, state) => {
  return {
    ...state,
    actionsArray: [...state.actionsArray, { method, parameters }]
  }
}

/**
 * @param {DatasetsReducerState} state
 * @param {Partial<DatasetsGlobals>} payload
 * @returns {DatasetsReducerState}
 */
const setGlobalState = (state, payload) => {
  // For now we only have opacityMode, but if we add more global state
  // properties we may not require applyGlobalOpacity to be triggered here.
  return addAction('applyGlobalOpacity', [], {
    ...state,
    globals: { ...state.globals, ...payload }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ menu: DatasetsMenuGroup[] }} payload
 * @returns {DatasetsReducerState}
 */
const setMenu = (state, payload) => {
  const { menu } = payload
  return {
    ...state,
    menu,
    menuInitialised: true
  }
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ mappedDatasets: Record<string, DatasetDefinition>, orderedDatasets: string[] }} payload
 * @returns {DatasetsReducerState}
 */
const setDatasets = (state, payload) => {
  const { mappedDatasets, orderedDatasets } = payload

  return {
    ...state,
    mappedDatasets,
    orderedDatasets
  }
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ dataset: Dataset, mapStyle: MapStyleConfig | null | undefined }} payload
 * @returns {DatasetsReducerState}
 */
const addDataset = (state, payload) => {
  const { dataset, mapStyle } = payload
  if (state.mappedDatasets[dataset.id]) {
    logger.error(`addDataset: Dataset with id '${dataset.id}' already exists`)
    return state
  }
  const { mappedDatasets: newDatasets, orderedDatasets: newOrderedDatasets } =
    mappedDatasetsReducer({ datasets: [dataset] })
  const menu = addDatasetToMenu(state, dataset)

  return addAction('addDataset', [dataset.id, mapStyle], {
    ...state,
    mappedDatasets: { ...state.mappedDatasets, ...newDatasets },
    orderedDatasets: [...state.orderedDatasets, ...newOrderedDatasets],
    menu
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ id: string }} payload
 * @returns {DatasetsReducerState}
 */
const removeDataset = (state, payload) => {
  const { id } = payload
  if (!validateDatasetExists(state, id, 'removeDataset')) {
    return state
  }
  const mappedDatasets = { ...state.mappedDatasets }
  const datasetsToRemove = [id, ...(mappedDatasets[id]?.sublayerIds || [])]
  datasetsToRemove.forEach((datasetId) => delete mappedDatasets[datasetId])
  // Remove from orderedDatasets
  const orderedDatasets = state.orderedDatasets.filter(
    (datasetId) => !datasetsToRemove.includes(datasetId)
  )
  // Remove from menu, and remove any menu groups that are left with no items
  return {
    ...state,
    mappedDatasets,
    orderedDatasets,
    menu: removeDatasetsFromMenu(state.menu, datasetsToRemove)
  }
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ datasetId: string, visible: boolean }} payload
 * @returns {DatasetsReducerState}
 */
const setDatasetVisibility = (state, payload) => {
  const { datasetId, visible } = payload
  if (!validateDatasetExists(state, datasetId, 'setDatasetVisibility')) {
    return state
  }
  if (state.mappedDatasets[datasetId].visible === visible) {
    return state
  }

  return addAction('applyDatasetVisibility', [datasetId, visible], {
    ...state,
    mappedDatasets: {
      ...state.mappedDatasets,
      [datasetId]: { ...state.mappedDatasets[datasetId], visible }
    }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ visible: boolean }} payload
 * @returns {DatasetsReducerState}
 */
const setGlobalVisibility = (state, payload) => {
  const { visible } = payload

  return addAction('applyGlobalVisibility', [visible], {
    ...state,
    globals: { ...state.globals, visible }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {FeatureVisibilityPayload} payload
 * @returns {DatasetsReducerState}
 */
const hideFeatures = (state, payload) => {
  const { datasetId, featureIds } = payload
  if (
    !validateDatasetExists(
      state,
      datasetId,
      'setFeatureVisibility - hideFeatures'
    )
  ) {
    return state
  }
  const mappedDataset = { ...state.mappedDatasets[datasetId] }
  const existingIds = mappedDataset.hiddenFeatures || []
  const newIds = Array.from(new Set([...existingIds, ...featureIds]))
  mappedDataset.hiddenFeatures = newIds

  return addAction('applyFeatureFilter', [datasetId], {
    ...state,
    mappedDatasets: { ...state.mappedDatasets, [datasetId]: mappedDataset }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {FeatureVisibilityPayload} payload
 * @returns {DatasetsReducerState}
 */
const showFeatures = (state, payload) => {
  const { datasetId, featureIds } = payload
  if (
    !validateDatasetExists(
      state,
      datasetId,
      'setFeatureVisibility - showFeatures'
    )
  ) {
    return state
  }
  const mappedDataset = { ...state.mappedDatasets[datasetId] }
  const existingIds = mappedDataset.hiddenFeatures || []
  const newIds = existingIds.filter((id) => !featureIds.includes(id))
  mappedDataset.hiddenFeatures = newIds.length ? newIds : [-1] // If no features are hidden, set to -1 to force a filter update

  return addAction('applyFeatureFilter', [datasetId], {
    ...state,
    mappedDatasets: { ...state.mappedDatasets, [datasetId]: mappedDataset }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {DatasetsReducerState['actionsArray'] | undefined} completedActions - the actions DatasetsInit has run
 * @returns {DatasetsReducerState}
 */
const removeAdapterActions = (state, completedActions) => {
  if (!completedActions?.length) {
    return state
  }
  return {
    ...state,
    actionsArray: state.actionsArray.filter(
      (current) => !completedActions.includes(current)
    )
  }
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ datasetId: string, styleChanges: DatasetStyle, mapStyle: MapStyleConfig | null | undefined }} payload
 * @returns {DatasetsReducerState}
 */
const setDatasetStyle = (state, payload) => {
  const { datasetId, styleChanges, mapStyle } = payload
  if (!validateDatasetExists(state, datasetId, 'setDatasetStyle')) {
    return state
  }
  const style = { ...state.mappedDatasets[datasetId].style, ...styleChanges }
  const dataset = { ...state.mappedDatasets[datasetId], ...styleChanges, style }

  return addAction('applyStyle', [datasetId, mapStyle], {
    ...state,
    mappedDatasets: { ...state.mappedDatasets, [datasetId]: dataset }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ datasetId: string, opacity: number }} payload
 * @returns {DatasetsReducerState}
 */
const setOpacity = (state, payload) => {
  const { datasetId, opacity } = payload
  if (!validateDatasetExists(state, datasetId, 'setOpacity')) {
    return state
  }
  const style = { ...state.mappedDatasets[datasetId].style, opacity }
  const dataset = { ...state.mappedDatasets[datasetId], style }

  return addAction('applyDatasetOpacity', [datasetId], {
    ...state,
    mappedDatasets: { ...state.mappedDatasets, [datasetId]: dataset }
  })
}

/**
 * @param {DatasetsReducerState} state
 * @param {{ opacity: number }} payload
 * @returns {DatasetsReducerState}
 */
const setGlobalOpacity = (state, payload) => {
  const { opacity } = payload
  return addAction('applyGlobalOpacity', [], {
    ...state,
    globals: { ...state.globals, opacity }
  })
}

const actions = {
  SET_DATASETS: setDatasets,
  ADD_DATASET: addDataset,
  REMOVE_DATASET: removeDataset,
  SET_DATASET_VISIBILITY: setDatasetVisibility,
  SET_GLOBAL_VISIBILITY: setGlobalVisibility,
  SET_DATASET_STYLE: setDatasetStyle,
  SET_OPACITY: setOpacity,
  SET_GLOBAL_OPACITY: setGlobalOpacity,
  HIDE_FEATURES: hideFeatures,
  SHOW_FEATURES: showFeatures,
  REMOVE_ADAPTER_ACTIONS: removeAdapterActions,
  SET_GLOBAL_STATE: setGlobalState,
  SET_MENU: setMenu
}

export { initialState, actions }

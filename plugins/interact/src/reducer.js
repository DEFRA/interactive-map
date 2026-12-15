/**
 * @import { Geometry } from 'geojson'
 * @import { InteractStateValues, ListboxActiveFeature, SelectedFeature } from './types.js'
 */

/**
 * The payload of TOGGLE_SELECTED_FEATURES.
 *
 * @typedef {Object} ToggleSelectedFeaturesPayload
 * @property {string | number} featureId
 * @property {boolean} [multiSelect] - whether the feature is added to or removed from the selection
 * @property {string} [layerId]
 * @property {string} [idProperty]
 * @property {boolean} [addToExisting=true] - `false` unselects the feature
 * @property {boolean} [replaceAll=false] - whether the feature replaces the selection, even with multiSelect
 * @property {Record<string, unknown> | null} [properties]
 * @property {Geometry} [geometry]
 */

/**
 * The payload of the marker selection actions.
 *
 * @typedef {{ markerId: string, multiSelect?: boolean }} MarkerSelectionPayload
 */

/** @type {InteractStateValues} */
const initialState = {
  enabled: false,
  layers: [],
  marker: null,
  interactionModes: null,
  multiSelect: false,
  deselectOnClickOutside: false,
  touchTarget: true,
  selectedFeatures: [],
  selectedMarkers: [],
  closeOnAction: true, // Done or Cancel
  listboxActiveItem: null, // { featureId, layerId, idProperty, geometry } | null — ring shown but no selectionchange
  listboxFocused: false
}

/**
 * @param {InteractStateValues} state
 * @param {Partial<InteractStateValues>} payload - the options to enable with
 * @returns {InteractStateValues}
 */
const enable = (state, payload) => {
  return {
    ...state,
    ...payload,
    enabled: true
  }
}

/**
 * @param {InteractStateValues} state
 * @returns {InteractStateValues}
 */
const disable = (state) => {
  return {
    ...state,
    enabled: false,
    selectedFeatures: [],
    selectedMarkers: [],
    listboxActiveItem: null
  }
}

/**
 * Toggle a feature in the selectedFeatures Set.
 * Structure of items in Set: { featureId: string, layerId: string, idProperty: string }
 *
 * @param {InteractStateValues} state
 * @param {ToggleSelectedFeaturesPayload} payload
 * @returns {InteractStateValues}
 */
const toggleSelectedFeatures = (state, payload) => {
  const {
    featureId,
    multiSelect,
    layerId,
    idProperty,
    addToExisting = true,
    replaceAll = false,
    properties,
    geometry
  } = payload
  const currentSelected = Array.isArray(state.selectedFeatures)
    ? state.selectedFeatures
    : []

  const existingIndex = currentSelected.findIndex(
    (f) => f.featureId === featureId && f.layerId === layerId
  )

  // 1. Handle explicit unselect
  if (addToExisting === false) {
    const filtered = currentSelected.filter((_, i) => i !== existingIndex)
    return { ...state, selectedFeatures: filtered }
  }

  // Define the feature object once to avoid repetition
  const featureObj = { featureId, layerId, idProperty, properties, geometry }
  /** @type {SelectedFeature[]} */
  let nextSelected

  // 2. Determine New State
  // We combine 'replaceAll' and 'single-select' because they share the same logic
  if (multiSelect && !replaceAll) {
    const selectedCopy = [...currentSelected]
    if (existingIndex === -1) {
      selectedCopy.push(featureObj)
    } else {
      selectedCopy.splice(existingIndex, 1)
    }
    nextSelected = selectedCopy
  } else {
    // Both 'replaceAll' and single-select mode logic:
    // If same feature is already the only one, toggle off; otherwise return just this feature.
    const isSameSingle = existingIndex !== -1 && currentSelected.length === 1
    nextSelected = isSameSingle ? [] : [featureObj]
  }

  return {
    ...state,
    selectedFeatures: nextSelected,
    selectedMarkers: multiSelect && !replaceAll ? state.selectedMarkers : []
  }
}

/**
 * @param {InteractStateValues} state
 * @param {MarkerSelectionPayload} payload
 * @returns {InteractStateValues}
 */
const toggleSelectedMarkers = (state, { markerId, multiSelect }) => {
  const current = state.selectedMarkers
  const exists = current.includes(markerId)
  if (multiSelect) {
    const next = exists
      ? current.filter((id) => id !== markerId)
      : [...current, markerId]
    return { ...state, selectedMarkers: next }
  }
  return {
    ...state,
    selectedFeatures: [],
    selectedMarkers: exists && current.length === 1 ? [] : [markerId]
  }
}

/**
 * @param {InteractStateValues} state
 * @returns {InteractStateValues}
 */
const clearSelectedFeatures = (state) => {
  return {
    ...state,
    selectedFeatures: [],
    selectedMarkers: []
  }
}

/**
 * @param {InteractStateValues} state
 * @param {ListboxActiveFeature | null | undefined} payload
 * @returns {InteractStateValues}
 */
const setListboxActive = (state, payload) => ({
  ...state,
  listboxActiveItem: payload ?? null
})

/**
 * @param {InteractStateValues} state
 * @param {boolean} payload - whether focus is in the listbox
 * @returns {InteractStateValues}
 */
const setListboxFocused = (state, payload) => ({
  ...state,
  listboxFocused: !!payload
})

/**
 * Explicitly select a marker. Has no effect if already selected.
 * In single-select mode, clears selectedFeatures and replaces the selection.
 * In multi-select mode, adds to the existing selection.
 *
 * @param {InteractStateValues} state
 * @param {MarkerSelectionPayload} payload
 * @returns {InteractStateValues}
 */
const selectMarker = (state, { markerId, multiSelect }) => {
  const current = state.selectedMarkers
  if (current.includes(markerId)) {
    return state
  }
  const nextMarkers = multiSelect ? [...current, markerId] : [markerId]
  return {
    ...state,
    selectedFeatures: multiSelect ? state.selectedFeatures : [],
    selectedMarkers: nextMarkers
  }
}

/**
 * Explicitly unselect a marker. Has no effect if not selected.
 *
 * @param {InteractStateValues} state
 * @param {MarkerSelectionPayload} payload
 * @returns {InteractStateValues}
 */
const unselectMarker = (state, { markerId }) => {
  const current = state.selectedMarkers
  if (!current.includes(markerId)) {
    return state
  }
  return {
    ...state,
    selectedMarkers: current.filter((id) => id !== markerId)
  }
}

/**
 * @param {InteractStateValues} state
 * @param {SelectedFeature[]} features
 * @returns {InteractStateValues}
 */
const setSelectedFeatures = (state, features) => ({
  ...state,
  selectedFeatures: features
})

const actions = {
  ENABLE: enable,
  DISABLE: disable,
  TOGGLE_SELECTED_FEATURES: toggleSelectedFeatures,
  TOGGLE_SELECTED_MARKERS: toggleSelectedMarkers,
  CLEAR_SELECTED_FEATURES: clearSelectedFeatures,
  SET_SELECTED_FEATURES: setSelectedFeatures,
  SELECT_MARKER: selectMarker,
  UNSELECT_MARKER: unselectMarker,
  SET_LISTBOX_ACTIVE: setListboxActive,
  SET_LISTBOX_FOCUSED: setListboxFocused
}

export { initialState, actions }

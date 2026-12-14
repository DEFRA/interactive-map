/** @import { DrawEsStateValues } from './types.js' */
/** @import { Feature, Polygon } from 'geojson' */

/** @type {DrawEsStateValues} */
const initialState = {
  mode: null,
  feature: null,
  featureId: null,
  tempFeature: null
}

/**
 * @param {DrawEsStateValues} state
 * @param {string | null} featureId
 * @returns {DrawEsStateValues}
 */
const setFeatureId = (state, featureId) => {
  return { ...state, featureId }
}
/**
 * @param {DrawEsStateValues} state
 * @param {string | null} payload - the new mode
 * @returns {DrawEsStateValues}
 */
const setMode = (state, payload) => {
  const featureId = payload ? state.featureId : null
  return {
    ...state,
    featureId,
    mode: payload
  }
}

/**
 * @param {DrawEsStateValues} state
 * @param {{ feature?: Feature<Polygon> | null, tempFeature?: Feature<Polygon> | null }} payload -
 *   `undefined` keeps the current value
 * @returns {DrawEsStateValues}
 */
const setFeature = (state, payload) => {
  return {
    ...state,
    feature: payload.feature === undefined ? state.feature : payload.feature,
    tempFeature:
      payload.tempFeature === undefined
        ? state.tempFeature
        : payload.tempFeature
  }
}

const actions = {
  SET_MODE: setMode,
  SET_FEATURE: setFeature,
  SET_FEATURE_ID: setFeatureId
}

export { initialState, actions }

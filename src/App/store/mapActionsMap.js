/**
 * @import { CrossHairState, MapActionHandler, MapStateValues, MapStyleConfig, MarkerItem } from '../../types.js'
 */

/**
 * Generic reducer action that shallow-merges the payload into state.
 * Shared by MAP_MOVE_START, MAP_MOVE, MAP_MOVE_END and MAP_FIRST_IDLE.
 *
 * @param {MapStateValues} state
 * @param {Partial<MapStateValues>} payload
 * @returns {MapStateValues}
 */
const mergePayload = (state, payload) => ({
  ...state,
  ...payload
})

/**
 * @param {MapStateValues} state
 * @returns {MapStateValues}
 */
const setMapReady = (state) => ({
  ...state,
  isMapReady: true
})

/**
 * @param {MapStateValues} state
 * @param {MapStyleConfig | null} payload
 * @returns {MapStateValues}
 */
const setMapStyle = (state, payload) => ({
  ...state,
  mapStyle: payload
})

/**
 * @param {MapStateValues} state
 * @param {MapStyleConfig[]} payload
 * @returns {MapStateValues}
 */
const setMapStyles = (state, payload) => ({
  ...state,
  mapStyles: payload
})

/**
 * @param {MapStateValues} state
 * @param {MapStateValues['mapSize']} payload
 * @returns {MapStateValues}
 */
const setMapSize = (state, payload) => {
  return {
    ...state,
    mapSize: payload
  }
}

/**
 * @param {MapStateValues} state
 * @param {MapStateValues['resetViewTarget']} payload
 * @returns {MapStateValues}
 */
const setResetViewTarget = (state, payload) => ({
  ...state,
  resetViewTarget: payload,
  isResetViewTargetKnown: true
})

/**
 * @param {MapStateValues} state
 * @returns {MapStateValues}
 */
const clearResetViewTarget = (state) => ({
  ...state,
  resetViewTarget: null,
  isResetViewTargetKnown: false
})

/**
 * @param {MapStateValues} state
 * @param {Partial<CrossHairState>} payload
 * @returns {MapStateValues}
 */
const updateCrossHair = (state, payload) => {
  return {
    ...state,
    crossHair: {
      ...state.crossHair,
      ...payload
    }
  }
}

/**
 * @param {MapStateValues} state
 * @param {MarkerItem} payload
 * @returns {MapStateValues}
 */
const upsertMarker = (state, payload) => {
  const map = new Map(state.markers.items.map((item) => [item.id, item]))
  const existing = map.get(payload.id) || {}
  map.set(payload.id, { ...existing, ...payload })
  const newItems = Array.from(map.values())

  return {
    ...state,
    markers: {
      ...state.markers,
      items: newItems
    }
  }
}

/**
 * @param {MapStateValues} state
 * @param {string} payload - the marker id
 * @returns {MapStateValues}
 */
const removeMarker = (state, payload) => {
  const newItems = state.markers.items.filter((item) => item.id !== payload)

  return {
    ...state,
    markers: {
      ...state.markers,
      items: newItems
    }
  }
}

/** @type {Record<string, MapActionHandler>} */
export const actionsMap = {
  SET_MAP_READY: setMapReady,
  MAP_MOVE_START: mergePayload,
  MAP_MOVE: mergePayload,
  MAP_MOVE_END: mergePayload,
  MAP_FIRST_IDLE: mergePayload,
  SET_MAP_STYLE: setMapStyle,
  SET_MAP_STYLES: setMapStyles,
  SET_MAP_SIZE: setMapSize,
  SET_RESET_VIEW_TARGET: setResetViewTarget,
  CLEAR_RESET_VIEW_TARGET: clearResetViewTarget,
  UPDATE_CROSS_HAIR: updateCrossHair,
  UPSERT_LOCATION_MARKER: upsertMarker,
  REMOVE_LOCATION_MARKER: removeMarker
}

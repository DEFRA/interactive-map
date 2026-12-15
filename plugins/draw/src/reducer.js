import { isShapeDrawMode } from './utils/drawModes.js'

/** @import { Feature } from 'geojson' */
/** @import { CheckStatus, DrawStateValues } from './types.js' */

/** @type {DrawStateValues} */
const initialState = {
  mode: null,
  action: null,
  actionValid: false,
  feature: null,
  tempFeature: null,
  selectedVertexIndex: -1,
  numVertices: null,
  // Copies of the commit-check controller's state (validation/commitChecks.js), so the
  // buttons can read it. Written only by events.js, from setOnSettle and hold(); nothing
  // else should set them.
  // Status of the latest check: 'idle' | 'pending' | 'valid' | 'invalid' | 'error'
  validationStatus: 'idle',
  // Whether the shape can be finished: the latest check passed, or it's pending and the last
  // callback result didn't fail (canFinishCheck)
  canFinish: false,
  // Whether a pending check has run long enough to show as "Checking…" (SLOW_CHECK_MS)
  checkSlow: false,
  // A finished shape is waiting on its pending check before it's created
  holding: false,
  // Live validity of the displayed shape while editing (drag/nudge in progress)
  previewValid: true,
  canAddPoint: true,
  snap: false,
  hasSnapLayers: false,
  undoStackLength: 0
}

/**
 * @param {DrawStateValues} state
 * @param {string | null} payload - the new mode
 * @returns {DrawStateValues}
 */
const setMode = (state, payload) => ({
  ...state,
  mode: payload,
  numVertices: isShapeDrawMode(payload) ? 0 : state.numVertices,
  // A new/empty shape has no passing check yet; its first commit (or edit mode's
  // edit-start check in api/editFeature) settles it.
  validationStatus: 'idle',
  canFinish: false,
  checkSlow: false,
  holding: false,
  previewValid: true,
  // A fresh mode can always place; the live placement gate flips this on veto.
  canAddPoint: true
})

/**
 * @param {DrawStateValues} state
 * @param {{ name: string | null, isValid?: boolean }} payload - the action, and whether it can be completed
 * @returns {DrawStateValues}
 */
const setAction = (state, payload) => ({
  ...state,
  action: payload.name,
  actionValid: payload.isValid
})

/**
 * @param {DrawStateValues} state
 * @param {{ index: number, numVertices: number | null }} payload - the selected vertex (or -1), and the
 *   number of vertices
 * @returns {DrawStateValues}
 */
const setSelectedVertexIndex = (state, payload) => ({
  ...state,
  selectedVertexIndex: payload.index,
  numVertices: payload.numVertices
})

/**
 * @param {DrawStateValues} state
 * @param {{ feature?: Feature | null, tempFeature?: Feature | null }} payload - a value left out, or
 *   undefined, keeps the current one
 * @returns {DrawStateValues}
 */
const setFeature = (state, payload) => ({
  ...state,
  feature: payload.feature === undefined ? state.feature : payload.feature,
  tempFeature:
    payload.tempFeature === undefined ? state.tempFeature : payload.tempFeature
})

/**
 * @param {DrawStateValues} state
 * @returns {DrawStateValues}
 */
const toggleSnap = (state) => ({ ...state, snap: !state.snap })

/**
 * @param {DrawStateValues} state
 * @param {unknown} payload - whether there are layers to snap to; read as a boolean
 * @returns {DrawStateValues}
 */
const setHasSnapLayers = (state, payload) => ({
  ...state,
  hasSnapLayers: !!payload
})

/**
 * @param {DrawStateValues} state
 * @param {number} payload - the undo stack length
 * @returns {DrawStateValues}
 */
const setUndoStackLength = (state, payload) => ({
  ...state,
  undoStackLength: payload
})

/**
 * @param {DrawStateValues} state
 * @param {CheckStatus} payload - the status of the latest check
 * @returns {DrawStateValues}
 */
const setValidationStatus = (state, payload) => ({
  ...state,
  validationStatus: payload,
  checkSlow: false
})

/**
 * @param {DrawStateValues} state
 * @param {unknown} payload - whether the shape can be finished; read as a boolean
 * @returns {DrawStateValues}
 */
const setCanFinish = (state, payload) => ({ ...state, canFinish: !!payload })

/**
 * @param {DrawStateValues} state
 * @returns {DrawStateValues}
 */
const setCheckSlow = (state) => ({ ...state, checkSlow: true })

/**
 * @param {DrawStateValues} state
 * @param {unknown} payload - whether a finished shape is waiting on its check; read as a boolean
 * @returns {DrawStateValues}
 */
const setHolding = (state, payload) => ({ ...state, holding: !!payload })

/**
 * @param {DrawStateValues} state
 * @param {unknown} payload - whether the shape being edited is valid; read as a boolean
 * @returns {DrawStateValues}
 */
const setPreviewValid = (state, payload) => ({
  ...state,
  previewValid: !!payload
})

/**
 * @param {DrawStateValues} state
 * @param {unknown} payload - whether a vertex can be placed; read as a boolean
 * @returns {DrawStateValues}
 */
const setCanAddPoint = (state, payload) => ({
  ...state,
  canAddPoint: !!payload
})

const actions = {
  SET_MODE: setMode,
  SET_ACTION: setAction,
  SET_FEATURE: setFeature,
  SET_SELECTED_VERTEX_INDEX: setSelectedVertexIndex,
  TOGGLE_SNAP: toggleSnap,
  SET_HAS_SNAP_LAYERS: setHasSnapLayers,
  SET_UNDO_STACK_LENGTH: setUndoStackLength,
  SET_VALIDATION_STATUS: setValidationStatus,
  SET_CAN_FINISH: setCanFinish,
  SET_CHECK_SLOW: setCheckSlow,
  SET_HOLDING: setHolding,
  SET_PREVIEW_VALID: setPreviewValid,
  SET_CAN_ADD_POINT: setCanAddPoint
}

export { initialState, actions }

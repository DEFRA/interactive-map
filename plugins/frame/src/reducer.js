/**
 * @import { ActiveFrame, FrameRefs, FrameStateValues } from './types.js'
 */

/** @type {FrameStateValues} */
const initialState = {
  frame: null,
  frameRefs: null
}

/**
 * @param {FrameStateValues} state
 * @param {ActiveFrame | null} payload - the frame to show, or `null` to remove it
 * @returns {FrameStateValues}
 */
const setFrame = (state, payload) => {
  return {
    ...state,
    frame: payload
  }
}

/**
 * @param {FrameStateValues} state
 * @param {FrameRefs} payload
 * @returns {FrameStateValues}
 */
const setFrameRefs = (state, payload) => {
  return {
    ...state,
    frameRefs: payload
  }
}

const actions = {
  SET_FRAME: setFrame,
  SET_FRAME_REFS: setFrameRefs
}

export {
  initialState,
  actions
}

/** @import { UseLocationStateValues } from './types.js' */

/**
 * Sets the message shown when the location can't be found.
 *
 * @param {UseLocationStateValues} state
 * @param {string | null} payload - the message
 * @returns {UseLocationStateValues}
 */
const setErrorMessage = (state, payload) => {
  return {
    ...state,
    errorMessage: payload
  }
}

/** @type {UseLocationStateValues} */
const initialState = {
  errorMessage: null
}

const actions = {
  SET_ERROR_MESSAGE: setErrorMessage
}

export {
  initialState,
  actions
}

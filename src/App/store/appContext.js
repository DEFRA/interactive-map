import { useContext } from 'react'

import { AppContext } from './AppProvider.jsx'

/** @import { AppState } from '../../types.js' */

/**
 * Returns the app state.
 *
 * @returns {AppState}
 */
export function useApp () {
  // AppProvider always provides the state to the components that call this hook
  return /** @type {AppState} */ (useContext(AppContext))
}

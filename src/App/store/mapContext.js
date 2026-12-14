import { useContext } from 'react'

import { MapContext } from './MapProvider.jsx'

/** @import { MapState } from '../../types.js' */

/**
 * Returns the map state.
 *
 * @returns {MapState}
 */
export function useMap () {
  // MapProvider always provides the state to the components that call this hook
  return /** @type {MapState} */ (useContext(MapContext))
}

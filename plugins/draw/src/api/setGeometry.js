import { isEditMode } from '../utils/drawModes.js'

/**
 * @import { PluginContext } from '../../../../src/types.js'
 * @import { DrawGeometry } from '../index.js'
 */

// Not structuredClone: it's missing from older browsers we still support, and coordinates
// are plain arrays of numbers, which JSON copies exactly
const copyCoordinates = (coordinates) => JSON.parse(JSON.stringify(coordinates)) // NOSONAR

/**
 * Replace the shape in the current edit session, e.g. with a corrected boundary from a service.
 * The change can be undone, and is checked like any other change, with phase `'change'`.
 *
 * @param {PluginContext} context - Supplied by the map: callers don't pass it.
 * @param {DrawGeometry} geometry - The new geometry, of the same type as the shape being edited.
 * @returns {boolean} `false`, without doing anything, outside an edit session or when the geometry type differs from the shape's.
 */
export const setGeometry = ({ mapProvider, pluginState }, geometry) => {
  const { draw } = mapProvider

  if (!draw || !isEditMode(draw.getMode())) {
    return false
  }

  const current = draw.get(pluginState.feature?.id)
  if (!current || current.geometry?.type !== geometry?.type) {
    return false
  }

  // Copied so later changes to the caller's object can't reach the edited shape
  draw.setGeometry({ type: geometry.type, coordinates: copyCoordinates(geometry.coordinates) })
  return true
}

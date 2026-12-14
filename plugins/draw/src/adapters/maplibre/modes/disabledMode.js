/** @import { DrawDisplayFeature } from '@mapbox/mapbox-gl-draw' */

/**
 * A mode in which the map's draw features are shown inactive and cannot be selected.
 */
export const DisabledMode = {
  onSetup () {
    return {} // Return empty state
  },

  onClick () {
    // Prevent feature selection
    return false
  },

  onKeyUp () {
    return false
  },

  onDrag () {
    return false
  },

  /**
   * @param {Record<string, never>} _state
   * @param {DrawDisplayFeature} geojson
   * @param {(geojson: DrawDisplayFeature) => void} display
   */
  toDisplayFeatures (_state, geojson, display) {
    geojson.properties.active = 'false'
    display(geojson)
  }
}

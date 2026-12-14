import MapboxDraw from '@mapbox/mapbox-gl-draw'
import { isValidLineClick } from '../../../utils/spatial.js'
import { createDrawMode } from './createDrawMode.js'

/** @import { Coord } from '../types.js' */
/** @import { ParentDrawMode } from './drawMode/types.js' */

// Extend the built-in mode via the package's public API (MapboxDraw.modes) rather than a deep internal import
// (the parent is typed with this mode's state, which adds this plugin's fields to the parent's)
export const DrawLineMode = createDrawMode(
  /** @type {ParentDrawMode} */ (MapboxDraw.modes.draw_line_string),
  {
    featureProp: 'line',
    geometryType: 'LineString',
    // A LineString's coordinates are a list of positions
    getCoords: (feature) => /** @type {Coord[]} */ (feature.coordinates),
    validateClick: (feature) => isValidLineClick(feature.coordinates),
    excludeFeatureIdFromSetup: true, // DrawLineString interprets featureId as "continue existing"
    finishOnInvalidClick: true, // Clicking same spot (like double-click) finishes the line
    // Display coords during drawing: [v0...vN, rubber_band]
    getPlacedCoords: (geojson) =>
      /** @type {Coord[]} */ (geojson.geometry.coordinates).slice(0, -1)
  }
)

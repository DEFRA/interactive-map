import MapboxDraw from '@mapbox/mapbox-gl-draw'
import { isValidClick } from '../../../utils/spatial.js'
import { createDrawMode } from './createDrawMode.js'

/** @import { Coord } from '../types.js' */
/** @import { ParentDrawMode } from './drawMode/types.js' */

// During drawing the ring is [v0...vN, rubber_band, v0_closing]; the last two are not placed vertices
const RUBBER_BAND_AND_CLOSING = 2

// Extend the built-in mode via the package's public API (MapboxDraw.modes) rather than a deep internal import
// (the parent is typed with this mode's state, which adds this plugin's fields to the parent's)
export const DrawPolygonMode = createDrawMode(
  /** @type {ParentDrawMode} */ (MapboxDraw.modes.draw_polygon),
  {
    featureProp: 'polygon',
    geometryType: 'Polygon',
    // A Polygon's coordinates are a list of rings; the first is the outer ring
    getCoords: (feature) => /** @type {Coord[][]} */ (feature.coordinates)[0],
    validateClick: (feature) => isValidClick(feature.coordinates),
    // Display ring during drawing: [v0...vN, rubber_band, v0_closing]
    getPlacedCoords: (geojson) =>
      /** @type {Coord[][]} */ (geojson.geometry.coordinates)[0].slice(
        0,
        -RUBBER_BAND_AND_CLOSING
      )
  }
)

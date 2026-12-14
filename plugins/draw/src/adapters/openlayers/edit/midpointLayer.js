import VectorSource from 'ol/source/Vector.js'
import VectorLayer from 'ol/layer/Vector.js'
import Feature from 'ol/Feature.js'
import Point from 'ol/geom/Point.js'
import { getMidpoints } from '../utils/geometryHelpers.js'

/** @import OLMap from 'ol/Map.js' */
/** @import Style, { StyleFunction } from 'ol/style/Style.js' */
/** @import { FeatureLike } from 'ol/Feature.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { PlainGeometry } from '../types.js' */

/** @typedef {ReturnType<typeof createMidpointLayer>} MidpointLayer */

/**
 * Manages a dedicated overlay layer for midpoint handles in edit mode.
 * Midpoints are always visible (unlike OL Modify's native midpoints which
 * only appear when the pointer is near a segment). The selected midpoint is
 * rendered by the separate active-selection layer in EditMode (zIndex 103).
 *
 * @param {OLMap} map
 * @param {Style} midpointStyle
 */
export const createMidpointLayer = (map, midpointStyle) => {
  let currentStyle = midpointStyle
  let selectedIndex = -1
  /** @type {VectorSource<Feature<Point>>} */
  const source = new VectorSource()
  /** @param {FeatureLike} feature */
  const styleFn = (feature) =>
    feature.get('midpointIndex') === selectedIndex ? null : [currentStyle]
  const layer = new VectorLayer({
    source,
    // OL does not render a feature whose style function returns null; its StyleFunction type
    // leaves null out
    style: /** @type {StyleFunction} */ (styleFn),
    zIndex: 101
  })
  map.addLayer(layer)

  return {
    /** @param {PlainGeometry} geom */
    update(geom) {
      source.clear()
      const midpoints = getMidpoints(geom)
      const features = midpoints.map((coord, i) => {
        const f = new Feature({ geometry: new Point(coord) })
        f.set('midpointIndex', i)
        return f
      })
      source.addFeatures(features)
    },

    /** @param {number} index - the selected midpoint, or -1 */
    setSelected(index) {
      selectedIndex = index
      source.changed()
    },

    /** @param {Style} newMidpointStyle */
    updateStyle(newMidpointStyle) {
      currentStyle = newMidpointStyle
      source.changed()
    },

    /** @returns {Coordinate[]} */
    getCoords() {
      return (
        source
          .getFeatures()
          .sort((a, b) => a.get('midpointIndex') - b.get('midpointIndex'))
          // Every midpoint feature is created with a Point
          .map((f) => /** @type {Point} */ (f.getGeometry()).getCoordinates())
      )
    },

    remove() {
      source.clear()
      map.removeLayer(layer)
    }
  }
}

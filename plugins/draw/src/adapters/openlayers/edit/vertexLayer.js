import VectorSource from 'ol/source/Vector.js'
import VectorLayer from 'ol/layer/Vector.js'
import Feature from 'ol/Feature.js'
import Point from 'ol/geom/Point.js'
import { getCoords } from '../utils/geometryHelpers.js'

/** @import OLMap from 'ol/Map.js' */
/** @import Style, { StyleFunction } from 'ol/style/Style.js' */
/** @import { FeatureLike } from 'ol/Feature.js' */
/** @import { PlainGeometry } from '../types.js' */

/** @typedef {ReturnType<typeof createVertexLayer>} VertexLayer */

/**
 * Always-visible vertex handle layer for edit mode.
 * OL Modify's built-in vertex handles only appear on hover; this layer
 * keeps circles visible at all times. The selected vertex is rendered by
 * the separate active-selection layer in EditMode (zIndex 103).
 *
 * @param {OLMap} map
 * @param {Style} vertexStyle
 */
export const createVertexLayer = (map, vertexStyle) => {
  let currentStyle = vertexStyle
  let selectedIndex = -1
  const source = new VectorSource()
  /** @param {FeatureLike} feature */
  const styleFn = (feature) => feature.get('vertexIndex') === selectedIndex ? null : [currentStyle]
  const layer = new VectorLayer({
    source,
    // OL does not render a feature whose style function returns null; its StyleFunction type
    // leaves null out
    style: /** @type {StyleFunction} */ (styleFn),
    zIndex: 102
  })
  map.addLayer(layer)

  return {
    /** @param {PlainGeometry} geom */
    update (geom) {
      source.clear()
      getCoords(geom).forEach((coord, i) => {
        const f = new Feature({ geometry: new Point(coord) })
        f.set('vertexIndex', i)
        source.addFeature(f)
      })
    },

    /** @param {number} index - the selected vertex, or -1 */
    setSelected (index) {
      selectedIndex = index
      source.changed()
    },

    /** @param {Style} newVertexStyle */
    updateStyle (newVertexStyle) {
      currentStyle = newVertexStyle
      source.changed()
    },

    remove () {
      source.clear()
      map.removeLayer(layer)
    }
  }
}

/**
 * Snap indicator — a single OL VectorLayer that shows a circle at the active
 * snap candidate position.
 *
 * Vertex snap → orange semi-transparent circle (snapVertex color)
 * Edge snap   → blue semi-transparent circle (snapEdge color)
 *
 * Uses Style.renderer (single canvas call) so the circle renders correctly
 * at fractional CSS scale factors.
 */

import VectorLayer from 'ol/layer/Vector.js'
import VectorSource from 'ol/source/Vector.js'
import Feature from 'ol/Feature.js'
import Point from 'ol/geom/Point.js'
import { Style } from 'ol/style.js'

/** @import OLMap from 'ol/Map.js' */
/** @import { RenderFunction } from 'ol/style/Style.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { DrawColors, SnapResult } from '../types.js' */

/** @typedef {ReturnType<typeof createSnapIndicator>} SnapIndicator */

const RADIUS_PX = 10

/**
 * @param {string} color
 * @returns {RenderFunction}
 */
const makeRenderer = (color) => (coords, state) => {
  const ctx = state.context
  // The indicator is a point, so coords is a single pixel coordinate
  const [cx, cy] = /** @type {Coordinate} */ (coords)
  ctx.beginPath()
  ctx.arc(cx, cy, RADIUS_PX * state.pixelRatio, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

/**
 * @param {DrawColors} colors
 * @returns {Record<SnapResult['type'], Style>}
 */
const makeStyles = (colors) => ({
  vertex: new Style({ renderer: makeRenderer(colors.snapVertex) }),
  edge: new Style({ renderer: makeRenderer(colors.snapEdge) })
})

/**
 * @param {OLMap} map
 * @param {DrawColors} colors
 */
export const createSnapIndicator = (map, colors) => {
  let styles = makeStyles(colors)
  const source = new VectorSource()
  const layer = new VectorLayer({
    source,
    style: (f) =>
      styles[/** @type {SnapResult['type']} */ (f.get('snapType'))] ?? null,
    // Below the draw layer (zIndex 100) and its vertex/midpoint handles (101-103), matching
    // the ML adapter — the indicator sits behind the symbols/vertices it's snapping to.
    zIndex: 99,
    updateWhileAnimating: true,
    updateWhileInteracting: true
  })
  map.addLayer(layer)

  const feature = new Feature()
  let showing = false

  return {
    /**
     * @param {Coordinate} coord
     * @param {SnapResult['type']} type
     */
    show(coord, type) {
      feature.setGeometry(new Point(coord))
      feature.set('snapType', type, true)
      if (showing) {
        source.changed()
      } else {
        source.addFeature(feature)
        showing = true
      }
    },

    hide() {
      if (!showing) {
        return
      }
      source.clear()
      showing = false
    },

    /** @param {DrawColors} newColors */
    updateColors(newColors) {
      styles = makeStyles(newColors)
      if (showing) {
        source.changed()
      }
    },

    remove() {
      source.clear()
      map.removeLayer(layer)
    }
  }
}

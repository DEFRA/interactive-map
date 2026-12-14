import { CUSTOM_DRAW_EVENTS } from '../../drawEvents.js'

/** @import { DrawDisplayFeature } from '@mapbox/mapbox-gl-draw' */
/** @import { InterfaceType } from '../../types.js' */
/** @import { DrawModeContext, DrawModeDeps, DrawModeState, ParentMouseHandler } from './types.js' */

/**
 * Rendering helpers for the shared draw mode: crosshair/vertex-marker visibility,
 * interface switching, simulated mouse events at map centre, and the display-feature
 * pass that adds a marker on every placed vertex. Part of createDrawMode.
 *
 * @param {DrawModeDeps} deps
 */
export const createRenderHelpers = ({
  ParentMode,
  geometryType,
  getFeature,
  getPlacedCoords
}) => ({
  /**
   * @this {DrawModeContext}
   * @param {string} type - the mouse event type
   * @param {ParentMouseHandler} fn - the parent's handler
   * @param {DrawModeState} state
   */
  _simulateMouse(type, fn, state) {
    const { map } = this
    const center = map.getCenter()
    const point = map.project(center)
    fn.call(this, state, {
      lngLat: center,
      point,
      originalEvent: new MouseEvent(type, {
        clientX: point.x,
        clientY: point.y,
        bubbles: true,
        cancelable: true
      })
    })
    this._ctx.store.render()

    this.map.fire(
      CUSTOM_DRAW_EVENTS.GEOMETRY_CHANGE,
      state.polygon || state.line
    )
  },

  /**
   * @param {DrawModeState} state
   */
  _showCrossHair(state) {
    // Without a crosshair, the caller passes a vertex marker
    if (state.crossHair) {
      state.crossHair.show()
    } else {
      ;/** @type {HTMLElement} */ (state.vertexMarker).style.display = 'block'
    }
  },

  /**
   * @param {DrawModeState} state
   */
  _hideCrossHair(state) {
    // Without a crosshair, the caller passes a vertex marker
    if (state.crossHair) {
      state.crossHair.hide()
    } else {
      ;/** @type {HTMLElement} */ (state.vertexMarker).style.display = 'none'
    }
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {InterfaceType} type
   * @param {boolean} [show] - whether to show the crosshair
   */
  _setInterface(state, type, show = true) {
    state.interfaceType = type
    if (show) {
      this._showCrossHair(state)
    }
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {DrawDisplayFeature} geojson
   * @param {(geojson: DrawDisplayFeature) => void} display
   */
  toDisplayFeatures(state, geojson, display) {
    ParentMode.toDisplayFeatures.call(this, state, geojson, display)

    // Display features carry the id in properties.id (no top-level id)
    const feature = getFeature(state)
    if (
      geojson.geometry.type === geometryType &&
      geojson.properties.id === feature.id
    ) {
      // Parent modes render only some placed vertices (which ones varies by
      // mapbox-gl-draw version) — add a marker on every placed vertex. The
      // 'draw-vertex' meta is display-only: it's not in mapbox-gl-draw's
      // META_TYPES, so featuresAt ignores these markers and the parent's own
      // vertex click targets (click first/last to finish) keep working.
      getPlacedCoords(geojson).forEach((coordinates) =>
        display({
          type: 'Feature',
          properties: {
            meta: 'draw-vertex',
            parent: feature.id,
            active: 'false'
          },
          geometry: { type: 'Point', coordinates }
        })
      )
    }
  }
})

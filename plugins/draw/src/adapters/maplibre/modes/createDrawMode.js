import { createLifecycle } from './drawMode/lifecycle.js'
import { createClickHandlers } from './drawMode/clickHandlers.js'
import { createUndoHandlers } from './drawMode/undoHandlers.js'
import { createKeyboardHandlers } from './drawMode/keyboardHandlers.js'
import { createPointerHandlers } from './drawMode/pointerHandlers.js'
import { createRenderHelpers } from './drawMode/renderHelpers.js'

/** @import { DrawFeature } from '@mapbox/mapbox-gl-draw' */
/** @import { DrawModeConfig, DrawModeDeps, DrawModeState, ParentDrawMode } from './drawMode/types.js' */

/**
 * Factory function to create a draw mode for either polygons or lines.
 * Shared behaviour (event handling, snap detection, undo, rubber band, keyboard
 * drawing) is split across ./drawMode/* handler modules and composed here.
 *
 * @param {ParentDrawMode} ParentMode - DrawPolygon or DrawLineString from mapbox-gl-draw
 * @param {DrawModeConfig} config - Configuration for the mode: the property name on state
 *   ('polygon' or 'line'), the geometry type ('Polygon' or 'LineString'), a function to get
 *   coordinates from the feature, a validation function for clicks, and a function to get the
 *   placed vertex coordinates from a display geojson
 */
export const createDrawMode = (ParentMode, config) => {
  const {
    featureProp,
    geometryType,
    getCoords,
    validateClick,
    getPlacedCoords,
    excludeFeatureIdFromSetup = false,
    finishOnInvalidClick = false // For lines: finish when clicking same spot (like double-click)
  } = config

  /** @type {DrawModeDeps} */
  const deps = {
    ParentMode,
    featureProp,
    geometryType,
    getCoords,
    validateClick,
    getPlacedCoords,
    excludeFeatureIdFromSetup,
    finishOnInvalidClick,
    // The parent's onSetup creates the feature, so it exists whenever a handler runs
    getFeature: (/** @type {DrawModeState} */ state) =>
      /** @type {DrawFeature} */ (state[featureProp]),
    // ring is [...placed, last_placed, rubber_band]; splice(-2,1) removes last_placed
    RUBBER_BAND_OFFSET: 2,
    // Only these keys signal a switch to keyboard drawing (matches the OL adapter's
    // drawInput) — modifier keys and shortcut chords like cmd+z must not show the crosshair
    INTERFACE_KEYS: new Set([
      'ArrowLeft',
      'ArrowRight',
      'ArrowUp',
      'ArrowDown',
      'Enter'
    ])
  }

  return {
    ...ParentMode,
    ...createLifecycle(deps),
    ...createClickHandlers(deps),
    ...createUndoHandlers(deps),
    ...createKeyboardHandlers(deps),
    ...createPointerHandlers(deps),
    ...createRenderHelpers(deps)
  }
}

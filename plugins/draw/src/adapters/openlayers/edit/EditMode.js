import { createMidpointLayer } from './midpointLayer.js'
import { createVertexLayer } from './vertexLayer.js'
import { createActiveVertexLayer } from './activeVertexLayer.js'
import { createSelectionState } from './selectionState.js'
import { createModifyInteraction, deriveModifyOp } from './modifyInteraction.js'
import { createPointerHandlers } from './pointerHandlers.js'
import { createTouchHandler } from './touchHandler.js'
import { createKeyboardHandler } from './keyboardHandler.js'
import { deleteVertex, insertAtMidpoint } from './vertexOps.js'
import { applyUndo } from './undoOps.js'
import { ADAPTER_EVENTS } from '../../../adapterEvents.js'
import { STYLES_CHANGED_EVENT } from '../core/internalEvents.js'
import { createLiveStroke } from '../../../validation/liveStroke.js'

/** @import OLMap from 'ol/Map.js' */
/** @import SimpleGeometry from 'ol/geom/SimpleGeometry.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { DrawManager } from '../core/OLDrawManager.js' */
/** @import { FeatureStore } from '../core/featureStore.js' */
/** @import { DrawStyles } from '../core/styles.js' */
/** @import { SnapController } from '../snap/snapManager.js' */
/** @import { HandleLayers, SelectionState } from './selectionState.js' */
/** @import { TouchHandler } from './touchHandler.js' */
/**
 * @import { DrawModeInstance, EditFeature, InterfaceType, LiveStroke, ModeOptions, PlainGeometry,
 *   UndoOp, UndoStack, VertexUndoOp } from '../types.js'
 */

/** @typedef {ReturnType<typeof wireLiveStroke>} LiveStrokeWiring */
/** @typedef {ReturnType<typeof createVertexActions>} VertexActions */
/** @typedef {ReturnType<typeof createKeyboardHandler>} KeyboardHandler */

/**
 * The parts of an edit_vertex session that buildModeApi drives and tears down.
 *
 * @typedef {Object} EditModeParts
 * @property {TouchHandler} touchHandler
 * @property {KeyboardHandler} keyboardHandler
 * @property {{ destroy: () => void }} pointerHandlers
 * @property {{ destroy: () => void }} modify
 * @property {{ destroy: () => void }} mapSync
 * @property {HandleLayers} layers
 * @property {LiveStrokeWiring} live
 */

const TOUCH_INTERFACE = 'touch'
const VERTEX_TYPE = 'vertex'
// Live invalid-stroke wiring: re-validate the displayed geometry on every geometry
// change (Modify drag, touch drag, keyboard nudge) via the shared controller —
// default rules synchronously, user callback throttled. All committed vertices are
// "placed", so the polygon count drops only OL's closing duplicate.
//
// The style is set ONCE to a function backed by `invalid`, rather than calling
// Feature#setStyle() on every flip: setStyle() fires a feature-level 'change'
// event, which OL's Modify interaction also listens for (to detect out-of-band
// edits and rebuild its internal drag/segment index) — guarded only while Modify
// itself is synchronously mutating the geometry. The built-in rules' flip stays
// inside that guarded window, but the user-callback flip is deliberately
// throttled to the next animation frame (liveStroke.js), landing outside it —
// so calling setStyle() there makes Modify treat its own flip as an external
// edit and rebuild mid-drag, killing the in-progress drag. A style function +
// map.render() repaints without ever touching the feature, so Modify's listener
// never fires from our own bookkeeping.
/** @param {{ map: OLMap, manager: DrawManager, olFeature: EditFeature }} deps */
const wireLiveStroke = ({ map, manager, olFeature }) => {
  let invalid = false
  olFeature.setStyle(() =>
    invalid
      ? manager.styles.editFeatureStyleInvalid
      : manager.styles.editFeatureStyle
  )
  // createLiveStroke also returns refresh(), which its JSDoc leaves out
  const liveStroke = /** @type {LiveStroke} */ (
    /** @type {unknown} */ (
      createLiveStroke({
        /**
         * @param {boolean} next
         * @param {string | null} reason
         */
        onChange: (next, reason) => {
          invalid = next
          map.render()
          // In edit mode the displayed shape is exactly what Done finishes, so live
          // validity flips also gate the Done button (events.js dispatches them).
          manager.emit(ADAPTER_EVENTS.VALIDITY_CHANGE, { valid: !next, reason })
        }
      })
    )
  )
  const updateLiveValidity = () => {
    const geom = olFeature.getGeometry()
    const type = geom.getType()
    const coordinates = geom.getCoordinates()
    const numVertices =
      type === 'Polygon'
        ? Math.max(0, (coordinates[0]?.length ?? 1) - 1)
        : coordinates.length
    liveStroke.update({
      // The OL geometry type names match GeoJSON's
      feature: {
        type: 'Feature',
        geometry: /** @type {PlainGeometry} */ ({ type, coordinates })
      },
      context: { mode: 'edit_vertex' },
      numVertices,
      onGeometryPreview: manager._previewValidator
    })
  }
  olFeature.getGeometry().on('change', updateLiveValidity)
  return {
    liveStroke,
    destroy() {
      olFeature.getGeometry().un('change', updateLiveValidity)
      liveStroke.destroy()
    }
  }
}

/**
 * Edit vertex mode — handles edit_vertex.
 *
 * createEditMode composes the OL pieces along their natural seams:
 *   - selectionState: shared mutable state + layer/event sync
 *   - modifyInteraction: OL Modify (pointer drag / midpoint insert) + undo-op derivation
 *   - pointerHandlers: mouse selection + delete-vertex button
 *   - touchHandler / keyboardHandler: touch drag and keyboard nudge input
 */

// Delete-selected-vertex and undo operations, shared by pointer, touch and keyboard input
/**
 * @param {Object} deps
 * @param {EditFeature} deps.olFeature
 * @param {UndoStack<UndoOp>} deps.undoStack
 * @param {SelectionState} deps.selection
 * @param {() => TouchHandler} deps.getTouchHandler
 */
const createVertexActions = ({
  olFeature,
  undoStack,
  selection,
  getTouchHandler
}) => {
  const { state, setState, syncGeom, emitGeometryValidation } = selection

  const doDeleteVertex = () => {
    if (
      state.selectedVertexType !== VERTEX_TYPE ||
      state.selectedVertexIndex < 0
    ) {
      return
    }
    const result = deleteVertex(olFeature, state.selectedVertexIndex)
    if (!result) {
      return
    }
    undoStack.push({
      type: 'delete_vertex',
      vertexIndex: result.deletedIndex,
      deletedCoord: result.deletedCoord
    })
    syncGeom()
    emitGeometryValidation(result.deletedIndex)
    setState({ selectedVertexIndex: -1, selectedVertexType: null })
  }

  const doUndo = () => {
    const op = undoStack.pop()
    if (!op) {
      return
    }
    const previousIndex = state.selectedVertexIndex
    // The stack is cleared when a mode ends, so it holds only edit_vertex's own operations
    const restoredIndex = applyUndo(olFeature, /** @type {VertexUndoOp} */ (op))
    syncGeom()
    // An undo commits the inverse change, so it must re-validate like any other
    // commit — otherwise the invalid stroke and the Done gate go stale.
    emitGeometryValidation(restoredIndex)
    // Only re-select if a vertex was already active — undo must not create a new selection
    const newIndex = previousIndex >= 0 ? restoredIndex : -1
    setState({
      selectedVertexIndex: newIndex,
      selectedVertexType: newIndex >= 0 ? VERTEX_TYPE : null
    })
    if (
      previousIndex >= 0 &&
      newIndex >= 0 &&
      state.interfaceType === TOUCH_INTERFACE
    ) {
      getTouchHandler().updateTargetPosition()
    }
  }

  return { doDeleteVertex, doUndo }
}

/**
 * @param {Object} deps
 * @param {OLMap} deps.map
 * @param {HTMLElement} deps.container
 * @param {DrawManager} deps.manager
 * @param {SnapController | null} deps.snap
 * @param {EditFeature} deps.olFeature
 * @param {UndoStack<UndoOp>} deps.undoStack
 * @param {SelectionState} deps.selection
 * @returns {TouchHandler}
 */
const wireTouchHandler = ({
  map,
  container,
  manager,
  snap,
  olFeature,
  undoStack,
  selection
}) => {
  const { state, getState, setState, syncGeom, emitGeometryValidation } =
    selection
  /** @param {number} index */
  const selectVertex = (index) =>
    setState({ selectedVertexIndex: index, selectedVertexType: VERTEX_TYPE })

  const touchHandler = createTouchHandler({
    map,
    container,
    getState,
    setState,
    colors: manager.colors,
    snap,
    onVertexMoved({ vertexIndex, previousCoord }) {
      undoStack.push({ type: 'move_vertex', vertexIndex, previousCoord })
      syncGeom()
      emitGeometryValidation(vertexIndex)
      selectVertex(vertexIndex)
      touchHandler.updateTargetPosition()
    },
    onTap(hit) {
      if (!hit) {
        setState({ selectedVertexIndex: -1, selectedVertexType: null })
        return
      }
      if (hit.type === VERTEX_TYPE) {
        selectVertex(hit.index)
        touchHandler.updateTargetPosition()
        return
      }
      // Only vertex and midpoint hits reach here, and the vertex case returned above
      const result = insertAtMidpoint(
        olFeature,
        state.midpoints,
        hit.index,
        state.vertices.length
      )
      if (!result) {
        return
      }
      undoStack.push({
        type: 'insert_vertex',
        vertexIndex: result.insertedIndex
      })
      syncGeom()
      emitGeometryValidation(result.insertedIndex)
      selectVertex(result.insertedIndex)
      touchHandler.updateTargetPosition()
    }
  })

  selection.setHooks({
    onDeselect: () => touchHandler.hide(),
    onUpdate() {
      if (state.interfaceType === TOUCH_INTERFACE) {
        touchHandler.updateTargetPosition()
      }
    }
  })

  return touchHandler
}

/**
 * @param {Object} deps
 * @param {OLMap} deps.map
 * @param {HTMLElement} deps.container
 * @param {SnapController | null} deps.snap
 * @param {UndoStack<UndoOp>} deps.undoStack
 * @param {SelectionState} deps.selection
 * @param {TouchHandler} deps.touchHandler
 * @param {VertexActions} deps.actions
 * @returns {KeyboardHandler}
 */
const wireKeyboardHandler = ({
  map,
  container,
  snap,
  undoStack,
  selection,
  touchHandler,
  actions
}) => {
  const { state, getState, setState, syncGeom, emitGeometryValidation } =
    selection

  return createKeyboardHandler({
    map,
    getState,
    setState,
    snap,
    onVertexMoved({ vertexIndex, previousCoord }) {
      undoStack.push({ type: 'move_vertex', vertexIndex, previousCoord })
      syncGeom()
      emitGeometryValidation(vertexIndex)
      setState({
        selectedVertexIndex: vertexIndex,
        selectedVertexType: VERTEX_TYPE
      })
    },
    onInserted({ insertedIndex }) {
      undoStack.push({ type: 'insert_vertex', vertexIndex: insertedIndex })
      syncGeom()
      emitGeometryValidation(insertedIndex)
    },
    onDeleted: actions.doDeleteVertex,
    onUndo: actions.doUndo,
    onKeyboardActive() {
      if (state.interfaceType === 'keyboard') {
        return
      }
      state.interfaceType = 'keyboard'
      touchHandler.hide()
      container.focus({ preventScroll: true })
    }
  })
}

// Style hot-swap on map style change + touch-target reposition on map resize
/**
 * @param {Object} deps
 * @param {OLMap} deps.map
 * @param {DrawManager} deps.manager
 * @param {HandleLayers} deps.layers
 * @param {SelectionState} deps.selection
 * @param {TouchHandler} deps.touchHandler
 * @param {LiveStrokeWiring} deps.live
 */
const wireMapSync = ({
  map,
  manager,
  layers,
  selection,
  touchHandler,
  live
}) => {
  const { state } = selection

  /** @param {DrawStyles} styles */
  const onStylesChanged = (styles) => {
    // Re-assert through the live-stroke controller so an invalid (dashed) shape
    // stays dashed across a map style change.
    live.liveStroke.refresh()
    layers.vertexLayer.updateStyle(styles.vertexStyle)
    layers.midpointLayer.updateStyle(styles.midpointStyle)
    layers.activeLayer.update(state)
    touchHandler.updateColors(manager.colors)
  }
  manager.on(STYLES_CHANGED_EVENT, onStylesChanged)

  // Reposition the touch target after OL re-renders with the new size.
  // change:size fires before the render, so we wait for postrender to get
  // correct pixel coords from getPixelFromCoordinate.
  const onMapSizeChange = () => {
    if (
      state.interfaceType !== TOUCH_INTERFACE ||
      state.selectedVertexIndex < 0
    ) {
      return
    }
    map.once('postrender', () => touchHandler.updateTargetPosition())
  }
  map.on('change:size', onMapSizeChange)

  return {
    destroy() {
      manager.off(STYLES_CHANGED_EVENT, onStylesChanged)
      map.un('change:size', onMapSizeChange)
    }
  }
}

// The mode interface consumed by OLDrawManager
/**
 * @param {Object} deps
 * @param {DrawManager} deps.manager
 * @param {FeatureStore} deps.store
 * @param {EditFeature} deps.olFeature
 * @param {ReturnType<EditFeature['getStyle']>} deps.originalFeatureStyle
 * @param {SelectionState} deps.selection
 * @param {VertexActions} deps.actions
 * @param {EditModeParts} deps.parts
 * @param {UndoStack<UndoOp>} deps.undoStack
 * @returns {DrawModeInstance}
 */
const buildModeApi = ({
  manager,
  store,
  olFeature,
  originalFeatureStyle,
  selection,
  actions,
  parts,
  undoStack
}) => {
  const { state, setState, syncGeom, emitGeometryValidation } = selection
  const { touchHandler } = parts

  return {
    /** @param {InterfaceType} type */
    setInterfaceType(type) {
      if (type === state.interfaceType) {
        return
      }
      state.interfaceType = type
      if (type === TOUCH_INTERFACE) {
        touchHandler.updateTargetPosition()
      } else {
        touchHandler.hide()
      }
    },

    done() {
      manager.emit(ADAPTER_EVENTS.EDIT_FINISH, store.toGeoJSON(olFeature))
    },

    // Committed-verdict write (events.js): routed through the live-stroke
    // controller so its cached state stays in sync with the rendered style.
    /** @param {boolean} invalid */
    setInvalid(invalid) {
      parts.live.liveStroke.set(invalid)
    },

    // Nothing to restore here: the pre-edit feature is kept as tempFeature in the
    // reducer and events.js re-adds it on cancel
    cancel() {},

    undo: actions.doUndo,
    deleteVertex: actions.doDeleteVertex,
    // MapControls' D-pad, routed here via mapProvider.activeMoveTarget (see
    // events.js) once a vertex is selected.
    nudgeSelectedVertex: parts.keyboardHandler.nudgeByDelta,

    // Read-only vertex/midpoint coordinates for the shared spatial listbox
    // (plugins/draw/src/hooks/useSpatialList.js) — already kept live and correctly indexed
    // by syncGeom()/updateLayersFromGeom() (selectionState.js), so nothing to recompute here.
    getVertexItems: () => ({
      vertices: state.vertices,
      midpoints: state.midpoints
    }),

    // Moves the live cursor to a vertex or midpoint by flat index — preview only, no geometry
    // change — for the spatial listbox's roving-tabindex move. Same shape as the local
    // selectVertex closure in wireTouchHandler above, promoted here since buildModeApi needs
    // its own entry point too.
    /** @param {number} index */
    selectVertex(index) {
      setState({
        selectedVertexIndex: index,
        selectedVertexType:
          index < state.vertices.length ? VERTEX_TYPE : 'midpoint'
      })
      touchHandler.updateTargetPosition()
    },

    // Commits a new vertex exactly at midpoint `index` (no directional offset) — the
    // destructive counterpart to selectVertex's preview-only move, for the spatial listbox's
    // Enter/Space confirm on a midpoint item. Mirrors onTap's own midpoint-insert handling
    // above exactly (insertAtMidpoint already inserts with no offset — that's how tap-to-insert
    // already works, no keyboard-style directional nudge to strip).
    /** @param {number} index - a flat index: midpoints follow the vertices */
    insertVertexAtMidpoint(index) {
      const result = insertAtMidpoint(
        olFeature,
        state.midpoints,
        index,
        state.vertices.length
      )
      if (!result) {
        return
      }
      undoStack.push({
        type: 'insert_vertex',
        vertexIndex: result.insertedIndex
      })
      syncGeom()
      emitGeometryValidation(result.insertedIndex)
      setState({
        selectedVertexIndex: result.insertedIndex,
        selectedVertexType: VERTEX_TYPE
      })
      touchHandler.updateTargetPosition()
    },

    // Replaces the whole shape (e.g. a corrected boundary from the consumer) as one undoable
    // commit. Vertex indices no longer refer to the same points, so the selection is cleared.
    /** @param {{ coordinates: PlainGeometry['coordinates'] | Coordinate }} geometry - the new coordinates */
    setGeometry(geometry) {
      // Read as a SimpleGeometry, whose setCoordinates takes any of the shapes' coordinate arrays
      const geom = /** @type {SimpleGeometry} */ (olFeature.getGeometry())
      undoStack.push({
        type: 'replace_geometry',
        // A line or polygon always has coordinates
        previousCoordinates: /** @type {PlainGeometry['coordinates']} */ (
          geom.getCoordinates()
        )
      })
      geom.setCoordinates(geometry.coordinates)
      syncGeom()
      emitGeometryValidation()
      setState({ selectedVertexIndex: -1, selectedVertexType: null })
      touchHandler.hide()
    },

    destroy() {
      parts.live.destroy()
      olFeature.setStyle(originalFeatureStyle)
      selection.destroy()
      parts.mapSync.destroy()
      parts.pointerHandlers.destroy()
      parts.modify.destroy()
      parts.layers.activeLayer.remove()
      parts.layers.midpointLayer.remove()
      parts.layers.vertexLayer.remove()
      touchHandler.destroy()
      parts.keyboardHandler.destroy()
    }
  }
}

/**
 * @param {{ map: OLMap, manager: DrawManager, options: ModeOptions }} params
 * @returns {DrawModeInstance | null} the mode API (setInterfaceType, done, setInvalid, cancel, undo,
 *   deleteVertex, nudgeSelectedVertex, getVertexItems, selectVertex, insertVertexAtMidpoint,
 *   setGeometry, destroy), or null when the feature is not in the store
 */
export const createEditMode = ({ map, manager, options }) => {
  const { featureId, container, interfaceType, deleteVertexButtonId, snap } =
    options
  const { store, undoStack } = manager

  // edit_vertex is entered only for a line or polygon feature
  const olFeature = /** @type {EditFeature | null} */ (store.getOL(featureId))
  if (!olFeature) {
    return null
  }

  const originalFeatureStyle = olFeature.getStyle()

  const midpointLayer = createMidpointLayer(map, manager.styles.midpointStyle)
  const vertexLayer = createVertexLayer(map, manager.styles.vertexStyle)
  const activeLayer = createActiveVertexLayer(map, () => manager.styles)

  const selection = createSelectionState({
    map,
    manager,
    store,
    olFeature,
    interfaceType,
    layers: { vertexLayer, midpointLayer, activeLayer }
  })
  const { state, getState, setState, syncGeom, emitGeometryValidation } =
    selection

  const modify = createModifyInteraction({
    map,
    olFeature,
    getState,
    onModifyEnd(prevCoords) {
      syncGeom()
      const op = prevCoords && deriveModifyOp(prevCoords, state.vertices)
      if (!op) {
        return
      }
      undoStack.push(op)
      emitGeometryValidation(op.vertexIndex)
      setState({
        selectedVertexIndex: op.vertexIndex,
        selectedVertexType: VERTEX_TYPE
      })
    }
  })

  syncGeom() // initial populate

  const layers = { vertexLayer, midpointLayer, activeLayer }
  const live = wireLiveStroke({ map, manager, olFeature })
  const touchHandler = wireTouchHandler({
    map,
    container,
    manager,
    snap,
    olFeature,
    undoStack,
    selection
  })
  const actions = createVertexActions({
    olFeature,
    undoStack,
    selection,
    getTouchHandler: () => touchHandler
  })
  const keyboardHandler = wireKeyboardHandler({
    map,
    container,
    snap,
    undoStack,
    selection,
    touchHandler,
    actions
  })
  const pointerHandlers = createPointerHandlers({
    map,
    container,
    getState,
    setState,
    touchHandler,
    deleteVertexButtonId,
    onDeleteVertex: actions.doDeleteVertex
  })
  const mapSync = wireMapSync({
    map,
    manager,
    layers,
    selection,
    touchHandler,
    live
  })

  return buildModeApi({
    manager,
    store,
    olFeature,
    originalFeatureStyle,
    selection,
    actions,
    undoStack,
    parts: {
      touchHandler,
      keyboardHandler,
      pointerHandlers,
      modify,
      mapSync,
      layers,
      live
    }
  })
}

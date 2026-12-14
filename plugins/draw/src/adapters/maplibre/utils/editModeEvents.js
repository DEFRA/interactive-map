import DirectSelect from '../../../../../../node_modules/@mapbox/mapbox-gl-draw/src/modes/direct_select.js' // NOSONAR
import { CUSTOM_DRAW_EVENTS } from '../drawEvents.js'
import {
  getSnapInstance,
  clearSnapIndicator,
  isSnapEnabled
} from './snapHelpers.js'

/** @import { DirectSelectState, DrawModeInterface, DrawMouseEvent } from '@mapbox/mapbox-gl-draw' */
/**
 * @import {
 *   DrawMap, EditModeExtraHandlers, EditModeHandlers, EditModeHandlerSource, InterfaceType, SnapInstance
 * } from '../types.js'
 */

// Builds the `handlers` map both modes' setupEventListeners bind to bindEditModeListeners —
// the base set of window/container/scale/move/interface-type-change handlers is identical
// in both, bound to whichever mode instance is passed in; `extra` supplies the handlers that
// differ per mode (nudge and setgeometry, plus edit_vertex's own selectionchange/update).
/**
 * @template S
 * @param {EditModeHandlerSource<S>} mode - the mode context; each handler is called with it as `this`
 * @param {S} state
 * @param {EditModeExtraHandlers<S>} [extra]
 * @returns {EditModeHandlers}
 */
export const buildEditModeHandlers = (mode, state, extra = {}) => {
  /**
   * @param {(state: S, event: never) => void} handler
   * @returns {(event: never) => void}
   */
  const bind = (handler) => (event) => handler.call(mode, state, event)
  /** @type {Record<string, (event: never) => void>} */
  const handlers = {
    keydown: bind(mode.onKeydown),
    keyup: bind(mode.onKeyup),
    pointerdown: bind(mode.onPointerevent),
    pointermove: bind(mode.onPointerevent),
    pointerup: bind(mode.onPointerevent),
    click: bind(mode.onButtonClick),
    touchstart: bind(mode.onTouchstart),
    touchmove: bind(mode.onTouchmove),
    touchend: bind(mode.onTouchend),
    scalechange: bind(mode.onScaleChange),
    move: bind(mode.onMove),
    interfacetypechange: bind(mode.onInterfaceTypeChange)
  }
  for (const [name, handler] of Object.entries(extra)) {
    handlers[name] = bind(handler)
  }
  // Every base handler is set above, and both modes pass nudge and setgeometry in `extra`
  return /** @type {EditModeHandlers} */ (/** @type {unknown} */ (handlers))
}

// Shared DOM/map event wiring for edit_point and edit_vertex — both modes' setupEventListeners
// bind the exact same base set of window/container listeners plus scale/move/interface-type-
// change/nudge map events; edit_vertex additionally wires its own selectionchange/update map
// events on top of this. Each mode still builds its own `handlers` map (bound to its own onXxx
// methods) — this just wires/unwires it, keyed on the handler names both modes share (the
// nudge entry is named `nudge` in both, even though what it does — nudgePointByDelta vs
// nudgeVertexByDelta — differs per mode).
/**
 * @param {{ container: HTMLElement }} state
 * @param {DrawMap} map
 * @param {EditModeHandlers} handlers
 */
export const bindEditModeListeners = (state, map, handlers) => {
  window.addEventListener('keydown', handlers.keydown, { capture: true })
  window.addEventListener('keyup', handlers.keyup, { capture: true })
  window.addEventListener('click', handlers.click)
  state.container.addEventListener('pointerdown', handlers.pointerdown)
  state.container.addEventListener('pointermove', handlers.pointermove)
  state.container.addEventListener('pointerup', handlers.pointerup)
  state.container.addEventListener('touchstart', handlers.touchstart, {
    passive: false
  })
  state.container.addEventListener('touchmove', handlers.touchmove, {
    passive: false
  })
  state.container.addEventListener('touchend', handlers.touchend, {
    passive: false
  })
  map.on(CUSTOM_DRAW_EVENTS.SCALE_CHANGE, handlers.scalechange)
  map.on('move', handlers.move)
  map.on(CUSTOM_DRAW_EVENTS.INTERFACE_TYPE_CHANGE, handlers.interfacetypechange)
  map.on(CUSTOM_DRAW_EVENTS.NUDGE_VERTEX, handlers.nudge)
  map.on(CUSTOM_DRAW_EVENTS.SET_GEOMETRY, handlers.setgeometry)
}

// Mirrors bindEditModeListeners, plus the dragPan re-enable both modes' onStop does right
// alongside it (dragPan is disabled for the duration of the edit session elsewhere).
/**
 * @param {{ container: HTMLElement }} state
 * @param {DrawMap} map
 * @param {EditModeHandlers} handlers
 */
export const unbindEditModeListeners = (state, map, handlers) => {
  state.container.removeEventListener('pointerdown', handlers.pointerdown)
  state.container.removeEventListener('pointermove', handlers.pointermove)
  state.container.removeEventListener('pointerup', handlers.pointerup)
  state.container.removeEventListener('touchstart', handlers.touchstart)
  state.container.removeEventListener('touchmove', handlers.touchmove)
  state.container.removeEventListener('touchend', handlers.touchend)
  map.off(CUSTOM_DRAW_EVENTS.SCALE_CHANGE, handlers.scalechange)
  map.off('move', handlers.move)
  map.off(
    CUSTOM_DRAW_EVENTS.INTERFACE_TYPE_CHANGE,
    handlers.interfacetypechange
  )
  map.off(CUSTOM_DRAW_EVENTS.NUDGE_VERTEX, handlers.nudge)
  map.off(CUSTOM_DRAW_EVENTS.SET_GEOMETRY, handlers.setgeometry)
  map.dragPan.enable()
  window.removeEventListener('click', handlers.click)
  window.removeEventListener('keydown', handlers.keydown, { capture: true })
  window.removeEventListener('keyup', handlers.keyup, { capture: true })
}

// Clear any snap indicator left over from a previous interaction — both edit modes do this
// once, at onSetup.
/** @param {DrawMap} map */
export const clearActiveSnapIndicator = (map) => {
  const snap = getSnapInstance(map)
  if (snap) {
    clearSnapIndicator(snap, map)
  }
}

// Shared mouse drag for edit_point and edit_vertex (touch drags go through each mode's
// own onTouchmove). Without an active snap, DirectSelect moves the vertex or the whole
// feature; with one, the mode's `snapDrag` moves it to the snapped position.
// geometrychange fires only once something moved — a map pan never sets dragMoving, so it
// never reaches the live checks or onGeometryPreview.
/**
 * @template {DrawModeInterface & { map: DrawMap }} M
 * @template {DirectSelectState & { interfaceType: InterfaceType, getSnapEnabled?: () => boolean }} S
 * @param {M} mode - the mode context
 * @param {S} state
 * @param {DrawMouseEvent} e
 * @param {(this: M, state: S, e: DrawMouseEvent, snap: SnapInstance) => void} snapDrag
 */
export const handleEditModeDrag = (mode, state, e, snapDrag) => {
  if (state.interfaceType === 'touch') {
    return
  }

  const snap = getSnapInstance(mode.map)
  if (snap) {
    snap.snapStatus = false
    snap.snapCoords = null
  }

  if (isSnapEnabled(state) && snap?.status) {
    snapDrag.call(mode, state, e, snap)
  } else {
    DirectSelect.onDrag.call(mode, state, e)
  }

  if (state.dragMoving) {
    mode.map.fire(CUSTOM_DRAW_EVENTS.GEOMETRY_CHANGE, state.feature)
  }
}

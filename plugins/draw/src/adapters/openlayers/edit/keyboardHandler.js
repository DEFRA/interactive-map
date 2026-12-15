import { coordToPixel } from '../utils/olCoords.js'
import { spatialNavigate } from '../../../../../../src/utils/spatialNavigate.js'
import { stopIfGlobalAltKey } from '../../../../../../src/utils/globalAltShortcuts.js'
import { wireNudge } from './nudge.js'

/** @import OLMap from 'ol/Map.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { SnapController } from '../snap/snapManager.js' */
/**
 * @import { ArrowKey, EditState, EditStateUpdate, KeyMove, MoveCoord, ScreenPixel,
 *   VertexMove } from '../types.js'
 */

/** @typedef {() => EditState} GetState */
/** @typedef {(updates: EditStateUpdate) => void} SetState */

/**
 * @typedef {Object} KeyboardHandlerOptions
 * @property {OLMap} map
 * @property {SnapController | null} [snap]
 * @property {GetState} getState
 * @property {SetState} setState
 * @property {(move: VertexMove) => void} onVertexMoved - records a completed move
 * @property {(result: { insertedIndex: number }) => void} onInserted - records a midpoint
 *   inserted as a vertex
 * @property {() => void} onDeleted - deletes the selected vertex
 * @property {() => void} onUndo
 * @property {() => void} [onKeyboardActive] - called on every key press the handler receives
 * @property {MoveCoord} [moveCoord]
 */

/**
 * @typedef {Object} KeydownDeps
 * @property {OLMap} map
 * @property {GetState} getState
 * @property {SetState} setState
 * @property {(e: KeyboardEvent) => void} nudge
 * @property {KeyMove} keyMove
 * @property {() => void} onUndo
 * @property {() => void} [onKeyboardActive]
 * @property {() => boolean} isFocused
 */

/**
 * @typedef {Object} KeyupDeps
 * @property {GetState} getState
 * @property {KeyMove} keyMove
 * @property {(move: VertexMove) => void} onVertexMoved
 * @property {() => void} onDeleted
 * @property {() => boolean} isFocused
 */

const ARROW_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'])
/** @type {Set<string | undefined>} */
const INTERACTIVE_TAGS = new Set(['INPUT', 'TEXTAREA', 'BUTTON', 'SELECT', 'A'])

/**
 * @param {OLMap} map
 * @param {GetState} getState
 * @param {SetState} setState
 */
const selectNearest = (map, getState, setState) => {
  const { vertices, midpoints } = getState()
  if (!vertices.length) {
    return
  }
  // The view of a displayed map has a centre
  const centerPx = coordToPixel(
    map,
    /** @type {Coordinate} */ (map.getView().getCenter())
  )
  if (!centerPx) {
    return
  }
  const allPixels = /** @type {ScreenPixel[]} */ (
    [
      ...vertices.map((c) => coordToPixel(map, c)),
      ...midpoints.map((c) => coordToPixel(map, c))
    ].filter(Boolean)
  ).map((p) => /** @type {[number, number]} */ ([p.x, p.y]))
  const idx = spatialNavigate([centerPx.x, centerPx.y], allPixels, undefined)
  setState({
    selectedVertexIndex: idx,
    selectedVertexType: idx < vertices.length ? 'vertex' : 'midpoint'
  })
}

/**
 * @param {ArrowKey} direction
 * @param {OLMap} map
 * @param {GetState} getState
 * @param {SetState} setState
 */
const navigateTo = (direction, map, getState, setState) => {
  const { selectedVertexIndex, vertices, midpoints } = getState()
  if (!vertices.length) {
    return
  }
  const allCoords = [...vertices, ...midpoints]
  const allPixels = /** @type {ScreenPixel[]} */ (
    allCoords.map((c) => coordToPixel(map, c)).filter(Boolean)
  ).map((p) => /** @type {[number, number]} */ ([p.x, p.y]))
  const startPx =
    selectedVertexIndex >= 0
      ? allPixels[selectedVertexIndex]
      : (() => {
          // The view of a displayed map has a centre
          const c = coordToPixel(
            map,
            /** @type {Coordinate} */ (map.getView().getCenter())
          )
          return c ? /** @type {[number, number]} */ ([c.x, c.y]) : null
        })()
  if (!startPx) {
    return
  }
  const idx = spatialNavigate(startPx, allPixels, direction)
  setState({
    selectedVertexIndex: idx,
    selectedVertexType: idx < vertices.length ? 'vertex' : 'midpoint'
  })
}

/**
 * @param {Element} appViewport
 * @returns {boolean}
 */
const isInteractiveElementFocused = (appViewport) => {
  const el = document.activeElement
  if (!el || el === document.body) {
    return false
  }
  if (appViewport.contains(el)) {
    return false
  }
  // Read as an HTML element: an SVG element has no isContentEditable, and reading it gives undefined
  return (
    INTERACTIVE_TAGS.has(el.tagName) ||
    /** @type {HTMLElement} */ (el).isContentEditable ||
    el.hasAttribute('tabindex')
  )
}

/**
 * @param {KeydownDeps} deps
 * @returns {(event: KeyboardEvent) => void}
 */
const buildKeydownHandler = ({
  map,
  getState,
  setState,
  nudge,
  keyMove,
  onUndo,
  onKeyboardActive,
  isFocused
}) => {
  /** @param {KeyboardEvent} event - an arrow key press */
  const handleArrowKey = (event) => {
    if (event.altKey) {
      event.preventDefault()
      event.stopPropagation()
      navigateTo(/** @type {ArrowKey} */ (event.key), map, getState, setState)
    } else if (getState().selectedVertexIndex >= 0) {
      event.preventDefault()
      event.stopPropagation()
      nudge(event)
    } else {
      // No action: arrow with no selection and no alt modifier
    }
  }

  /** @param {KeyboardEvent} event */
  const handleKey = (event) => {
    onKeyboardActive?.()
    if (event.key === ' ') {
      event.preventDefault()
      if (getState().selectedVertexIndex < 0) {
        selectNearest(map, getState, setState)
      }
    } else if (ARROW_KEYS.has(event.key)) {
      handleArrowKey(event)
    } else if (event.key === 'z' && (event.metaKey || event.ctrlKey)) {
      const tag = document.activeElement?.tagName
      if (!INTERACTIVE_TAGS.has(tag)) {
        event.preventDefault()
        event.stopPropagation()
        onUndo()
      }
    } else {
      // No action
    }
  }

  return (event) => {
    if (isFocused()) {
      return
    }
    if (event.key === 'Escape' && getState().selectedVertexIndex >= 0) {
      event.preventDefault()
      keyMove.start = null
      keyMove.index = null
      setState({ selectedVertexIndex: -1, selectedVertexType: null })
    } else {
      handleKey(event)
    }
  }
}

/**
 * @param {KeyupDeps} deps
 * @returns {(event: KeyboardEvent) => void}
 */
const buildKeyupHandler =
  ({ getState, keyMove, onVertexMoved, onDeleted, isFocused }) =>
  (event) => {
    if (isFocused()) {
      return
    }
    // Registered with capture:true below, so this runs first — shadows global Alt+<key>
    // shortcuts (src/utils/globalAltShortcuts.js) only while something is actually selected —
    // the same condition navigateTo/nudge already require locally. edit_point's state always
    // reports selectedVertexIndex: 0 (a point is "always selected" — see pointSelectionState.js),
    // so this naturally stays unconditional for that mode while genuinely gating on selection
    // for edit_vertex, without needing to special-case either.
    if (getState().selectedVertexIndex >= 0) {
      stopIfGlobalAltKey(event)
    }
    if (ARROW_KEYS.has(event.key) && keyMove.start && keyMove.index != null) {
      // Not hiding the snap indicator here — nudge.js's own snap.apply() already left it showing
      // correctly, and it should stay that way after the key is released.
      onVertexMoved({
        vertexIndex: keyMove.index,
        previousCoord: keyMove.start
      })
      keyMove.start = null
      keyMove.index = null
    }
    if (event.key === 'Delete') {
      onDeleted()
    }
  }

/**
 * Keyboard handler for edit mode.
 *
 * Space       — select nearest vertex or midpoint to crosshair (only when nothing selected)
 * Alt+Arrow   — navigate to next vertex/midpoint in that direction (requires selection)
 * Arrow       — move selected vertex; if midpoint selected, inserts it as a vertex and moves it
 * Shift+Arrow — same but fine nudge (1px vs 5px)
 * Delete      — delete selected vertex (no-op on midpoints)
 * Ctrl/Cmd+Z  — undo
 *
 * Midpoints remain midpoints until moved — navigating to a midpoint (Space/Alt+Arrow) does not
 * convert it. Only pressing a plain/Shift arrow converts it.
 *
 * @param {KeyboardHandlerOptions} options - `moveCoord` is the coordinate writer forwarded to
 *   wireNudge, defaulting there to moveVertex; point/editPointMode.js injects
 *   point/pointOps.js's movePoint instead.
 * @returns {{ nudgeByDelta: (dx: number, dy: number, isLargeStep: boolean) => void, destroy: () => void }}
 */
export const createKeyboardHandler = (options) => {
  const {
    map,
    snap,
    getState,
    setState,
    onVertexMoved,
    onInserted,
    onDeleted,
    onUndo,
    onKeyboardActive,
    moveCoord
  } = options
  const { nudge, keyMove, nudgeByDelta } = wireNudge({
    map,
    snap,
    getState,
    setState,
    onInserted,
    onVertexMoved,
    moveCoord
  })
  // OL creates the viewport element in the Map constructor
  const viewport = /** @type {HTMLElement} */ (map.getViewport())
  const appViewport = viewport.closest('[role="application"]') ?? viewport
  const isFocused = () => isInteractiveElementFocused(appViewport)

  const onKeydown = buildKeydownHandler({
    map,
    getState,
    setState,
    nudge,
    keyMove,
    onUndo,
    onKeyboardActive,
    isFocused
  })
  const onKeyup = buildKeyupHandler({
    getState,
    keyMove,
    onVertexMoved,
    onDeleted,
    isFocused
  })

  globalThis.addEventListener('keydown', onKeydown, { capture: true })
  globalThis.addEventListener('keyup', onKeyup, { capture: true })

  return {
    nudgeByDelta,
    destroy() {
      globalThis.removeEventListener('keydown', onKeydown, { capture: true })
      globalThis.removeEventListener('keyup', onKeyup, { capture: true })
    }
  }
}

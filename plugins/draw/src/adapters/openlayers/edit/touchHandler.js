import { coordToPixel, pixelToCoord } from '../utils/olCoords.js'
import {
  createTouchTarget,
  applyTouchTargetColors,
  showTouchTarget,
  hideTouchTarget,
  isOnTouchTarget
} from '../utils/touchTarget.js'
import { moveVertex } from './vertexOps.js'
import { findNearest } from './vertexHitTest.js'

/** @import OLMap from 'ol/Map.js' */
/** @import { SnapController } from '../snap/snapManager.js' */
/** @import { VertexHit } from './vertexHitTest.js' */
/**
 * @import { DrawColors, EditState, EditStateUpdate, MoveCoord, ScreenPixel,
 *   VertexMove } from '../types.js'
 */
/** @import { Coordinate } from 'ol/coordinate.js' */

/** @typedef {ReturnType<typeof createTouchHandler>} TouchHandler */

/**
 * @typedef {Object} TouchHandlerOptions
 * @property {OLMap} map
 * @property {HTMLElement} container - the map viewport element
 * @property {() => EditState} getState
 * @property {(updates: EditStateUpdate) => void} setState
 * @property {(move: VertexMove) => void} onVertexMoved - records a completed drag
 * @property {(hit: VertexHit | null) => void} [onTap] - a tap away from the touch target
 * @property {DrawColors} colors
 * @property {SnapController | null} [snap]
 * @property {MoveCoord} [moveCoord]
 */

/**
 * @typedef {Object} TouchDeps
 * @property {HTMLElement} container
 * @property {OLMap} map
 * @property {SVGElement} targetEl
 * @property {(p: ScreenPixel) => ScreenPixel} olToCSS
 * @property {(p: ScreenPixel) => ScreenPixel} cssToOl
 * @property {() => EditState} getState
 * @property {(updates: EditStateUpdate) => void} setState
 * @property {(move: VertexMove) => void} onVertexMoved
 * @property {(hit: VertexHit | null) => void} [onTap]
 * @property {SnapController | null} [snap]
 * @property {MoveCoord} moveCoord
 * @property {() => void} updateTargetPosition
 */

/**
 * The state of a touch gesture. The two deltas are set together with dragStartIndex.
 *
 * @typedef {Object} TouchDrag
 * @property {Coordinate | null} dragStartCoord
 * @property {number | null} dragStartIndex
 * @property {ScreenPixel | null} vertexTouchDelta - touch point minus vertex pixel, in OL pixels
 * @property {ScreenPixel | null} targetTouchDelta - touch point minus touch target position, in OL pixels
 * @property {{ x: number, y: number, time: number, onTarget: boolean } | null} tapStart
 */

/** @typedef {TouchDeps & { drag: TouchDrag }} TouchContext */

const TAP_MOVE_THRESHOLD = 10
const TAP_TIME_THRESHOLD = 400
const TOUCH_TOLERANCE = 24

/**
 * @param {TouchEvent} e
 * @param {TouchContext} ctx
 */
const handleTouchStart = (e, { map, targetEl, cssToOl, getState, drag }) => {
  const touch = e.touches[0]
  // A touch's target is an element
  const onTarget = isOnTouchTarget(/** @type {HTMLElement} */ (e.target))
  drag.tapStart = {
    x: touch.clientX,
    y: touch.clientY,
    time: Date.now(),
    onTarget
  }
  if (!onTarget) {
    return
  }
  const { selectedVertexIndex, vertices } = getState()
  const vertex = vertices[selectedVertexIndex]
  if (!vertex) {
    return
  }
  const tOl = map.getEventPixel({
    clientX: touch.clientX,
    clientY: touch.clientY
  })
  // The touch target is shown on the rendered vertex, so the map has a pixel for it
  const vertexPx = /** @type {ScreenPixel} */ (coordToPixel(map, vertex))
  const style = getComputedStyle(targetEl)
  const svgOlPx = cssToOl({
    x: Number.parseFloat(style.left),
    y: Number.parseFloat(style.top)
  })
  drag.dragStartCoord = [...vertex]
  drag.dragStartIndex = selectedVertexIndex
  drag.vertexTouchDelta = { x: tOl[0] - vertexPx.x, y: tOl[1] - vertexPx.y }
  drag.targetTouchDelta = { x: tOl[0] - svgOlPx.x, y: tOl[1] - svgOlPx.y }
  e.preventDefault()
}

/**
 * @param {TouchEvent} e
 * @param {TouchContext} ctx
 */
const handleTouchMove = (
  e,
  { map, targetEl, olToCSS, getState, setState, snap, drag, moveCoord }
) => {
  // A touch's target is an element
  if (
    !isOnTouchTarget(/** @type {HTMLElement} */ (e.target)) ||
    drag.dragStartIndex == null
  ) {
    return
  }
  e.preventDefault()
  // Both deltas are set with dragStartIndex
  const vertexTouchDelta = /** @type {ScreenPixel} */ (drag.vertexTouchDelta)
  const targetTouchDelta = /** @type {ScreenPixel} */ (drag.targetTouchDelta)
  const tOl = map.getEventPixel({
    clientX: e.touches[0].clientX,
    clientY: e.touches[0].clientY
  })
  const rawCoord = pixelToCoord(map, {
    x: tOl[0] - vertexTouchDelta.x,
    y: tOl[1] - vertexTouchDelta.y
  })
  // snap.apply() already shows/hides the indicator based on whether a candidate was found.
  const newCoord = snap ? snap.apply(rawCoord) : rawCoord
  const { olFeature, vertices } = getState()
  if (!olFeature) {
    return
  }
  moveCoord(olFeature, drag.dragStartIndex, newCoord)
  setState({
    vertices: vertices.map((c, i) => (i === drag.dragStartIndex ? newCoord : c))
  })
  // Tracks the raw touch point, not newCoord — the vertex is what jumps to the snap candidate.
  showTouchTarget(
    targetEl,
    olToCSS({ x: tOl[0] - targetTouchDelta.x, y: tOl[1] - targetTouchDelta.y })
  )
}

/**
 * @param {TouchEvent} e
 * @param {TouchContext} ctx
 */
const handleTap = (e, { map, getState, onTap, drag }) => {
  if (
    !drag.tapStart ||
    drag.tapStart.onTarget ||
    e.changedTouches.length === 0
  ) {
    return
  }
  const t = e.changedTouches[0]
  const dt = Date.now() - drag.tapStart.time
  if (
    Math.hypot(t.clientX - drag.tapStart.x, t.clientY - drag.tapStart.y) <
      TAP_MOVE_THRESHOLD &&
    dt < TAP_TIME_THRESHOLD
  ) {
    const tOl = map.getEventPixel({ clientX: t.clientX, clientY: t.clientY })
    const tapState = getState()
    onTap?.(
      findNearest(
        map,
        tapState.vertices,
        tapState.midpoints,
        { x: tOl[0], y: tOl[1] },
        TOUCH_TOLERANCE
      )
    )
    e.preventDefault()
  }
}

/**
 * @param {TouchEvent} e
 * @param {TouchContext} ctx
 */
const handleTouchEnd = (e, ctx) => {
  const { getState, onVertexMoved, drag, updateTargetPosition } = ctx
  if (drag.dragStartIndex == null) {
    handleTap(e, ctx)
    drag.tapStart = null
    return
  }
  drag.tapStart = null
  const { vertices } = getState()
  if (vertices[drag.dragStartIndex] && drag.dragStartCoord) {
    onVertexMoved({
      vertexIndex: drag.dragStartIndex,
      previousCoord: drag.dragStartCoord
    })
  }
  // Not hiding the indicator here — it should stay showing after the drag ends.
  drag.dragStartCoord = null
  drag.dragStartIndex = null
  drag.vertexTouchDelta = null
  drag.targetTouchDelta = null
  updateTargetPosition() // re-sync the target to the vertex's final position
  e.preventDefault()
}

/** @param {TouchDeps} deps */
const wireTouchEvents = (deps) => {
  const { container } = deps
  /** @type {TouchDrag} */
  const drag = {
    dragStartCoord: null,
    dragStartIndex: null,
    vertexTouchDelta: null,
    targetTouchDelta: null,
    tapStart: null
  }
  const ctx = { ...deps, drag }

  /** @param {TouchEvent} e */
  const onTouchstart = (e) => handleTouchStart(e, ctx)
  /** @param {TouchEvent} e */
  const onTouchmove = (e) => handleTouchMove(e, ctx)
  /** @param {TouchEvent} e */
  const onTouchend = (e) => handleTouchEnd(e, ctx)

  container.addEventListener('touchstart', onTouchstart, { passive: false })
  container.addEventListener('touchmove', onTouchmove, { passive: false })
  container.addEventListener('touchend', onTouchend, { passive: false })
  // touchcancel fires instead of touchend when the browser itself interrupts the gesture.
  container.addEventListener('touchcancel', onTouchend, { passive: false })

  return {
    isDragging: () => drag.dragStartIndex != null,
    destroy() {
      container.removeEventListener('touchstart', onTouchstart)
      container.removeEventListener('touchmove', onTouchmove)
      container.removeEventListener('touchend', onTouchend)
      container.removeEventListener('touchcancel', onTouchend)
    }
  }
}

/**
 * Touch vertex drag handler for edit mode.
 * Shows an SVG offset target below the finger so the vertex can be repositioned
 * without finger occlusion. Tap on a vertex or midpoint selects it via onTap.
 *
 * @param {TouchHandlerOptions} options - `moveCoord` is the coordinate writer, defaulting to
 *   moveVertex; point/editPointMode.js injects point/pointOps.js's movePoint instead, since a
 *   Point has no ring index to address.
 */
export const createTouchHandler = ({
  map,
  container,
  getState,
  setState,
  onVertexMoved,
  onTap,
  colors,
  snap,
  moveCoord = moveVertex
}) => {
  const targetEl = createTouchTarget(container)
  applyTouchTargetColors(targetEl, colors)

  // Converts between OL pixel space and CSS space, which differ when a CSS transform scales up ol-viewport.
  const cssTx = { scale: 1, ox: 0, oy: 0 }
  /** @param {ScreenPixel} p */
  const olToCSS = (p) => ({
    x: p.x * cssTx.scale + cssTx.ox,
    y: p.y * cssTx.scale + cssTx.oy
  })
  /** @param {ScreenPixel} p */
  const cssToOl = (p) => ({
    x: (p.x - cssTx.ox) / cssTx.scale,
    y: (p.y - cssTx.oy) / cssTx.scale
  })

  const syncCssTx = () => {
    // OL creates the viewport element in the Map constructor
    const vpEl = /** @type {HTMLElement} */ (map.getViewport())
    const vpRect = vpEl.getBoundingClientRect()
    const cRect = container.getBoundingClientRect()
    const vpScale = vpEl.offsetWidth > 0 ? vpRect.width / vpEl.offsetWidth : 1
    const cScale =
      container.offsetWidth > 0 ? cRect.width / container.offsetWidth : 1
    Object.assign(cssTx, {
      scale: vpScale / cScale,
      ox: (vpRect.left - cRect.left) / cScale,
      oy: (vpRect.top - cRect.top) / cScale
    })
  }

  const updateTargetPosition = () => {
    const { selectedVertexIndex, vertices, interfaceType } = getState()
    if (
      selectedVertexIndex < 0 ||
      !vertices[selectedVertexIndex] ||
      interfaceType !== 'touch'
    ) {
      hideTouchTarget(targetEl)
      return
    }
    const px = coordToPixel(map, vertices[selectedVertexIndex])
    if (!px) {
      hideTouchTarget(targetEl)
      return
    }
    showTouchTarget(targetEl, olToCSS(px))
  }

  const touchEvents = wireTouchEvents({
    container,
    map,
    targetEl,
    olToCSS,
    cssToOl,
    getState,
    setState,
    onVertexMoved,
    onTap,
    snap,
    moveCoord,
    updateTargetPosition
  })

  // Reposition on every render (skipped mid-drag, which handles position directly) to stay anchored during pinch-zoom and pan.
  const onPostrender = () => {
    const { selectedVertexIndex, interfaceType } = getState()
    if (
      selectedVertexIndex >= 0 &&
      !touchEvents.isDragging() &&
      interfaceType === 'touch'
    ) {
      updateTargetPosition()
    }
  }
  map.on('postrender', onPostrender)

  const onSizeChange = () => {
    syncCssTx()
    map.once('postrender', updateTargetPosition)
  }
  map.on('change:size', onSizeChange)
  syncCssTx()

  return {
    updateTargetPosition,
    /** @param {DrawColors} newColors */
    updateColors(newColors) {
      applyTouchTargetColors(targetEl, newColors)
    },
    hide() {
      hideTouchTarget(targetEl)
    },
    destroy() {
      map.un('change:size', onSizeChange)
      map.un('postrender', onPostrender)
      touchEvents.destroy()
      hideTouchTarget(targetEl)
    }
  }
}

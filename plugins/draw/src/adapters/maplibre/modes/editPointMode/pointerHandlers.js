import DirectSelect from '../../../../../../../node_modules/@mapbox/mapbox-gl-draw/src/modes/direct_select.js' // NOSONAR
import { isActiveFeature } from '../../../../../../../node_modules/@mapbox/mapbox-gl-draw/src/lib/common_selectors.js' // NOSONAR
import {
  getSnapInstance,
  isSnapEnabled,
  getSnapLngLat,
  triggerSnapAtPoint,
  clearSnapState,
  setAutoSnapSuspended
} from '../../utils/snapHelpers.js'
import { handleEditModeDrag } from '../../utils/editModeEvents.js'
import {
  validatePlacement,
  toPlacementBlocked
} from '../../../../validation/validateGeometry.js'
import { CUSTOM_DRAW_EVENTS } from '../../drawEvents.js'

/** @import { DrawMouseEvent } from '@mapbox/mapbox-gl-draw' */
/** @import { Coord, DrawMap, SnapInstance } from '../../types.js' */
/** @import { EditPointContext, EditPointState } from './types.js' */

const MODE = 'edit_point'

// A point has no ring/rubber-band to build a candidate from — just the coordinate about to
// be moved to. Mirrors drawPointMode.js's own canPlace, which mirrors validateGeometry.js's
// attemptPlacement — that helper hardcodes Polygon/LineString via MODE_BY_GEOMETRY, so a
// Point candidate is built and validated directly instead.
/**
 * @param {DrawMap} map
 * @param {Coord} coord - where the point would move to
 * @returns {boolean} false, after firing `draw.placementblocked`, when validation rejects it
 */
const canPlaceAt = (map, coord) => {
  const candidate = {
    type: 'Feature',
    geometry: { type: 'Point', coordinates: coord },
    properties: {}
  }
  const context = { mode: MODE, vertexIndex: 0 }
  const result = validatePlacement(candidate, context, {
    onGeometryPreview: map._drawPreviewValidator
  })
  if (!result.valid) {
    map.fire(
      CUSTOM_DRAW_EVENTS.PLACEMENT_BLOCKED,
      toPlacementBlocked(candidate, result, context)
    )
  }
  return result.valid
}

/**
 * Mouse/pointer interaction for the point-edit mode: drag (with snapping), click-elsewhere
 * to relocate, and mouse-up undo bookkeeping. Wraps the parent DirectSelect handlers — with
 * state.selectedCoordPaths built as [] (see editPointMode.js), DirectSelect's own onMouseDown
 * (== onTouchStart, left unoverridden here — only touchHandlers.js's touch stubs neutralise
 * the touch half) already routes a click on the point to onFeature/startDragging and its own
 * onDrag/dragFeature already moves it via a whole-feature delta — this only adds the
 * undo/snap/relocate behaviour stock DirectSelect has no concept of. Mixed into EditPointMode.
 */
export const pointerHandlers = {
  /**
   * @this {EditPointContext}
   * @param {EditPointState} state
   * @param {DrawMouseEvent} e
   */
  onFeature(state, e) {
    if (!state.dragMoving) {
      state._moveStartPosition = [...state.feature.coordinates]
      // Fixed lng/lat offset between the click and the anchor, captured once — onDrag adds it
      // to the pointer's current position on every move so a click away from the anchor keeps
      // its grab point for the whole drag.
      state._grabOffset = [
        state.feature.coordinates[0] - e.lngLat.lng,
        state.feature.coordinates[1] - e.lngLat.lat
      ]
      // Silence the snap library's own auto-query for the drag — see setAutoSnapSuspended.
      setAutoSnapSuspended(getSnapInstance(this.map), true)
    }
    DirectSelect.onFeature.call(this, state, e)
  },

  // Click-elsewhere relocates the point — the WCAG 2.5.7 single-pointer alternative to
  // dragging. Clicking the point itself is a no-op (unlike DirectSelect.clickActiveFeature,
  // which would clear the selection — the point stays selected for the whole edit session).
  /**
   * @this {EditPointContext}
   * @param {EditPointState} state
   * @param {DrawMouseEvent} e
   */
  onClick(state, e) {
    if (isActiveFeature(e)) {
      return
    }
    if (!canPlaceAt(this.map, [e.lngLat.lng, e.lngLat.lat])) {
      return
    }

    /** @type {Coord} */
    const previousPosition = [...state.feature.coordinates]
    const snap = getSnapInstance(this.map)
    let target = e.lngLat
    if (isSnapEnabled(state) && snap) {
      triggerSnapAtPoint(snap, this.map, e.point)
      target = getSnapLngLat(snap) || e.lngLat
    }
    this.movePoint(state, target)
    this.pushUndo({
      type: 'move_point',
      featureId: state.featureId,
      vertexIndex: 0,
      previousPosition
    })
  },

  /**
   * @this {EditPointContext}
   * @param {EditPointState} state
   * @param {DrawMouseEvent} [e]
   */
  onMouseUp(state, e) {
    const snap = getSnapInstance(this.map)
    clearSnapState(snap)
    setAutoSnapSuspended(snap, false)
    if (this._didPointMove(state)) {
      // _didPointMove returns true only when the start position is set
      this.pushUndo({
        type: 'move_point',
        featureId: state.featureId,
        vertexIndex: 0,
        previousPosition: /** @type {Coord} */ (state._moveStartPosition)
      })
    }
    state._moveStartPosition = null
    DirectSelect.onMouseUp.call(this, state, e)
  },

  // Did the point actually change position during this interaction? Reads the live
  // feature coordinate directly — a Point has no ring index to look up.
  /**
   * @param {EditPointState} state
   * @returns {boolean}
   */
  _didPointMove(state) {
    if (!state._moveStartPosition) {
      return false
    }
    const current = state.feature.coordinates
    return (
      current[0] !== state._moveStartPosition[0] ||
      current[1] !== state._moveStartPosition[1]
    )
  },

  // Without an active snap, selectedCoordPaths is [] for a point (see editPointMode.js), so
  // DirectSelect.onDrag routes the drag to dragFeature, its built-in whole-feature delta move,
  // which already handles a Point feature correctly.
  /**
   * @this {EditPointContext}
   * @param {EditPointState} state
   * @param {DrawMouseEvent} e
   */
  onDrag(state, e) {
    handleEditModeDrag(this, state, e, this._snapDrag)
  },

  // Moves the point to the snapped position
  /**
   * @this {EditPointContext}
   * @param {EditPointState} state
   * @param {DrawMouseEvent} e
   * @param {SnapInstance} snap
   */
  _snapDrag(state, e, snap) {
    if (!state.canDragMove) {
      return
    }

    state.dragMoving = true
    e.originalEvent.stopPropagation()

    // Candidate = pointer's current absolute position + the fixed grab offset — not an
    // incremental delta, which would compound onto an already-snapped position and leave the
    // pin stuck on the same target no matter how far the mouse then moves.
    const candidateLngLat = {
      // onFeature sets the grab offset when the drag starts
      lng:
        e.lngLat.lng + /** @type {[number, number]} */ (state._grabOffset)[0],
      lat: e.lngLat.lat + /** @type {[number, number]} */ (state._grabOffset)[1]
    }
    triggerSnapAtPoint(
      snap,
      this.map,
      this.map.project([candidateLngLat.lng, candidateLngLat.lat])
    )

    const finalLngLat = getSnapLngLat(snap) || candidateLngLat
    state.feature.updateCoordinate('', finalLngLat.lng, finalLngLat.lat)
    state.dragMoveLocation = e.lngLat
  },

  // Whole-feature deletion is deleteFeature()'s job, not this mode's — deleting a Point's
  // one coordinate isn't a "delete vertex" operation the way it is for a ring.
  onTrash() {}
}

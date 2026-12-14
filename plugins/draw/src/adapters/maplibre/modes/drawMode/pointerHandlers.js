import {
  getSnapInstance,
  isSnapEnabled,
  getSnapLngLat,
  triggerSnapAtPoint,
  triggerSnapAtCenter
} from '../../utils/snapHelpers.js'
import { CUSTOM_DRAW_EVENTS } from '../../drawEvents.js'

/** @import { DrawMouseEvent, DrawTouchEvent } from '@mapbox/mapbox-gl-draw' */
/** @import { InterfaceTypeChangeEvent } from '../../types.js' */
/** @import { DrawModeContext, DrawModeDeps, DrawModeState, MoveTrigger } from './types.js' */

/**
 * Pointer / touch handling for the shared draw mode: touch and mouse interface
 * switching, rubber-band movement (with snapping) and blur. Part of createDrawMode.
 *
 * @param {DrawModeDeps} deps
 */
export const createPointerHandlers = ({
  ParentMode,
  getFeature,
  getCoords
}) => ({
  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {DrawTouchEvent} event
   */
  onTouchStart(state, event) {
    this._setInterface(state, 'touch')
    this.onMove(state, event)
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {DrawTouchEvent} event
   */
  onTouchEnd(state, event) {
    this._setInterface(state, 'touch')
    this.onMove(state, event)
  },

  // The global interface type (e.g. switching to touch and panning via MapControls)
  // can change mid-session without any touch/pointer/key event ever landing on the
  // map container, so this can't rely on onTouchStart/onPointerdown alone — refresh
  // the rubber band immediately rather than waiting for the next incidental 'move'.
  // Also fires once on every mode entry (DrawInit.jsx syncs setInterfaceType whenever
  // draw_polygon/draw_line starts), so this must only show the crosshair for
  // touch/keyboard — same as onSetup/onMove — not unconditionally like touch's own
  // onTouchStart/onTouchEnd, or a mouse-driven session would flash it on every entry.
  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {InterfaceTypeChangeEvent} event
   */
  onInterfaceTypeChange(state, event) {
    this._setInterface(
      state,
      event.interfaceType,
      ['touch', 'keyboard'].includes(event.interfaceType)
    )
    this.onMove(state)
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {FocusEvent} event
   */
  onBlur(state, event) {
    if (event.target !== state.container) {
      this._hideCrossHair(state)
    }
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {DrawMouseEvent} event
   */
  onMouseMove(state, event) {
    if (isSnapEnabled(state)) {
      const snap = getSnapInstance(this.map)
      triggerSnapAtPoint(snap, this.map, event.point)

      const snappedLngLat = getSnapLngLat(snap)
      if (snappedLngLat) {
        event = { ...event, lngLat: snappedLngLat }
      }
    }

    ParentMode.onMouseMove.call(this, state, event)

    // Fired after the parent updates the rubber band so the payload (and the live
    // invalid-stroke check driven by it) reflects the current cursor position.
    this.map.fire(
      CUSTOM_DRAW_EVENTS.GEOMETRY_CHANGE,
      state.polygon || state.line
    )
  },

  // The crosshair/rubber-band candidate normally only tracks the map centre for
  // touch/keyboard interfaceType, since a real mouse cursor already drives it via
  // onMouseMove. But Voice Control's simulated clicks report pointerType 'mouse' (so
  // interfaceType never leaves 'mouse') and produce no mousemove at all — panning via
  // MapControls while interfaceType is 'mouse' would otherwise leave the candidate
  // stale. `map.on('move', ...)` fires this with the real MapLibre move event, whose
  // `originalEvent` is only set for a live mouse/touch/wheel interaction (dragPan,
  // scrollZoom, ...) — absent for a programmatic move like MapControls' panBy, which
  // is exactly the case that needs this fallback.
  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {MoveTrigger} [event]
   */
  onMove(state, event) {
    const isProgrammaticMapMove = event?.type === 'move' && !event.originalEvent
    if (
      ['touch', 'keyboard'].includes(state.interfaceType) ||
      isProgrammaticMapMove
    ) {
      if (isSnapEnabled(state)) {
        triggerSnapAtCenter(getSnapInstance(this.map), this.map)
      }

      const snap = getSnapInstance(this.map)
      const snappedLngLat = isSnapEnabled(state) && getSnapLngLat(snap)

      if (snappedLngLat) {
        const point = this.map.project([snappedLngLat.lng, snappedLngLat.lat])
        ParentMode.onMouseMove.call(this, state, {
          lngLat: snappedLngLat,
          point,
          originalEvent: new MouseEvent('mousemove', {
            clientX: point.x,
            clientY: point.y,
            bubbles: true,
            cancelable: true
          })
        })
        this._ctx.store.render()
        // Parity with _simulateMouse: report the rubber-band move so the live
        // invalid-stroke check sees snapped touch/keyboard moves too.
        this.map.fire(
          CUSTOM_DRAW_EVENTS.GEOMETRY_CHANGE,
          state.polygon || state.line
        )
      } else {
        this._simulateMouse('mousemove', ParentMode.onMouseMove, state)
      }
    }
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {PointerEvent} event
   */
  onPointerdown(state, event) {
    if (event.pointerType !== 'touch') {
      this._setInterface(state, 'mouse', false)
    }
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   * @param {PointerEvent} event
   */
  onPointermove(state, event) {
    if (event.pointerType !== 'touch') {
      this._hideCrossHair(state)
    }
  },

  /**
   * @this {DrawModeContext}
   * @param {DrawModeState} state
   */
  onPointerup(state) {
    this.dispatchVertexChange(getCoords(getFeature(state)))
  }
})

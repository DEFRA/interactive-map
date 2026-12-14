/**
 * JSDoc types for the edit_point mode (editPointMode.js and the mixins in this folder). This
 * module holds types only.
 *
 * The mode is one object built by spreading DirectSelect and the mixins together, and each of
 * its functions runs with the mode context as `this`. EditPointContext lists that context
 * explicitly (rather than deriving it with `typeof`, which would be circular).
 */

/** @import { LngLat } from 'maplibre-gl' */
/**
 * @import {
 *   DirectSelectState, DrawFeature, DrawModeInterface, DrawMouseEvent, DrawPosition, DrawTouchEvent
 * } from '@mapbox/mapbox-gl-draw'
 */
/**
 * @import {
 *   Coord, DrawMap, EditModeHandlers, EditSessionFields, InterfaceTypeChangeEvent, LngLatPair, NudgeEvent,
 *   PointUndoOp, ScaleChangeEvent, ScreenPoint, SetGeometryEvent, SnapInstance, SnapMovementState
 * } from '../../types.js'
 */

/**
 * The options edit_point is entered with, from the adapter's `changeMode('edit_point', ...)`.
 *
 * @typedef {Object} EditPointOptions
 * @property {string} featureId
 * @property {HTMLElement} container - the map viewport
 * @property {EditSessionFields['interfaceType']} interfaceType
 * @property {string} [undoButtonId]
 * @property {boolean} [isPanEnabled]
 * @property {() => boolean} [getSnapEnabled]
 * @property {number} [scale]
 */

/**
 * The fields edit_point adds to DirectSelect's state.
 *
 * @typedef {Object} EditPointFields
 * @property {DrawFeature<DrawPosition>} feature - the edited Point
 * @property {SVGElement} touchPointTarget - the touch drag handle (utils/touchTarget.js)
 * @property {[number, number]} [_grabOffset] - the lng/lat offset from the pointer to the point
 *   during a mouse drag (see pointerHandlers.js's onFeature)
 */

/** @typedef {Omit<DirectSelectState, 'feature'> & EditSessionFields & EditPointFields} EditPointState */

/**
 * The functions of edit_point that are called through `this`.
 *
 * @typedef {Object} EditPointMethods
 * @property {EditModeHandlers} handlers - the listeners bound by setupEventListeners
 * @property {(state: EditPointState) => void} setupEventListeners
 * @property {(state: EditPointState, event: ScaleChangeEvent) => void} onScaleChange
 * @property {(state: EditPointState, event: InterfaceTypeChangeEvent) => void} onInterfaceTypeChange
 * @property {(state: EditPointState) => void} onMove
 * @property {(state: EditPointState, event: NudgeEvent) => void} onNudgePoint
 * @property {(state: EditPointState, event: SetGeometryEvent) => void} onSetGeometry
 * @property {(state: EditPointState, event: MouseEvent) => void} onButtonClick
 *
 * @property {(coord: Coord, e?: KeyboardEvent) => LngLat} getOffset
 * @property {(coord: Coord, dx: number, dy: number, isLargeStep: boolean) => LngLat} getOffsetByDelta
 * @property {(state: SnapMovementState, dx: number, dy: number, currentCoord: Coord,
 *   getCandidate: () => LngLat) => LngLat | LngLatPair} resolveSnapTarget
 * @property {(state: EditPointState) => Coord | undefined} getPointCoord
 * @property {(state: EditPointState, e?: KeyboardEvent) => LngLat} getNewCoord
 * @property {(state: EditPointState, coord: LngLat | LngLatPair) => void} movePoint
 * @property {(state: EditPointState, dx: number, dy: number, isLargeStep: boolean) => void} nudgePointByDelta
 *
 * @property {(state: EditPointState) => void} handleUndo
 * @property {(state: EditPointState, op: PointUndoOp) => void} undoMovePoint
 * @property {(state: EditPointState, featureId: string, position: Coord) => void} setPointPosition
 * @property {(state: EditPointState) => void} fireGeometryChange
 * @property {(vertexIndex: number | undefined, featureId: string) => void} emitGeometryValidation
 * @property {(operation: PointUndoOp) => void} pushUndo
 *
 * @property {(state: EditPointState, event: KeyboardEvent) => void} onKeydown
 * @property {(state: EditPointState, event: KeyboardEvent) => void} onKeyup
 * @property {(state: EditPointState, event: KeyboardEvent) => void} handleArrowKey
 * @property {(state: EditPointState, event: KeyboardEvent) => void} movePointByKey
 * @property {(state: EditPointState, event: KeyboardEvent, currentCoord: Coord) => LngLat | LngLatPair}
 *   _keyboardMoveTarget
 * @property {(state: EditPointState, e: KeyboardEvent) => void} handleUndoShortcut
 *
 * @property {(state: EditPointState) => boolean} _didPointMove
 * @property {(state: EditPointState, e: DrawMouseEvent, snap: SnapInstance) => void} _snapDrag
 *
 * @property {(state: EditPointState) => void} addTouchPointTarget
 * @property {(state: EditPointState, point: ScreenPoint | null) => void} updateTouchPointTarget
 * @property {(state: EditPointState) => void} hideTouchPointIndicator
 * @property {(state: EditPointState, e: PointerEvent) => void} onPointerevent
 * @property {(state: EditPointState) => void} onTouchend
 * @property {(state: EditPointState, e: TouchEvent) => void} onTouchstart
 * @property {(state: EditPointState, e: TouchEvent) => void} onTouchmove
 * @property {(state: EditPointState, e: DrawMouseEvent | DrawTouchEvent) => void} onFeature
 */

/**
 * The `this` of every edit_point function.
 *
 * @typedef {DrawModeInterface & EditPointMethods & { map: DrawMap }} EditPointContext
 */

export {}

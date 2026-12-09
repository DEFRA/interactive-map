/**
 * JSDoc types for the edit_vertex mode (editVertexMode.js and the mixins in this folder). This
 * module holds types only.
 *
 * The mode is one object built by spreading DirectSelect and the mixins together, and each of
 * its functions runs with the mode context as `this`. EditVertexContext lists that context
 * explicitly (rather than deriving it with `typeof`, which would be circular).
 */

/** @import { LngLat } from 'maplibre-gl' */
/**
 * @import {
 *   DirectSelectState, DrawGeoJSONFeature, DrawModeInterface, DrawMouseEvent
 * } from '@mapbox/mapbox-gl-draw'
 */
/**
 * @import {
 *   ArrowKey, Coord, DeleteVertexOp, DrawMap, DrawSelectionChangeEvent, EditGeometry, EditModeHandlers,
 *   EditSessionFields, InsertVertexOp, InterfaceTypeChangeEvent, LngLatPair, MoveVertexOp, NudgeEvent,
 *   ScaleChangeEvent, ScreenPoint,
 *   SetGeometryEvent, SnapInstance, SnapMovementState, VertexIndexEvent, VertexUndoOp
 * } from '../../types.js'
 */

/** @typedef {'vertex' | 'midpoint'} VertexType - what the selected index points at */

/**
 * The options edit_vertex is entered with: from the adapter's `changeMode('edit_vertex', ...)`,
 * or the mode's own state plus updates when it re-enters itself (see the mode's changeMode).
 *
 * @typedef {Object} EditVertexOptions
 * @property {string} featureId
 * @property {HTMLElement} container - the map viewport
 * @property {EditSessionFields['interfaceType']} interfaceType
 * @property {string} [deleteVertexButtonId]
 * @property {string} [undoButtonId]
 * @property {boolean} [isPanEnabled]
 * @property {() => boolean} [getSnapEnabled]
 * @property {number} [selectedVertexIndex] - a flat index: vertices first, then midpoints
 * @property {VertexType | null} [selectedVertexType]
 * @property {string | null} [coordPath] - mapbox-gl-draw's coord_path of the selected vertex
 * @property {number} [scale]
 */

/** @typedef {Partial<EditVertexOptions>} EditVertexUpdates - the changes the mode re-enters itself with */

/**
 * The fields edit_vertex adds to DirectSelect's state.
 *
 * @typedef {Object} EditVertexFields
 * @property {string} [deleteVertexButtonId]
 * @property {number} selectedVertexIndex - a flat index: vertices first, then midpoints; -1 for none
 * @property {VertexType | null} [selectedVertexType]
 * @property {string | null} [coordPath]
 * @property {string} [featureType]
 * @property {Coord[]} vertices - every vertex of the feature, flattened
 * @property {Coord[]} midpoints - the midpoint of every segment, flattened
 * @property {SVGElement} touchVertexTarget - the touch drag handle (utils/touchTarget.js)
 * @property {boolean} [_ignorePointermoveDeselect] - true for a moment after setup (see onSetup)
 * @property {number | null} [_keyboardMoveStartIndex] - the vertex a held arrow key is moving
 * @property {number | null} [_moveStartIndex] - the vertex a drag is moving
 * @property {number | null} [_insertedVertexIndex] - the vertex a midpoint drag inserted
 * @property {boolean} [_isInsertingVertex] - true while a midpoint drag inserts a vertex
 * @property {boolean} [enableSnap] - moveVertex snaps unless this is false
 */

/** @typedef {DirectSelectState & EditSessionFields & EditVertexFields} EditVertexState */

/**
 * The functions of edit_vertex that are called through `this`.
 *
 * @typedef {Object} EditVertexMethods
 * @property {EditVertexHandlers} handlers - the listeners bound by setupEventListeners
 * @property {(state: EditVertexState) => void} setupEventListeners
 * @property {(state: EditVertexState, options: EditVertexOptions) => void} applyVertexSelection
 * @property {(state: EditVertexState, event: DrawSelectionChangeEvent) => void} onSelectionChange
 * @property {(state: EditVertexState, event: ScaleChangeEvent) => void} onScaleChange
 * @property {(state: EditVertexState, event: InterfaceTypeChangeEvent) => void} onInterfaceTypeChange
 * @property {(state: EditVertexState) => void} onUpdate
 * @property {(state: EditVertexState) => void} onMove
 * @property {(state: EditVertexState, event: NudgeEvent) => void} onNudgeVertex
 * @property {(state: EditVertexState, event: VertexIndexEvent) => void} onSelectVertex
 * @property {(state: EditVertexState, event: VertexIndexEvent) => void} onInsertVertexAtMidpoint
 * @property {(state: EditVertexState, event: SetGeometryEvent) => void} onSetGeometry
 * @property {(state: EditVertexState, event: MouseEvent) => void} onButtonClick
 * @property {(state: EditVertexState) => void} clickNoTarget
 * @property {(state: EditVertexState, updates?: EditVertexUpdates) => void} changeMode
 *
 * @property {(coords: Coord[], targetCoord: Coord, currentIdx: number) => number} findVertexIndex
 * @property {(state: EditVertexState, idx: number) => string} getCoordPath
 * @property {(state: EditVertexState) => void} syncVertices
 * @property {(featureId: string) => Coord[]} getVertices
 * @property {(featureId: string) => Coord[]} getMidpoints
 * @property {(state: EditVertexState, direction?: ArrowKey) => [number, VertexType | null]} getVertexOrMidpoint
 * @property {(state: EditVertexState, coordPath: string) => number} getVertexIndexFromMidpoint
 *
 * @property {(coord: Coord, e?: KeyboardEvent) => LngLat} getOffset
 * @property {(coord: Coord, dx: number, dy: number, isLargeStep: boolean) => LngLat} getOffsetByDelta
 * @property {(state: SnapMovementState, dx: number, dy: number, currentCoord: Coord,
 *   getCandidate: () => LngLat) => LngLat | LngLatPair} resolveSnapTarget
 * @property {(coordinates: Coord) => void} updateMidpoint
 * @property {(state: EditVertexState, direction?: ArrowKey) => void} updateVertex
 * @property {(state: EditVertexState, e?: KeyboardEvent) => LngLat} getNewCoord
 * @property {(state: EditVertexState, dx: number, dy: number, isLargeStep: boolean) => void} nudgeVertexByDelta
 * @property {(state: EditVertexState, e?: KeyboardEvent) => void} insertVertex
 * @property {(state: EditVertexState, coord: LngLat | LngLatPair, options?: { checkSnap?: boolean }) => void}
 *   moveVertex
 * @property {(state: EditVertexState) => void} deleteVertex
 * @property {() => void} fireUpdate - DirectSelect's: fires `draw.update` for the selected features
 *
 * @property {(state: EditVertexState) => void} handleUndo
 * @property {(state: EditVertexState, op: MoveVertexOp) => void} undoMoveVertex
 * @property {(state: EditVertexState, op: InsertVertexOp) => void} undoInsertVertex
 * @property {(state: EditVertexState, op: DeleteVertexOp) => void} undoDeleteVertex
 * @property {(state: EditVertexState, featureId: string, geometry: EditGeometry) => void} replaceGeometry
 * @property {(state: EditVertexState, geojson: DrawGeoJSONFeature, featureId: string) => void}
 *   _applyUndoAndSync
 * @property {(state: EditVertexState) => void} fireGeometryChange
 * @property {(vertexIndex: number | undefined, featureId: string) => void} emitGeometryValidation
 * @property {(operation: VertexUndoOp) => void} pushUndo
 *
 * @property {(state: EditVertexState, event: KeyboardEvent) => void} onKeydown
 * @property {(state: EditVertexState, event: KeyboardEvent) => void} onKeyup
 * @property {(state: EditVertexState, event: KeyboardEvent) => void} handleSpace
 * @property {(state: EditVertexState, event: KeyboardEvent) => void} handleArrowKey
 * @property {(state: EditVertexState) => void} startKeyboardSelection
 * @property {(state: EditVertexState, event: KeyboardEvent) => void} moveVertexByKey
 * @property {(state: EditVertexState, event: KeyboardEvent, currentCoord: Coord) => LngLat | LngLatPair}
 *   _keyboardMoveTarget
 * @property {(state: EditVertexState, e: KeyboardEvent) => void} handleUndoShortcut
 *
 * @property {(state: EditVertexState) => boolean} _didVertexMove
 * @property {(state: EditVertexState) => void} _recordInsertionUndo
 * @property {(state: EditVertexState) => void} _recordMoveUndo
 * @property {(state: EditVertexState, e: DrawMouseEvent, snap: SnapInstance) => void} _snapDrag
 *
 * @property {(state: EditVertexState) => void} addTouchVertexTarget
 * @property {(state: EditVertexState, point: ScreenPoint | null) => void} updateTouchVertexTarget
 * @property {(state: EditVertexState) => void} hideTouchVertexIndicator
 * @property {(state: EditVertexState, e: PointerEvent) => void} onPointerevent
 * @property {(state: EditVertexState) => void} onTouchend
 * @property {(state: EditVertexState, e: TouchEvent) => void} onTouchstart
 * @property {(state: EditVertexState, e: TouchEvent) => void} onTouchmove
 */

/**
 * edit_vertex's listeners: the shared set plus its own, which it always passes to
 * buildEditModeHandlers.
 *
 * @typedef {Required<EditModeHandlers>} EditVertexHandlers
 */

/**
 * The `this` of every edit_vertex function. The mode's own changeMode (state first) is listed
 * after mapbox-gl-draw's (mode name first); a call resolves to whichever matches.
 *
 * @typedef {DrawModeInterface & EditVertexMethods & { map: DrawMap }} EditVertexContext
 */

export {}

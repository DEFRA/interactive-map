/**
 * JSDoc types for the draw modes: draw_polygon and draw_line (createDrawMode.js and the
 * factories in this folder) and draw_point (drawPointMode.js), which reuses lifecycle.js.
 * This module holds types only.
 *
 * Each mode is one object built by spreading a mapbox-gl-draw parent mode and the factories'
 * results together, and each of its functions runs with the mode context as `this`. The
 * contexts below list those members explicitly (rather than deriving them with `typeof`,
 * which would be circular).
 */

/**
 * @import {
 *   DrawDisplayFeature, DrawFeature, DrawGeoJSONFeature, DrawModeInterface, DrawModeOptions, DrawMouseEvent,
 *   DrawPointState, DrawTouchEvent
 * } from '@mapbox/mapbox-gl-draw'
 */
/**
 * @import {
 *   Coord, CrossHair, DrawGeometryType, DrawMap, InterfaceType, InterfaceTypeChangeEvent, LngLatPair
 * } from '../../types.js'
 */

/**
 * The options a draw mode is entered with: from the plugin's API (api/createNewShape.js and
 * api/newPoint.js, through the adapter's changeMode), or from undoHandlers.js's
 * _restartLineStringDraw.
 *
 * @typedef {Object} DrawEntryOptions
 * @property {string} featureId - the id the drawn feature is given once created
 * @property {HTMLElement} container - the map viewport
 * @property {InterfaceType} interfaceType
 * @property {() => InterfaceType} [getInterfaceType] - read instead of interfaceType when given
 * @property {CrossHair} [crossHair]
 * @property {string} [vertexMarkerId] - the marker shown instead of the crosshair when there is none
 * @property {string} [addVertexButtonId]
 * @property {() => boolean} [getSnapEnabled]
 * @property {Record<string, unknown>} properties - the drawn feature's properties
 * @property {(featureId: string, properties: Record<string, unknown>) => void} [resolvePointSymbol] -
 *   draw_point only; added by MaplibreDrawAdapter.changeMode
 */

/**
 * The fields every draw mode adds to its parent's state (see lifecycle.js's onSetup).
 *
 * @typedef {Object} DrawSessionExtras
 * @property {HTMLElement | null} vertexMarker - the element with id vertexMarkerId, if any
 * @property {boolean} [isActive] - set by an Enter keydown, so its keyup can place a vertex
 */

/** @typedef {DrawEntryOptions & DrawSessionExtras} DrawSessionFields */

/** @typedef {{ polygon?: DrawFeature, line?: DrawFeature, point?: DrawFeature }} ParentDrawState */

/**
 * The state of draw_polygon and draw_line: the parent mode's state (mapbox-gl-draw's
 * DrawPolygonState or DrawLineStringState) and this plugin's fields. Only the property named
 * by the mode's featureProp holds a feature.
 *
 * @typedef {Object} DrawShapeFields
 * @property {DrawFeature} [polygon] - draw_polygon's feature
 * @property {DrawFeature} [line] - draw_line's feature
 * @property {number} currentVertexPosition - the parent's index of the next vertex
 * @property {string} [direction] - draw_line's parent's: the end of the line new vertices are added to
 */

/** @typedef {DrawShapeFields & DrawSessionFields} DrawModeState */

/** @typedef {DrawPointState & DrawSessionFields} DrawPointModeState */

/** @typedef {{ features: DrawGeoJSONFeature[] }} DrawCreateEvent - `draw.create` */

/**
 * The event that prompted onMove: a MapLibre `move` event, a key event or a touch event, or none.
 *
 * @typedef {{ type?: string, originalEvent?: unknown }} MoveTrigger
 */

/**
 * A listener bound to the mode's state by lifecycle.js. It receives the event it is
 * registered for.
 *
 * @typedef {(event: never) => void} DrawModeListener
 */

/**
 * Something lifecycle.js adds a listener to: a DOM target or the map. The `undefined`
 * properties let a check of `addEventListener` tell the two apart.
 *
 * @typedef {(EventTarget & { on?: undefined, off?: undefined })
 *   | (DrawMap & { addEventListener?: undefined, removeEventListener?: undefined })} ListenerTarget
 */

/** @typedef {[ListenerTarget, string, DrawModeListener, AddEventListenerOptions?]} ListenerEntry */

/**
 * @typedef {'keydownHandler' | 'keyupHandler' | 'blurHandler' | 'createHandler' | 'moveHandler'
 *   | 'pointerdownHandler' | 'pointermoveHandler' | 'pointerupHandler' | 'vertexButtonClickHandler'
 *   | 'undoHandler' | 'interfaceTypeChangeHandler'} DrawModeListenerName
 */

/**
 * The parent mode, as lifecycle.js uses it. `S` is the full mode state.
 *
 * @template S
 * @typedef {Object} LifecycleParentMode
 * @property {(this: DrawModeInterface, options: DrawModeOptions) => ParentDrawState} onSetup
 * @property {(this: DrawModeInterface, state: S) => void} onStop
 */

/**
 * The members of the mode context that lifecycle.js uses. `S` is the full mode state.
 *
 * @template S
 * @typedef {Object} LifecycleMembers
 * @property {ListenerEntry[]} _listeners - the listeners added by onSetup and removed by onStop
 * @property {(state: S) => void} _showCrossHair
 * @property {(state: S) => void} _hideCrossHair
 * @property {(state: S) => void} [_placeAtCrossHair]
 * @property {(state: S, event: KeyboardEvent) => void} onKeydown
 * @property {(state: S, event: KeyboardEvent) => void} onKeyup
 * @property {(state: S, event: FocusEvent) => void} onBlur
 * @property {(state: S, event: DrawCreateEvent) => void} onCreate
 * @property {(state: S, event?: MoveTrigger) => void} onMove
 * @property {(state: S, event: PointerEvent) => void} onPointerdown
 * @property {(state: S, event: PointerEvent) => void} onPointermove
 * @property {(state: S) => void} onPointerup
 * @property {(state: S, event: MouseEvent) => void} onVertexButtonClick
 * @property {(state: S) => void} onUndo
 * @property {(state: S, event: InterfaceTypeChangeEvent) => void} onInterfaceTypeChange
 * @property {DrawModeListener} keydownHandler
 * @property {DrawModeListener} keyupHandler
 * @property {DrawModeListener} blurHandler
 * @property {DrawModeListener} createHandler
 * @property {DrawModeListener} moveHandler
 * @property {DrawModeListener} pointerdownHandler
 * @property {DrawModeListener} pointermoveHandler
 * @property {DrawModeListener} pointerupHandler
 * @property {DrawModeListener} vertexButtonClickHandler
 * @property {DrawModeListener} undoHandler
 * @property {DrawModeListener} interfaceTypeChangeHandler
 */

/**
 * The `this` of lifecycle.js's functions.
 *
 * @template S
 * @typedef {DrawModeInterface & LifecycleMembers<S> & { map: DrawMap }} LifecycleContext
 */

/**
 * @template S
 * @typedef {Object} LifecycleDeps
 * @property {LifecycleParentMode<S>} ParentMode
 * @property {'polygon' | 'line' | 'point'} featureProp - the state property holding the feature
 * @property {boolean} excludeFeatureIdFromSetup - see createDrawMode.js
 */

/**
 * The parent of draw_polygon or draw_line (mapbox-gl-draw's draw_polygon or draw_line_string),
 * called with this mode's state.
 *
 * @typedef {LifecycleParentMode<DrawModeState> & ParentDrawModeHandlers} ParentDrawMode
 */

/**
 * @typedef {(this: DrawModeInterface, state: DrawModeState, e: DrawMouseEvent) => void} ParentMouseHandler
 */

/**
 * @typedef {Object} ParentDrawModeHandlers
 * @property {ParentMouseHandler} onClick
 * @property {ParentMouseHandler} onMouseMove
 * @property {(this: DrawModeInterface, state: DrawModeState, e: KeyboardEvent) => void} onKeyUp
 * @property {(this: DrawModeInterface, state: DrawModeState, geojson: DrawDisplayFeature,
 *   display: (geojson: DrawDisplayFeature) => void) => void} toDisplayFeatures
 */

/**
 * The configuration createDrawMode is given by drawPolygonMode.js and drawLineMode.js.
 *
 * @typedef {Object} DrawModeConfig
 * @property {'polygon' | 'line'} featureProp - the state property holding the feature
 * @property {DrawGeometryType} geometryType
 * @property {(feature: DrawFeature) => Coord[]} getCoords - the drawn vertices, then the rubber band
 * @property {(feature: DrawFeature) => boolean} validateClick - false when a click must not add a vertex
 * @property {(geojson: DrawDisplayFeature) => Coord[]} getPlacedCoords - the placed vertices of the
 *   displayed feature
 * @property {boolean} [excludeFeatureIdFromSetup]
 * @property {boolean} [finishOnInvalidClick]
 */

/**
 * The values createDrawMode passes to each factory.
 *
 * @typedef {Object} DrawModeDeps
 * @property {ParentDrawMode} ParentMode
 * @property {'polygon' | 'line'} featureProp
 * @property {DrawGeometryType} geometryType
 * @property {(feature: DrawFeature) => Coord[]} getCoords
 * @property {(feature: DrawFeature) => boolean} validateClick
 * @property {(geojson: DrawDisplayFeature) => Coord[]} getPlacedCoords
 * @property {boolean} excludeFeatureIdFromSetup
 * @property {boolean} finishOnInvalidClick
 * @property {(state: DrawModeState) => DrawFeature} getFeature
 * @property {number} RUBBER_BAND_OFFSET
 * @property {Set<string>} INTERFACE_KEYS
 */

/**
 * The functions of draw_polygon and draw_line that are called through `this`, beyond
 * LifecycleMembers.
 *
 * @typedef {Object} DrawModeMethods
 * @property {(e: DrawMouseEvent) => boolean} _isIgnorableClick
 * @property {(state: DrawModeState, point: Coord) => boolean} _canPlaceVertex
 * @property {(coords: Coord[]) => void} dispatchVertexChange
 * @property {(state: DrawModeState) => void} emitDrawValidation
 * @property {(state: DrawModeState) => void} doClick
 * @property {(state: DrawModeState) => void} _placeAtCrossHair
 * @property {(state: DrawModeState) => void} pushDrawUndo
 * @property {(state: DrawModeState, e: KeyboardEvent) => void} _handleUndoKeydown
 * @property {(state: DrawModeState) => boolean} undoVertex
 * @property {(state: DrawModeState, feature: DrawFeature, coords: Coord[]) => void} _removeLastVertex
 * @property {(state: DrawModeState, coords: Coord[]) => void} _updateRubberBand
 * @property {(state: DrawModeState, feature: DrawFeature) => boolean} _reinitializeFeature
 * @property {(state: DrawModeState, featureId: string) => boolean} _restartLineStringDraw
 * @property {() => void} _dispatchNoVertices
 * @property {(type: string, fn: ParentMouseHandler, state: DrawModeState) => void} _simulateMouse
 * @property {(state: DrawModeState, type: InterfaceType, show?: boolean) => void} _setInterface
 */

/**
 * The `this` of every draw_polygon and draw_line function.
 *
 * @typedef {LifecycleContext<DrawModeState> & DrawModeMethods} DrawModeContext
 */

/**
 * The functions of draw_point that are called through `this`, beyond LifecycleMembers.
 *
 * @typedef {Object} DrawPointMethods
 * @property {(state: DrawPointModeState, type: InterfaceType, show?: boolean) => void} _setInterface
 * @property {(state: DrawPointModeState, event: DrawMouseEvent | DrawTouchEvent) => void} onClick
 * @property {(state: DrawPointModeState) => void} _placeAtCrossHair
 * @property {(state: DrawPointModeState, lngLat: LngLatPair) => void} _commit
 */

/**
 * The `this` of every draw_point function.
 *
 * @typedef {LifecycleContext<DrawPointModeState> & DrawPointMethods} DrawPointContext
 */

export {}

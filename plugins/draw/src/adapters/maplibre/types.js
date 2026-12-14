/**
 * JSDoc types shared across the MapLibre draw adapter. This module holds types only.
 *
 * Types for things the adapter receives from the rest of the draw plugin (the colours from
 * utils/resolveColors.js, the undo stack, the change-mode options built by the api entry points)
 * and for the mapbox-gl-snap instance (whose own declarations name mapbox-gl types that are not
 * installed) are described here structurally, from what the adapter reads.
 */

/** @import { Map as MaplibreMap, LngLat } from 'maplibre-gl' */
/**
 * @import {
 *   FeatureCollection, LineString, MultiLineString, MultiPoint, MultiPolygon, Polygon, Position
 * } from 'geojson'
 */
/** @import { Point as GeoJSONPoint, Feature as GeoJSONFeature } from 'geojson' */
/** @import MapboxDraw from '@mapbox/mapbox-gl-draw' */
/** @import { CoordinateConverter } from '../../../../../providers/maplibre/src/utils/coordinates.js' */
/**
 * @import {
 *   DrawContext, DrawCoordinates, DrawFeature, DrawGeoJSONFeature, DrawPosition
 * } from '@mapbox/mapbox-gl-draw'
 */
/**
 * @import {
 *   EventBus, MapStyleConfig, SizedSymbolDef, SymbolRegistry, SymbolStyle
 * } from '../../../../../src/types.js'
 */
/** @import { GeometryChangeEvent } from '../../adapterEvents.js' */

/** @typedef {DrawPosition} Coord - a `[lng, lat]` pair */

/** @typedef {{ lng: number, lat: number }} LngLatPair - a position as an object */

/** @typedef {{ x: number, y: number }} ScreenPoint - a screen pixel as an object */

/** @typedef {'mouse' | 'touch' | 'keyboard'} InterfaceType */

/** @typedef {'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'} ArrowKey */

/** @typedef {Parameters<MaplibreMap['setPaintProperty']>[1]} PaintPropertyName - a MapLibre paint property */

/** @typedef {'Polygon' | 'LineString'} DrawGeometryType - the geometry types draw_polygon/draw_line draw */

/**
 * Anything with a geometry type and GeoJSON-shaped coordinates: a GeoJSON geometry, or a
 * feature in mapbox-gl-draw's store. The vertex helpers in modes/editVertexMode/geometryHelpers.js
 * read it.
 *
 * @typedef {{
 *   type: string,
 *   coordinates?: Position | Position[] | Position[][] | Position[][][]
 * }} CoordinateHolder
 */

/**
 * One ring (Polygon) or part (Multi*) of a geometry, as a run of the flat vertex list.
 *
 * @typedef {Object} RingSegment
 * @property {number} start - index of the ring's first vertex in the flat coordinate list
 * @property {number} length - number of coordinates in the ring
 * @property {number[]} path - indices that reach the ring in the GeoJSON coordinates
 * @property {boolean} closed - true for Polygon rings
 */

/**
 * The resolved draw colours (the output of utils/resolveColors.js).
 *
 * @typedef {Object} DrawColors
 * @property {string} editStroke
 * @property {string} editFill
 * @property {string} editVertex
 * @property {string} editMidpoint
 * @property {string} editActive
 * @property {string} editHalo
 * @property {string} invalidStroke
 * @property {string} splitValid
 * @property {string} splitInvalid
 * @property {string} shapeStroke
 * @property {number} strokeWidth
 * @property {string} shapeFill
 * @property {string} snapVertex
 * @property {string} snapEdge
 * @property {string | null} mapStyleId
 */

/** @typedef {MapStyleConfig} MapStyle */

/**
 * The draw plugin's configuration, as far as the MapLibre adapter reads it. Colour overrides
 * are passed through to utils/resolveColors.js.
 *
 * @typedef {Object} DrawPluginConfig
 * @property {string[]} [snapLayers]
 * @property {number} [snapRadius]
 */

/**
 * The user's synchronous `onGeometryPreview` callback.
 *
 * @typedef {(event: GeometryChangeEvent) => boolean | { valid: boolean, reason?: string } | undefined}
 *   PreviewValidator
 */

/**
 * The app's crosshair API (mapState.crossHair).
 *
 * @typedef {Object} CrossHair
 * @property {() => void} show
 * @property {() => void} hide
 * @property {(() => void) | null} [activate] - commits at the crosshair, set by the active draw mode
 */

/** @typedef {'vertex' | 'midpoint' | 'edge'} SnapRule */

/**
 * The snap indicator colours, by the kind of snap target.
 *
 * @typedef {{ vertex: string, midpoint: string, edge: string }} SnapColors
 */

/**
 * The options initMapLibreSnap (mapboxSnap.js) is given.
 *
 * @typedef {Object} SnapOptions
 * @property {string[]} [layers] - style layer ids to snap to
 * @property {number} [radius] - snap radius in pixels
 * @property {SnapRule[]} [rules]
 * @property {boolean} [status] - whether snapping starts enabled
 * @property {() => void} [onSnapped]
 * @property {Partial<SnapColors>} [colors]
 */

/**
 * The snap options after defaults are applied.
 *
 * @typedef {Object} SnapConfig
 * @property {string[]} layers
 * @property {number} radius
 * @property {SnapRule[]} rules
 * @property {boolean} status
 * @property {() => void} onSnapped
 */

/**
 * The query mapbox-gl-snap's snapToClosestPoint is given. The patched getCloseFeatures
 * (snap/prototypePatches.js) swaps `point` for a pixel box for the duration of one call.
 *
 * @typedef {Object} SnapQueryEvent
 * @property {ScreenPoint | [[number, number], [number, number]]} point
 * @property {LngLat} lngLat
 * @property {boolean} [_explicit] - set by snapHelpers.js so the query runs while auto-snap is suspended
 */

/** @typedef {{ color: string }} SnapSearchResult - a snap target found by one of the searchIn* methods */

/**
 * A feature of a snap layer, as mapbox-gl-snap's getLines is given it.
 *
 * @typedef {{
 *   geometry?: GeoJSONPoint | LineString | Polygon | MultiPoint | MultiLineString | MultiPolygon | null
 * }} SnapSourceFeature
 */

/**
 * A mapbox-gl-snap instance, with the fields and methods snap/snapInstance.js adds.
 *
 * @typedef {Object} SnapInstance
 * @property {boolean} status - whether snapping is on (controlled by setSnapStatus and the draw mode)
 * @property {boolean} snapStatus - whether the last query found a snap target
 * @property {number[] | null} snapCoords - the snapped `[lng, lat]`, when snapStatus is true
 * @property {{ layers: string[], rules: SnapRule[], radius: number }} options
 * @property {DrawMap} map
 * @property {(value: boolean) => void} setSnapStatus
 * @property {(layers?: string[] | null) => void} setSnapLayers - null or undefined restores the defaults
 * @property {string[]} _defaultLayers
 * @property {string[] | null} _activeLayers
 * @property {boolean} [_autoSnapSuspended] - see snapHelpers.js's setAutoSnapSuspended
 * @property {unknown[]} [closeFeatures]
 * @property {unknown[]} [lines]
 * @property {unknown[]} [snappedFeatures]
 * @property {(e: SnapQueryEvent) => void} snapToClosestPoint
 * @property {(data: FeatureCollection) => void} setMapData
 */

/**
 * The mapbox-gl-snap prototype methods that snap/prototypePatches.js replaces.
 *
 * @typedef {Object} SnapMethods
 * @property {(this: SnapInstance, data: FeatureCollection) => unknown} setMapData
 * @property {(this: SnapInstance) => unknown} drawingSnapCheck
 * @property {(this: SnapInstance, feature: SnapSourceFeature, mouse: LngLat, radius: number)
 *   => unknown[]} getLines
 * @property {(this: SnapInstance, e: SnapQueryEvent, radiusInMeters: number) => unknown} getCloseFeatures
 * @property {(this: SnapInstance, ...args: unknown[]) => SnapSearchResult | undefined} searchInVertex
 * @property {(this: SnapInstance, ...args: unknown[]) => SnapSearchResult | undefined} searchInMidPoint
 * @property {(this: SnapInstance, ...args: unknown[]) => SnapSearchResult | undefined} searchInEdge
 * @property {(this: SnapInstance, e: SnapQueryEvent) => unknown} snapToClosestPoint
 */

/**
 * The mapbox-gl-snap prototype, as snap/prototypePatches.js patches it.
 *
 * @typedef {SnapMethods & { changeSnappedPoints: () => void, __snapPatched?: boolean }} SnapPrototype
 */

/** @typedef {{ type: 'draw_vertex', geometryType: DrawGeometryType, featureId: string }} DrawVertexOp */
/**
 * @typedef {{ type: 'move_vertex', featureId: string, vertexIndex: number, previousPosition: Coord }}
 *   MoveVertexOp
 */
/** @typedef {{ type: 'insert_vertex', featureId: string, vertexIndex: number }} InsertVertexOp */
/**
 * @typedef {{ type: 'delete_vertex', featureId: string, vertexIndex: number, position: Coord }}
 *   DeleteVertexOp
 */

/**
 * edit_vertex's setGeometry: the whole geometry it replaced. It has no single vertex.
 *
 * @typedef {Object} ReplaceGeometryOp
 * @property {'replace_geometry'} type
 * @property {string} featureId
 * @property {EditGeometry} previousGeometry
 * @property {undefined} [vertexIndex]
 */

/**
 * edit_point's setGeometry: the position it replaced. It has no single vertex.
 *
 * @typedef {Object} ReplacePointOp
 * @property {'replace_geometry'} type
 * @property {string} featureId
 * @property {Coord} previousPosition
 * @property {undefined} [vertexIndex]
 */

/** @typedef {{ type: 'move_point', featureId: string, vertexIndex: 0, previousPosition: Coord }} MovePointOp */

/**
 * edit_vertex's operations
 *
 * @typedef {MoveVertexOp | InsertVertexOp | DeleteVertexOp | ReplaceGeometryOp} VertexUndoOp
 */
/** @typedef {MovePointOp | ReplacePointOp} PointUndoOp - edit_point's operations */
/** @typedef {VertexUndoOp | PointUndoOp} EditUndoOp - the operations the edit modes record */

/**
 * An operation on the undo stack. The stack is cleared when a mode ends, so a mode only ever
 * pops its own operations.
 *
 * @typedef {DrawVertexOp | EditUndoOp} UndoOp
 */

/**
 * The manager's undo stack (utils/undoStack.js).
 *
 * @template Op
 * @typedef {Object} UndoStack
 * @property {(operation: Op) => void} push
 * @property {() => Op | undefined} pop
 * @property {() => void} clear
 * @property {number} length
 */

/**
 * A geometry edit_vertex edits, as GeoJSON.
 *
 * @typedef {LineString | Polygon | MultiLineString | MultiPolygon} EditGeometry
 */

/**
 * The MapLibre map, with the fields the adapter, its modes and the snap code keep on it, and
 * `on`/`off`/`fire` overloads for the adapter's own `draw.*` events (MapLibre types only its own
 * event names).
 *
 * @typedef {Object} DrawMapExtras
 * @property {<E>(type: string, listener: (event: E) => void) => unknown} on
 * @property {<E>(type: string, listener: (event: E) => void) => unknown} off
 * @property {(type: string, properties?: object) => unknown} fire
 * @property {boolean} [_drawCanFinish] - false while the drawn shape cannot be finished
 * @property {MapStyle} _drawCurrentMapStyle - set by createMapboxDraw (mapboxDraw.js), then on each
 *   MAP_SET_STYLE
 * @property {HTMLElement | null} [_drawEditContainer] - the viewport, while an edit mode is active
 * @property {DrawPluginConfig} _drawPluginConfig - set by createMapboxDraw (mapboxDraw.js)
 * @property {PreviewValidator | null} [_drawPreviewValidator]
 * @property {string | null} [_editingFeatureId]
 * @property {boolean} [_isZooming]
 * @property {string} [_lastEditFeatureId]
 * @property {string[] | null} [_pendingSnapLayers] - snap layers set before the snap instance exists
 * @property {number} [_pointSymbolRefreshId]
 * @property {boolean} [_snapCreating]
 * @property {boolean} [_snapInitialized]
 * @property {SnapInstance | null} [_snapInstance]
 * @property {Record<string, number[]>} [_symbolIconOffsetMap] - icon offsets by symbol image id
 * @property {UndoStack<UndoOp> | null} [_undoStack]
 * @property {boolean} [_undoInProgress]
 */

/** @typedef {MaplibreMap & DrawMapExtras} DrawMap */

/** @typedef {{ scale: number }} ScaleChangeEvent - `draw.scalechange` */
/** @typedef {{ interfaceType: InterfaceType }} InterfaceTypeChangeEvent - `draw.interfacetypechange` */
/** @typedef {{ dx: number, dy: number, isLargeStep: boolean }} NudgeEvent - `draw.nudgevertex` */
/** @typedef {{ index: number }} VertexIndexEvent - `draw.selectvertex` and `draw.insertvertexatmidpoint` */

/**
 * `draw.setgeometry`: the geometry that replaces the edited one.
 *
 * @typedef {{ geometry: EditGeometry | GeoJSONPoint }} SetGeometryEvent
 */

/**
 * See utils/touchDragMath.js
 *
 * @typedef {{ deltaTarget: ScreenPoint, deltaVertex: ScreenPoint }} TouchDragAnchors
 */

/**
 * The state the shared snap movement (utils/snapMovement.js) reads and writes.
 *
 * @typedef {Object} SnapMovementState
 * @property {() => boolean} [getSnapEnabled]
 * @property {boolean} [_isSnapped] - true while the edited coordinate sits on a snap target
 */

/**
 * The state fields the two edit modes (edit_vertex and edit_point) share.
 *
 * @typedef {Object} EditSessionFields
 * @property {HTMLElement} container - the map viewport
 * @property {InterfaceType} interfaceType
 * @property {string} [undoButtonId]
 * @property {boolean} [isPanEnabled]
 * @property {() => boolean} [getSnapEnabled]
 * @property {number} scale - the map size scale (see mapboxDraw.js's `draw.scalechange`)
 * @property {boolean} [_isSnapped] - see SnapMovementState
 * @property {boolean} [_touchMoved] - true once a touch drag has moved the coordinate
 * @property {Coord | null} [_moveStartPosition] - the coordinate when a drag started
 * @property {Coord | null} [_keyboardMoveStartPosition] - the coordinate when a held arrow key started
 * @property {ScreenPoint} [deltaTarget] - see utils/touchDragMath.js
 * @property {ScreenPoint} [deltaVertex] - see utils/touchDragMath.js
 */

/**
 * The `this` of the shared undo methods (utils/geometryValidation.js).
 *
 * @typedef {Object} UndoHandlerContext
 * @property {DrawMap} map
 * @property {(id: string) => DrawFeature | undefined} getFeature
 * @property {(vertexIndex: number | undefined, featureId: string) => void} emitGeometryValidation
 */

/**
 * The listeners an edit mode binds for the length of its session (utils/editModeEvents.js).
 *
 * @typedef {Object} EditModeHandlers
 * @property {(event: KeyboardEvent) => void} keydown
 * @property {(event: KeyboardEvent) => void} keyup
 * @property {(event: PointerEvent) => void} pointerdown
 * @property {(event: PointerEvent) => void} pointermove
 * @property {(event: PointerEvent) => void} pointerup
 * @property {(event: MouseEvent) => void} click
 * @property {(event: TouchEvent) => void} touchstart
 * @property {(event: TouchEvent) => void} touchmove
 * @property {(event: TouchEvent) => void} touchend
 * @property {(event: ScaleChangeEvent) => void} scalechange
 * @property {(event: unknown) => void} move
 * @property {(event: InterfaceTypeChangeEvent) => void} interfacetypechange
 * @property {(event: NudgeEvent) => void} nudge
 * @property {(event: SetGeometryEvent) => void} setgeometry
 * @property {(event: DrawSelectionChangeEvent) => void} [selectionchange] - edit_vertex only
 * @property {(event: unknown) => void} [update] - edit_vertex only
 * @property {(event: VertexIndexEvent) => void} [selectvertex] - edit_vertex only
 * @property {(event: VertexIndexEvent) => void} [insertvertexatmidpoint] - edit_vertex only
 */

/**
 * The mode methods buildEditModeHandlers (utils/editModeEvents.js) binds for every edit mode.
 * `S` is the mode's state.
 *
 * @template S
 * @typedef {Object} EditModeHandlerSource
 * @property {(state: S, event: KeyboardEvent) => void} onKeydown
 * @property {(state: S, event: KeyboardEvent) => void} onKeyup
 * @property {(state: S, event: PointerEvent) => void} onPointerevent
 * @property {(state: S, event: MouseEvent) => void} onButtonClick
 * @property {(state: S, event: TouchEvent) => void} onTouchstart
 * @property {(state: S, event: TouchEvent) => void} onTouchmove
 * @property {(state: S, event: TouchEvent) => void} onTouchend
 * @property {(state: S, event: ScaleChangeEvent) => void} onScaleChange
 * @property {(state: S) => void} onMove
 * @property {(state: S, event: InterfaceTypeChangeEvent) => void} onInterfaceTypeChange
 */

/**
 * The mode methods for the handlers that differ per edit mode. `S` is the mode's state.
 *
 * @template S
 * @typedef {Object} EditModeExtraHandlers
 * @property {(state: S, event: NudgeEvent) => void} [nudge]
 * @property {(state: S, event: SetGeometryEvent) => void} [setgeometry]
 * @property {(state: S, event: DrawSelectionChangeEvent) => void} [selectionchange]
 * @property {(state: S) => void} [update]
 * @property {(state: S, event: VertexIndexEvent) => void} [selectvertex]
 * @property {(state: S, event: VertexIndexEvent) => void} [insertvertexatmidpoint]
 */

/**
 * mapbox-gl-draw's `draw.selectionchange`: the selected features, and the selected vertices
 * as Point features.
 *
 * @typedef {Object} DrawSelectionChangeEvent
 * @property {DrawGeoJSONFeature[]} features
 * @property {Array<{ geometry: { coordinates: Coord } }>} points
 */

/**
 * The MapLibre map provider (MapLibreProvider), as far as the adapter uses it, with the fields
 * the adapter keeps on it. The app's MapProvider type leaves `map` unknown and these methods
 * optional.
 *
 * @typedef {Object} MaplibreMapProvider
 * @property {DrawMap} map
 * @property {(symbolConfigs: SymbolStyle[], mapStyle: MapStyle, symbolRegistry: SymbolRegistry,
 *   pixelRatio?: number) => Promise<void>} addSymbolsToMap
 * @property {(normalImageId: string) => string | null} getActiveSymbolImageId
 * @property {(normalImageId: string) => string | null} getSelectedSymbolImageId
 * @property {(symbolDef: SizedSymbolDef) => { 'icon-anchor': string, 'icon-offset': number[] }}
 *   getSymbolIconLayout
 * @property {MapboxDraw} [_mapboxDrawInstance] - kept so that a recreated adapter reuses the control
 * @property {unknown} [draw] - the MapboxDraw control, which DrawInit then replaces with the adapter
 * @property {boolean} [snapEnabled] - whether the user has snapping on
 * @property {UndoStack<UndoOp>} [undoStack] - kept so that a recreated adapter reuses it
 * @property {CoordinateConverter['geojsonToLngLat']} geojsonToLngLat - converts the map's CRS to lng/lat
 * @property {CoordinateConverter['geojsonFromLngLat']} geojsonFromLngLat - converts lng/lat to the map's CRS
 */

/**
 * The app event names the adapter listens to and emits (src/config/events.js).
 *
 * @typedef {Object} DrawAppEvents
 * @property {string} MAP_SET_STYLE
 * @property {string} MAP_STYLE_CHANGE
 * @property {string} MAP_SET_SIZE
 * @property {string} MAP_SET_PIXEL_RATIO
 * @property {string} MAP_DATA_CHANGE
 */

/**
 * What DrawInit passes to the adapter (through loadDrawAdapter).
 *
 * @typedef {Object} MaplibreDrawAdapterOptions
 * @property {MapStyle | null} [mapStyle] - the current map style
 * @property {string[]} [snapLayers] - style layer ids to snap to
 * @property {DrawPluginConfig} [pluginConfig]
 * @property {DrawAppEvents} events
 * @property {EventBus} eventBus - the app's event bus
 * @property {SymbolRegistry} symbolRegistry
 */

/**
 * The values pointSymbolImages.js needs to resolve a point's symbol.
 *
 * @typedef {Object} PointSymbolContext
 * @property {MapboxDraw} draw
 * @property {MaplibreMapProvider} mapProvider
 * @property {DrawMap} map
 * @property {SymbolRegistry} symbolRegistry
 * @property {number} [pixelRatioOverride] - used instead of the map's pixel ratio, by callers (the
 *   map-size refresh) that already know the new value
 */

/**
 * `draw.create`, `draw.update` and `draw.editfinish`: the features concerned.
 *
 * @typedef {{ features: DrawGeoJSONFeature[] }} DrawFeaturesEvent
 */

/**
 * `draw.geometrychange` as the adapter receives it. A rubber-band move or a drag fires the mode's
 * DrawFeature, whose own fields MapLibre copies onto the event (replacing its `type` with the
 * event name); a committed change fires an object with a `phase` (see adapterEvents.js's
 * GeometryChangeEvent).
 *
 * @typedef {Object} GeometryChangeMapEvent
 * @property {string} [phase] - absent for a rubber-band move or a drag
 * @property {DrawCoordinates} [coordinates] - the moved feature's coordinates
 * @property {Record<string, unknown>} [properties] - the moved feature's properties
 * @property {DrawContext} [ctx] - the moved feature's draw context
 */

/**
 * `draw.placementblocked` as the adapter receives it: the blocked feature, with the `type` and
 * `target` MapLibre's fire() adds.
 *
 * @typedef {Object} PlacementBlockedMapEvent
 * @property {GeoJSONFeature} feature
 * @property {string} [type]
 * @property {unknown} [target]
 */

/**
 * The adapter's listeners for the map's draw events (see MaplibreDrawAdapter.js).
 *
 * @typedef {Object} AdapterMapHandlers
 * @property {(event: DrawFeaturesEvent) => void} create
 * @property {(event: DrawFeaturesEvent) => void} editfinish
 * @property {() => void} cancel
 * @property {(event: unknown) => void} vertexselection - forwarded unchanged
 * @property {(event: unknown) => void} vertexchange - forwarded unchanged
 * @property {(event: { length: number }) => void} undochange
 * @property {(event: DrawFeaturesEvent) => void} update
 * @property {(event: GeometryChangeMapEvent) => void} geometrychange
 * @property {(event: PlacementBlockedMapEvent) => void} placementblocked
 * @property {(event: InterfaceTypeChangeEvent) => void} interfacetypechange
 * @property {(event: { mode: string }) => void} modechange
 * @property {() => void} styledata
 */

export {}

/**
 * JSDoc types shared across the OpenLayers draw adapter. This module holds types only.
 *
 * Types for things the adapter receives from the rest of the draw plugin (the colours from
 * utils/resolveColors.js, the undo stack, the change-mode options built by the api entry points)
 * are described here structurally, from what the adapter reads.
 */

/** @import Feature from 'ol/Feature.js' */
/** @import OLMap from 'ol/Map.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import Geometry from 'ol/geom/Geometry.js' */
/** @import SimpleGeometry from 'ol/geom/SimpleGeometry.js' */
/** @import Point from 'ol/geom/Point.js' */
/** @import LineString from 'ol/geom/LineString.js' */
/** @import Polygon from 'ol/geom/Polygon.js' */
/** @import MultiLineString from 'ol/geom/MultiLineString.js' */
/** @import MultiPolygon from 'ol/geom/MultiPolygon.js' */
/** @import { Feature as GeoJSONFeature } from 'geojson' */
/** @import { MapStyleConfig } from '../../../../../src/types.js' */
/** @import { GeometryChangeEvent } from '../../adapterEvents.js' */
/** @import { SnapController } from './snap/snapManager.js' */

/**
 * An OL feature that always carries a geometry of type G. Drawn and edited shapes, and the
 * handle features this adapter creates, are never without one. (The object type comes first
 * so that `getGeometry()` resolves to G rather than to Feature's own `G | undefined`.)
 *
 * @template {Geometry} G
 * @typedef {{ getGeometry: () => G } & Feature<G>} FeatureWith
 */

/**
 * The OL geometries edit_vertex works on.
 *
 * @typedef {LineString | Polygon | MultiLineString | MultiPolygon} RingGeometry
 */

/** @typedef {FeatureWith<RingGeometry>} EditFeature - the shape edited in edit_vertex */
/** @typedef {FeatureWith<Point>} PointFeature - the point edited in edit_point, or a handle */
/** @typedef {FeatureWith<LineString | Polygon>} SketchFeature - the in-progress shape of a Draw interaction */

/**
 * Any feature the shared edit handlers (touch, keyboard, nudge) move a coordinate of: an
 * EditFeature in edit_vertex, a PointFeature in edit_point.
 *
 * @typedef {FeatureWith<SimpleGeometry>} EditableFeature
 */

/**
 * A geometry's type and coordinates as a plain GeoJSON-shaped object. The vertex helpers in
 * utils/geometryHelpers.js read and rewrite it in place.
 *
 * @typedef {{ type: 'LineString', coordinates: Coordinate[] }
 *   | { type: 'Polygon', coordinates: Coordinate[][] }
 *   | { type: 'MultiLineString', coordinates: Coordinate[][] }
 *   | { type: 'MultiPolygon', coordinates: Coordinate[][][] }} PlainGeometry
 */

/** @typedef {'Polygon' | 'LineString'} DrawGeometryType - the geometry types draw_polygon/draw_line sketch */

/** @typedef {'mouse' | 'touch' | 'keyboard'} InterfaceType */

/** @typedef {'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight'} ArrowKey */

/** @typedef {{ x: number, y: number }} ScreenPixel - a screen pixel as an object */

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
 * The draw plugin's configuration, as far as the OL adapter reads it.
 *
 * @typedef {Object} OLPluginConfig
 * @property {SnapLayer[] | null} [snapLayers]
 * @property {number} [snapRadius]
 */

/**
 * An entry in the snap layer list: a vector tile style layer id, or an OL vector layer.
 *
 * @typedef {string | SnapVectorLayer} SnapLayer
 */

/**
 * An OL vector layer to snap to, read through the one method the snap engine uses (duck-typed,
 * since it can come from another copy of ol).
 *
 * @typedef {{ getSource: () => { getFeaturesInExtent: (extent: number[]) => Feature[] } | null }}
 *   SnapVectorLayer
 */

/**
 * A symbol definition, as far as point/pointSymbolImages.js reads it.
 *
 * @typedef {{ anchor: number[] }} SymbolDef
 */

/**
 * The app's symbol registry (services.symbolRegistry), as far as this adapter uses it.
 *
 * @typedef {Object} SymbolRegistry
 * @property {(style: Record<string, unknown>, mapStyle: MapStyle | null,
 *   variant: 'normal' | 'active' | 'selected', pixelRatio: number) => string | null} getSymbolImageId
 * @property {(style: Record<string, unknown>) => SymbolDef | undefined} getSymbolDef
 */

/**
 * The OpenLayers map provider (providers/openlayers), as far as this adapter uses it.
 *
 * @typedef {Object} OLMapProvider
 * @property {OLMap} map
 * @property {() => [number, number]} getCenter
 * @property {(imageId: string) => HTMLCanvasElement | undefined} getSymbolImage
 * @property {(symbolConfigs: Record<string, unknown>[], mapStyle: MapStyle | null,
 *   symbolRegistry: SymbolRegistry, pixelRatio?: number) => Promise<void>} addSymbolsToMap
 * @property {(normalImageId: string) => string | null} getActiveSymbolImageId
 * @property {(normalImageId: string) => string | null} getSelectedSymbolImageId
 * @property {unknown} [draw] - the active draw adapter, set while one is attached
 */

/**
 * The app's crosshair API (mapState.crossHair).
 *
 * @typedef {Object} CrossHair
 * @property {() => void} fixAtCenter
 * @property {() => void} hide
 * @property {(() => void) | null} [activate] - commits at the crosshair, set by the active draw mode
 */

/**
 * The user's synchronous `onGeometryPreview` callback.
 *
 * @typedef {(event: GeometryChangeEvent) => boolean | { valid: boolean, reason?: string } | undefined}
 *   PreviewValidator
 */

/**
 * What a live validity driver is given on each sketch or shape change.
 *
 * @typedef {Object} LiveUpdate
 * @property {{ type: 'Feature', geometry: PlainGeometry | { type: 'Point', coordinates: Coordinate } }} feature
 *   - the displayed geometry, in map coordinates
 * @property {Record<string, unknown>} [context] - validation context, e.g. `{ mode }`
 * @property {number} numVertices - the placed vertex count
 * @property {PreviewValidator} [onGeometryPreview]
 */

/**
 * The live invalid-stroke controller from validation/liveStroke.js (createLiveStroke).
 *
 * @typedef {Object} LiveStroke
 * @property {(update: LiveUpdate) => void} update
 * @property {(next: boolean, reason?: string | null) => void} set
 * @property {() => void} refresh - re-applies the cached state through onChange
 * @property {() => void} destroy
 */

/**
 * The draw-mode live checks from validation/liveDrawChecks.js (createLiveDrawChecks).
 *
 * @typedef {Object} LiveDrawChecks
 * @property {(update: LiveUpdate) => void} update
 * @property {() => void} reset
 * @property {() => void} destroy
 */

/** @typedef {{ type: 'move_vertex', vertexIndex: number, previousCoord: Coordinate }} MoveVertexOp */
/** @typedef {{ type: 'insert_vertex', vertexIndex: number }} InsertVertexOp */
/** @typedef {{ type: 'delete_vertex', vertexIndex: number, deletedCoord: Coordinate }} DeleteVertexOp */

/**
 * edit_vertex's setGeometry: the whole geometry it replaced.
 *
 * @typedef {{ type: 'replace_geometry', previousCoordinates: PlainGeometry['coordinates'] }} ReplaceGeometryOp
 */

/**
 * edit_point's setGeometry: the coordinate it replaced, stored like a move.
 *
 * @typedef {{ type: 'replace_geometry', vertexIndex: number, previousCoord: Coordinate }} ReplacePointOp
 */

/**
 * edit_vertex's operations.
 *
 * @typedef {MoveVertexOp | InsertVertexOp | DeleteVertexOp | ReplaceGeometryOp} VertexUndoOp
 */
/** @typedef {MoveVertexOp | ReplacePointOp} PointUndoOp - edit_point's operations */

/**
 * An operation on the undo stack. The edit modes push these and read them back on undo.
 *
 * @typedef {VertexUndoOp | PointUndoOp} UndoOp
 */

/**
 * The manager's undo stack (utils/undoStack.js). The stack is cleared when a mode ends, so a
 * mode only ever pops its own operations.
 *
 * @template Op
 * @typedef {Object} UndoStack
 * @property {(operation: Op) => void} push
 * @property {() => Op | undefined} pop
 * @property {() => void} clear
 * @property {number} length
 */

/**
 * The options a draw adapter's changeMode() is given by the api entry points and events.js.
 *
 * @typedef {Object} ChangeModeOptions
 * @property {HTMLElement | null} [container] - the map viewport element
 * @property {string} [featureId] - the feature drawn or edited
 * @property {Record<string, unknown>} [properties] - properties of the feature drawn
 * @property {InterfaceType} [interfaceType]
 * @property {string} [addVertexButtonId]
 * @property {string} [deleteVertexButtonId]
 * @property {string} [undoButtonId]
 * @property {boolean} [isPanEnabled]
 * @property {number} [scale]
 * @property {CrossHair} [crossHair]
 * @property {() => boolean} [getSnapEnabled]
 */

/**
 * The options a mode is created with: the change-mode options plus what the adapter and the
 * manager add.
 *
 * Every drawing and editing mode is entered with the container and the feature id.
 *
 * @typedef {Object} ModeOptionsExtra
 * @property {HTMLElement} container - the map viewport element
 * @property {string} featureId - the feature drawn or edited
 * @property {OLMapProvider} mapProvider
 * @property {DrawGeometryType} [geometryType] - set by the adapter for draw_polygon and draw_line
 * @property {SnapController | null} snap
 * @property {(olFeature: Feature) => void} [resolvePointSymbol] - set by the manager for draw_point
 */

/** @typedef {ChangeModeOptions & ModeOptionsExtra} ModeOptions */

/**
 * The options OLDrawAdapter passes to the manager's changeMode(): the change-mode options plus
 * the map provider and, for draw_polygon and draw_line, the geometry type.
 *
 * @typedef {ChangeModeOptions & { mapProvider?: OLMapProvider, geometryType?: DrawGeometryType }}
 *   AdapterModeOptions
 */

/**
 * Vertex and midpoint coordinates for the shared spatial listbox.
 *
 * @typedef {{ vertices: Coordinate[], midpoints: Coordinate[] }} VertexItems
 */

/**
 * The interface every mode instance gives OLDrawManager. Methods a mode does not support are
 * left out.
 *
 * @typedef {Object} DrawModeInstance
 * @property {() => void} done
 * @property {() => void} cancel
 * @property {() => void} undo
 * @property {() => void} destroy
 * @property {() => void} [deleteVertex]
 * @property {(type: InterfaceType) => void} [setInterfaceType]
 * @property {(invalid: boolean) => void} [setInvalid]
 * @property {(dx: number, dy: number, isLargeStep: boolean) => void} [nudgeSelectedVertex]
 * @property {() => VertexItems} [getVertexItems]
 * @property {(index: number) => void} [selectVertex]
 * @property {(index: number) => void} [insertVertexAtMidpoint]
 * @property {(geometry: { coordinates: PlainGeometry['coordinates'] | Coordinate }) => void} [setGeometry]
 * @property {(property: string, value: unknown) => void} [setDrawingPreviewProperty]
 */

/**
 * The selected handle's kind in the edit modes.
 *
 * @typedef {'vertex' | 'midpoint' | null} SelectedVertexType
 */

/**
 * The mutable state the edit handlers share (edit/selectionState.js, point/pointSelectionState.js).
 *
 * @typedef {Object} EditState
 * @property {EditableFeature} olFeature
 * @property {number} selectedVertexIndex - a flat index over vertices then midpoints, or -1
 * @property {SelectedVertexType} selectedVertexType
 * @property {Coordinate[]} vertices
 * @property {Coordinate[]} midpoints
 * @property {InterfaceType} interfaceType
 */

/** @typedef {Partial<EditState>} EditStateUpdate */

/**
 * Writes a new coordinate for the vertex at `index`: edit/vertexOps.js's moveVertex, or
 * point/pointOps.js's movePoint.
 *
 * @typedef {(olFeature: EditableFeature, index: number, coord: Coordinate) => void} MoveCoord
 */

/**
 * A vertex move to record for undo.
 *
 * @typedef {{ vertexIndex: number, previousCoord: Coordinate }} VertexMove
 */

/**
 * The coordinate and index at the start of a held-key nudge sequence, so one undo step covers it.
 *
 * @typedef {{ start: Coordinate | null, index: number | null }} KeyMove
 */

/**
 * Optional callbacks the selection state calls after it changes.
 *
 * @typedef {Object} SelectionHooks
 * @property {(() => void) | null} [onDeselect]
 * @property {(() => void) | null} [onUpdate]
 */

/**
 * A snap target found near the cursor.
 *
 * @typedef {Object} SnapCandidate
 * @property {'vertex' | 'edge'} type
 * @property {Coordinate} coord - the snapped position
 * @property {number} distSq - the squared distance from the query, in map units
 * @property {[Coordinate, Coordinate]} [seg] - an edge's segment endpoints (vector tile features only)
 * @property {Array<Coordinate | null>} [adjacent] - a vertex's neighbours (vector tile features only)
 */

/** @typedef {{ type: 'vertex' | 'edge', coord: Coordinate }} SnapResult - the snap engine's answer */

/**
 * A feature of the draw layer, as GeoJSON.
 *
 * @typedef {GeoJSONFeature} DrawGeoJSONFeature
 */

export {}

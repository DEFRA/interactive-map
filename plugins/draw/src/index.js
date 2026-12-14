import './draw.scss'

/**
 * @import { Feature, LineString, Point, Polygon } from 'geojson'
 * @import { PluginDescriptor, PluginManifest } from '../../../src/types.js'
 * @import { GeometryChangeEvent, GeometryCheckContext, GeometryCheckResult } from './adapterEvents.js'
 */

/**
 * A colour, or colours keyed by map style id, e.g. `{ light: '#1d70b8', dark: '#ffffff' }`.
 *
 * @typedef {string | Record<string, string>} DrawColor
 */

/**
 * What a geometry callback returns. `true` and `undefined` mean valid, `false` means invalid with no
 * reason shown.
 *
 * @typedef {GeometryCheckResult | boolean | undefined} GeometryCheckReturn
 */

/**
 * Called while a shape is drawn or dragged (phase `'preview'`), and before a vertex is placed (phase
 * `'place'`), where an invalid result rejects the vertex. Must answer straight away: a Promise counts
 * as valid.
 *
 * @callback OnGeometryPreview
 * @param {GeometryChangeEvent} event
 * @returns {GeometryCheckReturn}
 */

/**
 * Called after each change to a shape, once the built-in rules pass. Only the result for the latest
 * change counts. Can return a Promise, e.g. to check the shape with a service.
 *
 * @callback OnGeometryChange
 * @param {GeometryChangeEvent} event
 * @param {GeometryCheckContext} context
 * @returns {GeometryCheckReturn | Promise<GeometryCheckReturn>}
 */

/**
 * Called when a shape is finished (phase `'create'`) or Done is pressed on an edit (phase
 * `'edit-finish'`), to check the whole shape once. Can return a Promise. A passing result can add
 * `properties` to the shape, or `reopen` a new shape in edit mode.
 *
 * @callback OnGeometryFinish
 * @param {GeometryChangeEvent} event
 * @param {GeometryCheckContext} context
 * @returns {GeometryCheckReturn | Promise<GeometryCheckReturn>}
 */

/**
 * A geometry the draw plugin supports.
 *
 * @typedef {Point | LineString | Polygon} DrawGeometry
 */

/**
 * Options for the draw plugin.
 *
 * @typedef {Object} DrawPluginOptions
 *
 * @property {string[]} [snapLayers]
 * Vector tile source-layer names to snap vertices to. They depend on your basemap style. When set, a
 * Snap button lets users turn snapping on and off. Can be overridden for each draw or edit.
 *
 * @property {number} [snapMinZoom]
 * The lowest zoom snapping works at. Below it, the Snap button is disabled.
 *
 * @property {string} [snapZoomInHintText='Zoom in to use snap']
 * Hint shown when the user zooms below {@link DrawPluginOptions.snapMinZoom snapMinZoom} with snap on.
 * It's also read with the Snap button while it's disabled.
 *
 * @property {OnGeometryPreview} [onGeometryPreview]
 * Synchronous check while a shape is drawn or dragged, and before a vertex is placed. Can be
 * overridden per call. See {@link onGeometryPreview}.
 *
 * @property {OnGeometryChange} [onGeometryChange]
 * Check after each change to a shape. Can return a Promise, so the shape can be checked against a
 * service. Can be overridden per call. See {@link onGeometryChange}.
 *
 * @property {OnGeometryFinish} [onGeometryFinish]
 * Check when a shape is finished. Can return a Promise. Can be overridden per call. See {@link onGeometryFinish}.
 *
 * @property {DrawColor} [shapeStroke] - Stroke colour of a shape that isn't being drawn or edited, when the feature has none of its own.
 * @property {DrawColor} [shapeFill] - Fill colour of a shape that isn't being drawn or edited, when the feature has none of its own.
 * @property {number} [strokeWidth=2] - Default stroke width in pixels.
 * @property {DrawColor} [editStroke] - Stroke colour of the shape being drawn or edited.
 * @property {DrawColor} [editFill] - Fill colour of the shape being drawn or edited.
 * @property {DrawColor} [editVertex] - Colour of placed, unselected vertex handles.
 * @property {DrawColor} [editMidpoint] - Colour of the midpoint handles used to insert a vertex on an edge.
 * @property {DrawColor} [editActive] - Colour of the selected vertex handle.
 * @property {DrawColor} [editHalo] - Colour of the halo behind vertex and midpoint handles.
 * @property {DrawColor} [invalidStroke] - Stroke colour of the dashed outline shown while the shape fails validation.
 * @property {DrawColor} [splitValid] - Colour of the split line while it would make a valid split.
 * @property {DrawColor} [splitInvalid] - Colour of the split line while it wouldn't make a valid split.
 * @property {DrawColor} [snapVertex] - Colour of the snap indicator over a vertex.
 * @property {DrawColor} [snapEdge] - Colour of the snap indicator over an edge.
 * @property {number} [snapRadius=12] - Snap tolerance in pixels.
 *
 * @property {Partial<PluginManifest>} [manifest]
 * Overrides for the plugin's buttons, panels and controls, matched by `id`. See
 * {@link PluginDescriptor.manifest}.
 */

/**
 * Options for one draw or edit session. Each callback replaces only its plugin-level equivalent.
 *
 * @typedef {Object} DrawSessionOptions
 *
 * @property {string[]} [snapLayers] - Overrides the plugin-level `snapLayers` for this session.
 * @property {OnGeometryPreview} [onGeometryPreview] - Replaces the plugin-level `onGeometryPreview` for this session. See {@link Validation}.
 * @property {OnGeometryChange} [onGeometryChange] - Replaces the plugin-level `onGeometryChange` for this session. See {@link Validation}.
 * @property {OnGeometryFinish} [onGeometryFinish] - Replaces the plugin-level `onGeometryFinish` for this session. See {@link Validation}.
 */

/**
 * How a new polygon or line looks.
 *
 * @typedef {Object} NewShapeStyle
 *
 * @property {DrawColor} [stroke] - Stroke colour for this shape.
 * @property {DrawColor} [fill] - Fill colour for this shape.
 * @property {number} [strokeWidth] - Stroke width in pixels for this shape.
 */

/**
 * Properties to set on a new feature.
 *
 * @typedef {Object} NewFeatureProperties
 *
 * @property {Record<string, unknown>} [properties] - Custom GeoJSON properties to set on the finished feature.
 */

/**
 * Options for drawing a new polygon or line.
 *
 * @typedef {DrawSessionOptions & NewShapeStyle & NewFeatureProperties} NewShapeOptions
 */

/**
 * How a point looks. These mirror the `MarkerOptions` symbol properties, prefixed with `symbol`.
 *
 * @typedef {Object} DrawSymbolStyle
 *
 * @property {string} [symbol] - Built-in symbol id: `'pin'`, `'circle'`, `'square'`, `'hexagon'`, `'triangle'` or `'diamond'`.
 * @property {string} [symbolSvgContent] - Custom SVG markup, used instead of `symbol`.
 * @property {DrawColor} [symbolBackgroundColor] - Symbol background colour.
 * @property {DrawColor} [symbolForegroundColor] - Symbol foreground colour.
 * @property {string} [symbolGraphic] - The symbol's inner graphic: a built-in name or SVG path data.
 * @property {number} [symbolHaloWidth] - Symbol halo width.
 * @property {string} [symbolViewBox] - SVG `viewBox`, for use with `symbolSvgContent`.
 * @property {[number, number]} [symbolAnchor] - Normalised `[x, y]` anchor point.
 * @property {'small' | 'medium' | 'large'} [symbolSize] - Symbol size. See {@link SymbolDefaults.size Symbol Config}.
 */

/**
 * Options for drawing a new point.
 *
 * @typedef {DrawSessionOptions & NewFeatureProperties & DrawSymbolStyle} NewPointOptions
 */

/**
 * A feature to add to the map with `addFeature`.
 *
 * @typedef {Object} DrawFeatureInput
 *
 * @property {string} id - Feature ID.
 * @property {'Feature'} [type='Feature'] - GeoJSON type.
 * @property {DrawGeometry} geometry - A `Point`, `LineString` or `Polygon` geometry.
 * @property {DrawColor} [stroke] - Stroke colour (`LineString` and `Polygon`). Replaces any stroke colours in `properties`.
 * @property {DrawColor} [fill] - Fill colour (`Polygon`). Replaces any fill colours in `properties`.
 * @property {number} [strokeWidth] - Stroke width in pixels (`LineString` and `Polygon`). Replaces any stroke widths in `properties`.
 * @property {Record<string, unknown>} [properties] - GeoJSON properties. A `Point`'s symbol properties go here (see {@link newPoint} above).
 */

/**
 * Style changes for `setStyle`: any mix of `stroke`, `fill` and `strokeWidth` or, for a point, symbol
 * properties.
 *
 * @typedef {{ stroke?: DrawColor, fill?: DrawColor, strokeWidth?: number } & DrawSymbolStyle} DrawStyleChanges
 */

/**
 * The draw plugin's methods, available on the plugin after the `draw:ready` event.
 *
 * @typedef {Object} DrawPluginMethods
 *
 * @property {(featureId: string, options?: NewShapeOptions) => void} newPolygon
 * Start drawing a new polygon.
 *
 * @property {(featureId: string, options?: NewShapeOptions) => void} newLine
 * Start drawing a new line.
 *
 * @property {(featureId: string, options?: NewPointOptions) => void} newPoint
 * Start drawing a new point. It's created as soon as it's placed: there's no Done step.
 *
 * @property {(featureId: string, options?: DrawSessionOptions) => boolean} editFeature
 * Open a feature in edit mode. Returns `false`, without doing anything, if the feature doesn't exist
 * or the plugin isn't ready.
 *
 * @property {(feature: DrawFeatureInput) => void} addFeature
 * Add a `Point`, `LineString` or `Polygon` feature to the map without a draw session.
 *
 * @property {(featureId: string, styleChanges: DrawStyleChanges) => boolean} setStyle
 * Change a feature's style. Only the properties given are changed. Returns `false` if the feature
 * doesn't exist.
 *
 * @property {(featureId: string, properties: Record<string, unknown>) => boolean} setProperties
 * Add or change a feature's own properties. Returns `false` if the feature doesn't exist.
 *
 * @property {(featureIds: string | string[]) => void} deleteFeature
 * Remove one or more features from the map.
 *
 * @property {(featureId: string, options?: { snapLayers?: string[] }) => void} split
 * Start drawing a line across a polygon to split it in two. Doesn't change the map: listen for
 * `draw:split` and replace the polygon yourself.
 *
 * @property {(featureIds: string[]) => Feature | null} merge
 * Merge contiguous polygons into one. Doesn't change the map: use the result, or `draw:merge`, to
 * replace the polygons yourself. Returns `null` if they can't be merged.
 *
 * @property {(geometry: DrawGeometry) => boolean} setGeometry
 * Replace the shape being edited, e.g. with a corrected boundary. Returns `false`, without doing
 * anything, outside an edit session or when the geometry type differs.
 *
 * @property {(detail?: unknown) => boolean} recheckGeometry
 * Call `onGeometryChange` again for the current shape, unchanged, with phase `'recheck'`. Returns
 * `false`, without doing anything, outside a draw or edit session or before the shape's been checked.
 */

/**
 * The draw plugin. Its methods are added once the map is ready.
 *
 * @typedef {PluginDescriptor & DrawPluginMethods} DrawPlugin
 */

/**
 * Creates the draw plugin, which lets users draw and edit points, lines and polygons, with snapping
 * and validation. Polygons can also be split and merged.
 *
 * @param {DrawPluginOptions} [options]
 * @returns {DrawPlugin}
 */
export default function createPlugin(options = {}) {
  // Cast: the methods are added when the map is ready (see PluginInits.jsx)
  return /** @type {DrawPlugin} */ ({
    ...options,
    id: 'draw',
    /** @returns {Promise<PluginManifest>} */
    load: async () => {
      const module = (
        await import(/* webpackChunkName: "im-draw-plugin" */ './manifest.js')
      ).manifest
      return module
    }
  })
}

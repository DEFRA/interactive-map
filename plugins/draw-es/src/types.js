// Type definitions for the ESRI draw plugin. Types only: nothing is exported at runtime.

/** @import { Feature, Polygon } from 'geojson' */
/** @import MapView from '@arcgis/core/views/MapView.js' */
/** @import EsriMap from '@arcgis/core/Map.js' */
/** @import SketchViewModel from '@arcgis/core/widgets/Sketch/SketchViewModel.js' */
/** @import GraphicsLayer from '@arcgis/core/layers/GraphicsLayer.js' */
/** @import Collection from '@arcgis/core/core/Collection.js' */
/** @import Graphic from '@arcgis/core/Graphic.js' */
/**
 * @import {
 *   CallbackContext, MapProvider, PluginAction, PluginContext, PluginState, RegisteredButton
 * } from '../../../src/types.js'
 */

/**
 * An ArcGIS Collection with its `items` array, which the plugin reads. ArcGIS Collections have this
 * array at runtime, but the ArcGIS types do not declare it.
 *
 * @template T
 * @typedef {Collection<T> & { items: T[] }} CollectionWithItems
 */

/**
 * A graphics layer whose `graphics` collection the plugin reads through its `items` array.
 *
 * @typedef {GraphicsLayer & { readonly graphics: CollectionWithItems<Graphic> }} DrawEsGraphicsLayer
 */

/**
 * The ESRI draw plugin's reducer state.
 *
 * @typedef {Object} DrawEsStateValues
 * @property {string | null} mode - `'new-polygon'` or `'edit-feature'` while drawing or editing,
 *   otherwise `null`
 * @property {Feature<Polygon> | null} feature - the polygon as it was before the current edit
 * @property {string | null} featureId - the ID given to the polygon being drawn
 * @property {Feature<Polygon> | null} tempFeature - the polygon with the current, unconfirmed changes
 */

/**
 * The ESRI draw plugin's state, as its components receive it.
 *
 * @typedef {PluginState & DrawEsStateValues} DrawEsPluginState
 */

/**
 * The sketch objects the plugin adds to the ESRI map provider. They are `null` (or not yet set) until
 * the map is ready and DrawInit has created them.
 *
 * @typedef {Object} DrawEsSketch
 * @property {SketchViewModel | null} [sketchViewModel]
 * @property {DrawEsGraphicsLayer | null} [sketchLayer] - holds the plugin's polygons
 * @property {DrawEsGraphicsLayer | null} [emptySketchLayer] - set as the sketch layer when nothing can be
 *   selected
 */

/**
 * The ESRI provider's view. The provider always creates it with a map.
 *
 * @typedef {MapView & { map: EsriMap }} DrawEsMapView
 */

/**
 * The ESRI map provider as the plugin uses it: its `view`, plus the sketch objects the plugin adds.
 *
 * @typedef {MapProvider & { view: DrawEsMapView } & DrawEsSketch} DrawEsMapProvider
 */

/**
 * The ESRI map provider once the sketch objects exist, which is the case after the `draw:ready` event.
 * The plugin's API methods need them.
 *
 * @typedef {MapProvider & {
 *   view: DrawEsMapView,
 *   sketchViewModel: SketchViewModel,
 *   sketchLayer: DrawEsGraphicsLayer,
 *   emptySketchLayer: DrawEsGraphicsLayer
 * }} DrawEsReadyMapProvider
 */

/**
 * The context the ESRI draw plugin's components receive.
 *
 * @typedef {PluginContext & { pluginState: DrawEsPluginState, mapProvider: DrawEsMapProvider }} DrawEsContext
 */

/**
 * The context the ESRI draw plugin's API methods receive. The methods are called after `draw:ready`,
 * so the sketch objects exist.
 *
 * @typedef {PluginContext & { pluginState: DrawEsPluginState, mapProvider: DrawEsReadyMapProvider }}
 *   DrawEsApiContext
 */

/**
 * The props of the ESRI draw plugin's InitComponent: the context plus the plugin's buttons. The plugin
 * has no menu items, so every entry is a button.
 *
 * @typedef {DrawEsContext & { buttonConfig: Record<string, RegisteredButton> }} DrawEsInitProps
 */

/**
 * The context the ESRI draw plugin's button callbacks receive.
 *
 * @typedef {CallbackContext & {
 *   pluginState: DrawEsStateValues & { dispatch: (action: PluginAction) => void }
 * }} DrawEsCallbackContext
 */

export {}

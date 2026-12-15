import { createOLDraw } from './olDraw.js'
import { hasSymbol } from '../../../../../src/utils/symbolUtils.js'
import { definedOnly } from '../../utils/flattenStyleProperties.js'

/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { FeatureId } from './core/featureStore.js' */
/** @import { DrawAppEvents, EventBus } from './olDraw.js' */
/**
 * @import { AdapterModeOptions, ChangeModeOptions, DrawGeoJSONFeature, InterfaceType, MapStyle,
 *   OLMapProvider, OLPluginConfig, PlainGeometry, PreviewValidator, SnapLayer,
 *   SymbolRegistry } from './types.js'
 */

/**
 * What DrawInit passes to the adapter.
 *
 * @typedef {Object} OLDrawAdapterOptions
 * @property {SymbolRegistry} [symbolRegistry]
 * @property {DrawAppEvents} events
 * @property {EventBus} eventBus
 * @property {OLPluginConfig} [pluginConfig]
 * @property {SnapLayer[] | null} [snapLayers] - used when pluginConfig is not given
 * @property {MapStyle | null} [mapStyle]
 */

// split.js passes this literal — MapLibre's own always-present "already-drawn
// shapes" style layer id — as a snapLayers entry so the split line snaps to the
// polygon it's splitting. On MapLibre it needs no help: mapbox-gl-snap resolves
// it by querying the map's rendered style layers directly. OL's snap engine has
// no such string-based lookup for plain vector layers (only direct instances or
// vector-tile layer names), so this adapter recognises the same literal here and
// resolves it to the draw plugin's own VectorLayer instance instead.
const DRAW_OUTLINE_STYLE_LAYER = 'stroke-inactive.cold'

/**
 * Draw adapter for OpenLayers.
 *
 * Wraps OLDrawManager (via createOLDraw) and exposes the shared adapter interface
 * consumed by events.js, DrawInit, and the api entry points.
 *
 * OLDrawManager already exposes on/off/emit, changeMode, done/cancel/undo/deleteVertex,
 * get/add/delete/deleteAll, and setInterfaceType. This adapter adds the snap methods
 * and undo-stack clearing (OL manages its own undo stack on the manager).
 *
 * Adapter interface (also implemented by MaplibreDrawAdapter):
 *   changeMode(name, options)
 *   getMode()
 *   setInterfaceType(type)
 *   done() / cancel() / undo() / deleteVertex()
 *   nudgeSelectedVertex(dx, dy, isLargeStep)
 *   getVertexItems() / selectVertex(index) / insertVertexAtMidpoint(index)
 *   setGeometry(geometry)
 *   get(id) / add(feature) / setStyle(id, properties) / setProperties(id, properties) / delete(id) / deleteAll()
 *   setSnapEnabled(bool) / setSnapLayers(layers) / isSnapEnabled()
 *   setSnapAvailable(bool)
 *   setFeatureProperty(id, property, value) / setDrawingPreviewProperty(property, value)
 *   on(event, handler) / off(event, handler)
 *   remove()
 */
export class OLDrawAdapter {
  _snapEnabled = false
  _snapAvailable = true

  /**
   * @param {OLMapProvider} mapProvider
   * @param {OLDrawAdapterOptions} options
   */
  constructor(mapProvider, options) {
    const { manager, remove } = createOLDraw({
      mapProvider,
      symbolRegistry: options.symbolRegistry,
      events: options.events,
      eventBus: options.eventBus,
      // The full pluginConfig, not just snapLayers — OLDrawManager also reads
      // colour/size overrides (shapeStroke, editStroke, strokeWidth, snapRadius,
      // etc.) off this object via resolveColors().
      pluginConfig: options.pluginConfig ?? { snapLayers: options.snapLayers },
      mapStyle: options.mapStyle
    })
    this._cleanupOLDraw = remove
    this._manager = manager
    this._mapProvider = mapProvider
  }

  /**
   * @param {string} name
   * @param {ChangeModeOptions} [options]
   */
  changeMode(name, options = {}) {
    // Inject OL-specific options that the unified api doesn't supply
    /** @type {AdapterModeOptions} */
    const opts = { ...options, mapProvider: this._mapProvider }
    if (name === 'draw_polygon') {
      opts.geometryType = 'Polygon'
    }
    if (name === 'draw_line') {
      opts.geometryType = 'LineString'
    }
    return this._manager.changeMode(name, opts)
  }

  getMode() {
    return this._manager.getMode()
  }

  /** @param {InterfaceType} type */
  setInterfaceType(type) {
    this._manager.setInterfaceType(type)
  }

  done() {
    this._manager.undoStack.clear()
    this._manager.done()
  }

  cancel() {
    this._manager.undoStack.clear()
    this._manager.cancel()
  }

  undo() {
    this._manager.undo()
  }

  deleteVertex() {
    this._manager.deleteVertex()
  }

  /**
   * @param {number} dx
   * @param {number} dy
   * @param {boolean} isLargeStep
   */
  nudgeSelectedVertex(dx, dy, isLargeStep) {
    this._manager.nudgeSelectedVertex(dx, dy, isLargeStep)
  }

  // Read-only vertex/midpoint coordinates for the shared spatial listbox.
  getVertexItems() {
    return this._manager.getVertexItems()
  }

  /** @param {number} index */
  selectVertex(index) {
    this._manager.selectVertex(index)
  }

  /** @param {number} index */
  insertVertexAtMidpoint(index) {
    this._manager.insertVertexAtMidpoint(index)
  }

  /** @param {{ coordinates: PlainGeometry['coordinates'] | Coordinate }} geometry */
  setGeometry(geometry) {
    this._manager.setGeometry(geometry)
  }

  // Record whether the in-progress shape can be finished, so the draw mode can block finish
  // gestures (double-click / click-to-close) while its latest check has failed.
  /** @param {boolean} canFinish */
  setCanFinish(canFinish) {
    this._manager._canFinish = canFinish
  }

  // The api entry points assign the session's onGeometryPreview callback to the adapter
  // (see validation/commitChecks.js's startCheckSession); store it on the manager so the
  // draw mode can veto placements synchronously.
  /** @param {PreviewValidator | undefined} fn */
  set _previewValidator(fn) {
    this._manager._previewValidator = fn
  }

  /** @returns {PreviewValidator | undefined} */
  get _previewValidator() {
    return this._manager._previewValidator
  }

  // Show/hide the dashed invalid stroke on the active sketch or edit feature.
  /** @param {boolean} invalid */
  setInvalid(invalid) {
    this._manager.setInvalid(invalid)
  }

  /** @param {FeatureId} id */
  get(id) {
    return this._manager.get(id)
  }

  // A directly-added Point (e.g. api/addFeature.js) skips draw_point's own icon-resolving
  // drawend handler, so it must be resolved here instead — mirrors MaplibreDrawAdapter.js.
  /** @param {DrawGeoJSONFeature} feature */
  add(feature) {
    const olFeature = this._manager.add(feature)
    if (feature.geometry?.type === 'Point' && hasSymbol(feature.properties)) {
      this._manager.updatePointSymbol(olFeature)
    }
    return olFeature
  }

  // Patches an existing feature's style properties (stroke/fill/strokeWidth or symbol-family
  // keys) and re-renders — setProperties() must not be called silently, since VectorSource
  // only redraws in response to the propertychange event that triggers. A key patched to
  // undefined is removed.
  /**
   * @param {FeatureId} id
   * @param {Record<string, unknown>} properties
   */
  setStyle(id, properties) {
    const olFeature = this._manager.store.getOL(id)
    if (!olFeature) {
      return
    }
    for (const [key, value] of Object.entries(properties)) {
      if (value === undefined) {
        olFeature.unset(key)
      }
    }
    olFeature.setProperties(definedOnly(properties))
    if (
      olFeature.getGeometry()?.getType() === 'Point' &&
      hasSymbol(olFeature.getProperties())
    ) {
      this._manager.updatePointSymbol(olFeature)
    }
  }

  /** @param {FeatureId | FeatureId[]} id */
  delete(id) {
    return this._manager.delete(id)
  }

  deleteAll() {
    return this._manager.deleteAll()
  }

  /** @param {boolean} bool */
  setSnapEnabled(bool) {
    this._snapEnabled = bool
    this._manager.snap?.setActive(this.isSnapEnabled())
  }

  // Snaps only while the user has snap on and it's available
  /** @param {boolean} bool */
  setSnapAvailable(bool) {
    this._snapAvailable = bool
    this._manager.snap?.setActive(this.isSnapEnabled())
  }

  /** @param {SnapLayer[] | null} [layers] */
  setSnapLayers(layers) {
    const translated = layers?.map((layer) =>
      layer === DRAW_OUTLINE_STYLE_LAYER ? this._manager._layer : layer
    )
    this._manager.snap?.setSnapLayers(translated)
  }

  isSnapEnabled() {
    return this._snapEnabled && this._snapAvailable
  }

  setFeatureProperty() {
    /* not implemented for OL */
  }

  /**
   * @param {string} property
   * @param {unknown} value
   */
  setDrawingPreviewProperty(property, value) {
    this._manager.setDrawingPreviewProperty(property, value)
  }

  // Merges data properties into an existing feature (a shallow merge; setStyle handles style)
  /**
   * @param {FeatureId} id
   * @param {Record<string, unknown>} properties
   */
  setProperties(id, properties) {
    this._manager.store.getOL(id)?.setProperties(properties)
  }

  /**
   * @template T
   * @param {string} type
   * @param {(detail: T) => void} handler
   */
  on(type, handler) {
    this._manager.on(type, handler)
  }

  /**
   * @template T
   * @param {string} type
   * @param {(detail: T) => void} handler
   */
  off(type, handler) {
    this._manager.off(type, handler)
  }

  remove() {
    this._cleanupOLDraw()
  }
}

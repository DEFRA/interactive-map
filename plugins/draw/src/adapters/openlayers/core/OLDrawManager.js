import VectorLayer from 'ol/layer/Vector.js'
import { createFeatureStore } from './featureStore.js'
import { createUndoStack } from '../../../utils/undoStack.js'
import { createStyles } from './styles.js'
import { resolveColors } from '../../../utils/resolveColors.js'
import { createSnapManager } from '../snap/snapManager.js'
import { createDrawMode } from '../draw/DrawMode.js'
import { createEditMode } from '../edit/EditMode.js'
import { createEditPointMode } from '../point/editPointMode.js'
import { createDrawPointMode } from '../point/drawPointMode.js'
import { resolvePointSymbol } from '../point/pointSymbolImages.js'
import { TOLERANCES } from '../defaults.js'
import { ADAPTER_EVENTS } from '../../../adapterEvents.js'
import { STYLES_CHANGED_EVENT } from './internalEvents.js'
import { logger } from '../../../../../../src/services/logger.js'

/** @import OLMap from 'ol/Map.js' */
/** @import Feature from 'ol/Feature.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { SnapController } from '../snap/snapManager.js' */
/** @import { DrawStyles } from './styles.js' */
/** @import { FeatureId } from './featureStore.js' */
/**
 * @import { AdapterModeOptions, DrawColors, DrawGeoJSONFeature, DrawModeInstance, InterfaceType, MapStyle,
 *   ModeOptions, OLMapProvider, OLPluginConfig, PlainGeometry, PreviewValidator, SymbolRegistry, UndoOp,
 *   UndoStack, VertexItems } from '../types.js'
 */

/**
 * Fields other modules set on the manager.
 *
 * @typedef {Object} ManagerExtras
 * @property {boolean} [_canFinish] - set by OLDrawAdapter.setCanFinish
 * @property {PreviewValidator} [_previewValidator] - set through OLDrawAdapter's _previewValidator
 * @property {number} [pointSymbolRefreshId] - set by point/pointSymbolImages.js
 */

/** @typedef {OLDrawManager & ManagerExtras} DrawManager */

/**
 * A listener on the internal event bus. Each event type has its own detail type, so the bus stores
 * listeners without one.
 *
 * @typedef {(detail: never) => void} EventHandler
 */

/**
 * Mode machine for the OL draw plugin.
 *
 * Owns the VectorSource/Layer, undo stack, and current mode instance.
 * Exposes a minimal on/off/emit event bus for internal plugin communication
 * (separate from the public eventBus used for consumer-facing events).
 *
 * Consumer-facing events are always emitted via eventBus by events.js after
 * listening to the manager's internal events.
 */
export class OLDrawManager {
  /**
   * @param {OLMap} map - OL map
   * @param {OLPluginConfig} [pluginConfig]
   * @param {Object} [symbols]
   * @param {OLMapProvider} [symbols.mapProvider] - registers and holds symbol images (OpenLayersProvider)
   * @param {SymbolRegistry} [symbols.symbolRegistry] - the app's symbol registry (services.symbolRegistry)
   */
  constructor(map, pluginConfig = {}, { mapProvider, symbolRegistry } = {}) {
    this._map = map
    this._pluginConfig = pluginConfig
    this.mapProvider = mapProvider
    this.symbolRegistry = symbolRegistry
    /** @param {string} imageId */
    this._getSymbolImage = (imageId) =>
      this.mapProvider?.getSymbolImage(imageId)
    /** @type {string} */
    this._mode = 'disabled'
    /** @type {DrawModeInstance | null} */
    this._modeInstance = null
    /** @type {Map<string, Set<EventHandler>>} */
    this._listeners = new Map()

    this.store = createFeatureStore()
    // The stack is cleared when a mode ends, so each mode reads back only the operations it pushed
    this.undoStack = /** @type {UndoStack<UndoOp>} */ (
      createUndoStack((length) => this.emit(ADAPTER_EVENTS.UNDO_CHANGE, length))
    )

    // Tracked (not just derived into colors/styles) so point/pointSymbolImages.js has a map
    // style to register a point's icon against on demand, independent of whatever triggered
    // the resolve.
    /** @type {MapStyle | null} */
    this.mapStyle = null

    /** @type {DrawColors} */
    this.colors = /** @type {DrawColors} */ (resolveColors(null, pluginConfig))
    /** @type {DrawStyles} */
    this.styles = createStyles(this.colors, this._getSymbolImage)
    /** @type {SnapController | null} */
    this.snap = createSnapManager(
      map,
      pluginConfig.snapLayers ?? null,
      this.colors,
      pluginConfig.snapRadius ?? TOLERANCES.snapRadius
    )

    this._layer = new VectorLayer({
      source: this.store.source,
      style: this.styles.createFeatureStyle(),
      zIndex: 100
    })
    this._layer.set('layerId', 'draw')
    // Tagged rather than left to `instanceof VectorLayer` on the reading side — a UMD
    // consumer loads the provider and this plugin as independently-bundled scripts, each
    // with its own copy of ol, so a class reference from one bundle never matches an
    // instance from another.
    this._layer.set('layerType', 'vector')
    map.addLayer(this._layer)
  }

  // --- Color / style updates ---

  /** @param {MapStyle} mapStyle */
  setMapStyle(mapStyle) {
    this.mapStyle = mapStyle
    this.colors = /** @type {DrawColors} */ (
      resolveColors(mapStyle, this._pluginConfig)
    )
    this.styles = createStyles(this.colors, this._getSymbolImage)
    this._layer.setStyle(this.styles.createFeatureStyle())
    this.store.source.changed()
    this.snap?.updateColors(this.colors)
    this.emit(STYLES_CHANGED_EVENT, this.styles)
  }

  // --- Internal event bus ---

  /**
   * @template T
   * @param {string} type
   * @param {(detail: T) => void} handler
   */
  on(type, handler) {
    if (!this._listeners.has(type)) {
      this._listeners.set(type, new Set())
    }
    // Set just above when missing
    ;/** @type {Set<EventHandler>} */ (this._listeners.get(type)).add(handler)
  }

  /**
   * @template T
   * @param {string} type
   * @param {(detail: T) => void} handler
   */
  off(type, handler) {
    this._listeners.get(type)?.delete(handler)
  }

  /**
   * @param {string} type
   * @param {unknown} [detail] - passed to each listener; the emitter and listeners of a type
   *   agree on its shape
   */
  emit(type, detail) {
    const handlers = this._listeners.get(type)
    // Array.from, not [...handlers] — see the comment in utils/eventBus.js:
    // under a loose-mode Babel build (Docusaurus's docs site), spreading a Set
    // compiles to [].concat(handlers), which doesn't flatten it — it appends
    // the whole Set as one non-function element, and handler(...) throws.
    if (handlers) {
      Array.from(handlers).forEach((handler) =>
        /** @type {(detail: unknown) => void} */ (handler)(detail)
      )
    }
  }

  // --- Mode machine ---

  /**
   * @param {string} modeName
   * @param {AdapterModeOptions} [options]
   */
  changeMode(modeName, options = {}) {
    this._modeInstance?.destroy()
    this._modeInstance = null
    this._mode = modeName

    const isDrawMode =
      modeName === 'draw_polygon' ||
      modeName === 'draw_line' ||
      modeName === 'draw_point' ||
      modeName === 'edit_vertex' ||
      modeName === 'edit_point'
    this.snap?.setIndicatorActive(isDrawMode)

    // OLDrawAdapter always passes the map provider, and the api entry points the container and
    // feature id, for every mode that uses them; only 'disabled' is entered without options
    const modeOptions = /** @type {ModeOptions} */ ({
      ...options,
      snap: this.snap
    })

    if (modeName === 'draw_polygon' || modeName === 'draw_line') {
      this._modeInstance = createDrawMode({
        map: this._map,
        manager: this,
        options: modeOptions
      })
    } else if (modeName === 'draw_point') {
      // Injected here (rather than imported directly by drawPointMode.js) so the mode only
      // ever calls options.resolvePointSymbol(...) and stays free of a direct dependency on
      // symbolRegistry/mapProvider — mirrors the ML adapter's own state.resolvePointSymbol
      // convention (see MaplibreDrawAdapter.js's changeMode).
      /** @type {ModeOptions} */
      const pointOptions = {
        ...modeOptions,
        resolvePointSymbol: (olFeature) => this.updatePointSymbol(olFeature)
      }
      this._modeInstance = createDrawPointMode({
        map: this._map,
        manager: this,
        options: pointOptions
      })
    } else if (modeName === 'edit_vertex') {
      this._modeInstance = createEditMode({
        map: this._map,
        manager: this,
        options: modeOptions
      })
    } else if (modeName === 'edit_point') {
      this._modeInstance = createEditPointMode({
        map: this._map,
        manager: this,
        options: modeOptions
      })
    } else {
      // disabled — no mode instance needed
    }
    // Reattach snap interaction after mode's interactions are added so it
    // processes pointermove first (OL: last-added interaction = first to handle events).
    this.snap?.reattach()
  }

  /** @returns {string} */
  getMode() {
    return this._mode
  }

  // --- High-level operations called by events.js ---

  done() {
    this._modeInstance?.done()
  }

  cancel() {
    this._modeInstance?.cancel()
    this.changeMode('disabled')
  }

  undo() {
    this._modeInstance?.undo()
  }

  // The draw modes have no deleteVertex, so it is called only when the mode has one
  deleteVertex() {
    this._modeInstance?.deleteVertex?.()
  }

  /**
   * @param {number} dx
   * @param {number} dy
   * @param {boolean} isLargeStep
   */
  nudgeSelectedVertex(dx, dy, isLargeStep) {
    this._modeInstance?.nudgeSelectedVertex?.(dx, dy, isLargeStep)
  }

  // Read-only vertex/midpoint coordinates for the shared spatial listbox.
  /** @returns {VertexItems} */
  getVertexItems() {
    return (
      this._modeInstance?.getVertexItems?.() ?? { vertices: [], midpoints: [] }
    )
  }

  /** @param {number} index */
  selectVertex(index) {
    this._modeInstance?.selectVertex?.(index)
  }

  /** @param {number} index */
  insertVertexAtMidpoint(index) {
    this._modeInstance?.insertVertexAtMidpoint?.(index)
  }

  // Replaces the edited shape as one undoable commit. Only the edit modes implement it.
  /** @param {{ coordinates: PlainGeometry['coordinates'] | Coordinate }} geometry */
  setGeometry(geometry) {
    this._modeInstance?.setGeometry?.(geometry)
  }

  // Show/hide the dashed invalid stroke on the active draw sketch or edit feature.
  /** @param {boolean} invalid */
  setInvalid(invalid) {
    this._modeInstance?.setInvalid?.(invalid)
  }

  // Tag the active draw sketch with a custom style property (e.g. split's
  // valid/invalid line colour). No-op in edit mode or without a mode instance.
  /**
   * @param {string} property
   * @param {unknown} value
   */
  setDrawingPreviewProperty(property, value) {
    this._modeInstance?.setDrawingPreviewProperty?.(property, value)
  }

  /** @param {InterfaceType} type */
  setInterfaceType(type) {
    this._modeInstance?.setInterfaceType?.(type)
    // Parity with the ML adapter: an explicit interface-type write is echoed on
    // the bus so events.js can relay it as draw:interfacetypechange.
    this.emit(ADAPTER_EVENTS.INTERFACE_TYPE_CHANGE, { interfaceType: type })
  }

  // Resolves a point's symbol icon in the background; a failure leaves the point without its
  // icon, so it's logged rather than lost.
  /** @param {Feature} olFeature */
  updatePointSymbol(olFeature) {
    // createOLDraw always creates the manager with the map provider
    resolvePointSymbol({
      manager: this,
      mapProvider: /** @type {OLMapProvider} */ (this.mapProvider),
      olFeature
    }).catch((error) =>
      logger.error(
        '[draw] failed to resolve point symbol',
        olFeature.getId(),
        error
      )
    )
  }

  // --- Feature store delegation ---

  /** @param {FeatureId} id */
  get(id) {
    return this.store.get(id)
  }

  /** @param {DrawGeoJSONFeature} geojsonFeature */
  add(geojsonFeature) {
    return this.store.add(geojsonFeature)
  }

  /** @param {FeatureId | FeatureId[]} id */
  delete(id) {
    return this.store.remove(id)
  }

  deleteAll() {
    return this.store.clear()
  }

  // --- Cleanup ---

  remove() {
    this._modeInstance?.destroy()
    this._modeInstance = null
    this.snap?.destroy()
    this.snap = null
    this.store.clear()
    this._map.removeLayer(this._layer)
    this._listeners.clear()
  }
}

import { MapProvider } from '../../mapProvider.js'
import { DEFAULTS, supportedShortcuts } from './defaults.js'
import { cleanCanvas, applyPreventDefaultFix } from './utils/maplibreFixes.js'
import { attachMapEvents } from './mapEvents.js'
import { attachAppEvents } from './appEvents.js'
import { getAreaDimensions, getCardinalMove, getBboxFromGeoJSON, getResolution, getPaddedBounds } from './utils/spatial.js'
import { createMapLabelNavigator } from './utils/labels.js'
import { updateHighlightedFeatures } from './utils/highlightFeatures.js'
import { queryFeatures } from './utils/queryFeatures.js'
import { setupHoverCursor } from './utils/hoverCursor.js'
import { SymbolImageVariants, getSymbolIconLayout } from './utils/symbolImages.js'
import { PatternImages } from './utils/patternImages.js'
/**
 * @import { Map as MaplibreMap, MapOptions, PaddingOptions } from 'maplibre-gl'
 * @import { MapProvider as MapProviderInterface, MapProviderConfig, MaplibreProviderConfig, MapProviderOptions,
 *   MapInitConfig, MapFeature, GeoJsonShape, HighlightFeature, HighlightStyle, SymbolStyle, MapStyleConfig,
 *   SymbolRegistry, PatternStyle, PatternRegistry, SizedSymbolDef, Sides } from '../../../src/types.js'
 * @import { HighlightMap } from './utils/highlightFeatures.js'
 */

/**
 * The MapLibre GL JS module.
 *
 * @typedef {typeof import('maplibre-gl')} MaplibreModule
 */

/**
 * The options the MapLibre provider is constructed with.
 *
 * @typedef {Omit<MapProviderOptions, 'mapProviderConfig'> & {
 *   mapProviderConfig?: Partial<MapProviderConfig> & MaplibreProviderConfig
 * }} MapLibreProviderOptions
 */

/**
 * MapLibre GL JS implementation of the MapProvider interface.
 *
 * @implements {MapProviderInterface}
 */
export default class MapLibreProvider extends MapProvider {
  /**
   * @param {MapLibreProviderOptions} options - Constructor options: the MapLibre GL JS module
   *   (`mapFramework`), provider configuration (`mapProviderConfig`), event name constants (`events`)
   *   and the event emitter for publishing map events (`eventBus`).
   */
  constructor ({ mapFramework, mapProviderConfig = {}, events, eventBus }) {
    super()
    // The provider's load() (index.js) returns the maplibre-gl module as mapFramework
    this.maplibreModule = /** @type {MaplibreModule} */ (mapFramework)
    this.events = events
    this.eventBus = eventBus
    this.capabilities = {
      supportedShortcuts,
      supportsMapSizes: true
    }
    /** @type {MapProviderConfig['crs'] | undefined} */
    this.crs = mapProviderConfig.crs
    // Spread all config properties onto the instance
    Object.assign(this, mapProviderConfig)
  }

  get name () {
    return 'MapLibreProvider'
  }

  /**
   * Initialize the map.
   *
   * @param {MapInitConfig} config - Map initialization configuration.
   * @returns {Promise<void>}
   */
  async initMap (config) {
    const { container, padding, mapStyle, mapSize, center, zoom, bounds, pixelRatio, ...initConfig } = config
    /** @type {string | undefined} */
    this.mapStyleId = mapStyle?.id
    /** @type {MapInitConfig['mapSize']} */
    this.mapSize = mapSize
    const { Map: MaplibreMap } = this.maplibreModule
    const { events, eventBus } = this

    // `padding` isn't a MapLibre map option: setPadding() below applies it. The app only
    // initialises the map once its container is mounted, so `container` is not null.
    const map = new MaplibreMap(/** @type {MapOptions} */ ({
      ...initConfig,
      container,
      style: mapStyle?.url,
      pixelRatio,
      padding,
      center,
      zoom,
      fadeDuration: 0,
      attributionControl: false,
      dragRotate: false,
      doubleClickZoom: false
    }))

    // Disable rotation
    map.touchZoomRotate.disableRotation()

    // map.showPadding = true
    /** @type {MaplibreMap} */
    this.map = map
    /** @type {SymbolImageVariants} */
    this.symbolImages = new SymbolImageVariants(map)
    /** @type {PatternImages} */
    this.patternImages = new PatternImages(map)

    // Set padding before bounds. The app only initialises the map once the padding is measured.
    this.map.setPadding(/** @type {Sides} */ (padding))

    // Set bounds after padding
    if (bounds) {
      map.fitBounds(bounds, { duration: 0 })
    }

    applyPreventDefaultFix(map)
    cleanCanvas(map)

    attachMapEvents({
      map,
      events,
      eventBus,
      getCenter: this.getCenter.bind(this),
      getZoom: this.getZoom.bind(this),
      getBounds: this.getBounds.bind(this),
      getResolution: this.getResolution.bind(this)
    })

    attachAppEvents({
      mapProvider: this,
      map,
      events,
      eventBus
    })

    // Add highlight layer after map load
    map.on('load', () => {
      this.labelNavigator = createMapLabelNavigator(map, mapStyle?.mapColorScheme, events, eventBus)
    })

    this.eventBus.emit(events.MAP_READY, {
      map: this.map,
      mapStyleId: this.mapStyleId,
      mapSize: this.mapSize,
      crs: this.crs
    })
  }

  /** @returns {boolean} */
  isBaseMapReady () {
    return Boolean(this.map?.getStyle())
  }

  /** Destroy the map and clean up resources. */
  destroyMap () {
    this.setHoverCursor([])
    this.mapEvents?.remove()
    this.appEvents?.remove()

    /** @type {{ remove: () => void } | null | undefined} */
    this.mapEvents = null
    /** @type {{ remove: () => void } | null | undefined} */
    this.appEvents = null

    this.map.remove()
  }

  /**
   * Set pointer cursor on the map canvas when hovering over any of the given layer IDs.
   * Call with an empty array to remove all hover cursor listeners.
   *
   * @param {string[]} layerIds
   */
  setHoverCursor (layerIds) {
    if (!this.map) {
      return
    }
    this._onHoverMove = setupHoverCursor(this.map, layerIds, this._onHoverMove)
  }

  // ==========================
  // Side-effects
  // ==========================

  /**
   * Set map view with optional center and zoom.
   *
   * @param {{ center?: [number, number], zoom?: number }} options - View options: center coordinates
   *   [lng, lat] and zoom level.
   */
  setView ({ center, zoom }) {
    this.map.flyTo({
      center: center || this.getCenter(),
      zoom: zoom || this.getZoom(),
      duration: this.map.isStyleLoaded() ? DEFAULTS.animationDuration : 0
    })
  }

  /**
   * Zoom in by delta.
   *
   * @param {number} zoomDelta - Amount to zoom in.
   */
  zoomIn (zoomDelta) {
    this.map.easeTo({
      zoom: this.getZoom() + zoomDelta,
      duration: DEFAULTS.animationDuration
    })
  }

  /**
   * Zoom out by delta.
   *
   * @param {number} zoomDelta - Amount to zoom out.
   */
  zoomOut (zoomDelta) {
    this.map.easeTo({
      zoom: this.getZoom() - zoomDelta,
      duration: DEFAULTS.animationDuration
    })
  }

  /**
   * Pan map by pixel offset [x, y]. Positive x pans right, positive y pans down.
   *
   * @param {[number, number]} offset - Pixel offset [x, y].
   */
  panBy (offset) {
    this.map.panBy(offset, { duration: DEFAULTS.animationDuration })
  }

  /**
   * Fit map view to the specified bounds or GeoJSON geometry.
   *
   * @param {[number, number, number, number] | GeoJsonShape} bounds - Bounds as [west, south, east, north], or a GeoJSON Feature, FeatureCollection, or geometry. Bbox is computed from GeoJSON using @turf/bbox.
   * @param {{ padding?: { top: number, right: number, bottom: number, left: number } }} [options] - `padding` is
   *   extra space in pixels kept around the bounds, inside the map's padding.
   */
  fitToBounds (bounds, { padding } = {}) {
    const bbox = Array.isArray(bounds) ? bounds : getBboxFromGeoJSON(bounds)
    const duration = this.map.isStyleLoaded() ? DEFAULTS.animationDuration : 0
    this.map.fitBounds(bbox, { duration, ...(padding && { padding }) })
  }

  /**
   * Set map padding as pixel insets from the top, bottom, left and right edges of the map.
   *
   * @param {{ top?: number, bottom?: number, left?: number, right?: number }} padding - Padding in pixels.
   */
  setPadding (padding) {
    // MapLibre's type requires at least one side; it accepts any of them being left out
    this.map.setPadding(/** @type {PaddingOptions} */ (padding))
  }

  // ==========================
  // Feature highlighting
  // ==========================

  /**
   * @experimental Update highlighted features on the map.
   *
   * @param {HighlightFeature[]} selectedFeatures - Features to highlight.
   * @param {HighlightFeature[]} activeFeatures - Features under the keyboard cursor.
   * @param {Record<string, HighlightStyle> | null} stylesMap - Style configuration for highlighting.
   * @returns {[number, number, number, number] | null}
   */
  updateHighlightedFeatures (selectedFeatures, activeFeatures, stylesMap) {
    const { LngLatBounds } = this.maplibreModule
    return updateHighlightedFeatures({ LngLatBounds, map: /** @type {HighlightMap} */ (this.map), selectedFeatures, activeFeatures, stylesMap, symbolImages: this.symbolImages })
  }

  // ==========================
  // Map label (keyboard-friendly)
  // ==========================

  /**
   * @experimental Highlight the next label in the specified direction for keyboard navigation.
   *
   * @param {string} direction - Direction to navigate (e.g., 'up', 'down', 'left', 'right').
   * @returns {string | null}
   */
  highlightNextLabel (direction) {
    return this.labelNavigator?.highlightNextLabel(direction) || null
  }

  /**
   * @experimental Highlight the label nearest to the map center.
   *
   * @returns {string | null}
   */
  highlightLabelAtCenter () {
    return this.labelNavigator?.highlightLabelAtCenter() || null
  }

  /**
   * @experimental Clear any highlighted label.
   *
   * @returns {null}
   */
  clearHighlightedLabel () {
    return this.labelNavigator?.clearHighlightedLabel() || null
  }

  // ==========================
  // Read-only getters
  // ==========================

  /**
   * Get current center coordinates [lng, lat].
   *
   * @returns {[number, number]}
   */
  getCenter () {
    const coord = this.map.getCenter()
    return [Number(coord.lng.toFixed(DEFAULTS.coordinatePrecision)), Number(coord.lat.toFixed(DEFAULTS.coordinatePrecision))]
  }

  /**
   * Get current zoom level.
   *
   * @returns {number}
   */
  getZoom () {
    return Number(this.map.getZoom().toFixed(DEFAULTS.coordinatePrecision))
  }

  /**
   * Get current bounds as [west, south, east, north].
   *
   * @returns {[number, number, number, number]}
   */
  getBounds () {
    return /** @type {[number, number, number, number]} */ (this.map.getBounds().toArray().flat(1))
  }

  /**
   * Query rendered features at a screen pixel position (x from left edge, y from top edge of viewport).
   *
   * @param {{ x: number, y: number }} point - Screen pixel position.
   * @param {{ radius?: number }} [options] - `radius` is the pixel radius to expand the query area. Results
   *   are sorted closest-first.
   * @returns {MapFeature[]}
   */
  getFeaturesAtPoint (point, options) {
    return queryFeatures(this.map, point, options)
  }

  /**
   * Return all features currently rendered on the given layers.
   *
   * @param {string[]} layerIds
   * @returns {MapFeature[]}
   */
  getVisibleFeatures (layerIds) {
    const presentLayers = layerIds.filter(id => this.map.getLayer(id))
    if (!presentLayers.length) {
      return []
    }
    return this.map.queryRenderedFeatures(undefined, { layers: presentLayers })
  }

  /**
   * Rasterises each symbol's normal, active and selected images, adds them to the map, and
   * records which active and selected image belongs to each normal one. Images the map already
   * has are reused.
   *
   * The pixel ratio is the device pixel ratio × map size scale factor, so symbols are
   * rasterised at the right resolution for the current device DPI and map size.
   *
   * @param {SymbolStyle[]} symbolConfigs - an array of symbol configs
   * @param {MapStyleConfig} mapStyle - Current map style config (provides id, selectedColor, haloColor)
   * @param {SymbolRegistry} symbolRegistry
   * @param {number} [pixelRatio] - defaults to the map's current pixel ratio
   * @returns {Promise<void>}
   */
  async addSymbolsToMap (symbolConfigs, mapStyle, symbolRegistry, pixelRatio = this.map.getPixelRatio() || 1) {
    return this.symbolImages.registerSymbols(symbolConfigs, mapStyle, symbolRegistry, pixelRatio)
  }

  /**
   * The icon-anchor and icon-offset layout properties that place a symbol image on its point.
   * icon-anchor has only 9 positions, so icon-offset makes up the difference to the symbol's
   * exact anchor.
   *
   * @param {SizedSymbolDef} symbolDef - a sized symbol definition (symbolRegistry.getSymbolDef)
   * @returns {{ 'icon-anchor': string, 'icon-offset': number[] }}
   */
  getSymbolIconLayout (symbolDef) {
    return getSymbolIconLayout(symbolDef)
  }

  /**
   * The imageId of a registered symbol's active (keyboard cursor) variant.
   *
   * @param {string} normalImageId
   * @returns {string|null}
   */
  getActiveSymbolImageId (normalImageId) {
    return this.symbolImages?.getActiveImageId(normalImageId) ?? null
  }

  /**
   * The imageId of a registered symbol's selected variant.
   *
   * @param {string} normalImageId
   * @returns {string|null}
   */
  getSelectedSymbolImageId (normalImageId) {
    return this.symbolImages?.getSelectedImageId(normalImageId) ?? null
  }

  /**
   * Rasterises each pattern's image and adds it to the map. Images the map already has are
   * reused.
   *
   * @param {PatternStyle[]} patternConfigs - an array of pattern configs
   * @param {string} mapStyleId
   * @param {PatternRegistry} patternRegistry
   * @param {number} [pixelRatio] - defaults to the map's current pixel ratio
   * @returns {Promise<void>}
   */
  async addPatternsToMap (patternConfigs, mapStyleId, patternRegistry, pixelRatio = this.map.getPixelRatio() || 1) {
    return this.patternImages.registerPatterns(patternConfigs, mapStyleId, patternRegistry, pixelRatio)
  }

  // ==========================
  // Spatial helpers
  // ==========================

  /**
   * Get the dimensions of the visible map area as a formatted string (e.g., '400m by 750m').
   *
   * @returns {string}
   */
  getAreaDimensions () {
    const { LngLatBounds } = this.maplibreModule
    return getAreaDimensions(getPaddedBounds(LngLatBounds, this.map)) // Use padded bounds
  }

  /**
   * Get cardinal direction and distance between two coordinates [lng, lat]. Returns a formatted string (e.g., 'north 400m' or 'south 400m, west 750m').
   *
   * @param {[number, number]} from - Start coordinates [lng, lat].
   * @param {[number, number]} to - End coordinates [lng, lat].
   * @returns {string}
   */
  getCardinalMove (from, to) {
    return getCardinalMove(from, to)
  }

  /**
   * Get map resolution in metres per pixel.
   *
   * @returns {number}
   */
  getResolution () {
    return getResolution(this.map.getCenter(), this.map.getZoom())
  }

  /**
   * Convert map coordinates [lng, lat] to screen pixel position (x from left edge, y from top edge of viewport).
   *
   * @param {[number, number]} coords - Map coordinates [lng, lat].
   * @returns {{ x: number, y: number }} Screen pixel position.
   */
  mapToScreen (coords) {
    return this.map.project(coords)
  }

  /**
   * Convert screen pixel position (x from left edge, y from top edge of viewport) to map coordinates [lng, lat].
   *
   * @param {{ x: number, y: number }} point - Screen pixel position.
   * @returns {[number, number]} Map coordinates [lng, lat].
   */
  screenToMap (point) {
    const { lng, lat } = this.map.unproject([point.x, point.y])
    return [lng, lat]
  }
}

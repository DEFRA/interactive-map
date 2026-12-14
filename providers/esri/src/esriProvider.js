// src/plugins/mapStyles/EsriProvider.jsx
import { MapProvider } from '../../mapProvider.js'
import './esriProvider.scss'
import esriConfig from '@arcgis/core/config.js'
import TileInfo from '@arcgis/core/layers/support/TileInfo.js'
import EsriMap from '@arcgis/core/Map.js'
import MapView from '@arcgis/core/views/MapView.js'
import VectorTileLayer from '@arcgis/core/layers/VectorTileLayer.js'
import Point from '@arcgis/core/geometry/Point.js'
import { defaults, supportedShortcuts } from './defaults.js'
import { attachAppEvents } from './appEvents.js'
import { attachMapEvents } from './mapEvents.js'
import {
  getAreaDimensions,
  getCardinalMove,
  getPaddedExtent
} from './utils/spatial.js'
import { queryVectorTileFeatures } from './utils/query.js'
import {
  getExtentFromFlatCoords,
  getPointFromFlatCoords,
  getBboxFromGeoJSON,
  padExtent
} from './utils/coords.js'
import { cleanDOM } from './utils/esriFixes.js'

/**
 * @import { Feature, FeatureCollection, Geometry } from 'geojson'
 * @import { MapFeature, MapInitConfig, MapProvider as MapProviderInterface, MapProviderOptions, ScreenPoint }
 *   from '../../../src/types.js'
 * @import { EsriProviderConfig } from './index.js'
 * @import { GoToTarget2D } from '@arcgis/core/views/types.js'
 * @import { ViewPadding } from '@arcgis/core/views/ui/types.js'
 * @import { SpatialReferenceProperties } from '@arcgis/core/geometry/SpatialReference.js'
 * @import SpatialReference from '@arcgis/core/geometry/SpatialReference.js'
 * @import Extent from '@arcgis/core/geometry/Extent.js'
 * @import { MapViewProperties } from '@arcgis/core/views/MapView.js'
 */

/**
 * An object whose `remove()` detaches the event listeners it was returned for.
 *
 * @typedef {{ remove: () => void }} EventHandles
 */

/**
 * Map provider for the ArcGIS Maps SDK for JavaScript, in British National Grid (EPSG:27700).
 *
 * @implements {MapProviderInterface}
 */
export default class EsriProvider extends MapProvider {
  /**
   * @param {Omit<MapProviderOptions, 'mapProviderConfig'> & {
   *   mapProviderConfig?: Partial<MapProviderOptions['mapProviderConfig']> & EsriProviderConfig
   * }} options
   */
  constructor({ mapProviderConfig = {}, events, eventBus }) {
    super()
    this.events = events
    this.eventBus = eventBus
    this.capabilities = {
      supportedShortcuts,
      supportsMapSizes: false
    }
    Object.assign(this, mapProviderConfig)

    // Initialize arrays to track event handles
    /** @type {EventHandles | []} */
    this.mapEventHandles = []
    /** @type {EventHandles | []} */
    this.appEventHandles = []
  }

  get name() {
    return 'EsriProvider'
  }

  /**
   * @this {EsriProvider & EsriProviderConfig} The constructor copies the provider configuration, including
   *   `setupConfig`, onto the provider.
   * @param {MapInitConfig} config
   * @returns {Promise<void>}
   */
  async initMap(config) {
    const { container, padding, mapStyle, mapSize, maxExtent } = config
    this.mapStyleId = mapStyle?.id
    this.mapSize = mapSize
    const { events, eventBus } = this

    if (this.setupConfig) {
      await this.setupConfig(esriConfig)
    }

    const baseTileLayer = new VectorTileLayer({
      id: 'baselayer',
      url: mapStyle.url,
      visible: true
    })
    const map = new EsriMap({ layers: [baseTileLayer] })
    const geometry = maxExtent ? getExtentFromFlatCoords(maxExtent) : null

    // maxExtent is not a MapView property; the constraints geometry limits the extent
    const view = new MapView(
      /** @type {MapViewProperties & { maxExtent?: [number, number, number, number] }} */ ({
        // The SDK's types expect a SpatialReference or its properties, not a WKID number
        spatialReference: /** @type {SpatialReferenceProperties} */ (
          /** @type {unknown} */ (27700)
        ),
        container,
        map,
        zoom: config.zoom,
        center: getPointFromFlatCoords(config.center),
        maxExtent,
        constraints: {
          // The SDK autocasts the spatial reference properties to a SpatialReference
          lods: TileInfo.create({
            spatialReference: /** @type {SpatialReference} */ (
              /** @type {unknown} */ ({ wkid: 27700 })
            )
          }).lods,
          snapToZoom: false,
          minZoom: config.minZoom,
          maxZoom: config.maxZoom,
          maxScale: 0,
          geometry,
          rotationEnabled: false
        },
        ui: { components: [] },
        popupEnabled: false
      })
    )

    cleanDOM(view.container)
    view.padding = /** @type {ViewPadding} */ (padding)

    // Uses bounds internally
    if (config.bounds) {
      view.when(() =>
        view.goTo(
          /** @type {Extent} */ (getExtentFromFlatCoords(config.bounds)),
          { duration: 0 }
        )
      ) // NOSONAR: goTo rejects when a newer move interrupts it
    }

    // Attach map events and store handles
    this.mapEventHandles = attachMapEvents({
      mapProvider: this,
      map,
      view,
      baseTileLayer,
      events,
      eventBus,
      getZoom: this.getZoom.bind(this),
      getCenter: this.getCenter.bind(this),
      getBounds: this.getBounds.bind(this),
      getResolution: this.getResolution.bind(this)
    })

    // Attach app events and store handles
    this.appEventHandles =
      attachAppEvents({
        baseTileLayer,
        events,
        eventBus
      }) || []

    // Save references
    /** @type {EsriMap | null} */
    this.map = map
    /** @type {MapView | null} */
    this.view = view
    this.baseTileLayer = baseTileLayer
  }

  _isBaseMapReady = false

  // destroyMap() removes these, but nothing assigns them: the handles are kept in mapEventHandles and
  // appEventHandles
  /** @type {EventHandles | null | undefined} */
  mapEvents
  /** @type {EventHandles | null | undefined} */
  appEvents

  /** @param {boolean} ready */
  setBaseMapReady(ready) {
    this._isBaseMapReady = ready
  }

  isBaseMapReady() {
    return this._isBaseMapReady
  }

  destroyMap() {
    this.mapEvents?.remove()
    this.appEvents?.remove()

    this.mapEvents = null
    this.appEvents = null

    if (this.view) {
      this.view.container = null
      this.view.destroy()
      this.view = null
    }

    if (this.map) {
      this.map.removeAll()
      this.map = null
    }
  }

  // ==========================
  // Side-effects
  // ==========================

  /**
   * @param {{ center?: [number, number], zoom?: number }} options
   */
  setView({ center, zoom }) {
    const view = /** @type {MapView} */ (this.view)
    view.animation?.destroy()
    const point = center
      ? new Point({
          x: center[0],
          y: center[1],
          spatialReference: { wkid: 27700 }
        })
      : view.center
    const target = { center: point, zoom: zoom ?? view.zoom }
    // The SDK's types put duration in goTo's options, not the target
    view.goTo(
      /** @type {GoToTarget2D} */ ({
        ...target,
        duration: defaults.animationDuration
      })
    ) // NOSONAR: goTo rejects when a newer move interrupts it
  }

  /** @param {number} zoomDelta */
  zoomIn(zoomDelta) {
    const view = /** @type {MapView} */ (this.view)
    view.animation?.destroy()
    view.goTo(
      /** @type {GoToTarget2D} */ ({
        zoom: view.zoom + zoomDelta,
        duration: defaults.animationDuration
      })
    ) // NOSONAR: goTo rejects when a newer move interrupts it
  }

  /** @param {number} zoomDelta */
  zoomOut(zoomDelta) {
    const view = /** @type {MapView} */ (this.view)
    view.animation?.destroy()
    view.goTo(
      /** @type {GoToTarget2D} */ ({
        zoom: view.zoom - zoomDelta,
        duration: defaults.animationDuration
      })
    ) // NOSONAR: goTo rejects when a newer move interrupts it
  }

  /** @param {[number, number]} offset */
  panBy(offset) {
    const view = /** @type {MapView} */ (this.view)
    const { x, y } = /** @type {ScreenPoint} */ (view.toScreen(view.center))
    const newPixel = { x: x + offset[0], y: y + offset[1] }
    const newCentre = view.toMap(newPixel)
    view.goTo(
      /** @type {GoToTarget2D} */ ({
        center: newCentre,
        duration: defaults.animationDuration
      })
    ) // NOSONAR: goTo rejects when a newer move interrupts it
  }

  /**
   * @param {[number, number, number, number] | Feature | FeatureCollection | Geometry} bounds
   * @param {{ padding?: { top: number, right: number, bottom: number, left: number } }} [options]
   */
  fitToBounds(bounds, { padding } = {}) {
    const view = /** @type {MapView} */ (this.view)
    const extent = /** @type {Extent} */ (
      Array.isArray(bounds)
        ? getExtentFromFlatCoords(bounds)
        : getBboxFromGeoJSON(bounds)
    )
    // defaults has no DELAY, so the duration is undefined and the SDK's default is used
    view.goTo(padding ? padExtent(extent, padding, view) : extent, {
      duration: /** @type {typeof defaults & { DELAY?: number }} */ (defaults)
        .DELAY
    }) // NOSONAR: goTo rejects when a newer move interrupts it
  }

  /** @param {{ top?: number, bottom?: number, left?: number, right?: number }} padding */
  setPadding(padding) {
    ;/** @type {MapView} */ (this.view).padding = /** @type {ViewPadding} */ (
      padding
    )
  }

  // ==========================
  // Feature highlighting
  // ==========================

  // updateHighlightedFeatures () {}

  // ==========================
  // Read-only getters
  // ==========================

  /** @returns {[number, number]} */
  getCenter() {
    const center = /** @type {MapView} */ (this.view).center
    return /** @type {[number, number]} */ (
      [center.x, center.y].map((n) => Math.round(n * 100) / 100)
    )
  }

  /** @returns {number} */
  getZoom() {
    return /** @type {MapView} */ (this.view).zoom
  }

  /** @returns {[number, number, number, number]} */
  getBounds() {
    const { xmin, ymin, xmax, ymax } = /** @type {MapView} */ (this.view).extent
    return /** @type {[number, number, number, number]} */ (
      [xmin, ymin, xmax, ymax].map((n) => Math.round(n * 100) / 100)
    )
  }

  /**
   * Hit-test the vector tile layers at a screen point.
   *
   * Unlike the other providers, this returns a Promise of vector tile hits (see `queryVectorTileFeatures`),
   * not `MapFeature[]`, so it does not meet the MapProvider contract. The cast keeps the declared type of the
   * contract until this is resolved.
   *
   * @param {ScreenPoint} point
   * @returns {MapFeature[]}
   */
  getFeaturesAtPoint(point) {
    return /** @type {MapFeature[]} */ (
      /** @type {unknown} */ (
        queryVectorTileFeatures(/** @type {MapView} */ (this.view), point)
      )
    )
  }

  /**
   * @param {string[]} _layerIds
   * @returns {MapFeature[]}
   */
  getVisibleFeatures(_layerIds) {
    return []
  }

  // ==========================
  // Spatial helpers
  // ==========================

  /** @returns {string} */
  getAreaDimensions() {
    return getAreaDimensions(
      getPaddedExtent(/** @type {MapView} */ (this.view))
    )
  }

  /**
   * @param {[number, number]} from
   * @param {[number, number]} to
   * @returns {string}
   */
  getCardinalMove(from, to) {
    return getCardinalMove(from, to)
  }

  /** @returns {number} */
  getResolution() {
    return /** @type {MapView} */ (this.view).resolution
  }

  /**
   * @param {[number, number]} coords
   * @returns {ScreenPoint}
   */
  mapToScreen(coords) {
    const point = /** @type {Point} */ (getPointFromFlatCoords(coords))
    const screenPoint = /** @type {ScreenPoint} */ (
      /** @type {MapView} */ (this.view).toScreen(point)
    )
    return { x: screenPoint.x, y: screenPoint.y }
  }

  /**
   * @param {ScreenPoint} point
   * @returns {[number, number]}
   */
  screenToMap(point) {
    const mapPoint = /** @type {MapView} */ (this.view).toMap(point)
    return [mapPoint.x, mapPoint.y]
  }
}

import { OpenLayersDataset } from './registry/openLayersDataset.js'
import { MapboxStyleLayerAdapter } from '../mapboxStyleLayerAdapter.js'
import {
  createDatasetSource,
  createDatasetLayer,
  resolveLayerStyle,
  readGeoJSONFeatures
} from './layerBuilders.js'
import { logger } from '../../../../../src/services/logger.js'

/**
 * @import { FeatureCollection } from 'geojson'
 * @import { PatternRegistry, SymbolRegistry } from '../../../../../src/types.js'
 * @import {
 *   DatasetDefinition, DatasetRegistry, DatasetsMapProvider, DynamicSourceChanges, OpenLayersDatasetsProvider,
 *   OpenLayersStyleContext, ResolvedDatasetStyle
 * } from '../../types.js'
 * @import { DatasetLayer, DatasetSource } from './layerBuilders.js'
 * @import OlFeature from 'ol/Feature.js'
 * @import VectorSource from 'ol/source/Vector.js'
 */

/**
 * OpenLayers implementation of the LayerAdapter interface for the datasets plugin.
 *
 * GeoJSON and vector tile datasets are both supported (see layerBuilders.createDatasetSource).
 * Pattern fills and symbols are both wired into OpenLayersDataset.getFlatStyle, registered ahead
 * of time here (see _registerPatterns/_registerSymbols) since getFlatStyle is synchronous.
 *
 * One OL layer per dataset/sublayer (see OpenLayersDataset's leafLayerIds), not up to three like
 * MapLibre — an ol/style/flat spec can combine fill+stroke (or an icon) for one feature in a
 * single layer. Sublayers of the same parent share one OL source (tracked by sourceId), each
 * with its own layer + filter-scoped style, mirroring how MapLibre sublayers share one source.
 *
 * @extends {MapboxStyleLayerAdapter<OpenLayersDatasetsProvider, OpenLayersDataset>}
 */
export default class OpenLayersLayerAdapter extends MapboxStyleLayerAdapter {
  /**
   * @param {DatasetsMapProvider} mapProvider - Map provider instance (e.g. OpenLayersProvider)
   * @param {SymbolRegistry} symbolRegistry
   * @param {PatternRegistry} patternRegistry
   * @param {DatasetRegistry} datasetRegistry - This plugin instance's dataset registry
   */
  constructor(mapProvider, symbolRegistry, patternRegistry, datasetRegistry) {
    // importLayerAdapter picks this adapter only for the OpenLayers provider, and initialiseDatasets
    // gives the registry this adapter's createDataset, so the registry holds OpenLayersDatasets
    super(
      /** @type {OpenLayersDatasetsProvider} */ (mapProvider),
      symbolRegistry,
      patternRegistry,
      /** @type {DatasetRegistry<OpenLayersDataset>} */ (datasetRegistry)
    )
    // sourceId → OL source, shared across sublayers of the same dataset
    /** @type {Map<string, DatasetSource>} */
    this._sourcesById = new Map()
    // leaf layer id (== dataset/sublayer id) → OL layer
    /** @type {Map<string, DatasetLayer>} */
    this._layersById = new Map()
    // initialiseDatasets.js passes this to datasetRegistry.attachCreateDataset unbound, then
    // calls it as datasetRegistry._createDataset(...) — bind so `this` still resolves here, not to
    // the dataset registry.
    this.createDataset = this.createDataset.bind(this)
  }

  /**
   * @param {DatasetDefinition} datasetDefinition
   * @param {DatasetRegistry<OpenLayersDataset>} datasetRegistry
   * @returns {OpenLayersDataset}
   */
  createDataset(datasetDefinition, datasetRegistry) {
    return new OpenLayersDataset(datasetDefinition, datasetRegistry)
  }

  // What layer styles are resolved against — see layerBuilders.js's resolveLayerStyle. Symbol
  // images live in the OL provider (registered by _registerSymbols), so a style reads them back
  // from there rather than from a module of its own.
  /** @returns {OpenLayersStyleContext} */
  get _styleContext() {
    return {
      mapStyleId: this._datasetRegistry.mapStyle?.id,
      pixelRatio: this._pixelRatio,
      patternRegistry: this._patternRegistry,
      symbolRegistry: this._symbolRegistry,
      getSymbolDataUri: (imageId) =>
        this._mapProvider.getSymbolDataUri(imageId),
      getPatternFill: (imageId) => this._mapProvider.getPatternFill(imageId),
      buildFilterEvaluator: (filter) =>
        this._mapProvider.buildFilterEvaluator(filter)
    }
  }

  // ─── Lifecycle ──────────────────────────────────────────────────────────────

  async init() {
    await Promise.all([this._registerPatterns(), this._registerSymbols()])
    this._datasetRegistry.forEachDataset((registryDataset) =>
      this._addLayers(registryDataset)
    )
  }

  destroy() {
    this._layersById.forEach((layer) => this._map.removeLayer(layer))
    this._layersById.clear()
    this._sourcesById.clear()
  }

  // OL's basemap swap (see providers/openlayers's appEvents.js) only replaces the base
  // tile layer — dataset layers are separate map.addLayer() entries and are never wiped, so
  // unlike MapLibre there's nothing to rebuild here, just colour tokens to re-resolve. Pattern
  // fg/bg colours can be mapStyle-keyed too, so re-registering (not just re-styling) is needed.
  async onMapStyleChange() {
    await Promise.all([this._registerPatterns(), this._registerSymbols()])
    this._datasetRegistry.forEachDataset((registryDataset) =>
      this._forEachLeafDataset(registryDataset, (leaf) => {
        this._setLayerStyle(leaf)
      })
    )
    this._reapplyHighlights()
  }

  // Plain fill-color/stroke layers don't depend on map size at all. But pattern fills (see
  // canvasPatternStyle.js) and symbols are rasterised at the map's *actual* pixelRatio to stay
  // genuinely crisp, so a pixelRatio change (map resize) needs a fresh rasterisation and a
  // re-applied style, the same way MapLibreLayerAdapter.onMapSizeChange re-rasterises
  // symbols/patterns at the new ratio.
  async onMapSizeChange() {
    const pixelRatio = this._pixelRatio
    await Promise.all([this._registerPatterns(), this._registerSymbols()])
    // A later size change has moved the map on to another ratio while these images were being
    // registered — its own call applies that ratio's styles, whose images may not be ready yet
    if (this._pixelRatio !== pixelRatio) {
      return
    }
    this._datasetRegistry.forEachDataset((registryDataset) =>
      this._forEachLeafDataset(registryDataset, (leaf) => {
        if (leaf.hasPattern || leaf.hasSymbol) {
          this._setLayerStyle(leaf)
        }
      })
    )
    this._reapplyHighlights()
  }

  // A selected/active dataset symbol's highlight is a separate overlay built from its images at
  // selection time (see the OL provider's highlightFeatures.js), and OL only redraws highlights
  // on its own basemap events — not when these styles change. So once the new images are in
  // place, redraw it from them; otherwise it keeps the old images (blurry after a map-size
  // change, the old colours after a style change) until the selection changes.
  _reapplyHighlights() {
    this._mapProvider.reapplyHighlights()
  }

  // ─── Dataset operations ─────────────────────────────────────────────────────
  // addDataset is inherited from MapboxStyleLayerAdapter.

  /**
   * @param {OpenLayersDataset} registryDataset
   * @returns {Promise<[void, void]>}
   */
  _registerPatternsAndSymbols(registryDataset) {
    return Promise.all([
      this._registerPatterns([registryDataset]),
      this._registerSymbols([registryDataset])
    ])
  }

  /** @param {string} datasetId */
  removeDataset(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (!registryDataset) {
      return
    }
    registryDataset.layerIds.forEach((layerId) => {
      const layer = this._layersById.get(layerId)
      if (layer) {
        this._map.removeLayer(layer)
        this._layersById.delete(layerId)
      }
    })

    const { sourceId } = registryDataset
    const sourceIsShared = this._datasetRegistry
      .topLevelDatasets()
      .some(
        (dataset) => dataset.id !== datasetId && dataset.sourceId === sourceId
      )
    if (!sourceIsShared) {
      this._sourcesById.delete(sourceId)
    }
  }

  /** @param {string} datasetId */
  async applyStyle(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (!registryDataset) {
      return
    }
    // A style change can introduce a pattern/symbol that wasn't previously configured.
    await this._registerPatternsAndSymbols(registryDataset)
    this._forEachLeafDataset(registryDataset, (leaf) => {
      if (this._layersById.has(leaf.id)) {
        this._setLayerStyle(leaf)
      } else {
        this._addLayers(leaf)
      }
    })
  }

  // ─── Feature operations ─────────────────────────────────────────────────────
  // Opacity/visibility methods are inherited from MapboxStyleLayerAdapter.

  /**
   * @param {string} layerId
   * @param {number} opacity
   */
  _setLayerOpacity(layerId, opacity) {
    this._layersById.get(layerId)?.setOpacity(opacity)
  }

  /**
   * @param {string} layerId
   * @param {'visible' | 'none'} visibility
   */
  _setLayerVisibility(layerId, visibility) {
    this._layersById.get(layerId)?.setVisible(visibility === 'visible')
  }

  // Hidden features are baked into flatStyle's filter (see OpenLayersDataset), so applying the
  // filter means recomputing and re-setting style rather than a separate declarative call like
  // MapLibre's map.setFilter.
  /** @param {string} datasetId */
  applyFeatureFilter(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (!registryDataset) {
      return
    }
    this._forEachLeafDataset(registryDataset, (leaf) => {
      this._setLayerStyle(leaf)
    })
  }

  /**
   * @param {string} datasetId
   * @param {FeatureCollection} geojson
   */
  setData(datasetId, geojson) {
    const { olSource, idStrategy } = this._getGeoJSONSource(datasetId) ?? {}
    if (!olSource) {
      return
    }
    olSource.clear()
    if (geojson?.features?.length) {
      olSource.addFeatures(readGeoJSONFeatures(geojson, idStrategy))
    }
  }

  /**
   * Add and remove features by id, leaving the rest of the dataset's features in place.
   * @param {string} datasetId
   * @param {DynamicSourceChanges} changes - Features to add, and IDs of features to remove
   */
  updateData(datasetId, { add, remove }) {
    const { olSource, idStrategy } = this._getGeoJSONSource(datasetId) ?? {}
    if (!olSource) {
      return
    }
    remove.forEach((featureId) => {
      const feature = olSource.getFeatureById(featureId)
      if (feature) {
        olSource.removeFeature(feature)
      }
    })
    if (add.length) {
      olSource.addFeatures(
        readGeoJSONFeatures(
          { type: 'FeatureCollection', features: add },
          idStrategy
        )
      )
    }
  }

  // ─── Private ─────────────────────────────────────────────────────────────────

  // The dataset's OL source, and how its GeoJSON features get their ids
  /**
   * @param {string} datasetId
   * @returns {{ olSource: VectorSource<OlFeature>, idStrategy: string | null } | null}
   */
  _getGeoJSONSource(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    // Only called for GeoJSON datasets (setData and dynamic sources), whose source is a VectorSource
    const olSource = /** @type {VectorSource<OlFeature> | undefined} */ (
      registryDataset && this._sourcesById.get(registryDataset.sourceId)
    )
    return olSource && registryDataset
      ? { olSource, idStrategy: registryDataset.idStrategy }
      : null
  }

  // Registers each pattern's fill with the OL provider ahead of time, at the map's current
  // pixelRatio, so resolveLayerStyle (synchronous) can find it already resolved — mirrors
  // MapLibreLayerAdapter's addPatternsAndSymbolsToMap, which likewise runs before _addLayers
  // reads the dataset's style. See canvasPatternStyle.js for how the fill is used.
  /** @param {OpenLayersDataset[]} [registryDatasets] */
  async _registerPatterns(
    registryDatasets = this._datasetRegistry.topLevelDatasets()
  ) {
    /** @type {ResolvedDatasetStyle[]} */
    const styles = []
    registryDatasets.forEach((registryDataset) =>
      this._forEachLeafDataset(registryDataset, (leaf) => {
        if (leaf.hasPattern) {
          styles.push(leaf.style)
        }
      })
    )
    if (styles.length) {
      await this._mapProvider.addPatternsToMap(
        styles,
        this._datasetRegistry.mapStyle?.id,
        this._patternRegistry,
        this._pixelRatio
      )
    }
  }

  // Rasterises and caches each symbol's icon image ahead of time, at the map's current
  // pixelRatio, so OpenLayersDataset.getFlatStyle (synchronous) can find it already resolved —
  // same convention as _registerPatterns.
  /** @param {OpenLayersDataset[]} [registryDatasets] */
  async _registerSymbols(
    registryDatasets = this._datasetRegistry.topLevelDatasets()
  ) {
    /** @type {ResolvedDatasetStyle[]} */
    const styles = []
    registryDatasets.forEach((registryDataset) =>
      this._forEachLeafDataset(registryDataset, (leaf) => {
        if (leaf.hasSymbol) {
          styles.push(leaf.style)
        }
      })
    )
    if (styles.length) {
      await this._mapProvider.addSymbolsToMap(
        styles,
        this._datasetRegistry.mapStyle,
        this._symbolRegistry,
        this._pixelRatio
      )
    }
  }

  // ol/style/flat's expression parser is stricter than MapLibre's filter dialect in some places
  // — e.g. its "in" operator requires a real array second argument, where MapLibre also accepts
  // a bare scalar. A hand-authored dataset filter written for MapLibre can hit this; catch per
  // dataset so one bad config can't take down every other dataset's layers.
  /** @param {OpenLayersDataset} registryDataset */
  _setLayerStyle(registryDataset) {
    const layer = this._layersById.get(registryDataset.id)
    if (!layer) {
      return
    }
    try {
      layer.setStyle(resolveLayerStyle(registryDataset, this._styleContext))
      // symbolMeta.imageId is only ever resolved for the 'normal' variant, but that's still
      // mapStyle-dependent (resolve() falls back to the scheme's own foreground/halo colours,
      // not just resolveActive/resolveSelected) — so onMapStyleChange (which calls this after
      // re-registering) needs this refreshed too, or highlightFeatures.js keeps reverse-mapping
      // from a stale, pre-switch base id forever (see layerBuilders.js's createDatasetLayer,
      // which sets this the same way when the layer is first built).
      if (registryDataset.hasSymbol) {
        layer.set(
          'symbolMeta',
          registryDataset.getSymbolMeta(this._styleContext)
        )
      }
    } catch (error) {
      // OL's expression parser throws an Error
      logger.warn(
        `OpenLayers datasets adapter: failed to build a style for dataset "${registryDataset.id}" — ${/** @type {Error} */ (error).message}`
      )
    }
  }

  /**
   * @param {OpenLayersDataset} registryDataset
   * @param {(leaf: OpenLayersDataset) => void} callback
   */
  _forEachLeafDataset(registryDataset, callback) {
    if (registryDataset.hasSublayers) {
      registryDataset.sublayers.forEach((sublayer) =>
        this._forEachLeafDataset(sublayer, callback)
      )
      return
    }
    callback(registryDataset)
  }

  // Wrapped the same way _setLayerStyle/_addLayers wrap style/layer construction: a malformed
  // dataset config (e.g. a bad tile URL) should log and skip that one dataset, not crash the
  // whole init()/forEachDataset loop for every other dataset sharing it.
  /**
   * @param {OpenLayersDataset} registryDataset
   * @returns {DatasetSource | null | undefined}
   */
  _getOrCreateSource(registryDataset) {
    const { sourceId } = registryDataset
    if (this._sourcesById.has(sourceId)) {
      return this._sourcesById.get(sourceId)
    }
    let olSource
    try {
      olSource = createDatasetSource(registryDataset)
    } catch (error) {
      // The OL source and tile grid constructors throw an Error
      logger.warn(
        `OpenLayers datasets adapter: failed to build a source for dataset "${registryDataset.id}" — ${/** @type {Error} */ (error).message}`
      )
      return null
    }
    if (olSource) {
      this._sourcesById.set(sourceId, olSource)
    }
    return olSource
  }

  /** @param {OpenLayersDataset} registryDataset */
  _addLayers(registryDataset) {
    if (registryDataset.hasSublayers) {
      // A sublayer's own geojson/tiles is always undefined (Dataset.tiles/geojson don't
      // inherit from parent) — the shared source can only be built from the parent's own
      // source descriptor, so create/cache it here before any sublayer looks it up by sourceId.
      this._getOrCreateSource(registryDataset)
      registryDataset.sublayers.forEach((sublayer) => this._addLayers(sublayer))
      return
    }
    if (!registryDataset.leafLayerIds.length) {
      return
    }
    const olSource = this._getOrCreateSource(registryDataset)
    if (!olSource) {
      return
    }
    let layer
    try {
      // See _setLayerStyle's comment: a flatStyle built from a hand-authored filter can throw.
      layer = createDatasetLayer(registryDataset, olSource, this._styleContext)
    } catch (error) {
      // OL's expression parser throws an Error
      logger.warn(
        `OpenLayers datasets adapter: failed to build a style for dataset "${registryDataset.id}" — ${/** @type {Error} */ (error).message}`
      )
      return
    }
    this._map.addLayer(layer)
    this._layersById.set(registryDataset.id, layer)
  }
}

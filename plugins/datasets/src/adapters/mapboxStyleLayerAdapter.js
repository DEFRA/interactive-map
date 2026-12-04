import { LayerAdapter } from './layerAdapter.js'

/**
 * @import { PatternRegistry, SymbolRegistry } from '../../../../src/types.js'
 * @import { MapboxStyleDataset } from '../registry/mapboxStyleDataset.js'
 * @import { DatasetRegistry, MaplibreDatasetsProvider, OpenLayersDatasetsProvider } from '../types.js'
 */

/**
 * The methods a MapboxStyleLayerAdapter subclass implements (see the class description).
 *
 * @template {MapboxStyleDataset} D
 * @typedef {Object} MapboxStyleLayerAdapterHooks
 * @property {(registryDataset: D) => Promise<unknown>} _registerPatternsAndSymbols
 * @property {(registryDataset: D) => void} _addLayers
 * @property {(layerId: string, opacity: number) => void} _setLayerOpacity
 * @property {(layerId: string, visibility: 'visible' | 'none') => void} _setLayerVisibility
 */

/**
 * Shared orchestration for adapters whose registry Dataset extends MapboxStyleDataset
 * (MapLibre, OpenLayers) — both fan a dataset out to layers via getLayersWith*, so
 * addDataset/applyDatasetOpacity/applyGlobalOpacity/applyDatasetVisibility/
 * applyGlobalVisibility are identical here. Esri has no such fan-out (one native layer per
 * dataset) and extends LayerAdapter directly instead.
 *
 * Concrete subclasses implement: _registerPatternsAndSymbols(registryDataset),
 * _addLayers(registryDataset), _setLayerOpacity(layerId, opacity) and
 * _setLayerVisibility(layerId, visibility).
 *
 * removeDataset/applyFeatureFilter/applyStyle/setData stay adapter-specific — they differ too
 * much (e.g. OpenLayers has no per-layer setFilter, so it rebuilds the whole style instead).
 *
 * @template {MaplibreDatasetsProvider | OpenLayersDatasetsProvider} P - the map provider
 * @template {MapboxStyleDataset} D - the registry's Dataset subclass
 */
export class MapboxStyleLayerAdapter extends LayerAdapter {
  /**
   * @param {P} mapProvider
   * @param {SymbolRegistry} symbolRegistry
   * @param {PatternRegistry} patternRegistry
   * @param {DatasetRegistry<D>} datasetRegistry - This plugin instance's dataset registry
   */
  constructor (mapProvider, symbolRegistry, patternRegistry, datasetRegistry) {
    super()
    /** @type {P} */
    this._mapProvider = mapProvider
    /** @type {P['map']} */
    this._map = mapProvider.map
    this._symbolRegistry = symbolRegistry
    this._patternRegistry = patternRegistry
    this._datasetRegistry = datasetRegistry
  }

  // Live — reflects the map's current pixelRatio, which can change on resize.
  /** @returns {number} */
  get _pixelRatio () {
    return this._map.getPixelRatio()
  }

  /** @param {string} datasetId */
  async addDataset (datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (!registryDataset) {
      return
    }
    // Every subclass implements the hooks (see the class description)
    const adapter = /** @type {this & MapboxStyleLayerAdapterHooks<D>} */ (this)
    await adapter._registerPatternsAndSymbols(registryDataset)
    adapter._addLayers(registryDataset)
  }

  /** @param {string} datasetId */
  applyDatasetOpacity (datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (registryDataset) {
      this._applyRegistryDatasetOpacity(registryDataset)
    }
  }

  /** @param {D} registryDataset */
  _applyRegistryDatasetOpacity (registryDataset) {
    // Every subclass implements the hooks (see the class description)
    const adapter = /** @type {this & MapboxStyleLayerAdapterHooks<D>} */ (this)
    registryDataset.getLayersWithOpacity().forEach(({ layerIds, opacity }) => {
      layerIds.forEach(layerId => adapter._setLayerOpacity(layerId, opacity))
    })
  }

  applyGlobalOpacity () {
    this._datasetRegistry.forEachDataset(registryDataset => this._applyRegistryDatasetOpacity(registryDataset))
  }

  /** @param {string} datasetId */
  applyDatasetVisibility (datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (registryDataset) {
      this._applyRegistryDatasetVisibility(registryDataset)
    }
  }

  /** @param {D} registryDataset */
  _applyRegistryDatasetVisibility (registryDataset) {
    // Every subclass implements the hooks (see the class description)
    const adapter = /** @type {this & MapboxStyleLayerAdapterHooks<D>} */ (this)
    registryDataset.getLayersWithVisibility().forEach(({ layerIds, visibility }) => {
      layerIds.forEach(layerId => adapter._setLayerVisibility(layerId, visibility))
    })
  }

  applyGlobalVisibility () {
    this._datasetRegistry.forEachDataset(registryDataset => this._applyRegistryDatasetVisibility(registryDataset))
  }
}

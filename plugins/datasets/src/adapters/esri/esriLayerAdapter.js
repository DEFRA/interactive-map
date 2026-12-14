import VectorTileLayer from '@arcgis/core/layers/VectorTileLayer.js'
import FeatureLayer from '@arcgis/core/layers/FeatureLayer.js'
import GroupLayer from '@arcgis/core/layers/GroupLayer.js'
import { LayerAdapter } from '../layerAdapter.js'
import { EsriDataset } from './registry/esriDataset.js'
import { logger } from '../../../../../src/services/logger.js'

/**
 * @import Layer from '@arcgis/core/layers/Layer.js'
 * @import { ReadonlyCollection } from '@arcgis/core/core/Collection.js'
 * @import { FeatureLayerProperties } from '@arcgis/core/layers/FeatureLayer.js'
 * @import { PatternRegistry, SymbolRegistry } from '../../../../../src/types.js'
 * @import { DatasetDefinition, DatasetRegistry, DatasetsMapProvider, EsriDatasetsProvider } from '../../types.js'
 */

/**
 * A layer collection with its `items` array, which this adapter reads but the ArcGIS typings
 * do not declare.
 *
 * @typedef {ReadonlyCollection<Layer> & { items?: Layer[] }} LayerCollection
 */

/**
 * A FeatureLayer renderer, as the ArcGIS API accepts it (a renderer object, or its JSON form).
 *
 * @typedef {FeatureLayerProperties['renderer']} FeatureLayerRenderer
 */

/**
 * @param {Layer} layer
 * @param {string[]} orderedDatasets - the dataset ids, in order
 * @returns {number}
 */
const getLayerSortOrder = (layer, orderedDatasets) => {
  if (layer.id === 'baseLayer') {
    return -Infinity
  }
  if (layer.id.includes('ketchLayer')) {
    return Infinity
  }
  // A layer of type 'group' is a GroupLayer
  const groupLayers = /** @type {LayerCollection | undefined} */ (
    /** @type {GroupLayer} */ (layer).layers
  )
  const layerId =
    layer.type === 'group' ? groupLayers?.items?.[0]?.id : layer.id
  return orderedDatasets.indexOf(/** @type {string} */ (layerId))
}

/**
 * Esri (ArcGIS) implementation of the LayerAdapter interface for the datasets plugin. Vector tile
 * datasets are VectorTileLayers (in a GroupLayer when they set an esriGroupId), styled through
 * their style layers; `FeatureService` datasets are FeatureLayers, styled with a renderer.
 */
export default class EsriLayerAdapter extends LayerAdapter {
  /**
   * @param {DatasetsMapProvider} mapProvider - Map provider instance (the Esri provider)
   * @param {SymbolRegistry} _symbolRegistry - not used
   * @param {PatternRegistry} _patternRegistry - not used
   * @param {DatasetRegistry} datasetRegistry - This plugin instance's dataset registry
   */
  constructor(mapProvider, _symbolRegistry, _patternRegistry, datasetRegistry) {
    super()
    // initialiseDatasets gives the registry this adapter's createDataset, so the registry holds
    // EsriDatasets
    this._datasetRegistry = /** @type {DatasetRegistry<EsriDataset>} */ (
      datasetRegistry
    )
    /** @type {Promise<void>} */
    this.ready = new Promise((resolve) => {
      /** @type {() => void} */
      this.resolveReady = resolve
    })
    // importLayerAdapter picks this adapter only for the Esri provider
    this._mapProvider = /** @type {EsriDatasetsProvider} */ (mapProvider)
    this._map = this._mapProvider.map

    // _mapVisibilityLayers is a map of datasetId to VectorTileLayer or FeatureLayer instances
    // it includes stand alone vectorTileLayers and vectorTileLayers that are part of a groupLayer
    // but does not include group layers themselves, which are tracked in _groupLayers
    /** @type {Record<string, VectorTileLayer | FeatureLayer>} */
    this._mapVisibilityLayers = {}

    // _mapOpacityLayers is a map of datasetId to mapLayers where opacity is applied
    // it includes featureLayers, vectorTileLayers and groupLayers
    // but does not include vectorTileLayers that are part of a groupLayer
    /** @type {Record<string, VectorTileLayer | FeatureLayer | GroupLayer>} */
    this._mapOpacityLayers = {}

    // _groupLayers is a map of esriGroupId to GroupLayer
    /** @type {Record<string, GroupLayer>} */
    this._groupLayers = {}
  }

  /**
   * @param {DatasetDefinition} datasetDefinition
   * @param {DatasetRegistry<EsriDataset>} datasetRegistry
   * @returns {EsriDataset}
   */
  createDataset(datasetDefinition, datasetRegistry) {
    return new EsriDataset(datasetDefinition, datasetRegistry)
  }

  async init() {
    try {
      await this._init()
    } finally {
      // Always settle `ready` so a failed layer doesn't block later toggles
      this.resolveReady()
    }
  }

  async _init() {
    const topLevelDatasets = this._datasetRegistry.topLevelDatasets()
    const visibleDatasets = topLevelDatasets.filter(
      (dataset) => dataset.visibility === 'visible'
    )
    const hiddenDatasets = topLevelDatasets.filter(
      (dataset) => dataset.visibility !== 'visible'
    )

    // ensure the datasets are added in order
    /**
     * @param {EsriDataset} registryDataset
     * @param {boolean} setVisibility
     * @returns {Promise<void>}
     */
    const _add = async (registryDataset, setVisibility) => {
      return this._addLayers(registryDataset)
        .then(() => {
          if (!setVisibility) {
            return
          }
          // A FeatureLayer for a FeatureService dataset (see _applyStyleLayerPaintProperties)
          const mapLayer = this._mapVisibilityLayers[registryDataset.id]
          registryDataset.sublayers?.forEach((sublayer) => {
            if (sublayer.visibility === 'visible') {
              this._applyStyleLayerPaintProperties(sublayer, mapLayer)
            }
          })
          // Apply style layer visibility immediately (not gated on `ready`, which only resolves
          // when init finishes) so hidden sublayers are never shown while the parent is made visible
          this._applyRegistryDatasetVisibility(registryDataset, true)
        })
        .catch(async (/** @type {unknown} */ error) => {
          // A failed layer must not stop the remaining datasets loading; drop it so later steps skip it
          logger.error(
            `Error adding layer for dataset ${registryDataset.id}:`,
            error
          )
          await this.removeDataset(registryDataset.id)
        })
    }

    // Add the visible datasets first - to speed up rendering
    for (const registryDataset of visibleDatasets) {
      await _add(registryDataset, true) // NOSONAR: Await inside a for loop is fine, parent function is async
    }

    // Reorder layers after adding the initially visible datasets
    this._reorderLayers()
    // Add the non-visible datasets next

    for (const registryDataset of hiddenDatasets) {
      await _add(registryDataset, false) // NOSONAR: Await inside a for loop is fine, parent function is async
    }

    // onMapStyleChange: handles showing and hiding sublayers based on the current mapStyle
    // and updating the paint properties of the layers based on the dataset/mapStyle style
    await this.onMapStyleChange()

    // Apply opacity to all layers
    await this.applyGlobalOpacity()

    // Finally show all layers that are visible based on the dataset/mapStyle visibility
    await Promise.all(
      topLevelDatasets.map((registryDataset) =>
        this.applyDatasetVisibility(registryDataset.id)
      )
    )
    this._reorderLayers()
  }

  _reorderLayers() {
    // Order: baseLayer first, then datasets by their registry order, then sketch layers last
    const allLayers = /** @type {LayerCollection | undefined} */ (
      this._map?.allLayers
    )?.items
    if (!allLayers?.length) {
      return
    }

    const orderedDatasets = this._datasetRegistry._orderedDatasets
    // A layer's parent is the map, the basemap, the ground or a group layer; only the last has a type
    const topLevelLayers = allLayers.filter(
      (layer) =>
        /** @type {{ type?: string } | null | undefined} */ (layer.parent)
          ?.type !== 'group'
    )
    const orderedLayers = [...topLevelLayers].sort(
      (a, b) =>
        getLayerSortOrder(a, orderedDatasets) -
        getLayerSortOrder(b, orderedDatasets)
    )
    orderedLayers.forEach((layer, index) => this._map.reorder(layer, index))
    // Finally reorder the items within the group layers
    this._reorderGroupLayers()
  }

  _reorderGroupLayers() {
    const orderedDatasets = this._datasetRegistry._orderedDatasets
    const groupLayers = Object.values(this._groupLayers)
    groupLayers.forEach((groupLayer) => {
      const children =
        /** @type {LayerCollection | undefined} */ (groupLayer?.allLayers)
          ?.items || []
      const orderedChildren = [...children]
        .filter(Boolean)
        .sort(
          (a, b) =>
            getLayerSortOrder(a, orderedDatasets) -
            getLayerSortOrder(b, orderedDatasets)
        )

      orderedChildren.forEach((layer, index) =>
        groupLayer?.reorder?.(layer, index)
      )
    })
  }

  /**
   * @param {string} esriGroupId
   * @returns {GroupLayer}
   */
  _addGroupLayer(esriGroupId) {
    // Either adds a new group layer to the map, or returns an existing one if it already exists
    if (!this._groupLayers[esriGroupId]) {
      const groupLayer = new GroupLayer({
        id: esriGroupId,
        opacity: 1,
        visible: true
      })
      this._groupLayers[esriGroupId] = groupLayer
      this._map.add(groupLayer)
    }
    return this._groupLayers[esriGroupId]
  }

  /**
   * @param {EsriDataset} registryDataset
   * @returns {Promise<FeatureLayer | null>}
   */
  async _addFeatureLayers(registryDataset) {
    const featureLayer = new FeatureLayer({
      id: registryDataset.id,
      // An Esri dataset's tiles is the service URL
      url: /** @type {string | undefined} */ (registryDataset.tiles),
      // The renderer is in the JSON form the ArcGIS API autocasts (see EsriDataset.renderer)
      renderer: /** @type {FeatureLayerRenderer} */ (registryDataset.renderer),
      opacity: 1,
      visible: false
    })
    this._mapVisibilityLayers[registryDataset.id] = featureLayer
    this._mapOpacityLayers[registryDataset.id] = featureLayer
    try {
      this._map.add(featureLayer)
      return featureLayer.when()
    } catch (error) {
      logger.error(
        `Error adding FeatureLayer for dataset ${registryDataset.id}:`,
        error
      )
    }
    return null
  }

  /**
   * @param {EsriDataset} registryDataset
   * @returns {Promise<FeatureLayer | VectorTileLayer | null>}
   */
  async _addLayers(registryDataset) {
    const { type, esriGroupId, tiles } = registryDataset
    if (!tiles) {
      return null
    }

    if (type === 'FeatureService') {
      return this._addFeatureLayers(registryDataset)
    }

    const vectorTileParent = esriGroupId
      ? this._addGroupLayer(esriGroupId)
      : this._map
    const vectorTileLayer = new VectorTileLayer({
      id: registryDataset.id,
      // An Esri dataset's tiles is the service URL
      url: /** @type {string | undefined} */ (registryDataset.tiles),
      opacity: 1,
      visible: false
    })
    this._mapVisibilityLayers[registryDataset.id] = vectorTileLayer
    // With an esriGroupId, the parent is the group layer
    this._mapOpacityLayers[registryDataset.id] = esriGroupId
      ? /** @type {GroupLayer} */ (vectorTileParent)
      : vectorTileLayer
    vectorTileParent.add(vectorTileLayer)
    return vectorTileLayer.when()
  }

  /** @param {string} datasetId */
  async addDataset(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (!registryDataset) {
      logger.warn(
        `addDataset called, but Dataset with id ${datasetId} not found in registry`
      )
      return
    }
    await this._addLayers(registryDataset)
    const { parentId } = registryDataset
    const vectorTileLayer = this._mapVisibilityLayers[parentId || datasetId]
    this._reorderLayers()
    this.applyDatasetOpacity(datasetId) // NOSONAR: Not changing for now as used in production
    this._applyStyleLayerPaintProperties(registryDataset, vectorTileLayer)
    this.applyDatasetVisibility(datasetId) // NOSONAR: Not changing for now as used in production
  }

  /** @param {string} datasetId */
  async removeDataset(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (!registryDataset) {
      return
    }
    const { esriGroupId } = registryDataset
    const vectorTileLayer = this._mapVisibilityLayers[datasetId]
    // If the dataset is part of a group layer, we need to remove it from the group layer
    const groupLayer = esriGroupId ? this._groupLayers[esriGroupId] : null
    const vectorTileParent = groupLayer || this._map

    if (vectorTileLayer) {
      // Remove the vectorTileLayer from the map or group layer
      vectorTileParent.remove(vectorTileLayer)
      // And remove the vectorTileLayer from the adapter's internal state
      delete this._mapVisibilityLayers[datasetId]
      delete this._mapOpacityLayers[datasetId]
    }

    // If the group layer has no more sublayers, we need to also remove the group layer from the map
    if (groupLayer?.layers.length === 0) {
      this._map.remove(groupLayer)
      // There is a group layer only for a dataset with an esriGroupId
      delete this._groupLayers[/** @type {string} */ (esriGroupId)]
    }
  }

  /**
   * @param {EsriDataset} registryDataset
   * @param {boolean} [immediate] - skips waiting for `ready`; only use it when the layer is known to be loaded
   */
  _applyRegistryDatasetVisibility(registryDataset, immediate = false) {
    // if this is a sublayer, we need to apply the visibility to the vectorTileLayers style sheet
    // if this is a top level dataset, we need to apply the visibility to the vectorTileLayer/ groupLayer itself
    const { id, isSublayer, parentId } = registryDataset
    const visible = registryDataset.visibility === 'visible'
    // A sublayer has a parentId
    const vectorTileLayer =
      this._mapVisibilityLayers[
        isSublayer ? /** @type {string} */ (parentId) : id
      ]
    if (!vectorTileLayer) {
      return
    }

    if (isSublayer) {
      this._applyStyleLayerVisibility(
        registryDataset,
        vectorTileLayer,
        immediate
      )
      // Don't apply the visibility change to the parent, since the parent may have other sublayers that are visible
      return
    }
    if (visible) {
      // No need to apply style layer visibility for datasets that are hidden
      registryDataset.sublayers.forEach((sublayer) =>
        this._applyStyleLayerVisibility(sublayer, vectorTileLayer, immediate)
      )
    }
    vectorTileLayer.visible = visible
  }

  /** @param {string} datasetId */
  async applyDatasetVisibility(datasetId) {
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (registryDataset) {
      this._applyRegistryDatasetVisibility(registryDataset)
    }
  }

  async applyGlobalVisibility() {
    await this.ready
    this._datasetRegistry.forEachDataset((registryDataset) =>
      this._applyRegistryDatasetVisibility(registryDataset)
    )
  }

  /** @param {string} datasetId */
  async applyDatasetOpacity(datasetId) {
    const vectorTileLayer = this._mapOpacityLayers[datasetId]
    const registryDataset = this._datasetRegistry.getDataset(datasetId)
    if (vectorTileLayer && registryDataset) {
      vectorTileLayer.opacity = registryDataset.opacity
    }
  }

  async applyGlobalOpacity() {
    Object.entries(this._mapOpacityLayers).forEach(
      ([datasetId, vectorTileLayer]) => {
        const registryDataset = this._datasetRegistry.getDataset(datasetId)
        if (registryDataset) {
          vectorTileLayer.opacity = registryDataset.opacity
        }
      }
    )
  }

  /**
   * @param {EsriDataset} registryDataset
   * @param {VectorTileLayer | FeatureLayer | undefined} vectorTileLayer
   * @param {boolean} [immediate] - skips waiting for `ready`; only use it when the vectorTileLayer is known to be loaded
   */
  _applyStyleLayerVisibility(
    registryDataset,
    vectorTileLayer,
    immediate = false
  ) {
    const { esriStyleLayerId } = registryDataset
    if (!esriStyleLayerId || !vectorTileLayer) {
      return
    }
    // Only vector tile datasets set an esriStyleLayerId; a FeatureService dataset that set one would
    // fail here, as a FeatureLayer has no style layers (a known issue)
    const styledLayer = /** @type {VectorTileLayer} */ (vectorTileLayer)

    if (immediate) {
      styledLayer.setStyleLayerVisibility(
        esriStyleLayerId,
        registryDataset.visibility
      )
      return
    }
    this.ready.then(() => {
      // NOSONAR
      styledLayer.setStyleLayerVisibility(
        esriStyleLayerId,
        registryDataset.visibility
      )
      this._applyStyleLayerPaintProperties(registryDataset, styledLayer)
    })
  }

  /**
   * @param {EsriDataset} registryDataset
   * @param {VectorTileLayer | FeatureLayer | undefined} vectorTileLayer
   */
  _applyStyleLayerPaintProperties(registryDataset, vectorTileLayer) {
    const { esriStyleLayerId, useServerStyle } = registryDataset
    if (useServerStyle || !esriStyleLayerId || !vectorTileLayer) {
      return
    }
    // Only vector tile datasets set an esriStyleLayerId; a FeatureService dataset that set one would
    // fail here, as a FeatureLayer has no style layers (a known issue)
    const styledLayer = /** @type {VectorTileLayer} */ (vectorTileLayer)
    /** @type {Record<string, unknown> | undefined} */
    const layerPaintProperties =
      styledLayer.getPaintProperties(esriStyleLayerId)
    if (layerPaintProperties) {
      styledLayer.setPaintProperties(
        esriStyleLayerId,
        registryDataset.applyLayerPaintProperties(layerPaintProperties)
      )
    }
  }

  async onMapStyleChange() {
    this._datasetRegistry.forEach((registryDataset) => {
      const { id, isSublayer, parent } = registryDataset

      // mapLayer could be a VectorTileLayer or a FeatureLayer, depending on the dataset type.
      // A sublayer has a parent.
      const mapLayer =
        this._mapVisibilityLayers[
          isSublayer ? /** @type {EsriDataset} */ (parent).id : id
        ]
      if (!mapLayer) {
        return
      }
      if (registryDataset.type === 'FeatureService') {
        // FeatureLayers don't have style layers, so we don't need to apply style layer visibility or paint properties
        const featureLayer = /** @type {FeatureLayer} */ (mapLayer)
        // The renderer is in the JSON form the ArcGIS API autocasts (see EsriDataset.renderer)
        featureLayer.renderer = /** @type {FeatureLayerRenderer} */ (
          registryDataset.renderer
        )
      } else {
        this._applyStyleLayerVisibility(registryDataset, mapLayer)
      }
    })
  }

  // onMapSizeChange is not applicable to the esriLayerAdapter
  async onMapSizeChange() {}

  // Remaining methods
  /** @param {...unknown} args */
  async applyFeatureFilter(...args) {
    console.log('TODO: applyFeatureFilter', args)
  }

  /** @param {...unknown} args */
  async setData(...args) {
    console.log('TODO: setData', args)
  }

  /** @param {...unknown} args */
  async applyStyle(...args) {
    console.log('TODO: applyStyle', args)
  }
}

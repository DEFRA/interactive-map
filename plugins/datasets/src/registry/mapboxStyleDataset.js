import { Dataset } from './dataset.js'
import { hashString } from '../../../../src/utils/hashString.js'

/** @import { FilterExpression } from '../index.js' */

/**
 * The layers a dataset renders to, with the value of one of the dataset's properties.
 *
 * @template {MapboxStyleDataset} D
 * @template {'visibility' | 'opacity' | 'filter'} K
 * @typedef {{ layerIds: string[] } & Pick<D, K>} LayersWithValue
 */

/**
 * Adds the Mapbox Style Spec's declarative model on top of Dataset: filter expressions,
 * the sources/layers split (sourceId/leafLayerIds/layerIds), and aggregating opacity/
 * visibility/filters across layers. Shared by MapLibre and OpenLayers (both speak this
 * expression dialect); Esri has no equivalent, so EsriDataset extends Dataset directly.
 */
export class MapboxStyleDataset extends Dataset {
  /** @returns {FilterExpression} */
  get _hiddenFeaturesIdExpression() {
    if (this.hasDynamicGeoJSON) {
      return this.dynamicGeoJSON.hiddenFeaturesIdExpression
    }
    if (this.idProperty) {
      return ['to-string', ['get', this.idProperty]]
    }
    return ['to-string', ['id']]
  }

  /** @returns {FilterExpression | null} */
  get _hiddenFeaturesFilter() {
    const hiddenFeatures = this.hiddenFeatures?.filter((id) => id !== -1)
    if (!hiddenFeatures?.length) {
      return null
    }
    return [
      '!',
      [
        'in',
        this._hiddenFeaturesIdExpression,
        ['literal', hiddenFeatures.map(String)]
      ]
    ]
  }

  /** @returns {FilterExpression | null} */
  get filter() {
    /** @type {FilterExpression} */
    const filter = ['all']
    if (this.parent?.filter) {
      filter.push(this.parent.filter)
    }
    if (this._datasetDefinition.filter) {
      filter.push(this._datasetDefinition.filter)
    }
    const hiddenFeaturesFilter = this._hiddenFeaturesFilter
    if (hiddenFeaturesFilter) {
      filter.push(hiddenFeaturesFilter)
    }
    if (filter.length === 1) {
      return null
    }
    // With one condition, filter[1] is that condition's expression
    return filter.length > 2
      ? filter
      : /** @type {FilterExpression} */ (filter[1])
  }

  // Layer ids this dataset renders to — override per adapter (MapLibre: up to 3; OL: at most 1).
  /** @returns {string[]} */
  get leafLayerIds() {
    return []
  }

  /** @returns {string[]} */
  get layerIds() {
    if (this.hasSublayers) {
      return this.sublayers
        .flatMap((sublayer) => sublayer.layerIds)
        .filter(Boolean)
    }
    return this.leafLayerIds
  }

  /**
   * @template {'visibility' | 'opacity' | 'filter'} K
   * @param {K} valueName
   * @param {false | 'hasHiddenFeatures'} [condition] - only include layers of datasets where this is true
   * @returns {Array<LayersWithValue<this, K>>}
   */
  getLayersWithValue(valueName, condition = false) {
    /** @type {Array<LayersWithValue<this, K>>} */
    const response = []
    if (condition === false || this[condition]) {
      const layerIds = this.leafLayerIds
      if (layerIds.length) {
        const value = this[valueName]
        response.push(
          /** @type {LayersWithValue<this, K>} */ ({
            layerIds,
            [valueName]: value
          })
        )
      }
    }

    if (this.hasSublayers) {
      this.sublayers.forEach((sublayer) => {
        if (condition === false || sublayer[condition]) {
          // A sublayer can legitimately contribute nothing (empty leafLayerIds).
          const [entry] = sublayer.getLayersWithValue(valueName)
          if (entry) {
            response.push(entry)
          }
        }
      })
    }
    return response
  }

  getLayersWithVisibility() {
    return this.getLayersWithValue('visibility')
  }

  getLayersWithOpacity() {
    return this.getLayersWithValue('opacity')
  }

  getLayersWithFilters() {
    return this.getLayersWithValue('filter', 'hasHiddenFeatures')
  }

  /** @returns {string} */
  get sourceId() {
    // A sublayer's parent is in the registry
    if (this.isSublayer) {
      return /** @type {this} */ (this.parent).sourceId
    }
    if (this.hasDynamicGeoJSON) {
      return this.dynamicGeoJSON.sourceId
    }
    if (this.tiles) {
      const tilesKey = Array.isArray(this.tiles)
        ? this.tiles.join(',')
        : this.tiles
      return `tiles-${hashString(tilesKey)}`
    }
    if (this.geojson) {
      if (typeof this.geojson === 'string') {
        return `geojson-${hashString(this.geojson)}`
      }
      return `geojson-${this.id}`
    }
    return `source-${this.id}`
  }
}

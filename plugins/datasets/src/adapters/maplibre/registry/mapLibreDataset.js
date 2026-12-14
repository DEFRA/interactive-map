import { MapboxStyleDataset } from '../../../registry/mapboxStyleDataset.js'
import { logger } from '../../../../../../src/services/logger.js'

/**
 * @import { FeatureCollection } from 'geojson'
 * @import { FilterExpression } from '../../../index.js'
 */

/**
 * A MapLibre source for a dataset. `tiles` is passed on as configured.
 *
 * @typedef {{
 *   type: 'vector',
 *   tiles: string | string[],
 *   minzoom: number,
 *   maxzoom: number,
 *   promoteId?: Record<string, string>
 * } | {
 *   type: 'geojson',
 *   data: string | FeatureCollection,
 *   promoteId?: string,
 *   generateId?: boolean
 * }} MaplibreDatasetSource
 */

/**
 * A MapLibre layer for a dataset, in the style spec's form.
 *
 * @typedef {Object} MaplibreDatasetLayer
 * @property {string | null} id
 * @property {'fill' | 'line' | 'symbol'} type
 * @property {string} source
 * @property {string | undefined} source-layer
 * @property {number | undefined} minzoom
 * @property {number | undefined} maxzoom
 * @property {Record<string, unknown>} layout
 * @property {Record<string, unknown>} [paint]
 * @property {FilterExpression} [filter]
 */

const MAX_TILE_ZOOM = 22

/**
 * MapLibre implementation of the shared Dataset registry model: up to three map layers (fill,
 * stroke and symbol) per dataset or sublayer.
 */
export class MapLibreDataset extends MapboxStyleDataset {
  /** @returns {string | null} */
  get fillLayerId() {
    if (this.hasSublayers) {
      return null
    }
    if (this.hasSymbol) {
      return null
    }
    if (this.hasFill) {
      return this.id
    }
    return null
  }

  /** @returns {string | null} */
  get strokeLayerId() {
    if (this.hasSublayers) {
      return null
    }
    if (this.hasSymbol) {
      return null
    }
    if (this.hasStroke) {
      return this.hasFill ? `${this.id}-stroke` : this.id
    }
    return null
  }

  /** @returns {string | null} */
  get symbolLayerId() {
    if (this.hasSublayers) {
      return null
    }
    if (this.hasSymbol) {
      return this.id
    }
    return null
  }

  /** @returns {string[]} */
  get leafLayerIds() {
    // filter(Boolean) drops the layers the dataset doesn't have (null ids)
    return /** @type {string[]} */ (
      [this.symbolLayerId, this.fillLayerId, this.strokeLayerId].filter(Boolean)
    )
  }

  /** @returns {{ promoteId?: string, generateId?: boolean }} */
  _geojsonIdStrategy() {
    if (this.idProperty) {
      return { promoteId: this.idProperty }
    }
    if (this.generateIds) {
      return { generateId: true }
    }
    // A URL string has no `features`, so `?.` gives undefined for it as well
    if (
      /** @type {FeatureCollection | undefined} */ (
        this.geojson
      )?.features?.some((f) => typeof f.id === 'string')
    ) {
      logger.warn(
        `Dataset "${this.id}" has GeoJSON features with string native IDs. MapLibre only surfaces integer native feature IDs through queryRenderedFeatures. Use idProperty to promote a string property instead.`
      )
    }
    return {}
  }

  /** @returns {MaplibreDatasetSource | null} */
  get source() {
    if (this.hasDynamicGeoJSON) {
      return this.dynamicGeoJSON.source
    }
    if (this.tiles) {
      /** @type {MaplibreDatasetSource & { type: 'vector' }} */
      const source = {
        type: 'vector',
        tiles: this.tiles,
        minzoom: this.minZoom || 0,
        maxzoom: this.maxZoom || MAX_TILE_ZOOM
      }
      if (this.idProperty && this.sourceLayer) {
        source.promoteId = { [this.sourceLayer]: this.idProperty }
      }
      return source
    }
    if (this.geojson) {
      return {
        type: 'geojson',
        data: this.geojson,
        ...this._geojsonIdStrategy()
      }
    }
    return null
  }

  // iconLayout: icon-anchor/icon-offset from MapLibreProvider.getSymbolIconLayout
  /**
   * @param {string} imageId - the symbol's registered image
   * @param {{ 'icon-anchor': string, 'icon-offset': number[] }} iconLayout
   * @returns {MaplibreDatasetLayer}
   */
  getSymbolSource(imageId, iconLayout) {
    return {
      id: this.symbolLayerId,
      type: 'symbol',
      source: this.sourceId,
      'source-layer': this.sourceLayer,
      minzoom: this.minZoom,
      maxzoom: this.maxZoom,
      layout: {
        visibility: this.visibility,
        'icon-image': imageId,
        ...iconLayout,
        'icon-allow-overlap': true
      },
      ...(this.filter ? { filter: this.filter } : {})
    }
  }

  /**
   * @param {Record<string, unknown>} paint
   * @returns {MaplibreDatasetLayer}
   */
  getFillSource(paint) {
    return {
      id: this.fillLayerId,
      type: 'fill',
      source: this.sourceId,
      'source-layer': this.sourceLayer,
      minzoom: this.minZoom,
      maxzoom: this.maxZoom,
      layout: { visibility: this.visibility },
      paint,
      ...(this.filter ? { filter: this.filter } : {})
    }
  }

  /**
   * @param {Record<string, unknown>} paint
   * @returns {MaplibreDatasetLayer}
   */
  getStrokeSource(paint) {
    return {
      id: this.strokeLayerId,
      type: 'line',
      source: this.sourceId,
      'source-layer': this.sourceLayer,
      minzoom: this.minZoom,
      maxzoom: this.maxZoom,
      layout: { visibility: this.visibility },
      paint,
      ...(this.filter ? { filter: this.filter } : {})
    }
  }
}

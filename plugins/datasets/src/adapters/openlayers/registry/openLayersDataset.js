import { MapboxStyleDataset } from '../../../registry/mapboxStyleDataset.js'
import { getValueForStyle } from '../../../../../../src/utils/getValueForStyle.js'

/**
 * @import { FlatStyle, Rule } from 'ol/style/flat.js'
 * @import { FeatureCollection } from 'geojson'
 * @import { FilterExpression } from '../../../index.js'
 * @import { OpenLayersStyleContext } from '../../../types.js'
 */

/**
 * The source an OpenLayers dataset reads from. A GeoJSON source's data is a FeatureCollection or a URL.
 *
 * @typedef {{ type: 'geojson', data: FeatureCollection | string }
 *   | {
 *     type: 'vector',
 *     tiles: string | string[],
 *     tileMatrixSet?: { origin: [number, number], extentAtZoom0: number },
 *     minzoom: number,
 *     maxzoom: number
 *   }
 * } OpenLayersDatasetSource
 */

/**
 * A flat style, or a single rule that applies it to the features that match the dataset's filter.
 *
 * @typedef {FlatStyle | Rule[]} OpenLayersFlatStyle
 */

const MAX_TILE_ZOOM = 22

/**
 * OpenLayers implementation of the shared Dataset registry model.
 *
 * Unlike MapLibre — where fill/stroke/symbol are always separate map layers because a
 * MapLibre layer has exactly one paint type — OL's style is an ol/style/flat spec that can
 * combine fill+stroke (or an icon) for one feature in a single layer. So a dataset/sublayer
 * here maps to at most one OL layer (see leafLayerIds), not up to three.
 *
 * Opacity and visibility are applied at the OL *layer* level (layer.setOpacity/setVisible) by
 * the adapter, not baked into the style — so, unlike MapLibre's getFillSource/getStrokeSource/
 * getSymbolSource paint objects, flatStyle carries no opacity/visibility properties.
 */
export class OpenLayersDataset extends MapboxStyleDataset {
  /** @returns {string[]} */
  get leafLayerIds() {
    if (this.hasSublayers) {
      return []
    }
    return this.hasFill || this.hasStroke || this.hasSymbol ? [this.id] : []
  }

  /** @returns {OpenLayersDatasetSource | null} */
  get source() {
    // Dynamic sources always start empty and are populated later via setData — the
    // MapLibre-shaped promoteId/generateId keys on dynamicGeoJSON.source don't apply to OL,
    // which has no source-level id-promotion concept (see idStrategy).
    if (this.hasDynamicGeoJSON) {
      return {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] }
      }
    }
    if (this.tiles) {
      return {
        type: 'vector',
        tiles: this.tiles,
        tileMatrixSet: this.tileMatrixSet,
        minzoom: this.minZoom || 0,
        maxzoom: this.maxZoom || MAX_TILE_ZOOM
      }
    }
    if (this.geojson) {
      return { type: 'geojson', data: this.geojson }
    }
    return null
  }

  /**
   * How to resolve each OL Feature's id from a GeoJSON feature, since ol/format/GeoJSON has no
   * MapLibre-style "promoteId" source option — a property can only be promoted to the feature's
   * id at ingestion time, by the layer builder, using this.
   * @returns {string|null} A feature property name to copy onto the OL feature's id, or null to
   *   use the GeoJSON feature's own native id (ol/format/GeoJSON's default).
   */
  get idStrategy() {
    // Mirrors _hiddenFeaturesIdExpression's own dynamicGeoJSON-first precedence: a dynamic
    // dataset's idProperty lives on its dynamicGeoJSON config, not the dataset definition
    // itself (see registry/dynamicGeoJson.js).
    if (this.hasDynamicGeoJSON) {
      return this.dynamicGeoJSON.idProperty || null
    }
    return this.idProperty || null
  }

  /**
   * Extends the shared Dataset.filter with a sourceLayer check when reading from a vector tile
   * source — several top-level datasets can point at the same tiles URL but each render only one
   * named layer within the tile (e.g. existing-fields/hedge-control both read
   * field_parcels_with_hedges_osgb36, but only field_parcels_osgb36/hedge_control respectively —
   * see layerBuilders.js's createDatasetSource for how they end up sharing one
   * VectorTileSource). MapLibre doesn't need this: its paint layers declare their own native
   * 'source-layer' property, entirely separate from `filter`. OL's vector tile layers have no
   * equivalent per-layer scoping, so it has to be folded into the same filter expression that's
   * evaluated for styling, checking the property ol/format/MVT's default layerName exposes it
   * under ('layer').
   * @returns {FilterExpression | null}
   */
  get filter() {
    const baseFilter = super.filter
    if (!this.sourceLayer) {
      return baseFilter
    }
    const sourceLayerFilter = ['==', ['get', 'layer'], this.sourceLayer]
    if (!baseFilter) {
      return sourceLayerFilter
    }
    return baseFilter[0] === 'all'
      ? [...baseFilter, sourceLayerFilter]
      : ['all', baseFilter, sourceLayerFilter]
  }

  // No filter → a plain FlatStyle applies unconditionally. With a filter (own filter and/or
  // hidden features), wrap in a single-rule array — OL renders nothing for features that
  // don't match, since there's no `else` rule. This is the same filter expression shape
  // MapLibre's Dataset.filter produces (get/in/literal/to-string/all/!), which OL's own
  // expression evaluator (ol/expr) shares operator-for-operator.
  /**
   * @param {FlatStyle} style
   * @returns {OpenLayersFlatStyle}
   */
  _wrapWithFilter(style) {
    // The filter is a style spec expression, which ol/expr evaluates (see above)
    const filter = /** @type {Rule['filter']} */ (this.filter)
    return filter ? [{ filter, style }] : style
  }

  /**
   * The resolved base (normal) symbol imageId + anchor for this dataset — layerBuilders.js tags
   * the OL layer with this so the OL provider's highlightFeatures.js can resolve a select/active
   * highlight image for it without reaching back into the datasets plugin's own registries, the
   * same way MapLibre's highlight code reads icon-image/icon-anchor straight off the rendered
   * style layer instead of re-deriving them.
   * @param {Pick<OpenLayersStyleContext, 'pixelRatio' | 'symbolRegistry'>} context - the adapter's style
   *   context: the map's current pixelRatio, which the image is rasterised at, and the symbol registry
   * @returns {{ imageId: string, anchor: number[], pixelRatio: number }|null}
   */
  getSymbolMeta({ pixelRatio, symbolRegistry }) {
    if (!this.hasSymbol) {
      return null
    }
    const imageId = symbolRegistry.getSymbolImageId(
      this.style,
      this._datasetRegistry.mapStyle,
      'normal',
      pixelRatio
    )
    if (!imageId) {
      return null
    }
    // A symbol image id is found only for a symbol with a definition
    const symbolDef =
      /** @type {NonNullable<ReturnType<typeof symbolRegistry.getSymbolDef>>} */ (
        symbolRegistry.getSymbolDef(this.style)
      )
    return { imageId, anchor: symbolDef.anchor, pixelRatio }
  }

  // The image is rasterised at the map's own pixelRatio and drawn at 1 / pixelRatio, i.e. one
  // image pixel per device pixel — any other ratio makes the browser resample it, which Chrome
  // does with visible aliasing. So, like patterns, symbols are re-registered on resize. Falls
  // back to an empty style (no icon at all) until the image has been rasterised ahead of time by
  // the adapter (image registration is async; this must stay synchronous). Reuses getSymbolMeta
  // rather than re-resolving getSymbolImageId/getSymbolDef itself — symbolRegistry.resolve()/
  // getSymbolDef() aren't free (colour resolution + hashing).
  /**
   * @param {OpenLayersStyleContext} context
   * @returns {OpenLayersFlatStyle}
   */
  _symbolStyle(context) {
    /** @type {FlatStyle} */
    const style = {}
    const meta = this.getSymbolMeta(context)
    const dataUri = meta && context.getSymbolDataUri(meta.imageId)
    if (dataUri) {
      style['icon-src'] = dataUri
      style['icon-anchor'] = meta.anchor
      style['icon-scale'] = 1 / context.pixelRatio
    }
    return this._wrapWithFilter(style)
  }

  /**
   * ol/style/flat FlatStyleLike for this dataset. A symbol dataset gets icon-src alone (see
   * _symbolStyle) — hasFill/hasStroke are false whenever hasSymbol is true, per the base Dataset.
   *
   * A pattern fill is never resolved here — it's built by canvasPatternStyle.js's genuinely
   * crisp CanvasPattern-based style instead (see layerBuilders.js's resolveLayerStyle), which
   * this getter knows nothing about. hasFill is also true for a pattern dataset (see base
   * Dataset.hasFill), so that's explicitly excluded here rather than emitting a meaningless
   * fill-color for it.
   * @param {OpenLayersStyleContext} context - the adapter's style context; symbol datasets use its
   *   pixelRatio, symbolRegistry and getSymbolDataUri (the OL provider's registered image lookup)
   * @returns {OpenLayersFlatStyle}
   */
  getFlatStyle(context) {
    if (this.hasSymbol) {
      return this._symbolStyle(context)
    }
    const mapStyleId = this._datasetRegistry.mapStyle?.id
    /** @type {FlatStyle} */
    const style = {}
    // hasFill and hasStroke mean the style has that colour, so a value is found for it
    if (this.hasFill && !this.hasPattern) {
      style['fill-color'] = /** @type {string} */ (
        getValueForStyle(this.style.fill, mapStyleId)
      )
    }
    if (this.hasStroke) {
      style['stroke-color'] = /** @type {string} */ (
        getValueForStyle(this.style.stroke, mapStyleId)
      )
      style['stroke-width'] = this.style.strokeWidth
      if (this.style.strokeDashArray) {
        style['stroke-line-dash'] = this.style.strokeDashArray
      }
    }
    return this._wrapWithFilter(style)
  }
}

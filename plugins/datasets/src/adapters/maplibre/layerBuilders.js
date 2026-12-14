import { getValueForStyle } from '../../../../../src/utils/getValueForStyle.js'
import { logger } from '../../../../../src/services/logger.js'

/**
 * @import { Map as MaplibreMap, AddLayerObject, GeoJSONSource } from 'maplibre-gl'
 * @import { SourceSpecification } from '@maplibre/maplibre-gl-style-spec'
 * @import { MapStyleConfig, PatternRegistry, SymbolRegistry } from '../../../../../src/types.js'
 * @import { MaplibreDatasetsProvider } from '../../types.js'
 * @import { MapLibreDataset } from './registry/mapLibreDataset.js'
 * @import { FeatureCollection } from 'geojson'
 */

/**
 * A source or layer spec, of which only the zoom range is read.
 *
 * @typedef {{ minzoom?: number, maxzoom?: number }} ZoomRange
 * @typedef {<T extends ZoomRange>(spec: T) => T} ZoomRangeConverter
 * @typedef {(zoom: number) => number} ZoomConverter
 */

/** @type {FeatureCollection} */
const EMPTY_FEATURE_COLLECTION = { type: 'FeatureCollection', features: [] }
const MIN_MAPLIBRE_ZOOM = 0
const MAX_MAPLIBRE_ZOOM = 24

// ─── Zoom ─────────────────────────────────────────────────────────────────────

/** @type {ZoomRangeConverter} */
const unchanged = (spec) => spec

/**
 * Converts an API zoom, which datasets use, to MapLibre's own. They only differ on a map in EPSG:27700.
 *
 * @param {MaplibreDatasetsProvider} mapProvider
 * @returns {ZoomConverter}
 */
const createZoomConverter = (mapProvider) =>
  mapProvider.zoomOffset
    ? (zoom) =>
        Math.min(
          Math.max(mapProvider.toMapLibreZoom(zoom), MIN_MAPLIBRE_ZOOM),
          MAX_MAPLIBRE_ZOOM
        )
    : (zoom) => zoom

/**
 * @template {ZoomRange} T
 * @param {T} spec
 * @param {ZoomConverter} convertZoom
 * @returns {T}
 */
const convertZoomRange = (spec, convertZoom) => ({
  ...spec,
  ...(spec.minzoom !== undefined && { minzoom: convertZoom(spec.minzoom) }),
  ...(spec.maxzoom !== undefined && { maxzoom: convertZoom(spec.maxzoom) })
})

/**
 * Converts a vector tile source's minzoom and maxzoom to MapLibre's own zooms.
 *
 * @param {MaplibreDatasetsProvider} mapProvider
 * @returns {ZoomRangeConverter}
 */
const createSourceZoomRangeConverter = (mapProvider) => {
  const convertZoom = createZoomConverter(mapProvider)
  return (spec) => convertZoomRange(spec, convertZoom)
}

/**
 * Converts a layer's minzoom and maxzoom to MapLibre's own zooms. A layer is hidden from its
 * maxzoom up, so a maxzoom at MapLibre's highest zoom is left off: the layer would otherwise
 * disappear at the map's closest zoom instead of never.
 *
 * @param {MaplibreDatasetsProvider} mapProvider
 * @returns {ZoomRangeConverter}
 */
const createLayerZoomRangeConverter = (mapProvider) => {
  const convertZoom = createZoomConverter(mapProvider)
  return (spec) => {
    const { maxzoom, ...converted } = convertZoomRange(spec, convertZoom)
    return /** @type {typeof spec} */ (
      maxzoom === undefined || maxzoom >= MAX_MAPLIBRE_ZOOM
        ? converted
        : { ...converted, maxzoom }
    )
  }
}

// ─── Source ───────────────────────────────────────────────────────────────────

/** @param {{ crs?: string }} mapProvider */
export const isLngLatMap = (mapProvider) =>
  !mapProvider.crs || mapProvider.crs === 'EPSG:4326'

// Each source's pending GeoJSON URL fetch. Replacing the source, or its data, makes a fetch stale.
/** @type {WeakMap<GeoJSONSource, object>} */
const pendingFetches = new WeakMap()

/**
 * Stops a pending GeoJSON URL fetch from replacing a source's data, as newer data has been set.
 *
 * @param {GeoJSONSource} source
 */
export const cancelPendingFetch = (source) => {
  pendingFetches.delete(source)
}

/**
 * Fetches a GeoJSON URL and passes its features, converted to lng/lat, to the source. The request
 * is transformed with the map's `transformRequest`, as MapLibre's own requests are.
 *
 * @param {MaplibreDatasetsProvider} mapProvider
 * @param {string} sourceId
 * @param {string} url
 */
const populateFromUrl = (mapProvider, sourceId, url) => {
  const { map } = mapProvider
  const source = /** @type {GeoJSONSource} */ (map.getSource(sourceId))
  const fetchToken = {}
  pendingFetches.set(source, fetchToken)
  const request = mapProvider.transformRequest?.(url, 'Source')
  fetch(request?.url ?? url, {
    headers: request?.headers,
    credentials: request?.credentials
  })
    .then((response) => {
      if (!response.ok) {
        throw new Error(`${response.status} ${response.statusText}`)
      }
      return response.json()
    })
    .then((/** @type {FeatureCollection} */ geojson) => {
      if (
        pendingFetches.get(source) !== fetchToken ||
        map.getSource(sourceId) !== source
      ) {
        return
      }
      pendingFetches.delete(source)
      source.setData(mapProvider.geojsonToLngLat(geojson)) // NOSONAR: this promise only signals completion and cannot reject; MapLibre reports failures through the map's error event
    })
    .catch((/** @type {Error} */ error) =>
      logger.warn(
        `MapLibre datasets adapter: failed to fetch geojson for source "${sourceId}" — ${error.message}`
      )
    )
}

/**
 * Adds a dataset's source. GeoJSON is given in the map's CRS, but MapLibre's sources take lng/lat,
 * so on a map in another CRS it's converted first. A GeoJSON URL is fetched here on such a map,
 * since MapLibre would read its coordinates as lng/lat.
 *
 * @param {MaplibreDatasetsProvider} mapProvider
 * @param {string} sourceId
 * @param {SourceSpecification} source
 */
const addSource = (mapProvider, sourceId, source) => {
  const { map } = mapProvider
  if (source.type === 'vector') {
    map.addSource(sourceId, createSourceZoomRangeConverter(mapProvider)(source))
    return
  }
  if (source.type !== 'geojson' || isLngLatMap(mapProvider)) {
    map.addSource(sourceId, source)
    return
  }
  if (typeof source.data === 'string') {
    map.addSource(sourceId, { ...source, data: EMPTY_FEATURE_COLLECTION })
    populateFromUrl(mapProvider, sourceId, source.data)
    return
  }
  map.addSource(sourceId, {
    ...source,
    data: mapProvider.geojsonToLngLat(source.data)
  })
}

// ─── Fill layer ───────────────────────────────────────────────────────────────

/**
 * @param {MaplibreMap} map
 * @param {MapLibreDataset} registryDataset
 * @param {string} mapStyleId
 * @param {PatternRegistry} patternRegistry
 * @param {number} [pixelRatio]
 * @param {ZoomRangeConverter} [toMapLibreZoomRange]
 */
export const addFillLayer = (
  map,
  registryDataset,
  mapStyleId,
  patternRegistry,
  pixelRatio = 1,
  toMapLibreZoomRange = unchanged
) => {
  const { hasFill, fillLayerId } = registryDataset
  if (!(hasFill && fillLayerId) || map.getLayer(fillLayerId)) {
    return
  }
  const patternImageId = patternRegistry.getPatternImageId(
    registryDataset.style,
    mapStyleId,
    pixelRatio
  )
  const paint = patternImageId
    ? {
        'fill-pattern': patternImageId,
        'fill-opacity': registryDataset.opacity
      }
    : {
        'fill-color': getValueForStyle(registryDataset.style.fill, mapStyleId),
        'fill-opacity': registryDataset.opacity
      }
  // The layer is in the style spec's form (the dataset's filter is a style spec expression)
  map.addLayer(
    /** @type {AddLayerObject} */ (
      toMapLibreZoomRange(registryDataset.getFillSource(paint))
    )
  )
}

// ─── Stroke layer ─────────────────────────────────────────────────────────────

/**
 * @param {MaplibreMap} map
 * @param {MapLibreDataset} registryDataset
 * @param {string} mapStyleId
 * @param {ZoomRangeConverter} [toMapLibreZoomRange]
 */
export const addStrokeLayer = (
  map,
  registryDataset,
  mapStyleId,
  toMapLibreZoomRange = unchanged
) => {
  const { hasStroke, strokeLayerId } = registryDataset

  // A dataset with a stroke has a stroke layer id
  if (!hasStroke || map.getLayer(/** @type {string} */ (strokeLayerId))) {
    return
  }
  const paint = {
    'line-color': getValueForStyle(registryDataset.style.stroke, mapStyleId),
    'line-width': registryDataset.style.strokeWidth,
    'line-opacity': registryDataset.opacity,
    ...(registryDataset.style.strokeDashArray
      ? { 'line-dasharray': registryDataset.style.strokeDashArray }
      : {})
  }
  const strokeSource = registryDataset.getStrokeSource(paint)
  // The layer is in the style spec's form (the dataset's filter is a style spec expression)
  map.addLayer(
    /** @type {AddLayerObject} */ (toMapLibreZoomRange(strokeSource))
  )
}

// ─── Symbol layer ─────────────────────────────────────────────────────────────

/**
 * @param {MaplibreDatasetsProvider} mapProvider
 * @param {MapLibreDataset} registryDataset
 * @param {MapStyleConfig} mapStyle
 * @param {SymbolRegistry} symbolRegistry
 * @param {number} pixelRatio
 */
export const addSymbolLayer = (
  mapProvider,
  registryDataset,
  mapStyle,
  symbolRegistry,
  pixelRatio
) => {
  const { map } = mapProvider
  const { hasSymbol, symbolLayerId } = registryDataset
  if (
    !hasSymbol ||
    !symbolRegistry ||
    !symbolLayerId ||
    map.getLayer(symbolLayerId)
  ) {
    return
  }
  const symbolDef = symbolRegistry.getSymbolDef(registryDataset.style)
  if (!symbolDef) {
    return
  }
  const imageId = symbolRegistry.getSymbolImageId(
    registryDataset.style,
    mapStyle,
    'normal',
    pixelRatio
  )
  if (!imageId) {
    return
  }
  const symbolSource = registryDataset.getSymbolSource(
    imageId,
    mapProvider.getSymbolIconLayout(symbolDef)
  )
  // The layer is in the style spec's form (the dataset's filter is a style spec expression)
  map.addLayer(
    /** @type {AddLayerObject} */ (
      createLayerZoomRangeConverter(mapProvider)(symbolSource)
    )
  )
}

// ─── Dataset layers ───────────────────────────────────────────────────────────

/**
 * Add all layers (and source if needed) for a dataset.
 * Returns the sourceId so the caller can track the datasetId → sourceId mapping.
 * @param {MaplibreDatasetsProvider} mapProvider - MapLibreProvider (its map, and symbol icon placement)
 * @param {MapLibreDataset} registryDataset
 * @param {MapStyleConfig & { id: string }} mapStyle - Current map style config (provides id, selectedColor,
 *   haloColor)
 * @param {SymbolRegistry} symbolRegistry
 * @param {PatternRegistry} patternRegistry
 * @param {number} pixelRatio - Device pixel ratio × map size scale factor
 * @returns {string | undefined} sourceId (undefined for a sublayer, whose dataset owns the source)
 */
export const addDatasetLayers = (
  mapProvider,
  registryDataset,
  mapStyle,
  symbolRegistry,
  patternRegistry,
  pixelRatio
) => {
  const { map } = mapProvider
  const { sourceId, source } = registryDataset
  if (source && !map.getSource(sourceId)) {
    // Known issue: a single `tiles` URL string is passed on as is, though MapLibre expects an array
    addSource(
      mapProvider,
      sourceId,
      /** @type {SourceSpecification} */ (source)
    )
  }
  const mapStyleId = mapStyle.id
  addSymbolLayer(
    mapProvider,
    registryDataset,
    mapStyle,
    symbolRegistry,
    pixelRatio
  )
  const toMapLibreZoomRange = createLayerZoomRangeConverter(mapProvider)
  addFillLayer(
    map,
    registryDataset,
    mapStyleId,
    patternRegistry,
    pixelRatio,
    toMapLibreZoomRange
  )
  addStrokeLayer(map, registryDataset, mapStyleId, toMapLibreZoomRange)

  if (registryDataset.sublayers?.length) {
    registryDataset.sublayers.forEach((sublayer) => {
      addDatasetLayers(
        mapProvider,
        sublayer,
        mapStyle,
        symbolRegistry,
        patternRegistry,
        pixelRatio
      )
    })
    return sourceId
  }

  if (registryDataset.isSublayer) {
    return undefined
  }
  return sourceId
}

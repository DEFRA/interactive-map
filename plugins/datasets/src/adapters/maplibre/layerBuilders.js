import { getValueForStyle } from '../../../../../src/utils/getValueForStyle.js'

/**
 * @import { Map as MaplibreMap, AddLayerObject } from 'maplibre-gl'
 * @import { SourceSpecification } from '@maplibre/maplibre-gl-style-spec'
 * @import { MapStyleConfig, PatternRegistry, SymbolRegistry } from '../../../../../src/types.js'
 * @import { MaplibreDatasetsProvider } from '../../types.js'
 * @import { MapLibreDataset } from './registry/mapLibreDataset.js'
 */

// ─── Fill layer ───────────────────────────────────────────────────────────────

/**
 * @param {MaplibreMap} map
 * @param {MapLibreDataset} registryDataset
 * @param {string} mapStyleId
 * @param {PatternRegistry} patternRegistry
 * @param {number} [pixelRatio]
 */
export const addFillLayer = (map, registryDataset, mapStyleId, patternRegistry, pixelRatio = 1) => {
  const { hasFill, fillLayerId } = registryDataset
  if (!(hasFill && fillLayerId) || map.getLayer(fillLayerId)) {
    return
  }
  const patternImageId = patternRegistry.getPatternImageId(registryDataset.style, mapStyleId, pixelRatio)
  const paint = patternImageId
    ? { 'fill-pattern': patternImageId, 'fill-opacity': registryDataset.opacity }
    : { 'fill-color': getValueForStyle(registryDataset.style.fill, mapStyleId), 'fill-opacity': registryDataset.opacity }
  // The layer is in the style spec's form (the dataset's filter is a style spec expression)
  map.addLayer(/** @type {AddLayerObject} */ (registryDataset.getFillSource(paint)))
}

// ─── Stroke layer ─────────────────────────────────────────────────────────────

/**
 * @param {MaplibreMap} map
 * @param {MapLibreDataset} registryDataset
 * @param {string} mapStyleId
 */
export const addStrokeLayer = (map, registryDataset, mapStyleId) => {
  const { hasStroke, strokeLayerId } = registryDataset

  // A dataset with a stroke has a stroke layer id
  if (!hasStroke || map.getLayer(/** @type {string} */ (strokeLayerId))) {
    return
  }
  const paint = {
    'line-color': getValueForStyle(registryDataset.style.stroke, mapStyleId),
    'line-width': registryDataset.style.strokeWidth,
    'line-opacity': registryDataset.opacity,
    ...(registryDataset.style.strokeDashArray ? { 'line-dasharray': registryDataset.style.strokeDashArray } : {})
  }
  const strokeSource = registryDataset.getStrokeSource(paint)
  // The layer is in the style spec's form (the dataset's filter is a style spec expression)
  map.addLayer(/** @type {AddLayerObject} */ (strokeSource))
}

// ─── Symbol layer ─────────────────────────────────────────────────────────────

/**
 * @param {MaplibreDatasetsProvider} mapProvider
 * @param {MapLibreDataset} registryDataset
 * @param {MapStyleConfig} mapStyle
 * @param {SymbolRegistry} symbolRegistry
 * @param {number} pixelRatio
 */
export const addSymbolLayer = (mapProvider, registryDataset, mapStyle, symbolRegistry, pixelRatio) => {
  const { map } = mapProvider
  const { hasSymbol, symbolLayerId } = registryDataset
  if (!hasSymbol || !symbolRegistry || !symbolLayerId || map.getLayer(symbolLayerId)) { return }
  const symbolDef = symbolRegistry.getSymbolDef(registryDataset.style)
  if (!symbolDef) { return }
  const imageId = symbolRegistry.getSymbolImageId(registryDataset.style, mapStyle, 'normal', pixelRatio)
  if (!imageId) { return }
  // The layer is in the style spec's form (the dataset's filter is a style spec expression)
  map.addLayer(/** @type {AddLayerObject} */ (
    registryDataset.getSymbolSource(imageId, mapProvider.getSymbolIconLayout(symbolDef))
  ))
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
export const addDatasetLayers = (mapProvider, registryDataset, mapStyle, symbolRegistry, patternRegistry, pixelRatio) => {
  const { map } = mapProvider
  const { sourceId, source } = registryDataset
  if (source && !map.getSource(sourceId)) {
    // Known issue: a single `tiles` URL string is passed on as is, though MapLibre expects an array
    map.addSource(sourceId, /** @type {SourceSpecification} */ (source))
  }
  const mapStyleId = mapStyle.id
  addSymbolLayer(mapProvider, registryDataset, mapStyle, symbolRegistry, pixelRatio)
  addFillLayer(map, registryDataset, mapStyleId, patternRegistry, pixelRatio)
  addStrokeLayer(map, registryDataset, mapStyleId)

  if (registryDataset.sublayers?.length) {
    registryDataset.sublayers.forEach(sublayer => {
      addDatasetLayers(mapProvider, sublayer, mapStyle, symbolRegistry, patternRegistry, pixelRatio)
    })
    return sourceId
  }

  if (registryDataset.isSublayer) {
    return undefined
  }
  return sourceId
}

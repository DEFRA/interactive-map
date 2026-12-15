// mapbox-gl-draw (MapLibre only) splits every layer into a `.cold`/`.hot` sibling pair — see
// providers/maplibre/src/utils/drawLayerBuckets.js. Inlined here (not imported) since this file
// stays provider-agnostic and OpenLayers has no such split.
/**
 * @import { MapFeature, ScreenPoint } from '../../../../src/types.js'
 * @import { InteractLayerConfig } from '../index.js'
 * @import { FeatureMatch, InteractMapProvider } from '../types.js'
 */

/** @type {Record<string, string>} */
const drawBucketSiblingSuffix = { '.cold': '.hot', '.hot': '.cold' }

/**
 * @param {string} layerId
 * @returns {string | null}
 */
const siblingLayerId = (layerId) => {
  for (const [suffix, sibling] of Object.entries(drawBucketSiblingSuffix)) {
    if (layerId.endsWith(suffix)) {
      return `${layerId.slice(0, -suffix.length)}${sibling}`
    }
  }
  return null
}

/**
 * Builds a map of layer id to layer config, including each draw layer's `.cold`/`.hot` sibling.
 *
 * @param {InteractLayerConfig[]} dataLayers
 * @returns {Record<string, InteractLayerConfig>}
 */
export const buildLayerConfigMap = (dataLayers) => {
  /** @type {Record<string, InteractLayerConfig>} */
  const map = {}
  for (const layer of dataLayers) {
    map[layer.layerId] = layer
    const sibling = siblingLayerId(layer.layerId)
    if (sibling) {
      map[sibling] = layer
    }
  }
  return map
}

/**
 * Queries the rendered features at a point, returning none if the query fails.
 *
 * @param {InteractMapProvider | null | undefined} mapProvider
 * @param {ScreenPoint} point
 * @param {{ radius?: number }} [options]
 * @returns {MapFeature[]}
 */
export const getFeaturesAtPoint = (mapProvider, point, options) => {
  try {
    return mapProvider?.getFeaturesAtPoint(point, options) || []
  } catch (err) {
    console.warn('Feature query failed:', err)
    return []
  }
}

/**
 * @param {MapFeature} feature
 * @returns {boolean}
 */
const isPointGeometry = (feature) => {
  const type = feature.geometry?.type
  return type === 'Point' || type === 'MultiPoint'
}

/**
 * Finds the feature on a selectable layer, preferring a point feature.
 *
 * @param {MapFeature[]} features
 * @param {Record<string, InteractLayerConfig>} layerConfigMap
 * @returns {FeatureMatch | null}
 */
export const findMatchingFeature = (features, layerConfigMap) => {
  const matched = features.filter((f) => layerConfigMap[f.layer?.id])
  const pointMatch = matched.find(isPointGeometry)
  if (pointMatch) {
    return { feature: pointMatch, config: layerConfigMap[pointMatch.layer.id] }
  }
  const first = matched[0]
  return first
    ? { feature: first, config: layerConfigMap[first.layer.id] }
    : null
}

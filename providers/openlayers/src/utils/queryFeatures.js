import GeoJSON from 'ol/format/GeoJSON.js'
import TileState from 'ol/TileState.js'
import { renderFeatureToGeoJSON } from './vtTileFragments.js'
import { buildFilterEvaluator } from './filterEvaluator.js'

/**
 * @import OlMap from 'ol/Map.js'
 * @import Feature from 'ol/Feature.js'
 * @import { FeatureLike } from 'ol/Feature.js'
 * @import OlGeometry from 'ol/geom/Geometry.js'
 * @import BaseLayer from 'ol/layer/Base.js'
 * @import RenderFeature from 'ol/render/Feature.js'
 * @import { MapFeature, ScreenPoint } from '../../../../src/types.js'
 * @import { MapboxStyleLayer, TaggedVectorLayer, TaggedVectorTileLayer } from '../types.js'
 */

const CRS = 'EPSG:27700'

const geoJsonFormat = new GeoJSON({
  dataProjection: CRS,
  featureProjection: CRS
})

// Layers are classified by a `layerType` tag ('vector' | 'vectorTile') set at creation,
// not `instanceof VectorLayer`/`VectorTileLayer` — a UMD consumer loads this provider and
// other plugins (e.g. draw) as independently-bundled scripts, each with its own copy of
// ol, so a class reference from this bundle never matches an instance built by another.

// Mirror MapLibre's fallback: use property hash when feature has no explicit MVT ID.
// This deduplicates tile-split fragments that share the same properties.
/**
 * @param {FeatureLike} feature
 * @returns {string | number}
 */
const getVtFeatureId = (feature) => {
  const id = feature.getId()
  if (id !== null && id !== undefined) {
    return id
  }
  const props = { ...feature.getProperties() }
  delete props['mapbox-layer']
  return JSON.stringify(props)
}

// Shared result shape for a real ol/Feature identified by an OL layer's own layerId — used by
// plain 'vector' layers and by tiles-backed datasets, as opposed to draw-ol's basemap MVT tiles
// (RenderFeatures identified via a 'mapbox-layer' object instead).
/**
 * @param {MapFeature[]} results
 * @param {Set<string>} seenKeys
 * @param {string | undefined} layerId
 * @param {Feature} feature
 */
const pushLayerIdResult = (results, seenKeys, layerId, feature) => {
  if (!layerId) {
    return
  }
  // Property-hash fallback so distinct id-less features sharing a source don't collide.
  const key = `${layerId}:${getVtFeatureId(feature)}`
  if (seenKeys.has(key)) {
    return
  }
  seenKeys.add(key)
  results.push({
    id: feature.getId(),
    layer: { id: layerId },
    // A feature on the map has a geometry
    geometry: geoJsonFormat.writeGeometryObject(
      /** @type {OlGeometry} */ (feature.getGeometry())
    ),
    properties: feature.getProperties()
  })
}

/**
 * @param {MapFeature[]} results
 * @param {Set<string>} seenKeys
 * @param {MapboxStyleLayer} mapboxLayer
 * @param {RenderFeature} feature
 */
const pushMapboxLayerResult = (results, seenKeys, mapboxLayer, feature) => {
  const styleLayerId = mapboxLayer?.id
  // background-type layers have no features in MapLibre — skip to match behaviour
  if (!styleLayerId || mapboxLayer?.type === 'background') {
    return
  }
  const key = `${styleLayerId}:${getVtFeatureId(feature)}`
  if (seenKeys.has(key)) {
    return
  }
  seenKeys.add(key)
  results.push({
    id: feature.getId(),
    layer: { id: styleLayerId },
    geometry: renderFeatureToGeoJSON(feature),
    properties: feature.getProperties()
  })
}

// Two different vector-tile producers share the 'vectorTile' layerType tag: draw-ol's basemap
// MVT tiles (carry a 'mapbox-layer' object) and tiles-backed datasets (carry 'layerId' instead).
/**
 * @param {MapFeature[]} results
 * @param {Set<string>} seenKeys
 * @param {BaseLayer} layer
 * @param {FeatureLike} feature
 */
const pushVectorTileResult = (results, seenKeys, layer, feature) => {
  /** @type {MapboxStyleLayer | undefined} */
  const mapboxLayer = feature.get('mapbox-layer')
  if (mapboxLayer) {
    pushMapboxLayerResult(
      results,
      seenKeys,
      mapboxLayer,
      /** @type {RenderFeature} */ (feature)
    )
    return
  }
  pushLayerIdResult(
    results,
    seenKeys,
    layer.get('layerId'),
    /** @type {Feature} */ (feature)
  )
}

/**
 * Returns the features at a screen pixel position, closest first, one per feature per layer.
 *
 * @param {OlMap} map
 * @param {ScreenPoint | null | undefined} point
 * @param {{ radius?: number }} [options]
 * @returns {MapFeature[]}
 */
export const queryFeatures = (map, point, options = {}) => {
  if (!point) {
    return []
  }
  const { radius = 10 } = options
  const pixel = [point.x, point.y]
  /** @type {MapFeature[]} */
  const results = []
  /** @type {Set<string>} */
  const seenKeys = new Set()

  map.forEachFeatureAtPixel(
    pixel,
    (feature, layer) => {
      if (layer.get('layerType') === 'vectorTile') {
        pushVectorTileResult(results, seenKeys, layer, feature)
      } else if (
        layer.get('layerType') === 'vector' &&
        !layer.get('_highlight')
      ) {
        pushLayerIdResult(
          results,
          seenKeys,
          layer.get('layerId'),
          /** @type {Feature} */ (feature)
        )
      } else {
        // other layer types (e.g. TileLayer), or a highlight overlay — skip
      }
    },
    { hitTolerance: radius }
  )

  return results
}

/**
 * Returns every currently visible feature for the given layer ids, in the same
 * { id, layer: { id }, geometry, properties } shape queryFeatures() above uses — mirrors
 * MapLibre's map.queryRenderedFeatures(undefined, { layers }). Used by the interact plugin's
 * Features list (collectVisibleFeatures in useSpatialList.js) to find selectable/labelled
 * features without requiring a click.
 *
 * VectorTileLayer features come from currently-loaded tiles, the same source
 * collectTileFragments() reads (see vtTileFragments.js) — OL only loads tiles for the current
 * viewport (plus a small buffer), so "loaded" is a reasonable proxy for "visible" without a
 * separate extent check. A single logical feature can be split across tile boundaries, so
 * fragments are deduplicated the same way queryFeatures() does above.
 * VectorLayer features come directly from the source's current-viewport extent.
 *
 * Both branches also apply each layer's own tagged filter (see buildFilterEvaluator), since
 * reading straight off the source/tiles has no other way to isolate a shared source's sibling
 * sublayers.
 *
 * @param {OlMap} map
 * @param {string[]} layerIds
 * @returns {MapFeature[]}
 */
export const getVisibleFeatures = (map, layerIds) => {
  const wanted = new Set(layerIds)
  /** @type {MapFeature[]} */
  const results = []
  /** @type {Set<string>} */
  const seenKeys = new Set()
  const extent = map.getView().calculateExtent(map.getSize())

  map.getLayers().forEach((mapLayer) => {
    if (mapLayer.get('layerType') === 'vectorTile') {
      const sourceTiles = /** @type {TaggedVectorTileLayer} */ (
        mapLayer
      ).getSource()?.sourceTiles_
      if (!sourceTiles) {
        return
      }
      const layerId = mapLayer.get('layerId')
      const matchesFilter = buildFilterEvaluator(mapLayer.get('filter'))
      Object.values(sourceTiles).forEach((tile) => {
        if (tile.getState() !== TileState.LOADED) {
          return
        }
        // A loaded tile has its features
        const features = /** @type {FeatureLike[]} */ (tile.getFeatures())
        features.forEach((feature) => {
          /** @type {MapboxStyleLayer | undefined} */
          const mapboxLayer = feature.get('mapbox-layer')
          if (mapboxLayer) {
            if (wanted.has(mapboxLayer.id)) {
              pushMapboxLayerResult(
                results,
                seenKeys,
                mapboxLayer,
                /** @type {RenderFeature} */ (feature)
              )
            }
            return
          }
          if (
            wanted.has(layerId) &&
            (!matchesFilter || matchesFilter(feature))
          ) {
            pushLayerIdResult(
              results,
              seenKeys,
              layerId,
              /** @type {Feature} */ (feature)
            )
          }
        })
      })
    } else if (mapLayer.get('layerType') === 'vector') {
      const layerId = mapLayer.get('layerId')
      if (!layerId || !wanted.has(layerId) || mapLayer.get('_highlight')) {
        return
      }
      const matchesFilter = buildFilterEvaluator(mapLayer.get('filter'))
      const source = /** @type {TaggedVectorLayer} */ (mapLayer).getSource()
      source?.getFeaturesInExtent(extent).forEach((feature) => {
        if (!matchesFilter || matchesFilter(feature)) {
          pushLayerIdResult(results, seenKeys, layerId, feature)
        }
      })
    } else {
      // other layer types (e.g. TileLayer) — skip
    }
  })

  return results
}

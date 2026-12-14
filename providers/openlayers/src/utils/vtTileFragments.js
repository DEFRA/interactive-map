import TileState from 'ol/TileState.js'
import GeoJSON from 'ol/format/GeoJSON.js'

/**
 * @import OlMap from 'ol/Map.js'
 * @import Feature from 'ol/Feature.js'
 * @import { FeatureLike } from 'ol/Feature.js'
 * @import OlGeometry from 'ol/geom/Geometry.js'
 * @import RenderFeature from 'ol/render/Feature.js'
 * @import { Geometry, Position } from 'geojson'
 * @import { TaggedVectorTileLayer } from '../types.js'
 */

const CRS = 'EPSG:27700'
const geoJsonFormat = new GeoJSON({
  dataProjection: CRS,
  featureProjection: CRS
})

/**
 * @param {number[]} flat - flat coordinates [x0, y0, x1, y1, ...]
 * @param {number} start
 * @param {number} end
 * @returns {Position[]}
 */
const toPairs = (flat, start, end) => {
  const coords = []
  for (let i = start; i < end; i += 2) {
    coords.push([flat[i], flat[i + 1]])
  }
  return coords
}

/**
 * Converts a vector tile RenderFeature to a GeoJSON geometry.
 *
 * @param {RenderFeature} feature
 * @returns {Geometry}
 */
export const renderFeatureToGeoJSON = (feature) => {
  // A string, as the MultiPolygon branch below handles a type RenderFeature does not declare
  /** @type {string} */
  const type = feature.getType()
  const flat = feature.getFlatCoordinates()

  if (type === 'Point') {
    return { type: 'Point', coordinates: [flat[0], flat[1]] }
  }
  if (type === 'LineString') {
    return { type: 'LineString', coordinates: toPairs(flat, 0, flat.length) }
  }
  if (type === 'Polygon') {
    // A polygon always has ring ends
    const ends = /** @type {number[]} */ (feature.getEnds())
    let prev = 0
    const rings = ends.map((end) => {
      const ring = toPairs(flat, prev, end)
      prev = end
      return ring
    })
    return { type: 'Polygon', coordinates: rings }
  }
  if (type === 'MultiPolygon') {
    // OpenLayers' RenderFeature has neither a MultiPolygon type nor getEndss(); this branch is for
    // a feature that does
    const endss =
      /** @type {RenderFeature & { getEndss: () => number[][] }} */ (
        feature
      ).getEndss()
    let offset = 0
    const polys = endss.map((ends) => {
      let prev = offset
      const rings = ends.map((end) => {
        const ring = toPairs(flat, prev, end)
        prev = end
        return ring
      })
      offset = ends[ends.length - 1]
      return rings
    })
    return { type: 'MultiPolygon', coordinates: polys }
  }
  // MultiLineString / MultiPoint fallback. A MultiLineString's lines are joined into one list of
  // positions.
  return /** @type {Geometry} */ ({
    type,
    coordinates: toPairs(flat, 0, flat.length)
  })
}

// draw-ol's basemap MVT tiles are RenderFeatures (no getGeometry()); tiles-backed datasets use
// real ol/Feature instances instead — branch on which shape this actually is.
/**
 * @param {FeatureLike} feature
 * @returns {Geometry}
 */
const fragmentToGeoJSON = (feature) =>
  /** @type {{ getGeometry?: unknown }} */ (feature).getGeometry
    ? geoJsonFormat.writeGeometryObject(
        /** @type {OlGeometry} */ (
          /** @type {Feature} */ (feature).getGeometry()
        )
      )
    : renderFeatureToGeoJSON(/** @type {RenderFeature} */ (feature))

/**
 * Collects all loaded VT tile fragments for a feature across all VectorTile/WebGLVectorTile
 * layers. OL clips VT features at tile boundaries, so a single logical feature appears as
 * multiple feature instances (one per tile). This gathers them all so callers can work with
 * the full feature geometry rather than a single clipped fragment.
 *
 * @param {OlMap} map
 * @param {string} layerId
 * @param {string | number} featureId
 * @param {string} [idProperty] - Feature property to match on, if not using the tile's native feature id.
 * @returns {Geometry[]}
 */
export const collectTileFragments = (map, layerId, featureId, idProperty) => {
  /** @type {Geometry[]} */
  const fragments = []

  map.getLayers().forEach((mapLayer) => {
    // Tagged with a 'layerType' property rather than checked via `instanceof VectorTileLayer`,
    // since a UMD consumer's independently-bundled ol copy would never match this one's class.
    if (mapLayer.get('layerType') !== 'vectorTile') {
      return
    }
    const source = /** @type {TaggedVectorTileLayer} */ (mapLayer).getSource()
    const sourceTiles = source?.sourceTiles_
    if (!sourceTiles) {
      return
    }
    Object.values(sourceTiles).forEach((tile) => {
      if (tile.getState() !== TileState.LOADED) {
        return
      }
      // A loaded tile has its features
      const features = /** @type {FeatureLike[]} */ (tile.getFeatures())
      features.forEach((feature) => {
        const styleLayerId =
          feature.get('mapbox-layer')?.id ?? mapLayer.get('layerId')
        if (styleLayerId !== layerId) {
          return
        }
        const fid = idProperty ? feature.get(idProperty) : feature.getId()
        if (String(fid) !== String(featureId)) {
          return
        }
        fragments.push(fragmentToGeoJSON(feature))
      })
    })
  })

  return fragments
}

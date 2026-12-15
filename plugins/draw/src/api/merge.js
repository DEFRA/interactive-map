import { mergePolygons } from '../utils/spatial.js'

/**
 * @import { Feature, Polygon } from 'geojson'
 * @import { DrawApiContext } from '../types.js'
 */

/**
 * Merge contiguous polygons into one.
 *
 * Like `split`, merging doesn't change the map. Use the returned feature, or listen for {@link draw:merge},
 * then call `deleteFeature` and `addFeature` yourself.
 *
 * @param {DrawApiContext} context - Supplied by the map: callers don't pass it.
 * @param {string[]} featureIds - IDs of the polygons to merge.
 * @returns {Feature | null} The merged feature, or `null` if the polygons can't be merged, e.g. because they aren't contiguous.
 */
export const merge = ({ mapProvider, services }, featureIds) => {
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return null
  }

  // Cast: the caller gives the IDs of polygons. A missing or other feature makes mergePolygons return null
  const polygons = /** @type {Feature<Polygon>[]} */ (
    featureIds.map((id) => draw.get(id))
  )
  const feature = mergePolygons(polygons)

  if (feature) {
    eventBus.emit('draw:merge', { originalFeatureIds: featureIds, feature })
  }

  return feature
}

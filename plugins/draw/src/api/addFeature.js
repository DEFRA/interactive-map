import {
  flattenStyleProperties,
  toStyleChanges,
  definedOnly,
  mapStyleIds
} from '../utils/flattenStyleProperties.js'
import { stripInternalProperties } from '../utils/stripInternalProperties.js'
import { logger } from '../../../../src/services/logger.js'

/**
 * @import { Feature } from 'geojson'
 * @import { DrawFeatureInput } from '../index.js'
 * @import { DrawApiContext } from '../types.js'
 */

/** @type {Set<string | undefined>} */
const SUPPORTED_GEOMETRY_TYPES = new Set(['Point', 'LineString', 'Polygon'])

// type: 'Feature' is defaulted below (both adapters mishandle it missing), but a missing or
// unsupported geometry is a genuine caller mistake, so that's rejected instead.
/**
 * @param {{ geometry?: { type?: string, coordinates?: unknown } | null }} feature
 * @returns {boolean}
 */
const isValidFeature = (feature) =>
  SUPPORTED_GEOMETRY_TYPES.has(feature.geometry?.type) &&
  feature.geometry?.coordinates !== undefined

/**
 * Add a `Point`, `LineString` or `Polygon` feature to the map without a draw session, e.g. to load
 * existing shapes on `draw:ready`. A feature saved from {@link draw:created} or {@link draw:edited} keeps its style
 * in `properties`, so it can be added back as it is. A feature with a missing or unsupported geometry is
 * ignored, with a warning.
 *
 * @param {DrawApiContext} context - Supplied by the map: callers don't pass it.
 * @param {DrawFeatureInput} feature - The feature to add.
 */
export const addFeature = ({ mapState, mapProvider, services }, feature) => {
  const { draw } = mapProvider
  const { eventBus } = services

  if (!draw) {
    return
  }

  // A saved feature carries its style in properties, already flattened; a top-level
  // stroke/fill/strokeWidth, when given, replaces that prop's saved values.
  const { stroke, fill, strokeWidth, properties, ...featureRest } = feature
  const savedProperties = flattenStyleProperties(properties)
  const flatFeature = {
    type: 'Feature',
    ...featureRest,
    properties: definedOnly({
      ...savedProperties,
      ...toStyleChanges(
        savedProperties,
        { stroke, fill, strokeWidth },
        mapStyleIds(mapState)
      )
    })
  }

  if (!isValidFeature(flatFeature)) {
    logger.warn('addFeature: ignoring invalid GeoJSON feature', flatFeature)
    return
  }

  // Cast: isValidFeature checked the geometry, and type defaults to 'Feature'
  draw.add(/** @type {Feature} */ (flatFeature))
  eventBus.emit('draw:add', stripInternalProperties(flatFeature))
}

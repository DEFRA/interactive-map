import Graphic from '@arcgis/core/Graphic.js'
import * as simplifyOperator from '@arcgis/core/geometry/operators/simplifyOperator.js'
import { logger } from '../../../src/services/logger.js'

/** @import { Feature } from 'geojson' */
/** @import Polygon from '@arcgis/core/geometry/Polygon.js' */
/** @import Point from '@arcgis/core/geometry/Point.js' */
/** @import Polyline from '@arcgis/core/geometry/Polyline.js' */
/** @import { SpatialReferenceProperties } from '@arcgis/core/geometry/SpatialReference.js' */
/** @import { SimpleFillSymbolProperties } from '@arcgis/core/symbols/SimpleFillSymbol.js' */

/**
 * How a polygon's geometry is checked before it's drawn.
 *
 * @typedef {Object} SimplifyOptions
 * @property {boolean} [simplify=true] - simplifies a geometry that isn't simple; it isn't drawn if it
 *   can't be simplified
 * @property {boolean} [allowHoles=false] - draws a geometry with more than one ring
 */

/**
 * The fill symbol for the plugin's polygons.
 *
 * @param {'light' | 'dark'} [mapColorScheme] - the outline is white on a dark map
 * @returns {SimpleFillSymbolProperties & { type: 'simple-fill' }}
 */
function createSymbol(mapColorScheme) {
  return {
    type: 'simple-fill',
    color: [0, 120, 255, 0.2],
    style: 'none',
    outline: {
      color: mapColorScheme === 'dark' ? '#ffffff' : '#d4351c',
      width: 2
    }
  }
}

// TODO - add support for multipolygons and polygons with holes
/**
 * @param {Graphic} graphic - a polygon graphic
 * @param {SimplifyOptions} simplifyOptions
 * @returns {Graphic | null} the graphic, or `null` if its geometry can't be drawn
 */
const simplifyGraphic = (graphic, { simplify = true, allowHoles = false }) => {
  // Cast: the plugin only creates polygon graphics, so the geometry is set
  if (
    simplify &&
    !simplifyOperator.isSimple(/** @type {Polygon} */ (graphic.geometry))
  ) {
    logger.warn('Feature geometry is not simple, attempting to simplify')
    graphic.geometry = simplifyOperator.execute(
      /** @type {Polygon} */ (graphic.geometry)
    )
    // Cast: as above; a null result is passed to isSimple as before
    if (!simplifyOperator.isSimple(/** @type {Polygon} */ (graphic.geometry))) {
      logger.error('Failed to simplify geometry, cannot add feature')
      return null
    }
  }
  // Cast: as above. The cast is on graphic, not graphic?.geometry, so that `?.` still covers the whole chain.
  if (
    allowHoles === false &&
    /** @type {Graphic & { geometry: Polygon }} */ (graphic)?.geometry.rings
      .length > 1
  ) {
    logger.error('Feature contains multiple polygons, which are not supported.')
    return null
  }
  return graphic
}

/**
 * Creates a polygon graphic in British National Grid (EPSG:27700).
 *
 * @param {string | number | null | undefined} id - stored as the graphic's `id` attribute
 * @param {number[][][]} coordinates - the polygon's rings
 * @param {'light' | 'dark'} [mapColorScheme]
 * @param {SimplifyOptions} [simplifyOptions]
 * @returns {Graphic | null} the graphic, or `null` if its geometry can't be drawn
 */
function createGraphic(id, coordinates, mapColorScheme, simplifyOptions = {}) {
  const { simplify = true, allowHoles = false } = simplifyOptions
  const graphic = new Graphic({
    geometry: {
      type: 'polygon',
      rings: coordinates,
      // Cast: ArcGIS accepts a WKID number here and converts it to a SpatialReference, but its types
      // only list the object form
      spatialReference: /** @type {SpatialReferenceProperties} */ (
        /** @type {unknown} */ (27700)
      )
    },
    attributes: {
      id
    },
    symbol: createSymbol(mapColorScheme)
  })
  if (simplify || allowHoles === false) {
    return simplifyGraphic(graphic, simplifyOptions)
  }
  return graphic
}

/**
 * Converts a point, polyline or polygon graphic to a GeoJSON feature. Only the first path of a polyline
 * is used.
 *
 * @param {Graphic | null | undefined} graphic
 * @returns {Feature}
 */
function graphicToGeoJSON(graphic) {
  if (!graphic?.geometry) {
    throw new Error('Invalid graphic')
  }

  const { geometry, attributes = {} } = graphic

  switch (geometry.type) {
    case 'point':
      return {
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [geometry.x, geometry.y]
        },
        properties: { ...attributes }
      }

    case 'polyline':
      return {
        type: 'Feature',
        geometry: {
          type: 'LineString',
          coordinates: geometry.paths[0]
        },
        properties: { ...attributes }
      }

    case 'polygon':
      return {
        type: 'Feature',
        geometry: {
          type: 'Polygon',
          coordinates: geometry.rings
        },
        properties: { ...attributes }
      }

    default:
      throw new Error(`Unsupported geometry type: ${geometry.type}`)
  }
}

export { createSymbol, createGraphic, graphicToGeoJSON }

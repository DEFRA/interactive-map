/**
 * Converts between the map's CRS (the coordinates the API and data use) and the lng/lat MapLibre's
 * own API uses. In EPSG:4326 they're the same, so nothing is converted.
 *
 * In EPSG:27700 it uses the same transform as the projection MapLibre renders with, so eastings and
 * northings converted to lng/lat land back exactly where they started.
 */

/**
 * @import { GeoJSON, Geometry } from 'geojson'
 */

/**
 * @typedef {(position: number[]) => number[]} ConvertPosition
 * @typedef {number[] | NestedPositions[]} NestedPositions - A geometry's coordinates, at any depth
 * @typedef {[number, number, number, number]} Bbox - [minX, minY, maxX, maxY]
 * @typedef {{ forward: ConvertPosition, inverse: ConvertPosition }} CrsProjection - Converts
 *   lng/lat to the map's CRS (forward) and back (inverse)
 */

/**
 * Converts between the map's CRS and lng/lat. The GeoJSON functions return the same kind of
 * GeoJSON they're given.
 *
 * @typedef {object} CoordinateConverter
 * @property {(position: number[]) => [number, number]} toLngLat
 * @property {(position: number[]) => [number, number]} fromLngLat
 * @property {<T extends GeoJSON | null | undefined>(geojson: T) => T} geojsonToLngLat
 * @property {<T extends GeoJSON | null | undefined>(geojson: T) => T} geojsonFromLngLat
 * @property {(bbox: number[]) => Bbox} bboxToLngLat
 * @property {(bbox: number[]) => Bbox} bboxFromLngLat
 */

/**
 * @param {NestedPositions} coordinates
 * @param {ConvertPosition} convert
 * @returns {NestedPositions}
 */
const mapPositions = (coordinates, convert) => {
  if (typeof coordinates[0] === 'number') {
    const position = /** @type {number[]} */ (coordinates)
    return [...convert(position.slice(0, 2)), ...position.slice(2)]
  }
  return /** @type {NestedPositions[]} */ (coordinates).map((child) =>
    mapPositions(child, convert)
  )
}

/**
 * A copy of a GeoJSON object without its bbox, which would still be in the old coordinate system.
 * Turf works a bbox out from the positions when it's needed.
 *
 * @template {GeoJSON} T
 * @param {T} geojson
 * @returns {T}
 */
const withoutBbox = (geojson) => {
  const copy = { ...geojson }
  delete copy.bbox
  return copy
}

/**
 * @template {Geometry | null | undefined} T
 * @param {T} geometry
 * @param {ConvertPosition} convert
 * @returns {T}
 */
const mapGeometry = (geometry, convert) => {
  if (!geometry) {
    return geometry
  }
  if (geometry.type === 'GeometryCollection') {
    return {
      ...withoutBbox(geometry),
      geometries: geometry.geometries.map((child) =>
        mapGeometry(child, convert)
      )
    }
  }
  return /** @type {T} */ ({
    ...withoutBbox(geometry),
    coordinates: mapPositions(geometry.coordinates, convert)
  })
}

/**
 * @template {GeoJSON | null | undefined} T
 * @param {T} geojson
 * @param {ConvertPosition} convert
 * @returns {T}
 */
const mapGeoJSON = (geojson, convert) => {
  if (!geojson) {
    return geojson
  }
  if (geojson.type === 'FeatureCollection') {
    return {
      ...withoutBbox(geojson),
      features: geojson.features.map((feature) => mapGeoJSON(feature, convert))
    }
  }
  if (geojson.type === 'Feature') {
    return {
      ...withoutBbox(geojson),
      geometry: mapGeometry(geojson.geometry, convert)
    }
  }
  return /** @type {T} */ (
    mapGeometry(/** @type {Geometry} */ (geojson), convert)
  )
}

/**
 * The bbox enclosing all four converted corners.
 *
 * @param {number[]} bbox - [minX, minY, maxX, maxY]
 * @param {ConvertPosition} convert
 * @returns {Bbox}
 */
const mapBbox = ([minX, minY, maxX, maxY], convert) => {
  const corners = [
    [minX, minY],
    [minX, maxY],
    [maxX, minY],
    [maxX, maxY]
  ].map((corner) => convert(corner))
  const xs = corners.map(([cornerX]) => cornerX)
  const ys = corners.map(([, cornerY]) => cornerY)
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
}

/**
 * @template T
 * @param {T} value
 * @returns {T}
 */
const identity = (value) => value

/** @type {CoordinateConverter} */
const LNG_LAT = {
  toLngLat: (position) => /** @type {[number, number]} */ (position),
  fromLngLat: (position) => /** @type {[number, number]} */ (position),
  geojsonToLngLat: identity,
  geojsonFromLngLat: identity,
  bboxToLngLat: (bbox) => /** @type {Bbox} */ (bbox),
  bboxFromLngLat: (bbox) => /** @type {Bbox} */ (bbox)
}

/**
 * @param {CrsProjection | null} [projection] - Omitted for EPSG:4326.
 * @returns {CoordinateConverter}
 */
export const createCoordinateConverter = (projection) => {
  if (!projection) {
    return LNG_LAT
  }
  /** @type {CoordinateConverter['toLngLat']} */
  const toLngLat = (coords) =>
    /** @type {[number, number]} */ (projection.inverse(coords))
  /** @type {CoordinateConverter['fromLngLat']} */
  const fromLngLat = (coords) =>
    /** @type {[number, number]} */ (projection.forward(coords))
  return {
    toLngLat,
    fromLngLat,
    geojsonToLngLat: (geojson) => mapGeoJSON(geojson, toLngLat),
    geojsonFromLngLat: (geojson) => mapGeoJSON(geojson, fromLngLat),
    bboxToLngLat: (bbox) => mapBbox(bbox, toLngLat),
    bboxFromLngLat: (bbox) => mapBbox(bbox, fromLngLat)
  }
}

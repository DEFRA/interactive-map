// src/utils/spatial.js
import turfBbox from '@turf/bbox'
/**
 * @import { LngLat, LngLatBounds as LngLatBoundsClass, Map as MaplibreMap } from 'maplibre-gl'
 */

// -----------------------------------------------------------------------------
// Internal (not exported)
// -----------------------------------------------------------------------------

const EARTH_RADIUS_METRES = 6371e3
const DEGREES_PER_HALF_TURN = 180
const RADIANS_PER_DEGREE = Math.PI / DEGREES_PER_HALF_TURN
const MIN_MOVE_DEGREES = 0.0001 // moves smaller than this aren't announced

/** @param {number} degrees */
const toRadians = (degrees) => degrees * RADIANS_PER_DEGREE

/**
 * Calculate distance in metres between two [lng, lat] coordinates (haversine)
 *
 * @param {number[]} from - [lng, lat]
 * @param {number[]} to - [lng, lat]
 * @returns {number}
 */
const getDistance = (from, to) => {
  const [lng1, lat1] = from
  const [lng2, lat2] = to

  const lat1Rad = toRadians(lat1)
  const lat2Rad = toRadians(lat2)
  const dLat = lat2Rad - lat1Rad
  const dLng = toRadians(lng2 - lng1)

  const haversine =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1Rad) * Math.cos(lat2Rad) * Math.sin(dLng / 2) ** 2
  const centralAngle =
    2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  return EARTH_RADIUS_METRES * centralAngle
}

/**
 * Format dimension, metres if less than 0.5 miles, otherwise miles
 *
 * @param {number} metres
 * @returns {string}
 */
const formatDimension = (metres) => {
  const WHOLE_MILE_THRESHOLD = 10
  const MILE_THRESHOLD = 0.5
  const METRES_PER_MILE = 1609.344

  const miles = metres / METRES_PER_MILE

  // Check if we are under the half-mile threshold
  if (miles < MILE_THRESHOLD) {
    const roundedMetres = Math.round(metres)
    const units = roundedMetres === 1 ? 'metre' : 'metres'
    return `${roundedMetres} ${units}`
  }

  if (miles < WHOLE_MILE_THRESHOLD) {
    const value = Number.parseFloat(miles.toFixed(1))
    const units = value === 1 ? 'mile' : 'miles'
    return `${value} ${units}`
  }

  const rounded = Math.round(miles)
  return `${rounded} miles`
}

// -----------------------------------------------------------------------------
// Public API
// -----------------------------------------------------------------------------

/**
 * bounds: [[west, south], [east, north]]
 * Returns: "400 metres by 1.4 miles"
 *
 * @param {LngLatBoundsClass | [[number, number], [number, number]]} bounds
 * @returns {string}
 */
const getAreaDimensions = (bounds) => {
  let west, south, east, north

  if (
    bounds &&
    typeof (/** @type {Partial<LngLatBoundsClass>} */ (bounds).getWest) ===
      'function'
  ) {
    // MapLibre LngLatBounds object
    const lngLatBounds = /** @type {LngLatBoundsClass} */ (bounds)
    west = lngLatBounds.getWest()
    south = lngLatBounds.getSouth()
    east = lngLatBounds.getEast()
    north = lngLatBounds.getNorth()
  } else if (Array.isArray(bounds) && bounds.length === 2) {
    // Array format: [[west, south], [east, north]]
    ;[[west, south], [east, north]] = bounds
  } else {
    return ''
  }

  // Width: west <-> east at the southern latitude
  const widthMetres = getDistance([west, south], [east, south])
  // Height: south <-> north at the western longitude
  const heightMetres = getDistance([west, south], [west, north])

  const widthLabel = formatDimension(widthMetres)
  const heightLabel = formatDimension(heightMetres)

  return `${heightLabel} by ${widthLabel}`
}

/**
 * Generate a cardinal direction move description.
 * Only non-zero moves are announced.
 * Example: "north 400 metres", "east 750 metres", or "south 400 metres, west 750 metres"
 *
 * @param {number[]} from - [lng, lat]
 * @param {number[]} to - [lng, lat]
 * @returns {string}
 */
const getCardinalMove = (from, to) => {
  const [lng1, lat1] = from
  const [lng2, lat2] = to

  const dLat = lat2 - lat1
  const dLng = lng2 - lng1

  const moves = []

  if (Math.abs(dLat) > MIN_MOVE_DEGREES) {
    const metres = Math.round(getDistance([lng1, lat1], [lng1, lat2]))
    moves.push(`${dLat > 0 ? 'north' : 'south'} ${formatDimension(metres)}`)
  }

  if (Math.abs(dLng) > MIN_MOVE_DEGREES) {
    const metres = Math.round(getDistance([lng1, lat1], [lng2, lat1]))
    moves.push(`${dLng > 0 ? 'east' : 'west'} ${formatDimension(metres)}`)
  }

  return moves.join(', ')
}

/**
 * The ground distance one pixel covers, in metres, at the centre of the map.
 *
 * @param {LngLat} center
 * @param {number} zoom
 * @returns {number}
 */
const getResolution = (center, zoom) => {
  const EARTH_CIRCUMFERENCE = 40075016.686
  const TILE_SIZE = 512
  const lat = center.lat
  const scale = Math.pow(2, zoom)
  const resolution =
    (EARTH_CIRCUMFERENCE * Math.cos(toRadians(lat))) / (scale * TILE_SIZE)
  return resolution
}

/**
 * The bounds of the part of the map not covered by its padding.
 *
 * @param {typeof LngLatBoundsClass} LngLatBounds - the LngLatBounds class of the map's MapLibre module
 * @param {MaplibreMap} map
 * @returns {LngLatBoundsClass}
 */
const getPaddedBounds = (LngLatBounds, map) => {
  const { width, height } = map.getContainer().getBoundingClientRect()
  // MapLibre's padding always has all four sides
  const padding =
    /** @type {{ top: number, right: number, bottom: number, left: number }} */ (
      map.getPadding()
    )

  // Calculate pixel coordinates of the visible (unpadded) corners
  /** @type {[number, number]} */
  const sw = [padding.left, height - padding.bottom]
  /** @type {[number, number]} */
  const ne = [width - padding.right, padding.top]

  // Convert screen pixels to geographic coordinates
  const swLngLat = map.unproject(sw)
  const neLngLat = map.unproject(ne)

  return new LngLatBounds(swLngLat, neLngLat)
}

/**
 * Get a flat bbox [west, south, east, north] from any GeoJSON object
 * (Feature, FeatureCollection, or geometry).
 *
 * @param {Parameters<typeof turfBbox>[0]} geojson - GeoJSON Feature, FeatureCollection, or geometry
 * @returns {[number, number, number, number]}
 */
// The map's coordinates are two-dimensional, so the bbox has four values
const getBboxFromGeoJSON = (geojson) =>
  /** @type {[number, number, number, number]} */ (turfBbox(geojson))

export {
  getAreaDimensions,
  getCardinalMove,
  getBboxFromGeoJSON,
  getResolution,
  getPaddedBounds,
  formatDimension
}

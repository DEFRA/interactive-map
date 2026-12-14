/**
 * Thin helpers bridging OL's array-based pixel/coordinate API
 * and the {x, y} object convention used in touch/keyboard handlers.
 */

/** @import OLMap from 'ol/Map.js' */
/** @import { Coordinate } from 'ol/coordinate.js' */
/** @import { Pixel } from 'ol/pixel.js' */
/** @import { ScreenPixel } from '../types.js' */

/**
 * OL coordinate [e, n] → screen pixel { x, y }
 *
 * @param {OLMap} map
 * @param {Coordinate} coord
 * @returns {ScreenPixel | null}
 */
export const coordToPixel = (map, coord) => {
  const px = map.getPixelFromCoordinate(coord)
  if (!px) {
    return null
  }
  return { x: px[0], y: px[1] }
}

/**
 * Screen pixel { x, y } → OL coordinate [e, n]
 *
 * @param {OLMap} map
 * @param {ScreenPixel} pixel
 * @returns {Coordinate}
 */
export const pixelToCoord = (map, pixel) => {
  return map.getCoordinateFromPixel([pixel.x, pixel.y])
}

/**
 * Pixel distance between two { x, y } points
 *
 * @param {ScreenPixel} a
 * @param {ScreenPixel} b
 * @returns {number}
 */
export const pixelDist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

/**
 * OL pixel array [x, y] → { x, y }
 *
 * @param {Pixel} pixel
 * @returns {ScreenPixel}
 */
export const arrayToPixel = ([x, y]) => ({ x, y })

/**
 * { x, y } → OL pixel array [x, y]
 *
 * @param {ScreenPixel} pixel
 * @returns {Pixel}
 */
export const pixelToArray = ({ x, y }) => [x, y]

/**
 * Nudge a coordinate by (dx, dy) screen pixels.
 * Converts pixel offset to map coordinate delta using the current resolution.
 *
 * @param {OLMap} map
 * @param {Coordinate} coord
 * @param {number} dx
 * @param {number} dy
 * @returns {Coordinate}
 */
export const nudgeCoord = (map, coord, dx, dy) => {
  const px = map.getPixelFromCoordinate(coord)
  if (!px) {
    return coord
  }
  return map.getCoordinateFromPixel([px[0] + dx, px[1] + dy])
}

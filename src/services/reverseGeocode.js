/**
 * @import { ReverseGeocodeProviderDescriptor } from '../types.js'
 */

/** @typedef {(zoom: number, coord: [number, number]) => Promise<string | null>} BoundReverseGeocodeFn */

/** @type {BoundReverseGeocodeFn | null} */
let reverseGeocodeFn = null

/**
 * @param {ReverseGeocodeProviderDescriptor} provider
 * @param {string} crs - the map's coordinate reference system
 */
export function createReverseGeocode ({ url, transformRequest, load }, crs) {
  reverseGeocodeFn = async (zoom, coord) => {
    const providerFn = await load()
    return providerFn(url, transformRequest, crs, zoom, coord)
  }
}

/** @returns {boolean} */
export function hasReverseGeocode () {
  return reverseGeocodeFn !== null
}

/**
 * @param {number} zoom
 * @param {[number, number]} coord
 * @returns {Promise<string | null>}
 */
export function reverseGeocode (zoom, coord) {
  if (!reverseGeocodeFn) {
    throw new Error('ReverseGeocode not initialised')
  }
  return reverseGeocodeFn(zoom, coord)
}

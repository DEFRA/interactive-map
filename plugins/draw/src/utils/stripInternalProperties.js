import { SYMBOL_KEYS } from './symbolKeys.js'

/** @import { GeoJsonProperties } from 'geojson' */

// Drops adapter-derived bookkeeping from a feature before it reaches a public event:
// symbol* keys not in SYMBOL_KEYS (e.g. symbolImageId, symbolPixelRatio), and `sortKey`
// (drives fill/line/symbol-sort-key render order — see MaplibreDrawAdapter.js — never
// caller-supplied or meaningful application data).
/**
 * @param {string} key - a property name
 * @returns {boolean}
 */
export const isInternalProperty = (key) =>
  key === 'sortKey' || (key.startsWith('symbol') && !SYMBOL_KEYS.has(key))

/**
 * @template {{ properties?: GeoJsonProperties } | null | undefined} F
 * @param {F} feature
 * @returns {F} the feature, or a copy of it without the internal properties
 */
export const stripInternalProperties = (feature) => {
  if (!feature?.properties) {
    return feature
  }
  /** @type {Record<string, unknown>} */
  const properties = {}
  for (const [key, value] of Object.entries(feature.properties)) {
    if (!isInternalProperty(key)) {
      properties[key] = value
    }
  }
  return { ...feature, properties }
}

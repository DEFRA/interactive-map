import { SYMBOL_KEYS } from './symbolKeys.js'
import { isPlainObject } from './isPlainObject.js'

/** @import { MapStyleConfig } from '../../../../src/types.js' */

const STYLE_PROPS = new Set(['stroke', 'fill', 'strokeWidth'])

/** @param {string} id */
const capitalise = (id) => id.charAt(0).toUpperCase() + id.slice(1)

/**
 * Flattens per-style values of stroke, fill and strokeWidth: `{ stroke: { light, dark } }` becomes
 * `{ stroke: light, strokeLight: light, strokeDark: dark }`.
 *
 * @param {Record<string, unknown> | null | undefined} props
 * @returns {Record<string, unknown>}
 */
export const flattenStyleProperties = (props) => {
  if (!props) {
    return {}
  }

  /** @type {Record<string, unknown>} */
  const result = {}

  for (const [key, value] of Object.entries(props)) {
    if (STYLE_PROPS.has(key) && isPlainObject(value)) {
      // Cast: isPlainObject says the value is a plain object
      const entries = Object.entries(
        /** @type {Record<string, unknown>} */ (value)
      )
      if (entries.length > 0) {
        result[key] = entries[0][1]
      }
      for (const [styleId, styleValue] of entries) {
        result[`${key}${capitalise(styleId)}`] = styleValue
      }
    } else {
      result[key] = value
    }
  }

  return result
}

// Drops keys whose value is undefined — a key left out of a patch must not blank out
// whatever the feature already has.
/**
 * @template {Record<string, unknown>} P
 * @param {P} [properties]
 * @returns {Partial<P>}
 */
export const definedOnly = (properties = /** @type {P} */ ({})) => {
  /** @type {Record<string, unknown>} */
  const result = {}
  for (const [key, value] of Object.entries(properties)) {
    if (value !== undefined) {
      result[key] = value
    }
  }
  // Cast: the result holds a subset of the given properties, unchanged
  return /** @type {Partial<P>} */ (result)
}

/**
 * The IDs of the map styles a per-style value can be for (mapState.mapStyles)
 *
 * @param {{ mapStyles?: MapStyleConfig[] | null } | null | undefined} mapState
 * @returns {string[]}
 */
// A style without an id (MapStyleConfig's id is optional) can't have values of its own
export const mapStyleIds = (mapState) =>
  mapState?.mapStyles?.flatMap((mapStyle) =>
    mapStyle.id ? [mapStyle.id] : []
  ) ?? []

// A style property, set through setStyle: stroke/fill/strokeWidth, one of their keys for a
// known map style (see mapStyleIds), or a symbol-family key. A data property such as
// fillType never is.
/**
 * @param {string} key - a property name
 * @param {string[]} [styleIds] - see mapStyleIds
 * @returns {boolean}
 */
export const isStyleProperty = (key, styleIds = []) =>
  STYLE_PROPS.has(key) ||
  SYMBOL_KEYS.has(key) ||
  [...STYLE_PROPS].some((prop) =>
    styleIds.some((styleId) => key === `${prop}${capitalise(styleId)}`)
  )

/**
 * The flattened patch for changing a feature's style props. Setting a style prop replaces
 * all of its values: the feature's existing keys for that prop in each map style come back
 * as undefined, meaning remove, so an old strokeOutdoor can't outrank a new single stroke.
 * Only keys for known map styles are removed, so a data property such as fillType is never
 * touched. Props left out or undefined in `changes` are untouched.
 *
 * @param {Record<string, unknown>} [existing] - the feature's current (flattened) properties
 * @param {Record<string, unknown>} [changes] - stroke/fill/strokeWidth, each a value or a per-style object
 * @param {string[]} [styleIds] - see mapStyleIds
 * @returns {Record<string, unknown>}
 */
export const toStyleChanges = (existing = {}, changes = {}, styleIds = []) => {
  const defined = definedOnly(changes)
  /** @type {Record<string, undefined>} */
  const removed = {}
  for (const prop of Object.keys(defined)) {
    if (!STYLE_PROPS.has(prop)) {
      continue
    }
    for (const styleId of styleIds) {
      const key = `${prop}${capitalise(styleId)}`
      if (key in existing) {
        removed[key] = undefined
      } // NOSONAR — undefined means remove (see setStyle in both adapters); null is a real value to keep
    }
  }
  return { ...removed, ...flattenStyleProperties(defined) }
}

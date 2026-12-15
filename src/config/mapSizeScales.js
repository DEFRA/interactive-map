// Scale factor per app map size — applied to the map's pixel ratio, marker/symbol sizes and the
// draw UI. Kept in its own module (re-exported by appConfig.js) so plugins can share the one
// table without importing appConfig's UI components.
/** @type {Record<'small' | 'medium' | 'large', number>} */
export const scaleFactor = {
  small: 1,
  medium: 1.5,
  large: 2
}

/**
 * Scale for a map size, falling back to 1 for an unknown or unset size
 *
 * @param {string} [mapSize]
 * @returns {number}
 */
// An unknown or unset size finds no entry, so the cast only lets it be looked up
export const getMapSizeScale = (mapSize) =>
  scaleFactor[/** @type {keyof typeof scaleFactor} */ (mapSize)] ?? 1

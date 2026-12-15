/**
 * Divides each value (e.g. the sides of an inset) by a scale factor, rounding to whole pixels.
 *
 * @template {string} K
 * @param {Record<K, number>} obj
 * @param {number} scaleFactor
 * @returns {Record<K, number>}
 */
export const scalePoints = (obj, scaleFactor) => {
  return Object.entries(obj).reduce((scaled, [side, value]) => {
    scaled[/** @type {K} */ (side)] = Math.round(
      /** @type {number} */ (value) / scaleFactor
    )
    return scaled
  }, /** @type {Record<K, number>} */ ({}))
}

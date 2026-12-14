/** @import { ScreenPoint } from '../../types.js' */

/**
 * @param {ScreenPoint} point
 * @param {number} scale
 * @returns {ScreenPoint}
 */
export const scalePoint = (point, scale) => ({
  x: point.x * scale,
  y: point.y * scale
})

/**
 * Truthy when the element is an SVG element or sits inside an `<svg>`.
 *
 * @param {Element} el
 * @returns {boolean | SVGSVGElement | null | undefined}
 */
export const isOnSVG = (el) =>
  el instanceof window.SVGElement ||
  /** @type {Partial<SVGElement>} */ (el).ownerSVGElement

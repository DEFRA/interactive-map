import { getBoxCenter, isInside, isOverlapping } from './screenBox.js'

/** @import { ScreenBox } from './screenBox.js' */

/** @typedef {{ top: number, right: number, bottom: number, left: number }} Sides */

/**
 * @typedef {{ type: 'none' } | { type: 'pan', offset: [number, number] } | { type: 'fit', margin: Sides }} FitMove
 */

const MAX_PADDING_PERCENT = 25
// Turns a percentage into a fraction
const PERCENT_DIVISOR = 100

/** @type {Array<keyof Sides>} */
const SIDES = ['top', 'right', 'bottom', 'left']

/** @param {number | null | undefined} value */
const clampPercent = (value) =>
  Math.min(Math.max(Number(value) || 0, 0), MAX_PADDING_PERCENT)

/**
 * Normalise `paddingPercent` into a percentage for each side, limited to 0–25.
 *
 * @param {number|{ top?: number, right?: number, bottom?: number, left?: number }|null} [paddingPercent]
 * @returns {Sides}
 */
export const normalisePaddingPercent = (paddingPercent) => {
  const isPerSide =
    paddingPercent !== null && typeof paddingPercent === 'object'
  // Every side is set, from SIDES
  return /** @type {Sides} */ (
    Object.fromEntries(
      SIDES.map((side) => [
        side,
        clampPercent(isPerSide ? paddingPercent[side] : paddingPercent)
      ])
    )
  )
}

/**
 * How `fitToBounds` should move the map to show a box. Every value is in the same pixels as
 * `box` and `safeZone`.
 *
 * Without `preferPan`, the box is always fitted. With it, a box already inside the safe zone and
 * clear of every panel doesn't move, a box that fits inside the safe zone less its margin is
 * centred there, and any other box is fitted. Panels are checked separately because the safe zone
 * leaves out a panel too small to narrow it.
 *
 * @param {Object} params
 * @param {ScreenBox} [params.box] - The geometry's on-screen box. Needed with `preferPan`.
 * @param {ScreenBox} params.safeZone - The safe zone's edges.
 * @param {ScreenBox[]} [params.panels] - Open panels over the map.
 * @param {boolean} [params.preferPan]
 * @param {number|{ top?: number, right?: number, bottom?: number, left?: number }} [params.paddingPercent] - Space
 *   kept clear inside the safe zone, as a percentage of its size.
 * @returns {FitMove}
 */
export const getFitMove = ({
  box,
  safeZone,
  panels = [],
  preferPan = false,
  paddingPercent
}) => {
  const percent = normalisePaddingPercent(paddingPercent)
  const width = safeZone.right - safeZone.left
  const height = safeZone.bottom - safeZone.top
  const margin = {
    top: (height * percent.top) / PERCENT_DIVISOR,
    right: (width * percent.right) / PERCENT_DIVISOR,
    bottom: (height * percent.bottom) / PERCENT_DIVISOR,
    left: (width * percent.left) / PERCENT_DIVISOR
  }

  if (!preferPan) {
    return { type: 'fit', margin }
  }

  // `box` is required with `preferPan`
  const fitBox = /** @type {ScreenBox} */ (box)

  if (
    isInside(fitBox, safeZone) &&
    !panels.some((panel) => isOverlapping(fitBox, panel))
  ) {
    return { type: 'none' }
  }

  const inner = {
    left: safeZone.left + margin.left,
    top: safeZone.top + margin.top,
    right: safeZone.right - margin.right,
    bottom: safeZone.bottom - margin.bottom
  }
  const isFitting =
    fitBox.right - fitBox.left <= inner.right - inner.left &&
    fitBox.bottom - fitBox.top <= inner.bottom - inner.top

  if (!isFitting) {
    return { type: 'fit', margin }
  }

  const [boxX, boxY] = getBoxCenter(fitBox)
  const [innerX, innerY] = getBoxCenter(inner)
  return { type: 'pan', offset: [boxX - innerX, boxY - innerY] }
}

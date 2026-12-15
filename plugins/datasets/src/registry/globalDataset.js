/** @import { DatasetsGlobals } from '../types.js' */

/**
 * @param {DatasetsGlobals} globals
 * @param {number} [opacityValue]
 * @param {number} [parentOpacityValue]
 * @returns {number}
 */
const calculateLocalOpacity = (globals, opacityValue, parentOpacityValue) => {
  if (opacityValue === undefined) {
    if (parentOpacityValue === undefined) {
      return globals.opacity
    }
    return parentOpacityValue
  }
  return opacityValue
}

/**
 * @param {DatasetsGlobals} globals
 * @param {number} [opacityValue]
 * @param {number} [parentOpacityValue]
 * @returns {number}
 */
const multiplyOpacities = (
  globals,
  opacityValue = 1,
  parentOpacityValue = 1
) => {
  return (
    Math.round(
      (opacityValue * parentOpacityValue * globals.opacity + Number.EPSILON) *
        100
    ) / 100
  )
}

/**
 * @param {DatasetsGlobals} globals
 * @param {number} [opacityValue] - the dataset's own opacity
 * @param {number} [parentOpacityValue] - the parent dataset's opacity, for a sublayer
 * @returns {number}
 */
export const calculateOpacity = (globals, opacityValue, parentOpacityValue) => {
  switch (globals.opacityMode) {
    case 'global':
      return globals.opacity
    case 'multiply':
      return multiplyOpacities(globals, opacityValue, parentOpacityValue)
    case 'dataset':
    default:
      return calculateLocalOpacity(globals, opacityValue, parentOpacityValue)
  }
}

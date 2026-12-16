/**
 * @import { DatasetVisibleWhen } from '../index.js'
 * @import { MenuState } from '../types.js'
 */

/**
 * @param {Record<string, Array<string | boolean | undefined>>} menuVisibleWhen - the values each menu item
 *   may have (an item that is not in the menu state has the value undefined, so matches none)
 * @param {MenuState} [menuState]
 * @returns {boolean}
 */
const _isVisibleWhenMenuCheck = (menuVisibleWhen, menuState = {}) => {
  for (const [key, valueArray] of Object.entries(menuVisibleWhen)) {
    const menuValue = menuState[key]
    if (!valueArray.includes(menuValue)) {
      return false
    }
  }
  return true
}

/**
 * @param {string | string[]} visibleWhenValue
 * @param {string} [mapStyleId]
 * @returns {boolean}
 */
const _isVisibleWhenMapStyleCheck = (visibleWhenValue, mapStyleId) => {
  /** @type {Array<string | undefined>} */
  const mapStylesArray = Array.isArray(visibleWhenValue)
    ? visibleWhenValue
    : [visibleWhenValue]
  return mapStylesArray.includes(mapStyleId)
}

/**
 * receives a visibleWhen boolean or object
 * and returns a boolean indicating whether the dataset should be visible
 * if visibleWhen is undefined, it returns true
 * if visibleWhen is a boolean, it returns that boolean
 * if visibleWhen is an object, it checks the properties of the object, against the relevant pluginState properties,
 * and returns true if all properties are satisfied:
 * @param {DatasetVisibleWhen | null | undefined} visibleWhen - the visibleWhen property of a dataset
 * @param {object} [context]
 * @param {string} [context.mapStyleId] - the current map style id
 * @param {MenuState} [context.menuState] - the current menu state
 * @returns {boolean} - true if the dataset should be visible, false otherwise
 */
export const isVisibleWhen = (visibleWhen, { mapStyleId, menuState } = {}) => {
  if (visibleWhen === undefined || visibleWhen === null) {
    return true
  }
  if (typeof visibleWhen === 'boolean') {
    return visibleWhen
  }
  if (typeof visibleWhen === 'object') {
    // check each property of the visibleWhen object against the relevant pluginState property
    for (const [visibleWhenKey, visibleWhenValue] of Object.entries(
      visibleWhen
    )) {
      if (
        visibleWhenKey === 'mapStyleId' &&
        !_isVisibleWhenMapStyleCheck(
          /** @type {string | string[]} */ (visibleWhenValue),
          mapStyleId
        )
      ) {
        return false
      }
      if (
        visibleWhenKey === 'menu' &&
        !_isVisibleWhenMenuCheck(
          /** @type {Record<string, Array<string | boolean>>} */ (
            /** @type {unknown} */ (visibleWhenValue)
          ),
          menuState
        )
      ) {
        return false
      }
    }
    return true
  }
  // Fallback to true if visibleWhen is incorrectly configured
  return true
}

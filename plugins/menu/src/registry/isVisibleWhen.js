/** @import { MenuVisibleWhen } from '../index.js' */
/** @import { MenuPluginStateRef } from '../types.js' */

/** @type {MenuPluginStateRef | Record<string, never>} */
let _pluginStateRef = {}

/**
 * Keeps a reference to the menu plugin's state, for `isVisibleWhen` to read.
 *
 * @param {MenuPluginStateRef} pluginStateRef
 */
export const attachPluginStateRef = (pluginStateRef) => {
  _pluginStateRef = pluginStateRef
}

/**
 * @param {Record<string, string[]>} menuVisibleWhen - selected values allowed, keyed by group `id`
 * @returns {boolean}
 */

const _isVisibleWhenMenuCheck = (menuVisibleWhen) => {
  const menuState = _pluginStateRef?.current?.menuState || {}
  for (const [key, valueArray] of Object.entries(menuVisibleWhen)) {
    const menuValue = menuState[key]
    // Cast: a radio group's value is a string; any other value is not in the list
    if (!valueArray.includes(/** @type {string} */ (menuValue))) {
      return false
    }
  }
  return true
}

/**
 * receives a visibleWhen boolean or object
 * and returns a boolean indicating whether the dataset should be visible
 * if visibleWhen is undefined, it returns true
 * if visibleWhen is a boolean, it returns that boolean
 * if visibleWhen is an object, it checks the properties of the object, against the relevant pluginState properties,
 * and returns true if all properties are satisfied:
 * @param {MenuVisibleWhen | null} [visibleWhen] - the visibleWhen property of a dataset
 * @returns {boolean} - true if the dataset should be visible, false otherwise
 */
export const isVisibleWhen = (visibleWhen) => {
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
        visibleWhenKey === 'menu' &&
        !_isVisibleWhenMenuCheck(visibleWhenValue)
      ) {
        return false
      }
    }
    return true
  }
  // Fallback to true if visibleWhen is incorrectly configured
  return true
}

import { isVisibleWhen } from '../registry/isVisibleWhen.js'

/** @import { MenuGroupConfig, MenuPluginStateValues, MenuState } from '../types.js' */

/**
 * @param {MenuGroupConfig} item - a radio group
 * @param {MenuState} menuState
 * @param {URLSearchParams} searchParams
 */

const _setRadioParam = (item, menuState, searchParams) => {
  const { id: paramId } = item
  const paramValue = menuState[paramId]
  searchParams.set(paramId, String(paramValue))
}

/**
 * @param {MenuGroupConfig} item - a checkbox group
 * @param {MenuState} menuState
 * @param {URLSearchParams} searchParams
 */
const _setCheckBoxParameters = (item, menuState, searchParams) => {
  const { id: paramId, items: checkboxes } = item
  /** @type {string[]} */
  const paramValues = []
  checkboxes.forEach((subItem) => {
    const { id: checkBoxId } = subItem
    const checked = menuState[checkBoxId]
    if (checked) {
      paramValues.push(checkBoxId)
    }
  })
  if (paramValues.length) {
    searchParams.set(paramId, paramValues.join(','))
  } else {
    searchParams.delete(paramId)
  }
}

/**
 * Writes the menu state to the URL, without reloading the page.
 *
 * @param {MenuPluginStateValues} pluginState
 */
export const updateUrl = (pluginState) => {
  const url = new URL(window.location.href)
  const { searchParams } = url
  const { menu, menuState } = pluginState
  menu.forEach((item) => {
    const { id: paramId, visibleWhen, type } = item
    if (!isVisibleWhen(visibleWhen)) {
      searchParams.delete(paramId)
      return
    }
    if (type === 'radio') {
      _setRadioParam(item, menuState, searchParams)
    } else {
      _setCheckBoxParameters(item, menuState, searchParams)
    }
  })
  url.search = decodeURIComponent(url.search)
  window.history.replaceState({}, '', url.toString())
}

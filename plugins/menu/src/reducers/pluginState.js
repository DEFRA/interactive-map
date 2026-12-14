/** @import { MenuPluginStateValues, MenuState } from '../types.js' */

/** @type {MenuPluginStateValues} */
const initialState = {
  menu: [],
  menuState: {}
}

/**
 * @param {MenuPluginStateValues} state
 * @param {MenuState} payload - the changed values
 * @returns {MenuPluginStateValues}
 */
const updateMenuState = (state, payload) => {
  return {
    ...state,
    menuState: { ...state.menuState, ...payload }
  }
}

/**
 * @param {MenuPluginStateValues} state
 * @param {MenuPluginStateValues} payload
 * @returns {MenuPluginStateValues}
 */
const setMenu = (state, payload) => {
  const { menu, menuState } = payload
  return {
    ...state,
    menu,
    menuState
  }
}

const actions = {
  SET_MENU: setMenu,
  UPDATE_MENU_STATE: updateMenuState
}

export {
  initialState,
  actions
}
